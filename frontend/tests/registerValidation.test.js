import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateRegisterField,
  validateRegisterForm,
} from '../src/utils/registerValidation.js';

const VALID_VALUES = {
  name: 'Nguyễn Văn A',
  email: 'nguyenvana@example.com',
  password: 'Password1',
  confirmPassword: 'Password1',
};

describe('validateRegisterField - name', () => {
  it('rejects empty name', () => {
    const error = validateRegisterField('name', { ...VALID_VALUES, name: '' });
    assert.ok(error);
  });

  it('rejects whitespace-only name', () => {
    const error = validateRegisterField('name', { ...VALID_VALUES, name: '   ' });
    assert.ok(error);
  });

  it('rejects name shorter than 2 characters after trimming', () => {
    const error = validateRegisterField('name', { ...VALID_VALUES, name: ' A ' });
    assert.ok(error);
  });

  it('rejects name longer than 100 characters', () => {
    const error = validateRegisterField('name', {
      ...VALID_VALUES,
      name: 'a'.repeat(101),
    });
    assert.ok(error);
  });

  it('accepts valid names including boundary lengths', () => {
    assert.equal(validateRegisterField('name', { ...VALID_VALUES, name: 'An' }), '');
    assert.equal(
      validateRegisterField('name', { ...VALID_VALUES, name: 'a'.repeat(100) }),
      ''
    );
    assert.equal(validateRegisterField('name', VALID_VALUES), '');
  });
});

describe('validateRegisterField - email', () => {
  it('rejects empty email', () => {
    const error = validateRegisterField('email', { ...VALID_VALUES, email: '   ' });
    assert.ok(error);
  });

  it('rejects malformed email addresses', () => {
    for (const badEmail of [
      'plainaddress',
      'user@',
      '@example.com',
      'user@domain',
      'user name@example.com',
    ]) {
      const error = validateRegisterField('email', { ...VALID_VALUES, email: badEmail });
      assert.ok(error, `Expected error for "${badEmail}"`);
    }
  });

  it('rejects email longer than 150 characters', () => {
    const longEmail = `${'a'.repeat(140)}@example.com`;
    assert.ok(longEmail.length > 150);
    const error = validateRegisterField('email', { ...VALID_VALUES, email: longEmail });
    assert.ok(error);
  });

  it('accepts valid email', () => {
    assert.equal(validateRegisterField('email', VALID_VALUES), '');
    assert.equal(
      validateRegisterField('email', { ...VALID_VALUES, email: '  user.name+1@sub.domain.vn  ' }),
      ''
    );
  });
});

describe('validateRegisterField - password', () => {
  it('rejects empty or whitespace-only password', () => {
    assert.ok(validateRegisterField('password', { ...VALID_VALUES, password: '' }));
    assert.ok(validateRegisterField('password', { ...VALID_VALUES, password: '        ' }));
  });

  it('rejects password shorter than 8 characters', () => {
    assert.ok(validateRegisterField('password', { ...VALID_VALUES, password: 'Pass12a' }));
  });

  it('rejects password longer than 255 characters', () => {
    const longPassword = `Aa1${'b'.repeat(253)}`;
    assert.equal(longPassword.length, 256);
    assert.ok(validateRegisterField('password', { ...VALID_VALUES, password: longPassword }));
  });

  it('rejects password missing uppercase letter', () => {
    assert.ok(validateRegisterField('password', { ...VALID_VALUES, password: 'password1' }));
  });

  it('rejects password missing lowercase letter', () => {
    assert.ok(validateRegisterField('password', { ...VALID_VALUES, password: 'PASSWORD1' }));
  });

  it('rejects password missing digit', () => {
    assert.ok(validateRegisterField('password', { ...VALID_VALUES, password: 'PasswordA' }));
  });

  it('accepts valid password meeting all requirements', () => {
    assert.equal(validateRegisterField('password', VALID_VALUES), '');
    assert.equal(
      validateRegisterField('password', { ...VALID_VALUES, password: `Aa1${'x'.repeat(252)}` }),
      ''
    );
  });
});

describe('validateRegisterField - confirmPassword', () => {
  it('rejects empty confirmPassword', () => {
    assert.ok(
      validateRegisterField('confirmPassword', { ...VALID_VALUES, confirmPassword: '' })
    );
  });

  it('rejects mismatched confirmPassword', () => {
    assert.ok(
      validateRegisterField('confirmPassword', {
        ...VALID_VALUES,
        password: 'Password1',
        confirmPassword: 'Password2',
      })
    );
  });

  it('accepts matching confirmPassword', () => {
    assert.equal(validateRegisterField('confirmPassword', VALID_VALUES), '');
  });
});

describe('validateRegisterForm', () => {
  it('returns errors for all 4 fields when form is completely empty', () => {
    const result = validateRegisterForm({
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    });

    assert.equal(result.isValid, false);
    assert.ok(result.errors.name);
    assert.ok(result.errors.email);
    assert.ok(result.errors.password);
    assert.ok(result.errors.confirmPassword);
  });

  it('returns errors only for invalid fields', () => {
    const result = validateRegisterForm({
      name: 'Nguyễn Văn A',
      email: 'invalid-email',
      password: 'Password1',
      confirmPassword: 'OtherPassword1',
    });

    assert.equal(result.isValid, false);
    assert.equal(result.errors.name, undefined);
    assert.ok(result.errors.email);
    assert.equal(result.errors.password, undefined);
    assert.ok(result.errors.confirmPassword);
  });

  it('returns isValid true and empty errors object when all fields are valid', () => {
    const result = validateRegisterForm(VALID_VALUES);
    assert.equal(result.isValid, true);
    assert.deepEqual(result.errors, {});
  });
});
