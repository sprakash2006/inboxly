import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePassword, validateEmail, validateMeaningfulText } from './validation.js';

test('validatePassword matches the backend rule', () => {
  assert.equal(validatePassword(''), 'Password is required');
  assert.match(validatePassword('abc1'), /at least 8/);
  assert.match(validatePassword('aaaaaaaa'), /one number/);
  assert.match(validatePassword('12345678'), /one letter/);
  assert.match(validatePassword('a1'.repeat(65)), /at most 128/);
  assert.equal(validatePassword('secret123'), null);
  assert.equal(validatePassword('पासवर्ड12345'), null); // any Unicode letter counts
});

test('validateEmail', () => {
  assert.equal(validateEmail(''), 'Email is required');
  assert.match(validateEmail('not-an-email'), /valid/);
  assert.match(validateEmail('a@b'), /valid/);
  assert.match(validateEmail(`${'a'.repeat(250)}@x.com`), /at most 254/);
  assert.equal(validateEmail(' user@example.com '), null);
});

test('validateMeaningfulText', () => {
  assert.match(validateMeaningfulText('12345', 'Name'), /at least one letter/);
  assert.equal(validateMeaningfulText('Asha', 'Name'), null);
});
