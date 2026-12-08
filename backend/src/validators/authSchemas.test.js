import test from 'node:test';
import assert from 'node:assert/strict';
import { authSchemas, userSchemas, supportSchemas, contactSchemas } from './index.js';

const ok = (schema, v) => schema.safeParse(v).success;
const firstError = (schema, v) => schema.safeParse(v).error?.issues?.[0]?.message;

test('sign-up and reset use the same strong password rule as change-password', () => {
  const base = { name: 'Asha', email: 'asha@example.com' };
  assert.match(firstError(authSchemas.signupStart, { ...base, password: 'aaaaaaaa' }), /one number/);
  assert.match(firstError(authSchemas.signupStart, { ...base, password: '12345678' }), /one letter/);
  assert.ok(ok(authSchemas.signupStart, { ...base, password: 'secret123' }));
  assert.match(firstError(authSchemas.resetPassword, { email: 'asha@example.com', code: '123456', newPassword: 'password' }), /one number/);
  assert.match(firstError(userSchemas.changePassword, { currentPassword: 'old', newPassword: 'aaaaaaaa' }), /one number/);
});

test('emails are capped at 254 characters and lower-cased', () => {
  assert.match(firstError(authSchemas.login, { email: `${'a'.repeat(300)}@x.com`, password: 'x' }), /254/);
  assert.equal(authSchemas.login.parse({ email: ' Asha@Example.COM ', password: 'x' }).email, 'asha@example.com');
  assert.match(firstError(authSchemas.login, { email: 'a@b.com', password: 'x'.repeat(200) }), /128/);
});

test('profile name needs a letter', () => {
  assert.match(firstError(userSchemas.updateProfile, { name: '12345' }), /letter/);
  assert.ok(ok(userSchemas.updateProfile, { name: 'Asha' }));
});

test('support tickets accept only known categories', () => {
  assert.ok(ok(supportSchemas.create, { subject: 'Login issue', message: 'I cannot sign in' }));
  assert.equal(ok(supportSchemas.create, { subject: 'Hi', message: 'Help me', category: 'HACK' }), false);
  assert.equal(ok(supportSchemas.create, { subject: 'x'.repeat(201), message: 'Help' }), false);
  assert.equal(ok(supportSchemas.create, { subject: 123, message: 'Help' }), false);
});

test('contact custom fields are bounded', () => {
  const contact = { name: 'Asha', phoneNumber: '+919876543210' };
  assert.equal(ok(contactSchemas.create, { ...contact, customFields: { note: 'x'.repeat(1001) } }), false);
  const many = Object.fromEntries(Array.from({ length: 101 }, (_, i) => [`f${i}`, 'v']));
  assert.equal(ok(contactSchemas.create, { ...contact, customFields: many }), false);
  assert.ok(ok(contactSchemas.create, { ...contact, customFields: { company: 'Acme' } }));
});
