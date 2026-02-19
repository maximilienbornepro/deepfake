import { Server } from 'socket.io';
import { runpodApiService, PodJob } from './runpodApiService.js';
import { emitJobProgress } from '../socket/handlers.js';

export interface FaceSwapOptions {
  sourceImagePath: string;
  targetVideoPath: string;
  outputFilename: string;
}

export class FaceSwapService {
  constructor(private io: Server) {}

  async swapFace(
    jobId: string,
    options: FaceSwapOptions
  ): Promise<string> {
    const { sourceImagePath, targetVideoPath } = options;

    console.log(`[FaceSwap] Starting face swap for job ${jobId}`);
    emitJobProgress(this.io, jobId, 55, 'Starting face swap...');

    // Start face swap via API
    const { job_id: podJobId, output: outputPath } = await runpodApiService.startFaceSwap({
      source_image: sourceImagePath,
      target_video: targetVideoPath,
    });

    console.log(`[FaceSwap] Pod job started: ${podJobId}`);

    // Poll for completion
    let lastProgress = 55;

    const finalJob = await runpodApiService.waitForJob(
      podJobId,
      (job: PodJob) => {
        // Update progress based on status
        if (job.status === 'running') {
          const progress = Math.min(lastProgress + 5, 88);
          if (progress > lastProgress) {
            lastProgress = progress;
            emitJobProgress(this.io, jobId, progress, 'Processing face swap...');
          }
        }
      },
      300000, // 5 minutes max
      2000    // Poll every 2 seconds
    );

    console.log(`[FaceSwap] Completed for job ${jobId}`);
    emitJobProgress(this.io, jobId, 90, 'Face swap completed');

    return finalJob.output;
  }
}
