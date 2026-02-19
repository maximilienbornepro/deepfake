import { Server } from 'socket.io';
import path from 'path';

import { config } from '../config/index.js';
import { JobModel, Job } from '../models/Job.js';
import { ProfileModel } from '../models/Profile.js';
import { runpodApiService } from './runpodApiService.js';
import { WanService } from './wanService.js';
import { FaceSwapService } from './faceswapService.js';
import { emitJobProgress, emitJobCompleted, emitJobFailed } from '../socket/handlers.js';

export class JobService {
  private wanService: WanService;
  private faceSwapService: FaceSwapService;

  constructor(
    private jobModel: JobModel,
    private profileModel: ProfileModel,
    private io: Server
  ) {
    this.wanService = new WanService(io);
    this.faceSwapService = new FaceSwapService(io);
  }

  async processJob(job: Job): Promise<void> {
    const jobId = job.id;
    console.log(`[JobService] Processing job ${jobId}`);

    try {
      // Update status to uploading
      await this.jobModel.updateStatus(jobId, 'uploading', 0, 'Preparing...');
      emitJobProgress(this.io, jobId, 0, 'Preparing...');

      // Get source image path
      let sourceImagePath: string;

      if (job.profile_id) {
        // Use profile image
        const profile = await this.profileModel.findById(job.profile_id);
        if (!profile) {
          throw new Error('Profile not found');
        }

        // Upload profile image to pod if not already there
        if (!profile.pod_image_path) {
          const podPath = await this.uploadImageToPod(profile.image_path, profile.id);
          await this.profileModel.updatePodImagePath(profile.id, podPath);
          sourceImagePath = podPath;
        } else {
          sourceImagePath = profile.pod_image_path;
        }
      } else if (job.source_image_path) {
        // Upload source image to pod
        sourceImagePath = await this.uploadImageToPod(job.source_image_path, jobId);
      } else {
        throw new Error('No source image provided');
      }

      emitJobProgress(this.io, jobId, 2, 'Image ready on pod');

      // Generate video with Wan2.1
      await this.jobModel.updateStatus(jobId, 'generating', 5, 'Starting video generation...');

      const videoFilename = `wan_${jobId}.mp4`;
      const generatedVideoPath = await this.wanService.generateVideo(jobId, {
        prompt: job.prompt,
        size: job.video_size,
        outputFilename: videoFilename,
      });

      await this.jobModel.setVideoPath(jobId, generatedVideoPath);

      // Apply face swap with FaceFusion
      await this.jobModel.updateStatus(jobId, 'swapping', 55, 'Starting face swap...');

      const swappedFilename = `final_${jobId}.mp4`;
      const swappedVideoPath = await this.faceSwapService.swapFace(jobId, {
        sourceImagePath,
        targetVideoPath: generatedVideoPath,
        outputFilename: swappedFilename,
      });

      await this.jobModel.setSwappedVideoPath(jobId, swappedVideoPath);

      // Download result video via HTTP API
      await this.jobModel.updateStatus(jobId, 'downloading', 92, 'Downloading result...');
      emitJobProgress(this.io, jobId, 92, 'Downloading result...');

      // Extract filename from full path for download
      const downloadFilename = path.basename(swappedVideoPath);
      const localVideoPath = path.join(config.paths.videos, downloadFilename);
      await runpodApiService.downloadFile(downloadFilename, localVideoPath);

      // Update job as completed
      await this.jobModel.updateStatus(jobId, 'completed', 100, 'Completed');
      await this.jobModel.setSwappedVideoPath(jobId, localVideoPath);

      const videoUrl = `/api/videos/${downloadFilename}`;
      emitJobCompleted(this.io, jobId, videoUrl);

      console.log(`[JobService] Job ${jobId} completed successfully`);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error(`[JobService] Job ${jobId} failed:`, errorMessage);

      await this.jobModel.setError(jobId, errorMessage);
      emitJobFailed(this.io, jobId, errorMessage);
    }
  }

  private async uploadImageToPod(localPath: string, identifier: string): Promise<string> {
    const ext = path.extname(localPath);
    const filename = `source_${identifier}${ext}`;

    const result = await runpodApiService.uploadFile(path.resolve(localPath), filename);
    console.log(`[JobService] Uploaded image to pod: ${result.path}`);

    return result.path;
  }
}
