import { pool } from '../config/db.js';

const PUBLIC_COLUMNS = 'id, name, email, role, created_at, updated_at';

export function createUserModel(dbPool = pool) {
  return {
    async findAll() {
      const [rows] = await dbPool.query(
        `SELECT ${PUBLIC_COLUMNS} FROM users ORDER BY id DESC`
      );
      return rows;
    },

    async findById(id) {
      const [rows] = await dbPool.query(
        `SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = ?`,
        [id]
      );
      return rows[0] ?? null;
    },

    async findByEmail(email) {
      const [rows] = await dbPool.query(
        `SELECT ${PUBLIC_COLUMNS} FROM users WHERE email = ?`,
        [email]
      );
      return rows[0] ?? null;
    },

    async create({ name, email, password, role = 'user' }) {
      const [result] = await dbPool.query(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        [name, email, password, role]
      );
      return this.findById(result.insertId);
    },

    async update(id, { name, email, password, role }) {
      const fields = ['name = ?', 'email = ?'];
      const params = [name, email];

      if (typeof password === 'string' && password.length > 0) {
        fields.push('password = ?');
        params.push(password);
      }

      if (role !== undefined) {
        fields.push('role = ?');
        params.push(role);
      }

      params.push(id);

      const [result] = await dbPool.query(
        `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
        params
      );

      if (result.affectedRows === 0) {
        return null;
      }

      return this.findById(id);
    },

    async remove(id) {
      const [result] = await dbPool.query('DELETE FROM users WHERE id = ?', [id]);
      return result.affectedRows > 0;
    },
  };
}

export const UserModel = createUserModel(pool);
export default UserModel;
