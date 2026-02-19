import { Pool } from 'pg';

export type JobStatus = 'pending' | 'uploading' | 'generating' | 'swapping' | 'downloading' | 'completed' | 'failed';
export type JobMode = 't2v_faceswap' | 'i2v';

export interface Job {
  id: string;
  prompt: string;
  profile_id: string | null;
  source_image_path: string | null;
  video_size: string;
  mode: JobMode;
  status: JobStatus;
  progress: number;
  current_step: string | null;
  video_path: string | null;
  swapped_video_path: string | null;
  error_message: string | null;
  created_at: Date;
  completed_at: Date | null;
}

export interface CreateJobInput {
  prompt: string;
  profile_id?: string;
  source_image_path?: string;
  video_size?: string;
  mode?: JobMode;
}

export class JobModel {
  constructor(private pool: Pool) {}

  async create(input: CreateJobInput): Promise<Job> {
    const { prompt, profile_id, source_image_path, video_size = '480*832', mode = 't2v_faceswap' } = input;

    const result = await this.pool.query<Job>(
      `INSERT INTO jobs (prompt, profile_id, source_image_path, video_size, mode)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [prompt, profile_id || null, source_image_path || null, video_size, mode]
    );

    return result.rows[0];
  }

  async findById(id: string): Promise<Job | null> {
    const result = await this.pool.query<Job>(
      'SELECT * FROM jobs WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  async findAll(limit = 50): Promise<Job[]> {
    const result = await this.pool.query<Job>(
      'SELECT * FROM jobs ORDER BY created_at DESC LIMIT $1',
      [limit]
    );
    return result.rows;
  }

  async updateStatus(
    id: string,
    status: JobStatus,
    progress?: number,
    currentStep?: string
  ): Promise<Job | null> {
    const updates: string[] = ['status = $2'];
    const values: (string | number)[] = [id, status];
    let paramIndex = 3;

    if (progress !== undefined) {
      updates.push(`progress = $${paramIndex++}`);
      values.push(progress);
    }

    if (currentStep !== undefined) {
      updates.push(`current_step = $${paramIndex++}`);
      values.push(currentStep);
    }

    if (status === 'completed') {
      updates.push(`completed_at = NOW()`);
    }

    const result = await this.pool.query<Job>(
      `UPDATE jobs SET ${updates.join(', ')} WHERE id = $1 RETURNING *`,
      values
    );

    return result.rows[0] || null;
  }

  async setVideoPath(id: string, videoPath: string): Promise<Job | null> {
    const result = await this.pool.query<Job>(
      'UPDATE jobs SET video_path = $2 WHERE id = $1 RETURNING *',
      [id, videoPath]
    );
    return result.rows[0] || null;
  }

  async setSwappedVideoPath(id: string, swappedVideoPath: string): Promise<Job | null> {
    const result = await this.pool.query<Job>(
      'UPDATE jobs SET swapped_video_path = $2 WHERE id = $1 RETURNING *',
      [id, swappedVideoPath]
    );
    return result.rows[0] || null;
  }

  async setError(id: string, errorMessage: string): Promise<Job | null> {
    const result = await this.pool.query<Job>(
      `UPDATE jobs SET status = 'failed', error_message = $2 WHERE id = $1 RETURNING *`,
      [id, errorMessage]
    );
    return result.rows[0] || null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.pool.query(
      'DELETE FROM jobs WHERE id = $1',
      [id]
    );
    return (result.rowCount ?? 0) > 0;
  }
}
