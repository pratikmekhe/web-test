// cinematic-web: asks who may sign in. The password is typed hidden and only its one-way code leaves this file.
import readline from 'node:readline';
import { hashPassword, passwordProblem } from '../lib/admin-password.ts';

if (!process.stdin.isTTY) { console.error('Please run this in a terminal window.'); process.exit(1); }
let hidden = false;
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true, historySize: 0 }); // no history: the Up arrow must not bring the password back
const write = rl._writeToOutput.bind(rl);
rl._writeToOutput = (s) => { if (!hidden) write(s); };
export const ask = (q, secret = false) => new Promise((done) => {
  rl.question(q, (a) => { if (secret) { hidden = false; process.stdout.write('\n'); } done(a); });
  hidden = secret;
});
export const finish = () => rl.close();
let site = '';
try { site = (await import('../lib/admin-config.ts')).admin.siteName; } catch { /* the config brings in other files: the server checks the site's name later */ }
const quote = (s) => `'${s.replaceAll("'", "''")}'`;

/** Returns { email, sql }. */
export async function askPerson() {
  let email = '';
  while (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) email = (await ask('Email they sign in with: ')).trim().toLowerCase();
  const name = (await ask('Name, shown next to their changes: ')).trim().slice(0, 80) || email;
  let password = '';
  for (;;) {
    password = await ask('Password for the admin page (hidden, at least 12 characters): ', true);
    const problem = passwordProblem(password, [name, email.split('@')[0], site]);
    if (problem) { console.log(problem); continue; }
    if (password === await ask('Once more: ', true)) break;
    console.log("Those two don't match.");
  }
  const hash = await hashPassword(password);
  return {
    email,
    sql: `insert into admin_users (email, name, password_hash) values (${quote(email)}, ${quote(name)}, ${quote(hash)})
on conflict (email) do update set name = excluded.name, password_hash = excluded.password_hash, disabled = false;
delete from admin_sessions where user_id = (select id from admin_users where email = ${quote(email)});
delete from admin_resets where user_id = (select id from admin_users where email = ${quote(email)});
delete from admin_attempts; -- and nobody is locked out any more`,
  };
}
