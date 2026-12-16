import express from 'express';
import cors from 'cors';
import { UserModel } from './models/user.model.js';
import { createUserRouter } from './routes/user.routes.js';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler.js';

function parseCorsOrigins(rawOrigins) {
  if (Array.isArray(rawOrigins)) {
    return rawOrigins.map((origin) => origin.trim()).filter(Boolean);
  }
  if (typeof rawOrigins === 'string') {
    return rawOrigins
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
  }
  return [];
}

function createCorsOptions(corsOrigins) {
  const allowlist = parseCorsOrigins(corsOrigins ?? process.env.CORS_ORIGIN);

  return {
    origin:
      allowlist.length > 0
        ? (origin, callback) => {
            if (!origin || allowlist.includes(origin)) {
              return callback(null, true);
            }
            return callback(null, false);
          }
        : true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
    optionsSuccessStatus: 204,
  };
}

export function createApp({ userModel = UserModel, corsOrigins } = {}) {
  const app = express();
  const corsOptions = createCorsOptions(corsOrigins);

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));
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
