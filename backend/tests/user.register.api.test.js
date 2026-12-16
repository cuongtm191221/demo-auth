import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';

function createRegisterMockUserModel() {
  let nextId = 2;
  const storedPasswords = new Map();
  const users = [
    {
      id: 1,
      name: 'Existing User',
      email: 'existing@example.com',
      role: 'user',
      created_at: '2026-12-16T00:00:00.000Z',
      updated_at: '2026-12-16T00:00:00.000Z',
    },
  ];

  return {
    storedPasswords,
    async findAll() {
      return [...users];
    },
    async findById(id) {
      return users.find((u) => u.id === id) || null;
    },
    async findByEmail(email) {
      return users.find((u) => u.email === email) || null;
    },
    async create({ name, email, password, role = 'user' }) {
      if (users.some((u) => u.email === email)) {
        const err = new Error('Duplicate entry');
        err.code = 'ER_DUP_ENTRY';
        throw err;
      }
      const created = {
        id: nextId++,
        name,
        email,
        role,
        created_at: '2026-12-16T00:00:00.000Z',
        updated_at: '2026-12-16T00:00:00.000Z',
      };
      storedPasswords.set(email, password);
      users.push(created);
      return created;
    },
    async update(id, { name, email, password, role }) {
      const idx = users.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      if (password) {
        storedPasswords.set(email, password);
      }
      users[idx] = {
        ...users[idx],
        name,
        email,
        role: role ?? users[idx].role,
      };
      return users[idx];
    },
    async remove(id) {
      const idx = users.findIndex((u) => u.id === id);
      if (idx === -1) return false;
      users.splice(idx, 1);
      return true;
    },
  };
}

let server;
let baseUrl;
let mockModel;

before(async () => {
  mockModel = createRegisterMockUserModel();
  const app = createApp({ userModel: mockModel });
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('POST /api/users/register hashes password, forces role=user, saves user, and returns 201', async () => {
  const res = await fetch(`${baseUrl}/api/users/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: '  Nguyễn Văn Mới  ',
      email: '  NewUser@Example.com  ',
      password: 'Password1',
      confirmPassword: 'Password1',
      role: 'admin',
    }),
  });
  const body = await res.json();

  assert.equal(res.status, 201);
  assert.equal(body.success, true);
  assert.ok(body.message);
  assert.equal(body.data.name, 'Nguyễn Văn Mới');
  assert.equal(body.data.email, 'newuser@example.com');
  assert.equal(body.data.role, 'user');
  assert.equal('password' in body.data, false);

  const savedHash = mockModel.storedPasswords.get('newuser@example.com');
  assert.ok(savedHash);
  assert.notEqual(savedHash, 'Password1');
  assert.equal(await bcrypt.compare('Password1', savedHash), true);
});

test('POST /api/users/register returns 400 with field errors when payload is invalid', async () => {
  const res = await fetch(`${baseUrl}/api/users/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'A',
      email: 'bad-email',
      password: 'weak',
      confirmPassword: 'other',
    }),
  });
  const body = await res.json();

  assert.equal(res.status, 400);
  assert.equal(body.success, false);
  assert.ok(body.message);
  assert.ok(body.errors.name);
  assert.ok(body.errors.email);
  assert.ok(body.errors.password);
  assert.ok(body.errors.confirmPassword);
});

test('POST /api/users/register returns 409 when email already exists', async () => {
  const res = await fetch(`${baseUrl}/api/users/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Trùng Email',
      email: 'EXISTING@example.com',
      password: 'Password1',
      confirmPassword: 'Password1',
    }),
  });
  const body = await res.json();

  assert.equal(res.status, 409);
  assert.equal(body.success, false);
  assert.ok(body.message);
});

test('POST /api/users/register returns 500 JSON when database fails', async () => {
  const failingModel = {
    ...createRegisterMockUserModel(),
    async findByEmail() {
      return null;
    },
    async create() {
      throw new Error('DB connection lost');
    },
  };
  const errApp = createApp({ userModel: failingModel });
  const errServer = await new Promise((resolve) => {
    const s = errApp.listen(0, () => resolve(s));
  });

  try {
    const { port } = errServer.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test DB Error',
        email: 'dberror@example.com',
        password: 'Password1',
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 500);
    assert.equal(body.success, false);
    assert.ok(body.message);
  } finally {
    await new Promise((resolve) => errServer.close(resolve));
  }
});

test('POST /api/users and PUT /api/users/:id hash passwords with bcryptjs', async () => {
  const createRes = await fetch(`${baseUrl}/api/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'CRUD User',
      email: 'crud@example.com',
      password: 'plainPassword123',
    }),
  });
  const createBody = await createRes.json();
  assert.equal(createRes.status, 201);

  const createdHash = mockModel.storedPasswords.get('crud@example.com');
  assert.notEqual(createdHash, 'plainPassword123');
  assert.equal(await bcrypt.compare('plainPassword123', createdHash), true);

  const updateRes = await fetch(`${baseUrl}/api/users/${createBody.data.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'CRUD User Updated',
      email: 'crud@example.com',
      password: 'newPlainPassword456',
    }),
  });
  assert.equal(updateRes.status, 200);

  const updatedHash = mockModel.storedPasswords.get('crud@example.com');
  assert.notEqual(updatedHash, 'newPlainPassword456');
  assert.equal(await bcrypt.compare('newPlainPassword456', updatedHash), true);
});
