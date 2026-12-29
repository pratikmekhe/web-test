#!/usr/bin/env node
// cinematic-web: connects the admin page to its database the first time. Node 22.18+. Run it yourself, in the site's folder:
//   node scripts/admin-connect.mjs --supabase-region ap-south-1            (Supabase: reads the project from .env.local)
//   node scripts/admin-connect.mjs --host db.example.com --port 5432 --db site
//   add --no-vercel to leave Vercel alone
// It invents a long database password nobody needs to know, gives you one piece of SQL to paste (it holds only one-way
// codes, no passwords), checks that everything works, and stores the settings in .env.local and in Vercel (production only:
// a preview must never edit the live content).
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { ask, askPerson, finish } from './admin-person.mjs';

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : ''; };
const stop = (m) => { console.error(`\n${m}`); process.exit(1); };
let pg;
try { pg = createRequire(path.join(process.cwd(), 'x.js'))('pg'); } catch { stop("Run this inside the site's folder, after npm install."); }

const envFile = '.env.local';
const env = fs.existsSync(envFile) ? fs.readFileSync(envFile, 'utf8') : '';
if (spawnSync('git', ['check-ignore', '-q', envFile]).status === 1) stop(`${envFile} is not in .gitignore. Add it first: it will hold a password.`);
const region = opt('--supabase-region');
let user = 'site_admin', places, ca = '';
if (region) {
  const ref = env.match(/NEXT_PUBLIC_SUPABASE_URL\s*=\s*"?https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1] || opt('--project');
  if (!ref || !/^[a-z0-9-]+$/.test(region)) stop('Which Supabase project? Add --project <ref>.');
  user = `site_admin.${ref}`;
  places = ['aws-1', 'aws-0', 'aws-2'].map((a) => ({ host: `${a}-${region}.pooler.supabase.com`, port: 6543, db: 'postgres' }));
  ca = fs.readFileSync(new URL('./supabase-ca.crt', import.meta.url), 'utf8').trim(); // Supabase's public certificate, not a secret
  console.log(`\nSupabase project ${ref}\n`);
} else {
  if (!opt('--host')) stop('Say where the database is: --supabase-region <region>, or --host, --port and --db.');
  places = [{ host: opt('--host'), port: Number(opt('--port') || 5432), db: opt('--db') || 'postgres' }];
}

const person = await askPerson();

// The database password, and the one-way code PostgreSQL itself stores for it (SCRAM-SHA-256).
const password = randomBytes(30).toString('base64url');
const salt = randomBytes(16);
const salted = pbkdf2Sync(password, salt, 4096, 32, 'sha256');
const hmac = (what) => createHmac('sha256', salted).update(what).digest();
const code = `SCRAM-SHA-256$4096:${salt.toString('base64')}$${createHash('sha256').update(hmac('Client Key')).digest('base64')}:${hmac('Server Key').toString('base64')}`;
const sql = `alter role site_admin with login password '${code}';\n${person.sql}\n`;

let copied = false;
try { execFileSync(process.platform === 'win32' ? 'clip' : process.platform === 'darwin' ? 'pbcopy' : 'xclip', process.platform === 'linux' ? ['-selection', 'clipboard'] : [], { input: sql, stdio: ['pipe', 'ignore', 'ignore'] }); copied = true; } catch { /* shown instead */ }
console.log(copied ? '\nThe SQL is copied. Now:' : `\nCopy this SQL:\n\n${sql}\nNow:`);
console.log(region ? `  1. Open https://supabase.com/dashboard/project/${user.split('.')[1]}/sql/new\n  2. Paste, and press Run.` : '  1. Open your database\'s SQL editor as the owner.\n  2. Paste and run it.');

const ssl = process.env.DATABASE_SSL === 'disable' ? false : { ca: ca || undefined };
let found = null;
while (!found) {
  await ask('  3. Come back here and press Enter. ');
  let why = '';
  for (let round = 0; round < 3 && !found; round++) { // a pooler can take a few seconds to notice a new password
    for (const p of places) {
      const c = new pg.Client({ host: p.host, port: p.port, database: p.db, user, password, ssl, statement_timeout: 10000, connectionTimeoutMillis: 8000 });
      try {
        await c.connect();
        const { rows } = await c.query('select 1 from admin_users where email = $1 and not disabled', [person.email]);
        if (rows.length) found = p; else why = 'Connected, but that person is not in the list yet. Did all of the SQL run?';
      } catch (e) { if (!/tenant|ENOTFOUND/i.test(e.message)) why = e.message; } finally { await c.end().catch(() => {}); }
      if (found) break;
    }
    if (!found) await new Promise((r) => setTimeout(r, 2500));
  }
  if (!found) console.log(`     Not yet: ${why || 'the database was not found.'}\n     Check that the SQL ran without an error, then try again (Ctrl+C stops).`);
}
finish();
console.log('\nIt works: the site can sign in to its database, and so can you to the admin page.');

const settings = { ADMIN_DATABASE_URL: `postgres://${user}:${password}@${found.host}:${found.port}/${found.db}`, ...(ca ? { DATABASE_CA: ca.replace(/\r?\n/g, '\\n') } : {}) };
const kept = env.split(/\r?\n/).filter((l) => !Object.keys(settings).some((k) => l.startsWith(`${k}=`))).join('\n').trimEnd();
fs.writeFileSync(envFile, `${kept}${kept ? '\n' : ''}${Object.entries(settings).map(([k, v]) => `${k}="${v}"`).join('\n')}\n`, { mode: 0o600 });
console.log(`Saved in ${envFile} (never committed).`);

if (!args.includes('--no-vercel') && fs.existsSync('.vercel/project.json')) {
  for (const [k, v] of Object.entries(settings)) {
    const r = spawnSync(`npx --yes vercel@latest env add ${k} production --force`, { input: v, shell: true, encoding: 'utf8' });
    console.log(r.status === 0 ? `Saved ${k} in Vercel, for the live site.` : `Vercel didn't take ${k}. Add it by hand under Settings, Environment Variables (Production).`);
  }
  console.log('\nThe live site picks this up at its next deployment.');
}
console.log('Done.\n');
