import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/videogen',

  runpod: {
    apiUrl: process.env.RUNPOD_API_URL || 'https://tuhn95busssjem-8889.proxy.runpod.net',
    // Legacy SSH config (kept for reference)
    host: process.env.RUNPOD_HOST || 'tuhn95busssjem-64411ea3@ssh.runpod.io',
    sshKeyPath: process.env.SSH_KEY_PATH?.replace('~', process.env.HOME || '') ||
      path.join(process.env.HOME || '', '.ssh', 'id_ed25519'),
  },

  paths: {
    uploads: process.env.UPLOADS_DIR || './uploads',
    videos: process.env.VIDEOS_DIR || './videos',
    podInputs: '/workspace/inputs',
    podOutputs: '/workspace/outputs',
    podWanOutputs: '/workspace/outputs/wan',
  },

  wan: {
    modelPath: '/workspace/Wan2.1/models/Wan2.1-T2V-1.3B',
    scriptPath: '/workspace/Wan2.1/generate.py',
  },

  facefusion: {
    scriptPath: '/workspace/facefusion/facefusion.py',
    model: 'inswapper_128',
  },
};
