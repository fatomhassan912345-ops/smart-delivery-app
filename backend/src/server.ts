import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import authRoutes from './modules/auth/auth.routes';
import usersRoutes from './modules/users/users.routes';
import catalogRoutes from './modules/catalog/catalog.routes';
import customerRoutes from './modules/customer/customer.routes';
import ordersRoutes from './modules/orders/orders.routes';
import restaurantRoutes from './modules/restaurant/restaurant.routes';
import driverRoutes from './modules/driver/driver.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import applicationsRoutes from './modules/applications/applications.routes';
import adminRoutes from './modules/admin/admin.routes';
import reviewsRoutes from './modules/reviews/reviews.routes';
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
app.use('/api/v1', catalogRoutes);
app.use('/api/v1', customerRoutes);
app.use('/api/v1', ordersRoutes);
app.use('/api/v1/restaurant', restaurantRoutes);
app.use('/api/v1/driver', driverRoutes);
app.use('/api/v1/notifications', notificationsRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1', applicationsRoutes);
app.use('/api/v1', reviewsRoutes);
app.use(notFound);
app.use(errorHandler);

app.listen(env.PORT, () => {
    console.log(`Waslet API running on http://localhost:${env.PORT}`);
});