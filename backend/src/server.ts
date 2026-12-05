import { createServer } from 'node:http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { initRealtime } from './lib/realtime';
import { errorHandler, notFound } from './middlewares/error-handler';
import authRoutes from './modules/auth/auth.routes';
import usersRoutes from './modules/users/users.routes';
import catalogRoutes from './modules/catalog/catalog.routes';
import customerRoutes from './modules/customer/customer.routes';
import liveRoutes from './modules/live/live.routes';
import ordersRoutes from './modules/orders/orders.routes';
import reviewsRoutes from './modules/reviews/reviews.routes';
import restaurantRoutes from './modules/restaurant/restaurant.routes';
import restaurantToolsRoutes from './modules/restaurant-tools/restaurant-tools.routes';
import driverRoutes from './modules/driver/driver.routes';
import walletRoutes from './modules/wallet/wallet.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import applicationsRoutes from './modules/applications/applications.routes';
import supportRoutes from './modules/support/support.routes';
import adminRoutes from './modules/admin/admin.routes';

const app = express();

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// Slow down brute-force attempts on login/register
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, try again later', code: 'RATE_LIMITED' },
});

app.get('/api/v1/health', (_req, res) => {
  res.json({
    success: true,
    data: { app: 'Waslet API', status: 'running' },
    message: 'OK',
  });
});

app.use('/api/v1/auth', authLimiter, authRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1', catalogRoutes);
app.use('/api/v1', customerRoutes);
app.use('/api/v1', liveRoutes); // must come before ordersRoutes
app.use('/api/v1', ordersRoutes);
app.use('/api/v1', reviewsRoutes);
app.use('/api/v1/restaurant', restaurantRoutes);
app.use('/api/v1/restaurant', restaurantToolsRoutes);
app.use('/api/v1/driver', driverRoutes);
app.use('/api/v1/wallet', walletRoutes);
app.use('/api/v1/notifications', notificationsRoutes);
app.use('/api/v1', applicationsRoutes);
app.use('/api/v1', supportRoutes);
app.use('/api/v1/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

const server = createServer(app);
initRealtime(server);

server.listen(env.PORT, '0.0.0.0', () => {
  console.log(`Waslet API running on http://localhost:${env.PORT}`);
});