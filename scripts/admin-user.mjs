#!/usr/bin/env node
// cinematic-web: makes the SQL that adds an admin or gives them a new password. Node 22.18+.
//   node scripts/admin-user.mjs
// Run it yourself in a terminal: the password is typed hidden, never shown, never stored, never sent anywhere.
// Paste the result into the database's SQL editor, signed in as the owner. Nothing here connects to the database.
import { askPerson, finish } from './admin-person.mjs';

const { email, sql } = await askPerson();
finish();
const mail = `'${email.replaceAll("'", "''")}'`;
console.log(`
Paste this into the SQL editor as the database owner:

${sql}

To stop someone signing in, all three lines (the last two end what is still open on their phone or computer):

  update admin_users set disabled = true where email = ${mail};
  delete from admin_sessions where user_id = (select id from admin_users where email = ${mail});
  delete from admin_resets where user_id = (select id from admin_users where email = ${mail});
`);
