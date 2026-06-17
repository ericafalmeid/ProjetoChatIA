import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, '../../../.env'),
});

import authRoutes from './routes/auth.routes.js';

const app = express();
const PORT = process.env.AUTH_PORT || 3002;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'auth-service' });
});

app.use('/', authRoutes);

app.listen(PORT, () => {
  console.log(`Auth Service rodando em http://localhost:${PORT}`);
});
