import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { loginSchema, refreshSchema, registerSchema } from './auth.schemas';
import * as controller from './auth.controller';

const router = Router();

router.post('/register', validate(registerSchema), controller.register);
router.post('/login', validate(loginSchema), controller.login);
router.post('/refresh', validate(refreshSchema), controller.refresh);

export default router;