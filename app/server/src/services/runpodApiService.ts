import { config } from '../config/index.js';
import fs from 'fs';
import path from 'path';

export interface PodJob {
  job_id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  task: 'generate' | 'faceswap';
  output: string;
  error: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface GenerateRequest {
  prompt: string;
  size: string;
}

export interface FaceSwapRequest {
  source_image: string;
  target_video: string;
}

export interface I2VRequest {
  image_path: string;
  prompt: string;
  size: string;
}

export interface FilesResponse {
  inputs: string[];
  outputs: string[];
  outputs_wan: string[];
}

export class RunpodApiService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = config.runpod.apiUrl;
  }

  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/`);
      return response.ok;
    } catch {
      return false;
    }
  }

  async uploadFile(localPath: string, filename?: string): Promise<{ filename: string; path: string }> {
    const resolvedPath = path.resolve(localPath);
    const fileBuffer = fs.readFileSync(resolvedPath);
    const finalFilename = filename || path.basename(localPath);

    const formData = new FormData();
    const blob = new Blob([fileBuffer]);
    formData.append('file', blob, finalFilename);

    const response = await fetch(`${this.baseUrl}/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Upload failed: ${text}`);
    }

    return await response.json() as { filename: string; path: string };
  }

  async startGeneration(req: GenerateRequest): Promise<{ job_id: string; output: string }> {
    const response = await fetch(`${this.baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Generation request failed: ${text}`);
    }

    return await response.json() as { job_id: string; output: string };
  }

  async startFaceSwap(req: FaceSwapRequest): Promise<{ job_id: string; output: string }> {
    const response = await fetch(`${this.baseUrl}/faceswap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Face swap request failed: ${text}`);
    }

    return await response.json() as { job_id: string; output: string };
  }

  async startI2V(req: I2VRequest): Promise<{ job_id: string; output: string }> {
    const response = await fetch(`${this.baseUrl}/i2v`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`I2V request failed: ${text}`);
    }

    return await response.json() as { job_id: string; output: string };
  }

  async getJobStatus(jobId: string): Promise<PodJob> {
    const response = await fetch(`${this.baseUrl}/jobs/${jobId}`);

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Get job status failed: ${text}`);
    }

    return await response.json() as PodJob;
  }

  async listJobs(): Promise<{ jobs: PodJob[] }> {
    const response = await fetch(`${this.baseUrl}/jobs`);

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`List jobs failed: ${text}`);
    }

    return await response.json() as { jobs: PodJob[] };
  }

  async downloadFile(filename: string, localPath: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/download/${filename}`);

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Download failed: ${text}`);
    }

    const buffer = await response.arrayBuffer();

    // Ensure local directory exists
    const localDir = path.dirname(localPath);
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }

    fs.writeFileSync(localPath, Buffer.from(buffer));
    console.log(`[API] Downloaded ${filename} -> ${localPath}`);
  }

  async listFiles(): Promise<FilesResponse> {
    const response = await fetch(`${this.baseUrl}/files`);

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`List files failed: ${text}`);
    }

    return await response.json() as FilesResponse;
  }

  // Poll job until completion
  async waitForJob(
    jobId: string,
    onProgress?: (status: PodJob) => void,
    maxWaitMs = 600000, // 10 minutes
    pollIntervalMs = 3000
  ): Promise<PodJob> {
    const startTime = Date.now();

    while (Date.now() - startTime < maxWaitMs) {
      const job = await this.getJobStatus(jobId);

      if (onProgress) {
        onProgress(job);
      }

      if (job.status === 'completed') {
        return job;
      }

      if (job.status === 'failed') {
        throw new Error(job.error || 'Job failed without error message');
      }

      await this.sleep(pollIntervalMs);
    }

    throw new Error(`Job ${jobId} timed out after ${maxWaitMs / 1000}s`);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Singleton instance
export const runpodApiService = new RunpodApiService();
