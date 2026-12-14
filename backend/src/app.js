import express from 'express';
import cors from 'cors';
import { UserModel } from './models/user.model.js';
import { createUserRouter } from './routes/user.routes.js';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler.js';

export function createApp({ userModel = UserModel } = {}) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ success: true, message: 'OK' });
  });

  app.use('/api/users', createUserRouter(userModel));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
