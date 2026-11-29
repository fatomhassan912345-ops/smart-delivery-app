import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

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

app.listen(PORT, () => {
    console.log(`Waslet API running on http://localhost:${PORT}`);
});