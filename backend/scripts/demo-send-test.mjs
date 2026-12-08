// Sends real WhatsApp messages from the local demo workspace, ONLY to the three
// contacts tagged "whatsapp-test", then watches their delivery status.
//   node --env-file=.env --env-file=.env.demo-accounts scripts/demo-send-test.mjs
const API = 'http://localhost:4000/api/v1';
// Real test phones come from .env.demo-accounts (git-ignored) so they never land in the repo.
const TEST_NUMBERS = (process.env.TEST_WHATSAPP_NUMBERS || '').split(',').map((s) => s.trim()).filter(Boolean);
const CAMPAIGN_TEMPLATE = 'test_temp';   // "Hello, this is test template" (marketing)
const INBOX_TEMPLATE = 'order_test';     // utility template, sent from the inbox
const WS = process.env.DEMO_WORKSPACE_ID;
const w = (p) => `/workspaces/${WS}${p}`;

async function call(method, path, token, body) {
  const res = await fetch(API + path, { method, headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text(); let data = text; try { data = JSON.parse(text); } catch {}
  return { status: res.status, data };
}
const list = (d) => (Array.isArray(d) ? d : d?.data || d?.items || d?.contacts || d?.templates || []);
const show = (label, r) => console.log(`${r.status < 300 ? 'OK  ' : 'FAIL'} ${label} — HTTP ${r.status}${r.status >= 300 ? ': ' + JSON.stringify(r.data).slice(0, 200) : ''}`);

const login = await fetch(API + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: process.env.DEMO_OWNER_EMAIL, password: process.env.DEMO_OWNER_PASSWORD }) }).then((r) => r.json());
const T = login.accessToken;

const contacts = list((await call('GET', w('/contacts?search=WhatsApp%20Test&limit=50'), T)).data).filter((c) => (c.tags || []).includes('whatsapp-test'));
const phones = contacts.map((c) => c.phoneNumber).sort();
if (contacts.length !== 3 || phones.join() !== [...TEST_NUMBERS].sort().join()) {
  console.error('Safety stop: the whatsapp-test contacts are not exactly the three test numbers:', phones);
  process.exit(1);
}
const sender = list((await call('GET', w('/whatsapp/numbers'), T)).data).find((n) => n.metaPhoneNumberId === '1347751938430316');
const templates = list((await call('GET', w('/templates?limit=100'), T)).data);
const campTpl = templates.find((t) => t.name === CAMPAIGN_TEMPLATE);
const inboxTpl = templates.find((t) => t.name === INBOX_TEMPLATE);
console.log(`Sender ${sender?.phoneNumber}; recipients ${phones.join(', ')}; templates ${campTpl?.name}, ${inboxTpl?.name}`);

// 1. Campaign to the three numbers.
const camp = await call('POST', w('/campaigns'), T, { name: 'Demo test — Sahyadri Organics', templateId: campTpl.id, numberId: sender.id, goal: 'nurture' });
show('create campaign', camp);
const cid = camp.data?.id;
show('set recipients', await call('PUT', w(`/campaigns/${cid}/recipients`), T, { contactIds: contacts.map((c) => c.id) }));
show('estimate cost', await call('POST', w('/campaigns/estimate'), T, { campaignId: cid }));
show('launch campaign', await call('POST', w(`/campaigns/${cid}/launch`), T, {}));

// 2. One template from the inbox to test number 1.
const first = contacts.find((c) => c.phoneNumber === TEST_NUMBERS[0]);
const conv = await call('POST', w('/conversations'), T, { contactId: first.id, waNumberId: sender.id });
const convId = conv.data?.id || conv.data?.conversation?.id;
show('open conversation', conv);
show('send template from inbox', await call('POST', w(`/conversations/${convId}/template`), T, { templateId: inboxTpl.id }));

// 3. Watch delivery for up to two minutes.
for (let i = 0; i < 12; i++) {
  await new Promise((r) => setTimeout(r, 10_000));
  const c = (await call('GET', w(`/campaigns/${cid}`), T)).data;
  const rec = (c.recipients || c.campaignRecipients || []).map((r) => `${r.contact?.phoneNumber || r.phoneNumber || r.contactId}:${r.status}${r.errorMessage || r.error ? '(' + (r.errorMessage || r.error) + ')' : ''}`);
  console.log(`t+${(i + 1) * 10}s campaign ${c.status} sent=${c.sentCount ?? '?'} delivered=${c.deliveredCount ?? '?'} read=${c.readCount ?? '?'} failed=${c.failedCount ?? '?'} ${rec.join(' ')}`);
  if (['COMPLETED', 'FAILED', 'CANCELLED'].includes(c.status) && i >= 2) break;
}
const msgs = (await call('GET', w(`/conversations/${convId}/messages`), T)).data;
console.log('inbox messages:', JSON.stringify(list(msgs?.messages ?? msgs).map((m) => ({ dir: m.direction, status: m.status, err: m.errorMessage || m.error || undefined }))).slice(0, 400));
console.log(`campaignId=${cid} conversationId=${convId}`);
