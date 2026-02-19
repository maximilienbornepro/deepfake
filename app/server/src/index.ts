import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { Pool } from 'pg';

import { config } from './config/index.js';
import { JobModel } from './models/Job.js';
import { ProfileModel } from './models/Profile.js';
import { setupSocketHandlers } from './socket/handlers.js';
import { createJobRoutes } from './routes/jobs.js';
import { createProfileRoutes } from './routes/profiles.js';
import { JobQueue } from './queue/jobQueue.js';
import { runpodApiService } from './services/runpodApiService.js';

// Ensure directories exist
const ensureDir = (dir: string) => {
  const fullPath = path.resolve(dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
  }
};

ensureDir(config.paths.uploads);
ensureDir(config.paths.videos);

// Database connection
const pool = new Pool({
  connectionString: config.databaseUrl,
});

// Models
const jobModel = new JobModel(pool);
const profileModel = new ProfileModel(pool);

// Express app
const app = express();
const httpServer = createServer(app);

// Socket.io
const io = new Server(httpServer, {
  cors: {
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST'],
  },
});

// Job queue
const jobQueue = new JobQueue(jobModel, profileModel, io);

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
}));
app.use(express.json());

// Static files for videos
app.use('/api/videos', express.static(path.resolve(config.paths.videos)));

// Routes
app.use('/api/jobs', createJobRoutes(jobModel, profileModel, jobQueue));
app.use('/api/profiles', createProfileRoutes(profileModel));

// Health check
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    const podApiHealthy = await runpodApiService.checkHealth();
    res.json({
      status: 'ok',
      database: 'connected',
      podApi: podApiHealthy ? 'connected' : 'disconnected',
      queueSize: jobQueue.getQueueSize(),
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Database connection failed' });
  }
});

// Socket.io handlers
setupSocketHandlers(io, jobModel);

// Start server
httpServer.listen(config.port, () => {
  console.log(`[Server] Running on http://localhost:${config.port}`);
  console.log(`[Server] Uploads directory: ${path.resolve(config.paths.uploads)}`);
  console.log(`[Server] Videos directory: ${path.resolve(config.paths.videos)}`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n[Server] Shutting down...');
  await pool.end();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n[Server] Shutting down...');
  await pool.end();
  process.exit(0);
});
