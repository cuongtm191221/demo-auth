import { Router } from 'express';
import { UserModel } from '../models/user.model.js';
import { createUserController } from '../controllers/user.controller.js';

export function createUserRouter(userModel = UserModel) {
  const router = Router();
  const controller = createUserController(userModel);

  router.get('/', controller.getAllUsers);
  router.post('/register', controller.registerUser);
  router.get('/:id', controller.getUserById);
  router.post('/', controller.createUser);
  router.put('/:id', controller.updateUser);
  router.delete('/:id', controller.deleteUser);

  return router;
}

export default createUserRouter;
