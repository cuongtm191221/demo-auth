import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

function createMockUserModel() {
  let nextId = 3;
  const users = [
    {
      id: 1,
      name: 'Admin User',
      email: 'admin@example.com',
      role: 'admin',
      created_at: '2026-12-14T00:00:00.000Z',
      updated_at: '2026-12-14T00:00:00.000Z',
    },
    {
      id: 2,
      name: 'Regular User',
      email: 'user@example.com',
      role: 'user',
      created_at: '2026-12-14T00:00:00.000Z',
      updated_at: '2026-12-14T00:00:00.000Z',
    },
  ];

  return {
    async findAll() {
      return [...users];
    },
    async findById(id) {
      return users.find((u) => u.id === id) || null;
    },
    async create({ name, email, role = 'user' }) {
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
        created_at: '2026-12-14T00:00:00.000Z',
        updated_at: '2026-12-14T00:00:00.000Z',
      };
      users.push(created);
      return created;
    },
    async update(id, { name, email, role }) {
      const idx = users.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      if (users.some((u) => u.email === email && u.id !== id)) {
        const err = new Error('Duplicate entry');
        err.code = 'ER_DUP_ENTRY';
        throw err;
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

before(async () => {
  const app = createApp({ userModel: createMockUserModel() });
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

test('GET /api/health returns 200 OK', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.deepEqual(body, { success: true, message: 'OK' });
});

test('GET /api/users returns user list without password field', async () => {
  const res = await fetch(`${baseUrl}/api/users`);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.success, true);
  assert.ok(Array.isArray(body.data));
  assert.ok(body.data.length >= 2);
  for (const user of body.data) {
    assert.equal('password' in user, false);
  }
});

test('GET /api/users/:id handles valid, missing, and invalid ids', async () => {
  const okRes = await fetch(`${baseUrl}/api/users/1`);
  const okBody = await okRes.json();
  assert.equal(okRes.status, 200);
  assert.equal(okBody.data.id, 1);

  const missingRes = await fetch(`${baseUrl}/api/users/999`);
  const missingBody = await missingRes.json();
  assert.equal(missingRes.status, 404);
  assert.deepEqual(missingBody, { success: false, message: 'User not found' });

  for (const badId of ['1abc', '0', '-3', '1.5']) {
    const badRes = await fetch(`${baseUrl}/api/users/${badId}`);
    const badBody = await badRes.json();
    assert.equal(badRes.status, 400, `expected 400 for id=${badId}`);
    assert.deepEqual(badBody, { success: false, message: 'Invalid user id' });
  }
});

test('POST /api/users creates user and validates input, duplicates, and malformed JSON', async () => {
  const res = await fetch(`${baseUrl}/api/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: '  Charlie  ',
      email: '  charlie@example.com  ',
      password: 'password123',
      role: 'user',
    }),
  });
  const body = await res.json();
  assert.equal(res.status, 201);
  assert.equal(body.success, true);
  assert.equal(body.data.name, 'Charlie');
  assert.equal(body.data.email, 'charlie@example.com');
  assert.equal('password' in body.data, false);

  const invalidPayloads = [
    { name: '   ', email: 'a@b.com', password: '123' },
    { name: 'Test', email: '   ', password: '123' },
    { name: 'Test', email: 'not-an-email', password: '123' },
    { name: 'Test', email: 'valid@example.com', password: '   ' },
    { name: 'Test', email: 'valid@example.com', password: '123', role: 'superadmin' },
  ];
  for (const payload of invalidPayloads) {
    const badRes = await fetch(`${baseUrl}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const badBody = await badRes.json();
    assert.equal(badRes.status, 400);
    assert.equal(badBody.success, false);
  }

  const dupRes = await fetch(`${baseUrl}/api/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Dup',
      email: 'admin@example.com',
      password: '123',
    }),
  });
  const dupBody = await dupRes.json();
  assert.equal(dupRes.status, 409);
  assert.deepEqual(dupBody, { success: false, message: 'Email already exists' });

  const malformedRes = await fetch(`${baseUrl}/api/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad',
  });
  const malformedBody = await malformedRes.json();
  assert.equal(malformedRes.status, 400);
  assert.deepEqual(malformedBody, { success: false, message: 'Invalid JSON payload' });
});

test('PUT /api/users/:id updates user and handles 400, 404, 409', async () => {
  const okRes = await fetch(`${baseUrl}/api/users/2`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Updated User', email: 'updated@example.com', role: 'admin' }),
  });
  const okBody = await okRes.json();
  assert.equal(okRes.status, 200);
  assert.equal(okBody.data.name, 'Updated User');
  assert.equal(okBody.data.role, 'admin');

  const missingRes = await fetch(`${baseUrl}/api/users/999`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Ghost', email: 'ghost@example.com' }),
  });
  assert.equal(missingRes.status, 404);

  const badRes = await fetch(`${baseUrl}/api/users/2`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: '   ', email: 'updated@example.com', role: 'invalid' }),
  });
  assert.equal(badRes.status, 400);

  const dupRes = await fetch(`${baseUrl}/api/users/2`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Conflict', email: 'admin@example.com' }),
  });
  assert.equal(dupRes.status, 409);
});

test('DELETE /api/users/:id deletes existing user and returns 404 for missing', async () => {
  const okRes = await fetch(`${baseUrl}/api/users/2`, { method: 'DELETE' });
  const okBody = await okRes.json();
  assert.equal(okRes.status, 200);
  assert.deepEqual(okBody, { success: true, message: 'User deleted successfully' });

  const missingRes = await fetch(`${baseUrl}/api/users/999`, { method: 'DELETE' });
  const missingBody = await missingRes.json();
  assert.equal(missingRes.status, 404);
  assert.deepEqual(missingBody, { success: false, message: 'User not found' });
});

test('Unknown route returns 404 JSON', async () => {
  const res = await fetch(`${baseUrl}/api/non-existent`);
  const body = await res.json();
  assert.equal(res.status, 404);
  assert.deepEqual(body, { success: false, message: 'Route not found' });
});

test('POST and PUT /api/users reject fields exceeding MySQL VARCHAR limits with 400', async () => {
  const oversizedPayloads = [
    { name: 'a'.repeat(101), email: 'ok@example.com', password: '123' },
    { name: 'Valid Name', email: `${'a'.repeat(140)}@example.com`, password: '123' },
    { name: 'Valid Name', email: 'ok2@example.com', password: 'p'.repeat(256) },
  ];

  for (const payload of oversizedPayloads) {
    const postRes = await fetch(`${baseUrl}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const postBody = await postRes.json();
    assert.equal(postRes.status, 400);
    assert.equal(postBody.success, false);

    const putRes = await fetch(`${baseUrl}/api/users/1`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const putBody = await putRes.json();
    assert.equal(putRes.status, 400);
    assert.equal(putBody.success, false);
  }
});

test('errorHandler maps MySQL ER_DATA_TOO_LONG to 400 Bad Request', async () => {
  const tooLongModel = {
    ...createMockUserModel(),
    async create() {
      const err = new Error('Data too long for column');
      err.code = 'ER_DATA_TOO_LONG';
      throw err;
    },
  };
  const errApp = createApp({ userModel: tooLongModel });
  const errServer = await new Promise((resolve) => {
    const s = errApp.listen(0, () => resolve(s));
  });
  try {
    const { port } = errServer.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Ok', email: 'ok@example.com', password: '123' }),
    });
    const body = await res.json();
    assert.equal(res.status, 400);
    assert.equal(body.success, false);
  } finally {
    await new Promise((resolve) => errServer.close(resolve));
  }
});
