import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRegisterPayload } from '../src/utils/userValidation.js';

const VALID_BODY = {
  name: '  Nguyễn Văn A  ',
  email: '  NguyenVanA@Example.com  ',
  password: 'Password1',
  confirmPassword: 'Password1',
};

test('validateRegisterPayload accepts valid payload and normalizes name and email', () => {
  const result = validateRegisterPayload(VALID_BODY);

  assert.equal(result.error, undefined);
  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.data, {
    name: 'Nguyễn Văn A',
    email: 'nguyenvana@example.com',
    password: 'Password1',
  });
});

test('validateRegisterPayload accepts payload without confirmPassword', () => {
  const { confirmPassword: _ignored, ...withoutConfirm } = VALID_BODY;
  const result = validateRegisterPayload(withoutConfirm);

  assert.equal(result.error, undefined);
  assert.deepEqual(result.errors, {});
  assert.equal(result.data.email, 'nguyenvana@example.com');
});

test('validateRegisterPayload rejects invalid name, email, password, and confirmPassword', () => {
  const empty = validateRegisterPayload({});
  assert.ok(empty.error);
  assert.ok(empty.errors.name);
  assert.ok(empty.errors.email);
  assert.ok(empty.errors.password);

  const shortName = validateRegisterPayload({ ...VALID_BODY, name: 'A' });
  assert.ok(shortName.errors.name);

  const longName = validateRegisterPayload({ ...VALID_BODY, name: 'a'.repeat(101) });
  assert.ok(longName.errors.name);

  const badEmail = validateRegisterPayload({ ...VALID_BODY, email: 'not-an-email' });
  assert.ok(badEmail.errors.email);

  const longEmail = validateRegisterPayload({
    ...VALID_BODY,
    email: `${'a'.repeat(140)}@example.com`,
  });
  assert.ok(longEmail.errors.email);

  for (const weakPass of ['   ', 'Pass1', 'password1', 'PASSWORD1', 'PasswordA', `Aa1${'x'.repeat(253)}`]) {
    const res = validateRegisterPayload({
      ...VALID_BODY,
      password: weakPass,
      confirmPassword: weakPass,
    });
    assert.ok(res.errors.password, `Expected password error for length=${weakPass.length}`);
  }

  const mismatch = validateRegisterPayload({
    ...VALID_BODY,
    confirmPassword: 'Password2',
  });
  assert.ok(mismatch.errors.confirmPassword);
});
