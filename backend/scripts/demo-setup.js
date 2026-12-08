// Local demo setup: three test logins, a workspace for a fictional business,
// the Meta WhatsApp number linked to it, and test credit in its wallet.
// Refuses to run against anything but a local database.
//
//   node --env-file=.env scripts/demo-setup.js
//
// Logins are written to backend/.env.demo-accounts (git-ignored by `.env.*`).
import './require-local-db.js';
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma.js';
import * as adminService from '../src/services/admin.service.js';
import * as walletService from '../src/services/wallet.service.js';

const WORKSPACE = 'Sahyadri Organics Pvt. Ltd.';
const SENDER_PHONE_NUMBER_ID = '1347751938430316'; // +91 82080 47872, status CONNECTED
const people = [
  { key: 'OWNER', name: 'Aarav Deshmukh', email: 'owner@inboxly.test', role: 'ADMIN', jobTitle: 'Founder & CEO' },
  { key: 'AGENT', name: 'Priya Kulkarni', email: 'agent@inboxly.test', role: 'AGENT', jobTitle: 'Customer Support Lead' },
  { key: 'VIEWER', name: 'Rohan Patil', email: 'viewer@inboxly.test', role: 'VIEWER', jobTitle: 'Sales Analyst' },
];
const newPassword = () => `Demo-${randomBytes(6).toString('base64url')}9`;

const lines = ['# Local demo logins for http://localhost:5173 (local database only).'];
const users = {};
for (const p of people) {
  const password = newPassword();
  const passwordHash = await bcrypt.hash(password, 12);
  users[p.key] = await prisma.user.upsert({
    where: { email: p.email },
    update: { name: p.name, passwordHash, jobTitle: p.jobTitle, company: WORKSPACE },
    create: { name: p.name, email: p.email, passwordHash, jobTitle: p.jobTitle, company: WORKSPACE, timezone: 'Asia/Kolkata' },
  });
  lines.push(`DEMO_${p.key}_EMAIL=${p.email}`, `DEMO_${p.key}_PASSWORD=${password}`);
}

let ws = await prisma.workspace.findFirst({ where: { name: WORKSPACE } });
if (!ws) {
  ws = await prisma.workspace.create({ data: { name: WORKSPACE, industry: 'Food & Agriculture', timezone: 'Asia/Kolkata' } });
}
// The top plan, so every feature can be tested locally. The server gives a
// workspace without a subscription one on its plan at start-up, so restart
// the backend after the first run.
if (ws.plan !== 'GROWTH') ws = await prisma.workspace.update({ where: { id: ws.id }, data: { plan: 'GROWTH' } });
for (const p of people) {
  await prisma.workspaceMember.upsert({
    where: { userId_workspaceId: { userId: users[p.key].id, workspaceId: ws.id } },
    update: { role: p.role },
    create: { workspaceId: ws.id, userId: users[p.key].id, role: p.role },
  });
}
lines.push(`DEMO_WORKSPACE_ID=${ws.id}`);
writeFileSync(new URL('../.env.demo-accounts', import.meta.url), lines.join('\n') + '\n');
console.log(`Workspace "${ws.name}" (${ws.id}) with 3 members; logins saved to backend/.env.demo-accounts`);

// Link the WhatsApp sender through the same code the super-admin screen uses.
const linked = await prisma.waNumber.findFirst({ where: { workspaceId: ws.id, metaPhoneNumberId: SENDER_PHONE_NUMBER_ID } });
if (linked) {
  console.log('WhatsApp number already linked:', linked.phoneNumber);
} else {
  const sync = await adminService.syncPoolFromWaba();
  console.log('Number pool synced from Meta:', JSON.stringify(sync).slice(0, 200));
  const entry = await prisma.numberPool.findFirst({ where: { phoneNumberId: SENDER_PHONE_NUMBER_ID } });
  if (!entry) throw new Error('The sender number was not found in the pool after syncing');
  if (entry.status !== 'AVAILABLE') await prisma.numberPool.update({ where: { id: entry.id }, data: { status: 'AVAILABLE', assignedTo: null } }).catch(() => {});
  const result = await adminService.assignToWorkspace(entry.id, ws.id);
  console.log('WhatsApp number linked:', JSON.stringify(result).slice(0, 200));
}

// Test credit so messages can be sent (internal balance only — no real payment).
const { walletBalance } = await prisma.workspace.findUnique({ where: { id: ws.id }, select: { walletBalance: true } });
if (Number(walletBalance ?? 0) < 200) {
  await walletService.credit(ws.id, 500, { reason: 'Local demo credit', reference: `demo_setup_${ws.id}`, category: 'RECHARGE', idempotencyKey: `demo_setup_${ws.id}` });
  console.log('Wallet credited with 500 (local test balance)');
}
await prisma.$disconnect();
