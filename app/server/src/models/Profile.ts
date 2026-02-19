import { Pool } from 'pg';

export interface Profile {
  id: string;
  name: string;
  image_path: string;
  pod_image_path: string | null;
  created_at: Date;
}

export interface CreateProfileInput {
  name: string;
  image_path: string;
}

export class ProfileModel {
  constructor(private pool: Pool) {}

  async create(input: CreateProfileInput): Promise<Profile> {
    const { name, image_path } = input;

    const result = await this.pool.query<Profile>(
      `INSERT INTO profiles (name, image_path)
       VALUES ($1, $2)
       RETURNING *`,
      [name, image_path]
    );

    return result.rows[0];
  }

  async findById(id: string): Promise<Profile | null> {
    const result = await this.pool.query<Profile>(
      'SELECT * FROM profiles WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  async findAll(): Promise<Profile[]> {
    const result = await this.pool.query<Profile>(
      'SELECT * FROM profiles ORDER BY created_at DESC'
    );
    return result.rows;
  }

  async updatePodImagePath(id: string, podImagePath: string): Promise<Profile | null> {
    const result = await this.pool.query<Profile>(
      'UPDATE profiles SET pod_image_path = $2 WHERE id = $1 RETURNING *',
      [id, podImagePath]
    );
    return result.rows[0] || null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.pool.query(
      'DELETE FROM profiles WHERE id = $1',
      [id]
    );
    return (result.rowCount ?? 0) > 0;
  }
}
