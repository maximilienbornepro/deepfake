import { Server } from 'socket.io';
import { JobModel, Job } from '../models/Job.js';
import { ProfileModel } from '../models/Profile.js';
import { JobService } from '../services/jobService.js';

interface QueuedJob {
  job: Job;
  addedAt: Date;
}

export class JobQueue {
  private queue: QueuedJob[] = [];
  private processing: boolean = false;
  private currentJob: Job | null = null;
  private jobService: JobService;

  constructor(
    private jobModel: JobModel,
    private profileModel: ProfileModel,
    private io: Server
  ) {
    this.jobService = new JobService(jobModel, profileModel, io);

    // Start queue processor
    this.processQueue();
  }

  addJob(job: Job): void {
    this.queue.push({
      job,
      addedAt: new Date(),
    });
    console.log(`[Queue] Job ${job.id} added. Queue size: ${this.queue.length}`);
  }

  getQueueSize(): number {
    return this.queue.length;
  }

  getCurrentJob(): Job | null {
    return this.currentJob;
  }

  isProcessing(): boolean {
    return this.processing;
  }

  private async processQueue(): Promise<void> {
    // Process jobs continuously
    while (true) {
      if (this.queue.length > 0 && !this.processing) {
        const queuedJob = this.queue.shift();
        if (queuedJob) {
          this.processing = true;
          this.currentJob = queuedJob.job;

          try {
            await this.jobService.processJob(queuedJob.job);
          } catch (error) {
            console.error(`[Queue] Error processing job ${queuedJob.job.id}:`, error);
          } finally {
            this.processing = false;
            this.currentJob = null;
          }
        }
      }

      // Wait before checking again
      await this.sleep(1000);
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
