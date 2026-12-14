import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../config/db.js';

export const SEED_USERS = [
  { name: 'Admin User', email: 'admin@example.com', password: '123456', role: 'admin' },
  { name: 'Nguyen Van An', email: 'an.nguyen@example.com', password: '123456', role: 'user' },
  { name: 'Tran Thi Binh', email: 'binh.tran@example.com', password: '123456', role: 'user' },
  { name: 'Le Minh Chau', email: 'chau.le@example.com', password: '123456', role: 'user' },
  { name: 'Pham Quoc Dung', email: 'dung.pham@example.com', password: '123456', role: 'user' },
];

export async function seedUsers(dbPool = pool) {
  const values = SEED_USERS.map((user) => [user.name, user.email, user.password, user.role]);
  const [result] = await dbPool.query(
    'INSERT IGNORE INTO users (name, email, password, role) VALUES ?',
    [values]
  );
  return result.affectedRows;
}

const isDirectRun =
  process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isDirectRun) {
  seedUsers()
    .then((inserted) => {
      console.log(`Seeded users successfully (${inserted} new rows inserted).`);
    })
    .catch((err) => {
      console.error('Failed to seed users:', err.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await pool.end();
    });
}
