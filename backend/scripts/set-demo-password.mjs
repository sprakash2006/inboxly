// Sets one password, typed here, on the three local demo accounts and saves it to .env.demo-accounts.
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline/promises';
import fs from 'node:fs';
import bcrypt from 'bcryptjs';
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });
const { prisma } = await import('../src/lib/prisma.js');

const EMAILS = ['owner@inboxly.test', 'agent@inboxly.test', 'viewer@inboxly.test'];
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
let pw = '';
for (;;) {
  pw = (await rl.question('New password for all 3 demo accounts (8+ chars, a letter and a number): ')).trim();
  if (pw.length >= 8 && pw.length <= 128 && /\p{L}/u.test(pw) && /\d/.test(pw)) break;
  console.log('  Not strong enough. Use at least 8 characters with a letter and a number.');
}
rl.close();

const passwordHash = await bcrypt.hash(pw, 12);
const { count } = await prisma.user.updateMany({ where: { email: { in: EMAILS } }, data: { passwordHash } });

const file = new URL('../.env.demo-accounts', import.meta.url);
if (fs.existsSync(file)) {
  const text = fs.readFileSync(file, 'utf8').replace(/^(DEMO_(OWNER|AGENT|VIEWER)_PASSWORD)=.*$/gm, `$1=${pw}`);
  fs.writeFileSync(file, text);
}
console.log(`\nDone. Updated ${count} accounts. Log in at http://localhost:5173 with:`);
for (const e of EMAILS) console.log(`  ${e}`);
console.log('using the password you just typed.');
await prisma.$disconnect();
