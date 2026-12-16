import test from 'node:test';
import assert from 'node:assert/strict';
import { createUserModel } from '../src/models/user.model.js';

test('UserModel.findAll selects public columns without password ordered by id DESC', async () => {
  const calls = [];
  const fakePool = {
    async query(sql, params) {
      calls.push({ sql, params });
      return [[{ id: 2, name: 'Bob', email: 'bob@example.com', role: 'user' }]];
    },
  };

  const model = createUserModel(fakePool);
  const rows = await model.findAll();

  assert.equal(rows.length, 1);
  assert.equal(calls.length, 1);
  assert.doesNotMatch(calls[0].sql, /\bpassword\b/i);
  assert.match(calls[0].sql, /SELECT\s+id,\s*name,\s*email,\s*role,\s*created_at,\s*updated_at\s+FROM\s+users\s+ORDER\s+BY\s+id\s+DESC/i);
});

test('UserModel.findById queries by id without password and returns row or null', async () => {
  const calls = [];
  const fakePool = {
    async query(sql, params) {
      calls.push({ sql, params });
      if (params[0] === 1) {
        return [[{ id: 1, name: 'Alice', email: 'alice@example.com', role: 'admin' }]];
      }
      return [[]];
    },
  };

  const model = createUserModel(fakePool);
  const found = await model.findById(1);
  const missing = await model.findById(999);

  assert.equal(found.id, 1);
  assert.equal(missing, null);
  assert.doesNotMatch(calls[0].sql, /\bpassword\b/i);
  assert.deepEqual(calls[0].params, [1]);
});

test('UserModel.findByEmail queries by email without password and returns row or null', async () => {
  const calls = [];
  const fakePool = {
    async query(sql, params) {
      calls.push({ sql, params });
      if (params[0] === 'alice@example.com') {
        return [[{ id: 1, name: 'Alice', email: 'alice@example.com', role: 'user' }]];
      }
      return [[]];
    },
  };

  const model = createUserModel(fakePool);
  const found = await model.findByEmail('alice@example.com');
  const missing = await model.findByEmail('nobody@example.com');

  assert.equal(found.email, 'alice@example.com');
  assert.equal(missing, null);
  assert.doesNotMatch(calls[0].sql, /\bpassword\b/i);
  assert.deepEqual(calls[0].params, ['alice@example.com']);
});

test('UserModel.create inserts user with default role and returns created public user', async () => {
  const calls = [];
  const fakePool = {
    async query(sql, params) {
      calls.push({ sql, params });
      if (/^INSERT/i.test(sql.trim())) {
        return [{ insertId: 10 }];
      }
      return [[{ id: 10, name: 'New User', email: 'new@example.com', role: 'user' }]];
    },
  };

  const model = createUserModel(fakePool);
  const user = await model.create({
    name: 'New User',
    email: 'new@example.com',
    password: 'secret',
  });

  assert.equal(user.id, 10);
  assert.equal(user.role, 'user');
  assert.deepEqual(calls[0].params, ['New User', 'new@example.com', 'secret', 'user']);
  assert.deepEqual(calls[1].params, [10]);
});

test('UserModel.update omits password when absent, includes password/role when supplied, and returns null when missing', async () => {
  const calls = [];
  const fakePool = {
    async query(sql, params) {
      calls.push({ sql, params });
      if (/^UPDATE/i.test(sql.trim())) {
        const id = params[params.length - 1];
        return [{ affectedRows: id === 999 ? 0 : 1 }];
      }
      return [[{ id: params[0], name: 'Updated', email: 'u@example.com', role: 'admin' }]];
    },
  };

  const model = createUserModel(fakePool);

  const updatedNoPass = await model.update(1, { name: 'Updated', email: 'u@example.com' });
  assert.equal(updatedNoPass.id, 1);
  assert.doesNotMatch(calls[0].sql, /\bpassword\s*=/i);

  const updatedWithPass = await model.update(2, {
    name: 'Updated 2',
    email: 'u2@example.com',
    password: 'new',
    role: 'admin',
  });
  assert.equal(updatedWithPass.id, 2);
  assert.match(calls[2].sql, /\bpassword\s*=\s*\?/i);
  assert.match(calls[2].sql, /\brole\s*=\s*\?/i);

  const notFound = await model.update(999, { name: 'Ghost', email: 'ghost@example.com' });
  assert.equal(notFound, null);
});

test('UserModel.remove returns true when affectedRows > 0 and false when 0', async () => {
  const fakePool = {
    async query(_sql, params) {
      return [{ affectedRows: params[0] === 1 ? 1 : 0 }];
    },
  };

  const model = createUserModel(fakePool);
  assert.equal(await model.remove(1), true);
  assert.equal(await model.remove(999), false);
});
