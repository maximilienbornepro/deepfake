-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  image_path TEXT NOT NULL,
  pod_image_path TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create jobs table
CREATE TABLE IF NOT EXISTS jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prompt TEXT NOT NULL,
  profile_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  source_image_path TEXT,
  video_size VARCHAR(20) DEFAULT '480*832',
  mode VARCHAR(20) DEFAULT 't2v_faceswap',
  status VARCHAR(50) DEFAULT 'pending',
  progress INTEGER DEFAULT 0,
  current_step VARCHAR(100),
  video_path TEXT,
  swapped_video_path TEXT,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP
);

-- Migration: Add mode column if not exists (for existing databases)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'jobs' AND column_name = 'mode') THEN
    ALTER TABLE jobs ADD COLUMN mode VARCHAR(20) DEFAULT 't2v_faceswap';
  END IF;
END $$;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON jobs(created_at DESC);
