import { UserModel } from '../models/user.model.js';
import { hashPassword } from '../utils/password.js';
import { validateRegisterPayload } from '../utils/userValidation.js';

const ALLOWED_ROLES = new Set(['admin', 'user']);
const POSITIVE_INT_REGEX = /^[1-9]\d*$/;
const MAX_LENGTHS = {
  name: 100,
  email: 150,
  password: 255,
};

function parseUserId(rawId) {
  if (typeof rawId !== 'string' || !POSITIVE_INT_REGEX.test(rawId)) {
    return null;
  }
  return Number(rawId);
}

function validateUserPayload(body, { requirePassword }) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  const hasPassword = body?.password !== undefined && body?.password !== null;
  const password = typeof body?.password === 'string' ? body.password.trim() : '';
  const role = body?.role;

  if (!name) {
    return { error: 'Name is required' };
  }

  if (name.length > MAX_LENGTHS.name) {
    return { error: `Name must be at most ${MAX_LENGTHS.name} characters` };
  }

  if (!email || !email.includes('@')) {
    return { error: 'Valid email is required' };
  }

  if (email.length > MAX_LENGTHS.email) {
    return { error: `Email must be at most ${MAX_LENGTHS.email} characters` };
  }

  if (requirePassword && !password) {
    return { error: 'Password is required' };
  }

  if (!requirePassword && hasPassword && typeof body.password !== 'string') {
    return { error: 'Password must be a string' };
  }

  if (!requirePassword && typeof body?.password === 'string' && body.password.length > 0 && !password) {
    return { error: 'Password cannot be whitespace only' };
  }

  if (password.length > MAX_LENGTHS.password) {
    return { error: `Password must be at most ${MAX_LENGTHS.password} characters` };
  }

  if (role !== undefined && !ALLOWED_ROLES.has(role)) {
    return { error: 'Role must be either "admin" or "user"' };
  }

  return {
    data: {
      name,
      email,
      ...(password ? { password } : {}),
      ...(role !== undefined ? { role } : {}),
    },
  };
}

export function createUserController(userModel = UserModel) {
  return {
    async getAllUsers(_req, res, next) {
      try {
        const users = await userModel.findAll();
        return res.status(200).json({ success: true, data: users });
      } catch (err) {
        return next(err);
      }
    },

    async getUserById(req, res, next) {
      try {
        const id = parseUserId(req.params.id);
        if (id === null) {
          return res.status(400).json({ success: false, message: 'Invalid user id' });
        }

        const user = await userModel.findById(id);
        if (!user) {
          return res.status(404).json({ success: false, message: 'User not found' });
        }

        return res.status(200).json({ success: true, data: user });
      } catch (err) {
        return next(err);
      }
    },

    async registerUser(req, res, next) {
      try {
        const { data, error, errors } = validateRegisterPayload(req.body);
        if (error) {
          return res.status(400).json({
            success: false,
            message: error,
            errors,
          });
        }

        if (typeof userModel.findByEmail === 'function') {
          const existingUser = await userModel.findByEmail(data.email);
          if (existingUser) {
            return res.status(409).json({
              success: false,
              message: 'Email đã được sử dụng',
              errors: { email: 'Email đã được sử dụng' },
            });
          }
        }

        const hashedPassword = await hashPassword(data.password);
        const createdUser = await userModel.create({
          name: data.name,
          email: data.email,
          password: hashedPassword,
          role: 'user',
        });

        return res.status(201).json({
          success: true,
          message: 'Đăng ký tài khoản thành công',
          data: createdUser,
        });
      } catch (err) {
        return next(err);
      }
    },

    async createUser(req, res, next) {
      try {
        const { data, error } = validateUserPayload(req.body, { requirePassword: true });
        if (error) {
          return res.status(400).json({ success: false, message: error });
        }

        const hashedPassword = await hashPassword(data.password);
        const createdUser = await userModel.create({
          ...data,
          password: hashedPassword,
        });
        return res.status(201).json({ success: true, data: createdUser });
      } catch (err) {
        return next(err);
      }
    },

    async updateUser(req, res, next) {
      try {
        const id = parseUserId(req.params.id);
        if (id === null) {
          return res.status(400).json({ success: false, message: 'Invalid user id' });
        }

        const { data, error } = validateUserPayload(req.body, { requirePassword: false });
        if (error) {
          return res.status(400).json({ success: false, message: error });
        }

        const payload = data.password
          ? { ...data, password: await hashPassword(data.password) }
          : data;

        const updatedUser = await userModel.update(id, payload);
        if (!updatedUser) {
          return res.status(404).json({ success: false, message: 'User not found' });
        }

        return res.status(200).json({ success: true, data: updatedUser });
      } catch (err) {
        return next(err);
      }
    },

    async deleteUser(req, res, next) {
      try {
        const id = parseUserId(req.params.id);
        if (id === null) {
          return res.status(400).json({ success: false, message: 'Invalid user id' });
        }

        const deleted = await userModel.remove(id);
        if (!deleted) {
          return res.status(404).json({ success: false, message: 'User not found' });
        }

        return res.status(200).json({ success: true, message: 'User deleted successfully' });
      } catch (err) {
        return next(err);
      }
    },
  };
}
