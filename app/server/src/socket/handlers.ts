import { Server, Socket } from 'socket.io';
import { JobModel } from '../models/Job.js';

export function setupSocketHandlers(io: Server, jobModel: JobModel): void {
  io.on('connection', (socket: Socket) => {
    console.log(`[Socket] Client connected: ${socket.id}`);

    // Subscribe to job updates
    socket.on('job:subscribe', (jobId: string) => {
      socket.join(`job:${jobId}`);
      console.log(`[Socket] Client ${socket.id} subscribed to job ${jobId}`);
    });

    // Unsubscribe from job updates
    socket.on('job:unsubscribe', (jobId: string) => {
      socket.leave(`job:${jobId}`);
      console.log(`[Socket] Client ${socket.id} unsubscribed from job ${jobId}`);
    });

    // Cancel job request
    socket.on('job:cancel', async (jobId: string) => {
      console.log(`[Socket] Cancel request for job ${jobId}`);
      // Note: Actual cancellation logic should be handled by the job queue
      // This is just for notification purposes
      io.to(`job:${jobId}`).emit('job:cancelled', { jobId });
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Client disconnected: ${socket.id}`);
    });
  });
}

// Helper functions to emit job events
export function emitJobCreated(io: Server, job: any): void {
  io.emit('job:created', job);
}

export function emitJobProgress(
  io: Server,
  jobId: string,
  progress: number,
  step: string,
  logs?: string
): void {
  io.to(`job:${jobId}`).emit('job:progress', {
    jobId,
    progress,
    step,
    logs,
    timestamp: new Date().toISOString(),
  });
  // Also emit to all clients for the job list
  io.emit('job:updated', { jobId, progress, step });
}

export function emitJobCompleted(io: Server, jobId: string, videoUrl: string): void {
  io.to(`job:${jobId}`).emit('job:completed', {
    jobId,
    videoUrl,
    timestamp: new Date().toISOString(),
  });
  io.emit('job:updated', { jobId, status: 'completed', videoUrl });
}

export function emitJobFailed(io: Server, jobId: string, error: string): void {
  io.to(`job:${jobId}`).emit('job:failed', {
    jobId,
    error,
    timestamp: new Date().toISOString(),
  });
  io.emit('job:updated', { jobId, status: 'failed', error });
}
