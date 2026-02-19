import { Server } from 'socket.io';
import { runpodApiService, PodJob } from './runpodApiService.js';
import { emitJobProgress } from '../socket/handlers.js';

export interface I2VGenerationOptions {
  imagePath: string;
  prompt: string;
  size: string;
  outputFilename: string;
}

export class I2VService {
  constructor(private io: Server) {}

  async generateVideo(
    jobId: string,
    options: I2VGenerationOptions
  ): Promise<string> {
    const { imagePath, prompt, size } = options;

    console.log(`[I2V] Starting image-to-video generation for job ${jobId}`);
    emitJobProgress(this.io, jobId, 5, 'Starting image-to-video generation...');

    // Start I2V generation via API
    const { job_id: podJobId, output: outputPath } = await runpodApiService.startI2V({
      image_path: imagePath,
      prompt,
      size,
    });

    console.log(`[I2V] Pod job started: ${podJobId}`);

    // Poll for completion
    let lastProgress = 5;

    const finalJob = await runpodApiService.waitForJob(
      podJobId,
      (job: PodJob) => {
        // Update progress based on status
        if (job.status === 'running') {
          const progress = Math.min(lastProgress + 5, 85);
          if (progress > lastProgress) {
            lastProgress = progress;
            emitJobProgress(this.io, jobId, progress, 'Generating video from image...');
          }
        }
      },
      600000, // 10 minutes max
      5000    // Poll every 5 seconds
    );

    console.log(`[I2V] Generation completed for job ${jobId}`);
    emitJobProgress(this.io, jobId, 90, 'Video generation completed');

    return finalJob.output;
  }
}
