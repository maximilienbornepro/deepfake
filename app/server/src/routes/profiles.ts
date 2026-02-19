import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

import { ProfileModel } from '../models/Profile.js';
import { config } from '../config/index.js';

// Configure multer for profile images
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const profilesDir = path.join(config.paths.uploads, 'profiles');
    if (!fs.existsSync(profilesDir)) {
      fs.mkdirSync(profilesDir, { recursive: true });
    }
    cb(null, profilesDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `profile_${uuidv4()}${ext}`);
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

export function createProfileRoutes(profileModel: ProfileModel): Router {
  const router = Router();

  // Create a new profile
  router.post('/', upload.single('image'), async (req: Request, res: Response) => {
    try {
      const { name } = req.body;

      if (!name) {
        res.status(400).json({ error: 'Name is required' });
        return;
      }

      if (!req.file) {
        res.status(400).json({ error: 'Image file is required' });
        return;
      }

      const profile = await profileModel.create({
        name,
        image_path: req.file.path,
      });

      res.status(201).json(profile);
    } catch (error) {
      console.error('[Profiles] Error creating profile:', error);
      res.status(500).json({ error: 'Failed to create profile' });
    }
  });

  // List all profiles
  router.get('/', async (req: Request, res: Response) => {
    try {
      const profiles = await profileModel.findAll();
      res.json(profiles);
    } catch (error) {
      console.error('[Profiles] Error listing profiles:', error);
      res.status(500).json({ error: 'Failed to list profiles' });
    }
  });

  // Get profile by ID
  router.get('/:id', async (req: Request, res: Response) => {
    try {
      const profile = await profileModel.findById(req.params.id);
      if (!profile) {
        res.status(404).json({ error: 'Profile not found' });
        return;
      }
      res.json(profile);
    } catch (error) {
      console.error('[Profiles] Error getting profile:', error);
      res.status(500).json({ error: 'Failed to get profile' });
    }
  });

  // Delete profile
  router.delete('/:id', async (req: Request, res: Response) => {
    try {
      const profile = await profileModel.findById(req.params.id);
      if (!profile) {
        res.status(404).json({ error: 'Profile not found' });
        return;
      }

      // Delete image file
      if (fs.existsSync(profile.image_path)) {
        fs.unlinkSync(profile.image_path);
      }

      await profileModel.delete(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error('[Profiles] Error deleting profile:', error);
      res.status(500).json({ error: 'Failed to delete profile' });
    }
  });

  // Serve profile image
  router.get('/:id/image', async (req: Request, res: Response) => {
    try {
      const profile = await profileModel.findById(req.params.id);
      if (!profile) {
        res.status(404).json({ error: 'Profile not found' });
        return;
      }

      if (!fs.existsSync(profile.image_path)) {
        res.status(404).json({ error: 'Image not found' });
        return;
      }

      res.sendFile(path.resolve(profile.image_path));
    } catch (error) {
      console.error('[Profiles] Error serving image:', error);
      res.status(500).json({ error: 'Failed to serve image' });
    }
  });

  return router;
}
