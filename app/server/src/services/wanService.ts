import { Server } from 'socket.io';
import { runpodApiService, PodJob } from './runpodApiService.js';
import { emitJobProgress } from '../socket/handlers.js';

export interface WanGenerationOptions {
  prompt: string;
  size: string;
  outputFilename: string;
}

export class WanService {
  constructor(private io: Server) {}

  async generateVideo(
    jobId: string,
    options: WanGenerationOptions
  ): Promise<string> {
    const { prompt, size } = options;

    console.log(`[Wan] Starting generation for job ${jobId}`);
    emitJobProgress(this.io, jobId, 5, 'Starting video generation...');

    // Start generation via API
    const { job_id: podJobId, output: outputPath } = await runpodApiService.startGeneration({
      prompt,
      size,
    });

    console.log(`[Wan] Pod job started: ${podJobId}`);

    // Poll for completion
    let lastProgress = 5;

    const finalJob = await runpodApiService.waitForJob(
      podJobId,
      (job: PodJob) => {
        // Update progress based on status
        if (job.status === 'running') {
          const progress = Math.min(lastProgress + 5, 45);
          if (progress > lastProgress) {
            lastProgress = progress;
            emitJobProgress(this.io, jobId, progress, 'Generating video...');
          }
        }
      },
      600000, // 10 minutes max
      5000    // Poll every 5 seconds
    );

    console.log(`[Wan] Generation completed for job ${jobId}`);
    emitJobProgress(this.io, jobId, 50, 'Video generation completed');

    return finalJob.output;
  }
}
