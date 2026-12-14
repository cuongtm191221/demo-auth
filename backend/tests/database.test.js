import test from 'node:test';
import assert from 'node:assert/strict';
import { getDbConfig } from '../src/config/db.js';
import { validateDbName, CREATE_USERS_TABLE_SQL } from '../src/database/init.js';
import { SEED_USERS, seedUsers } from '../src/database/seed.js';

test('getDbConfig returns defaults and parses DB_PORT as number', () => {
  const cfg = getDbConfig({});
  assert.deepEqual(cfg, {
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: '',
    database: 'demo_auth',
  });
  const custom = getDbConfig({
    DB_HOST: '127.0.0.1',
    DB_PORT: '3307',
    DB_USER: 'dev',
    DB_PASSWORD: 'secret',
    DB_NAME: 'auth_db',
  });
  assert.equal(custom.port, 3307);
  assert.equal(custom.database, 'auth_db');
});

test('validateDbName accepts safe identifiers and rejects injection attempts', () => {
  assert.equal(validateDbName('demo_auth_1'), 'demo_auth_1');
  assert.throws(() => validateDbName('demo; DROP TABLE users;'), /Invalid DB_NAME/);
  assert.throws(() => validateDbName(''), /Invalid DB_NAME/);
});

test('CREATE_USERS_TABLE_SQL defines required users columns', () => {
  for (const col of ['id', 'name', 'email', 'password', 'role', 'created_at', 'updated_at']) {
    assert.match(CREATE_USERS_TABLE_SQL, new RegExp(`\\b${col}\\b`));
  }
  assert.match(CREATE_USERS_TABLE_SQL, /ENUM\('admin',\s*'user'\)/i);
  assert.match(CREATE_USERS_TABLE_SQL, /UNIQUE/i);
});

test('SEED_USERS has 5 users (1 admin, 4 user) and seedUsers uses INSERT IGNORE', async () => {
  assert.equal(SEED_USERS.length, 5);
  assert.equal(SEED_USERS.filter((u) => u.role === 'admin').length, 1);
  assert.equal(SEED_USERS.filter((u) => u.role === 'user').length, 4);

  const calls = [];
  const fakePool = {
    async query(sql, params) {
      calls.push({ sql, params });
      return [{ affectedRows: 5 }];
    },
  };
  const inserted = await seedUsers(fakePool);
  assert.equal(inserted, 5);
  assert.equal(calls.length, 1);
  assert.match(calls[0].sql, /INSERT IGNORE INTO users/i);
  assert.equal(calls[0].params[0].length, 5);
});
