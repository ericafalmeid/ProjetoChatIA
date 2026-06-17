import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, '../../../.env'),
});

import projectRoutes from './routes/project.routes.js';
import adminRoutes from './routes/admin.routes.js';

const app = express();
const PORT = process.env.PROJECTS_PORT || 3003;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'projects-service' });
});

app.use('/projects', projectRoutes);
app.use('/admin', adminRoutes);

app.listen(PORT, () => {
  console.log(`Projects Service rodando em http://localhost:${PORT}`);
});
