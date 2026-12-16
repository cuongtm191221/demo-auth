import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, comparePassword } from '../src/utils/password.js';

test('hashPassword returns a bcrypt hash different from plaintext', async () => {
  const plain = 'Password1';
  const hashed = await hashPassword(plain);

  assert.equal(typeof hashed, 'string');
  assert.notEqual(hashed, plain);
  assert.match(hashed, /^\$2[aby]\$/);
});

test('comparePassword verifies matching and non-matching passwords', async () => {
  const hashed = await hashPassword('Secret123');

  assert.equal(await comparePassword('Secret123', hashed), true);
  assert.equal(await comparePassword('WrongPass1', hashed), false);
});
