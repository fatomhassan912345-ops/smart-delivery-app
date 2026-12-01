import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import authRoutes from './modules/auth/auth.routes';
import usersRoutes from './modules/users/users.routes';
import { errorHandler, notFound } from './middlewares/error-handler';

const app = express();

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

app.get('/api/v1/health', (_req, res) => {
    res.json({
    success: true,
    data: { app: 'Waslet API', status: 'running' },
    message: 'OK',
    });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', usersRoutes);
app.use(notFound);
app.use(errorHandler);

app.listen(env.PORT, () => {
    console.log(`Waslet API running on http://localhost:${env.PORT}`);
});