import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { registerUser } from '../src/services/authApi.js';

const SAMPLE_PAYLOAD = {
  name: 'Nguyễn Văn A',
  email: 'nguyenvana@example.com',
  password: 'Password1',
  confirmPassword: 'Password1',
};

describe('authApi - registerUser', () => {
  it('sends POST /api/users/register and returns success result on 201', async () => {
    const requests = [];
    const fakeFetch = async (url, options) => {
      requests.push({ url, options });
      return {
        ok: true,
        status: 201,
        async json() {
          return {
            success: true,
            message: 'Đăng ký tài khoản thành công',
            data: { id: 1, name: 'Nguyễn Văn A', email: 'nguyenvana@example.com', role: 'user' },
          };
        },
      };
    };

    const result = await registerUser(SAMPLE_PAYLOAD, {
      fetchImpl: fakeFetch,
      apiBaseUrl: 'http://localhost:5000',
    });

    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, 'http://localhost:5000/api/users/register');
    assert.equal(requests[0].options.method, 'POST');
    assert.deepEqual(JSON.parse(requests[0].options.body), SAMPLE_PAYLOAD);

    assert.equal(result.ok, true);
    assert.equal(result.status, 201);
    assert.equal(result.message, 'Đăng ký tài khoản thành công');
    assert.equal(result.data.email, 'nguyenvana@example.com');
  });

  it('returns error message and field errors when server responds 400 or 409', async () => {
    const fakeFetch = async () => ({
      ok: false,
      status: 409,
      async json() {
        return {
          success: false,
          message: 'Email đã được sử dụng',
          errors: { email: 'Email đã được sử dụng' },
        };
      },
    });

    const result = await registerUser(SAMPLE_PAYLOAD, {
      fetchImpl: fakeFetch,
      apiBaseUrl: '',
    });

    assert.equal(result.ok, false);
    assert.equal(result.status, 409);
    assert.equal(result.message, 'Email đã được sử dụng');
    assert.deepEqual(result.errors, { email: 'Email đã được sử dụng' });
  });

  it('returns fallback error message when server responds non-JSON 500', async () => {
    const fakeFetch = async () => ({
      ok: false,
      status: 500,
      async json() {
        throw new SyntaxError('Unexpected token');
      },
    });

    const result = await registerUser(SAMPLE_PAYLOAD, {
      fetchImpl: fakeFetch,
      apiBaseUrl: '',
    });

    assert.equal(result.ok, false);
    assert.equal(result.status, 500);
    assert.ok(result.message);
  });

  it('returns network error message when fetch throws', async () => {
    const fakeFetch = async () => {
      throw new TypeError('Failed to fetch');
    };

    const result = await registerUser(SAMPLE_PAYLOAD, {
      fetchImpl: fakeFetch,
      apiBaseUrl: '',
    });

    assert.equal(result.ok, false);
    assert.equal(result.status, 0);
    assert.match(result.message, /kết nối/i);
  });
});
