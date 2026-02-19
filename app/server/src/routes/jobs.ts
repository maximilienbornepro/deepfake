import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

import { JobModel } from '../models/Job.js';
import { ProfileModel } from '../models/Profile.js';
import { JobQueue } from '../queue/jobQueue.js';
import { config } from '../config/index.js';

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, config.paths.uploads);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `upload_${uuidv4()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, and WebP are allowed.'));
    }
  },
});

export function createJobRoutes(
  jobModel: JobModel,
  profileModel: ProfileModel,
  jobQueue: JobQueue
): Router {
  const router = Router();

  // Create a new job
  router.post('/', upload.single('image'), async (req: Request, res: Response) => {
    try {
      const { prompt, profile_id, video_size, mode } = req.body;

      if (!prompt) {
        res.status(400).json({ error: 'Prompt is required' });
        return;
      }

      // Validate mode
      const validModes = ['t2v_faceswap', 'i2v'];
      const jobMode = validModes.includes(mode) ? mode : 't2v_faceswap';

      // Validate profile if provided
      if (profile_id) {
        const profile = await profileModel.findById(profile_id);
        if (!profile) {
          res.status(400).json({ error: 'Profile not found' });
          return;
        }
      }

      // Either profile_id or uploaded image is required
      if (!profile_id && !req.file) {
        res.status(400).json({ error: 'Either profile_id or image file is required' });
        return;
      }

      const job = await jobModel.create({
        prompt,
        profile_id: profile_id || undefined,
        source_image_path: req.file?.path,
        video_size: video_size || '480*832',
        mode: jobMode,
      });

      // Add to queue
      jobQueue.addJob(job);

      res.status(201).json(job);
    } catch (error) {
      console.error('[Jobs] Error creating job:', error);
      res.status(500).json({ error: 'Failed to create job' });
    }
  });

  // List all jobs
  router.get('/', async (req: Request, res: Response) => {
    try {
      const limit = parseInt(req.query.limit as string, 10) || 50;
      const jobs = await jobModel.findAll(limit);
      res.json(jobs);
    } catch (error) {
      console.error('[Jobs] Error listing jobs:', error);
      res.status(500).json({ error: 'Failed to list jobs' });
    }
  });

  // Get job by ID
  router.get('/:id', async (req: Request, res: Response) => {
    try {
      const job = await jobModel.findById(req.params.id);
      if (!job) {
        res.status(404).json({ error: 'Job not found' });
        return;
      }
      res.json(job);
    } catch (error) {
      console.error('[Jobs] Error getting job:', error);
      res.status(500).json({ error: 'Failed to get job' });
    }
  });

  // Delete job
  router.delete('/:id', async (req: Request, res: Response) => {
    try {
      const deleted = await jobModel.delete(req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Job not found' });
        return;
      }
      res.json({ success: true });
    } catch (error) {
      console.error('[Jobs] Error deleting job:', error);
      res.status(500).json({ error: 'Failed to delete job' });
    }
  });

  // Get queue status
  router.get('/queue/status', async (req: Request, res: Response) => {
    try {
      res.json({
        queueSize: jobQueue.getQueueSize(),
        processing: jobQueue.isProcessing(),
        currentJob: jobQueue.getCurrentJob()?.id || null,
      });
    } catch (error) {
      console.error('[Jobs] Error getting queue status:', error);
      res.status(500).json({ error: 'Failed to get queue status' });
    }
  });

  return router;
}
