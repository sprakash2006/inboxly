// Fills the local demo workspace with sample data through the real API and
// tests each feature. Run demo-setup.js first.
//
//   node --env-file=.env --env-file=.env.demo-accounts scripts/demo-feature-test.mjs [--send] [--out=results.json]
//
// --send also sends real WhatsApp messages, ONLY to the contacts tagged
// "whatsapp-test" (the three numbers in TEST_NUMBERS). Every other sample
// contact uses a +1 555-01xx number, a range reserved for fiction.
import { writeFileSync } from 'node:fs';

const API = 'http://localhost:4000/api/v1';
const SEND = process.argv.includes('--send');
const OUT = (process.argv.find((a) => a.startsWith('--out=')) || '').slice(6);
// Real test phones come from .env.demo-accounts (git-ignored) so they never land in the repo.
const TEST_NUMBERS = (process.env.TEST_WHATSAPP_NUMBERS || '').split(',').map((s) => s.trim()).filter(Boolean);
const WS = process.env.DEMO_WORKSPACE_ID;

const results = [];
const ctx = {};
const record = (area, name, ok, note = '') => {
  results.push({ area, name, ok, note: String(note).slice(0, 220) });
  console.log(`${ok ? 'PASS' : 'FAIL'}  [${area}] ${name}${note ? ' — ' + String(note).slice(0, 160) : ''}`);
};

async function call(method, path, { token, body, apiKey, form, raw } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (apiKey) headers['x-api-key'] = apiKey;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch(API + path, { method, headers, body: payload });
  const text = await res.text();
  let data = text; try { data = JSON.parse(text); } catch {}
  if (raw) return { res, data, text };
  return { status: res.status, data };
}
const w = (p) => `/workspaces/${WS}${p}`;
const errOf = (r) => (r.data && (r.data.error || r.data.message)) || r.status;

// Runs one check; `expect` is the HTTP status (or list) that counts as a pass.
async function check(area, name, fn, expect = [200, 201]) {
  try {
    const r = await fn();
    const ok = (Array.isArray(expect) ? expect : [expect]).includes(r.status);
    record(area, name, ok, ok ? (r.note || '') : `HTTP ${r.status}: ${typeof r.data === 'string' ? r.data.slice(0, 150) : errOf(r)}`);
    return ok ? r.data : null;
  } catch (e) {
    record(area, name, false, e.message);
    return null;
  }
}
const list = (d) => (Array.isArray(d) ? d : d?.data || d?.items || d?.contacts || d?.leads || d?.deals || d?.tasks || d?.templates || d?.campaigns || d?.conversations || []);

// ── Auth ────────────────────────────────────────────────────────────────
const login = async (key) => {
  const r = await call('POST', '/auth/login', { body: { email: process.env[`DEMO_${key}_EMAIL`], password: process.env[`DEMO_${key}_PASSWORD`] } });
  return r;
};
for (const key of ['OWNER', 'AGENT', 'VIEWER']) {
  const r = await login(key);
  ctx[key] = r.data?.accessToken;
  record('Auth', `${key.toLowerCase()} can log in`, r.status === 200 && !!ctx[key], r.status === 200 ? `role ${r.data?.user?.role}` : errOf(r));
}
const T = ctx.OWNER;
await check('Auth', 'wrong password is refused', () => call('POST', '/auth/login', { body: { email: process.env.DEMO_OWNER_EMAIL, password: 'Wrong-pass1' } }), 401);
await check('Auth', 'request without login is refused', () => call('GET', w('/contacts')), 401);
await check('Auth', 'refresh token issues a new session', async () => {
  const r = await login('OWNER');
  return call('POST', '/auth/refresh', { body: { refreshToken: r.data?.refreshToken } });
});
await check('Profile', 'get my profile', () => call('GET', '/users/me', { token: T }));
await check('Profile', 'update my profile', () => call('PATCH', '/users/me', { token: T, body: { phone: '+91 98220 00000', jobTitle: 'Founder & CEO', company: 'Sahyadri Organics Pvt. Ltd.' } }));
await check('Profile', 'list my sessions', () => call('GET', '/users/me/sessions', { token: T }));
await check('Workspace', 'list my workspaces', () => call('GET', '/workspaces/mine', { token: T }));

// ── Contacts ────────────────────────────────────────────────────────────
const sample = [
  ['Anjali Joshi', '+1 555-0101', 'anjali.joshi@example.com', ['retail', 'vip']],
  ['Vikram Shinde', '+1 555-0102', 'vikram@freshbasket.example.com', ['wholesale']],
  ['Neha Bhosale', '+1 555-0103', 'neha.bhosale@example.com', ['retail']],
  ['Sameer Kulkarni', '+1 555-0104', 'sameer@greenleafcafe.example.com', ['restaurant', 'vip']],
  ['Kavita Pawar', '+1 555-0105', 'kavita.pawar@example.com', ['retail']],
  ['Rahul Gaikwad', '+1 555-0106', 'rahul@punefoods.example.com', ['distributor', 'wholesale']],
  ['Sneha Jadhav', '+1 555-0107', 'sneha.jadhav@example.com', ['retail', 'newsletter']],
  ['Amit Chavan', '+1 555-0108', 'amit@chavanhotels.example.com', ['restaurant']],
  ['Pooja Deshpande', '+1 555-0109', 'pooja.d@example.com', ['newsletter']],
  ['Nikhil More', '+1 555-0110', 'nikhil@moretraders.example.com', ['wholesale', 'distributor']],
  ['Meera Iyer', null, 'meera.iyer@example.com', ['newsletter']],
  ['Farhan Shaikh', '+1 555-0112', null, ['retail']],
];
ctx.contacts = [];
for (const [name, phoneNumber, email, tags] of sample) {
  const c = await check('Contacts', `add contact ${name}`, () => call('POST', w('/contacts'), { token: T, body: { name, phoneNumber, email, tags } }), [200, 201, 409]);
  if (c?.id) ctx.contacts.push(c);
}
ctx.testContacts = [];
for (const [i, phone] of TEST_NUMBERS.entries()) {
  const c = await check('Contacts', `add WhatsApp test contact ${i + 1}`, () => call('POST', w('/contacts'), { token: T, body: { name: `WhatsApp Test ${i + 1}`, phoneNumber: phone, tags: ['whatsapp-test'] } }), [200, 201, 409]);
  if (c?.id) ctx.testContacts.push(c);
}
if (ctx.testContacts.length < 3) {
  const all = list((await call('GET', w('/contacts?search=WhatsApp%20Test&limit=50'), { token: T })).data);
  ctx.testContacts = all.filter((c) => (c.tags || []).includes('whatsapp-test'));
}
await check('Contacts', 'duplicate phone is refused', () => call('POST', w('/contacts'), { token: T, body: { name: 'Duplicate', phoneNumber: '+1 555-0101' } }), [400, 409]);
await check('Contacts', 'contact with no phone or email is refused', () => call('POST', w('/contacts'), { token: T, body: { name: 'Nobody' } }), 400);
await check('Contacts', 'invalid email is refused', () => call('POST', w('/contacts'), { token: T, body: { name: 'Bad', email: 'bad@' } }), 400);
const csv = 'name,phone,email,tags\nOmkar Salunkhe,+1 555-0120,omkar@example.com,wholesale\nRitu Agarwal,+1 555-0121,ritu@example.com,retail\nSuresh Nair,+1 555-0122,suresh@example.com,restaurant\n';
await check('Contacts', 'import contacts from CSV', () => {
  const form = new FormData();
  form.append('file', new Blob([csv], { type: 'text/csv' }), 'contacts.csv');
  return call('POST', w('/contacts/import'), { token: T, form });
});
const allContacts = list((await call('GET', w('/contacts?limit=100'), { token: T })).data);
record('Contacts', 'list contacts', allContacts.length >= 15, `${allContacts.length} contacts`);
await check('Contacts', 'search contacts', () => call('GET', w('/contacts?search=Kulkarni'), { token: T }));
await check('Contacts', 'list tags', () => call('GET', w('/contacts/tags'), { token: T }));
await check('Contacts', 'export contacts CSV', () => call('GET', w('/contacts/export'), { token: T }));
const first = ctx.contacts[0];
if (first) {
  await check('Contacts', 'view one contact', () => call('GET', w(`/contacts/${first.id}`), { token: T }));
  await check('Contacts', 'edit a contact', () => call('PATCH', w(`/contacts/${first.id}`), { token: T, body: { tags: ['retail', 'vip', 'repeat-buyer'] } }));
}
const temp = await check('Contacts', 'add then delete a contact', () => call('POST', w('/contacts'), { token: T, body: { name: 'Temp Contact', email: 'temp@example.com' } }));
if (temp?.id) await check('Contacts', 'delete a contact', () => call('DELETE', w(`/contacts/${temp.id}`), { token: T }), [200, 204]);

// ── Groups ──────────────────────────────────────────────────────────────
const wholesale = allContacts.filter((c) => (c.tags || []).includes('wholesale')).map((c) => c.id);
ctx.groupWholesale = await check('Groups', 'create group "Wholesale Buyers"', () => call('POST', w('/clusters'), { token: T, body: { name: 'Wholesale Buyers', description: 'Distributors and bulk buyers', contactIds: wholesale.length ? wholesale : [allContacts[0].id] } }));
ctx.groupTest = await check('Groups', 'create group "WhatsApp Test Numbers"', () => call('POST', w('/clusters'), { token: T, body: { name: 'WhatsApp Test Numbers', description: 'The three real test numbers', contactIds: ctx.testContacts.map((c) => c.id) } }));
await check('Groups', 'list groups', () => call('GET', w('/clusters'), { token: T }));

// ── Leads, deals, tasks ─────────────────────────────────────────────────
const leadPlan = [
  ['Vikram Shinde', 'FreshBasket Retail', 'Website', 'NEW', 250000, 'Retail'],
  ['Sameer Kulkarni', 'GreenLeaf Cafe', 'Referral', 'CONTACTED', 80000, 'Hospitality'],
  ['Rahul Gaikwad', 'Pune Foods Distribution', 'Trade fair', 'QUALIFIED', 600000, 'Distribution'],
  ['Amit Chavan', 'Chavan Hotels', 'WhatsApp campaign', 'CONTACTED', 150000, 'Hospitality'],
  ['Nikhil More', 'More Traders', 'Cold call', 'UNQUALIFIED', 40000, 'Wholesale'],
  ['Anjali Joshi', null, 'Instagram', 'NEW', 15000, 'Retail'],
];
ctx.leads = [];
for (const [name, company, source, status, budget, industry] of leadPlan) {
  const contact = allContacts.find((c) => c.name === name);
  const l = await check('Leads', `create lead ${company || name}`, () => call('POST', w('/leads'), { token: T, body: { contactId: contact?.id, company, source, status, budget, industry, notes: `Interested in monthly supply of organic produce (${industry}).` } }));
  if (l?.id) ctx.leads.push(l);
}
await check('Leads', 'list leads', () => call('GET', w('/leads'), { token: T }));
if (ctx.leads[0]) await check('Leads', 'change lead status', () => call('PATCH', w(`/leads/${ctx.leads[0].id}`), { token: T, body: { status: 'CONTACTED', notes: 'Called on Monday; sent price list.' } }));
const qualified = ctx.leads[2];
if (qualified) ctx.convertedDeal = await check('Leads', 'convert qualified lead to deal', () => call('POST', w(`/leads/${qualified.id}/convert`), { token: T, body: { title: 'Pune Foods — annual supply contract', value: 600000, currency: 'INR', stage: 'PROPOSAL' } }));

const dealPlan = [
  ['Kavita Pawar', 'Monthly vegetable box — 12 months', 36000, 'QUALIFICATION'],
  ['Sameer Kulkarni', 'GreenLeaf Cafe — weekly produce', 80000, 'NEEDS_ANALYSIS'],
  ['Amit Chavan', 'Chavan Hotels — 3 kitchens', 150000, 'NEGOTIATION'],
  ['Vikram Shinde', 'FreshBasket — shelf partnership', 250000, 'CLOSED_WON'],
  ['Nikhil More', 'More Traders — trial order', 40000, 'CLOSED_LOST'],
];
ctx.deals = [];
for (const [name, title, value, stage] of dealPlan) {
  const contact = allContacts.find((c) => c.name === name);
  const d = await check('Deals', `create deal "${title}"`, () => call('POST', w('/deals'), { token: T, body: { contactId: contact?.id, title, value, currency: 'INR', stage, expectedCloseDate: new Date(Date.now() + 20 * 864e5).toISOString() } }));
  if (d?.id) ctx.deals.push(d);
}
if (ctx.deals[0]) await check('Deals', 'move deal to Proposal', () => call('PATCH', w(`/deals/${ctx.deals[0].id}/stage`), { token: T, body: { stage: 'PROPOSAL' } }));
if (ctx.deals[0]) await check('Deals', 'edit deal value', () => call('PATCH', w(`/deals/${ctx.deals[0].id}`), { token: T, body: { value: 42000 } }));
await check('Deals', 'list deals (pipeline)', () => call('GET', w('/deals'), { token: T }));

const me = (await call('GET', '/users/me', { token: T })).data;
const agentId = (await call('GET', '/users/me', { token: ctx.AGENT })).data?.id;
const taskPlan = [
  ['Send revised price list to FreshBasket', 1, null],
  ['Follow-up call with GreenLeaf Cafe', 2, agentId],
  ['Prepare annual contract draft for Pune Foods', 5, null],
  ['Collect feedback from Chavan Hotels kitchen', -2, agentId],
  ['Schedule farm visit for new distributors', 7, null],
];
ctx.tasks = [];
for (const [title, days, assignee] of taskPlan) {
  const t = await check('Tasks', `create task "${title}"`, () => call('POST', w('/tasks'), { token: T, body: { title, dueDate: new Date(Date.now() + days * 864e5).toISOString(), assignedToUserId: assignee || me?.id, dealId: ctx.deals[1]?.id } }));
  if (t?.id) ctx.tasks.push(t);
}
if (ctx.tasks[0]) await check('Tasks', 'mark task completed', () => call('PATCH', w(`/tasks/${ctx.tasks[0].id}`), { token: T, body: { status: 'COMPLETED' } }));
await check('Tasks', 'list overdue tasks', () => call('GET', w('/tasks?isOverdue=true'), { token: T }));
await check('CRM', 'activity timeline', () => call('GET', w('/activities'), { token: T }));
await check('CRM', 'CRM overview analytics', () => call('GET', w('/crm-analytics/overview'), { token: T }), [200, 404]);

// ── Roles and access control ────────────────────────────────────────────
await check('Access', 'viewer cannot create a lead', () => call('POST', w('/leads'), { token: ctx.VIEWER, body: { phoneNumber: '+1 555-0130', name: 'Viewer Test' } }), 403);
await check('Access', 'viewer can read contacts', () => call('GET', w('/contacts'), { token: ctx.VIEWER }));
await check('Access', 'agent cannot change workspace settings', () => call('PATCH', w('/settings'), { token: ctx.AGENT, body: { name: 'Hacked' } }), 403);
await check('Access', 'agent cannot invite members', () => call('POST', w('/invitations/link'), { token: ctx.AGENT, body: { role: 'ADMIN' } }), 403);
await check('Access', 'other workspace id is refused', () => call('GET', '/workspaces/cnotmyworkspace000000000/contacts', { token: T }), [403, 404]);

// ── Settings, team, automation, AI, billing ─────────────────────────────
await check('Settings', 'get workspace settings', () => call('GET', w('/settings'), { token: T }));
await check('Settings', 'update branding and lead capture', () => call('PATCH', w('/settings'), { token: T, body: { industry: 'Food & Agriculture', brandColor: '#1a9a8c', autoLeadFromReply: true } }));
await check('Team', 'list members', () => call('GET', w('/members'), { token: T }));
await check('Team', 'create an invite link', () => call('POST', w('/invitations/link'), { token: T, body: { role: 'AGENT', maxUses: 3 } }));
await check('Automation', 'set welcome, away message and business hours', () => call('PATCH', w('/automation/basic'), { token: T, body: {
  autoWelcomeEnabled: true, welcomeMessage: 'Namaste! Thank you for contacting Sahyadri Organics. How can we help you today?',
  autoOooEnabled: true, oooMessage: 'We are closed right now. Our team will reply between 9 AM and 7 PM.',
  businessHoursEnabled: true, businessHours: { tz: 'Asia/Kolkata', enabled: true, days: [1, 2, 3, 4, 5, 6].map((day) => ({ day, enabled: true, start: '09:00', end: '19:00' })) },
} }));
for (const [keyword, responseTemplate] of [['price', 'Our latest price list: vegetables from Rs 40/kg, fruits from Rs 80/kg. Reply ORDER to place an order.'], ['order', 'To place an order, send your items and delivery address. We deliver across Pune within 24 hours.'], ['timings', 'We are open Monday to Saturday, 9 AM to 7 PM.']]) {
  await check('Automation', `keyword reply "${keyword}"`, () => call('POST', w('/automation/triggers'), { token: T, body: { keyword, responseTemplate, isActive: true } }), [200, 201, 409]);
}
await check('Automation', 'list keyword replies', () => call('GET', w('/automation/triggers'), { token: T }));
await check('Automation', 'list workflows', () => call('GET', w('/workflows'), { token: T }));
await check('Widgets', 'create website chat widget', () => call('POST', w('/widgets'), { token: T, body: { name: 'Sahyadri website chat', type: 'AI_WHATSAPP' } }));
await check('Widgets', 'list widgets', () => call('GET', w('/widgets'), { token: T }));
await check('AI', 'AI agent test reply (Gemini)', () => call('POST', w('/ai-agent/test'), { token: T, body: { message: 'Do you deliver organic tomatoes in Kothrud?' } }));
await check('Opt-out', 'block a number', () => call('POST', w('/opt-outs'), { token: T, body: { phoneNumber: '+1 555-0199', reason: 'Asked to stop messages' } }), [200, 201, 409]);
await check('Opt-out', 'list blocked numbers', () => call('GET', w('/opt-outs'), { token: T }));
const key = await check('API', 'create an API key', () => call('POST', w('/api-keys'), { token: T, body: { name: 'Website integration', scopes: ['contacts:read', 'templates:read', 'numbers:read'] } }));
const rawKey = key?.rawKey || key?.key;
if (rawKey) {
  await check('API', 'public API works with the key', () => call('GET', '/public/numbers', { apiKey: rawKey }));
  await check('API', 'public API refuses a wrong key', () => call('GET', '/public/numbers', { apiKey: 'wrong-key' }), 401);
} else record('API', 'public API works with the key', false, 'no key returned: ' + JSON.stringify(key).slice(0, 120));
await check('Billing', 'wallet balance', () => call('GET', w('/wallet'), { token: T }));
await check('Billing', 'subscription summary', () => call('GET', w('/subscription'), { token: T }));
await check('Billing', 'plans list', () => call('GET', w('/subscription/plans'), { token: T }));
await check('Billing', 'message pricing', () => call('GET', w('/subscription/pricing'), { token: T }));
await check('Support', 'raise a support ticket', () => call('POST', w('/support'), { token: T, body: { subject: 'Invoice address change', message: 'Please update our billing address to Baner, Pune.', category: 'BILLING' } }));
await check('Notifications', 'list notifications', () => call('GET', '/notifications', { token: T }));
for (const a of ['overview', 'home', 'delivery', 'campaigns', 'audience', 'chat']) await check('Analytics', `analytics: ${a}`, () => call('GET', w(`/analytics/${a}`), { token: T }));

// ── WhatsApp ────────────────────────────────────────────────────────────
const numbers = list((await call('GET', w('/whatsapp/numbers'), { token: T })).data);
const sender = numbers.find((n) => (n.metaPhoneNumberId || '') === '1347751938430316') || numbers[0];
record('WhatsApp', 'sender number is linked', !!sender, sender ? `${sender.phoneNumber} (${sender.status})` : 'none');
await check('WhatsApp', 'refresh number status from Meta', () => call('POST', w('/whatsapp/numbers/refresh'), { token: T }));
await check('WhatsApp', 'sync templates from Meta', () => call('POST', w('/templates/sync-from-meta'), { token: T, body: {} }));
const templates = list((await call('GET', w('/templates?limit=100'), { token: T })).data);
record('WhatsApp', 'templates available', templates.length > 0, `${templates.length} templates`);
const simple = (t) => {
  const comps = t.components || [];
  const text = JSON.stringify(comps);
  return String(t.status).toUpperCase() === 'APPROVED' && !/\{\{/.test(text) && !comps.some((c) => c.type === 'HEADER' && c.format && c.format !== 'TEXT') && !comps.some((c) => c.type === 'BUTTONS' && /URL|CATALOG|FLOW|OTP|COPY_CODE/.test(JSON.stringify(c.buttons || [])));
};
const pick = templates.filter(simple).sort((a, b) => (a.category === 'UTILITY' ? -1 : 1) - (b.category === 'UTILITY' ? -1 : 1));
ctx.template = pick[0];
record('WhatsApp', 'template with no variables found', !!ctx.template, ctx.template ? `${ctx.template.name} (${ctx.template.category}, ${ctx.template.language})` : 'none');
if (ctx.template) {
  await check('Campaigns', 'cost estimate for 3 recipients', () => call('POST', w('/campaigns/estimate'), { token: T, body: { contactIds: ctx.testContacts.map((c) => c.id), templateId: ctx.template.id } }));
}
await check('Inbox', 'free text outside 24-hour window is refused', async () => {
  const conv = await call('POST', w('/conversations'), { token: T, body: { contactId: ctx.testContacts[0]?.id, waNumberId: sender?.id } });
  ctx.conversation = conv.data?.id ? conv.data : conv.data?.conversation;
  return call('POST', w(`/conversations/${ctx.conversation?.id}/messages`), { token: T, body: { type: 'text', body: 'Hello from Sahyadri Organics' } });
}, [400, 403, 409, 422]);

if (SEND && ctx.template && sender) {
  if (ctx.testContacts.length !== 3 || !ctx.testContacts.every((c) => TEST_NUMBERS.includes(c.phoneNumber))) {
    record('Campaigns', 'safety check: only the 3 test numbers', false, 'test contacts do not match TEST_NUMBERS — nothing sent');
  } else {
    const camp = await check('Campaigns', 'create campaign', () => call('POST', w('/campaigns'), { token: T, body: { name: 'Demo test — Sahyadri Organics', templateId: ctx.template.id, numberId: sender.id, goal: 'nurture' } }));
    if (camp?.id) {
      ctx.campaign = camp;
      await check('Campaigns', 'add the 3 test recipients', () => call('PUT', w(`/campaigns/${camp.id}/recipients`), { token: T, body: { contactIds: ctx.testContacts.map((c) => c.id) } }));
      await check('Campaigns', 'launch campaign (sends WhatsApp)', () => call('POST', w(`/campaigns/${camp.id}/launch`), { token: T, body: {} }));
    }
    await check('Inbox', 'send template from the inbox to test number 1', () => call('POST', w(`/conversations/${ctx.conversation?.id}/template`), { token: T, body: { templateId: ctx.template.id } }));
  }
}
if (OUT) writeFileSync(OUT, JSON.stringify({ results, campaignId: ctx.campaign?.id, conversationId: ctx.conversation?.id, template: ctx.template?.name }, null, 1));
const pass = results.filter((r) => r.ok).length;
console.log(`\n${pass}/${results.length} checks passed${SEND ? '' : ' (WhatsApp sending skipped — run with --send)'}`);
