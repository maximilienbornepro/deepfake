// Controllers are implemented directly in routes for simplicity
// This file serves as documentation for the job API endpoints

/**
 * Job Controller - API Endpoints
 *
 * POST /api/jobs
 * Create a new video generation job
 * Body: { prompt: string, profile_id?: string, video_size?: string }
 * File: image (multipart/form-data) - optional if profile_id is provided
 * Response: Job object
 *
 * GET /api/jobs
 * List all jobs (most recent first)
 * Query: limit (default: 50)
 * Response: Job[]
 *
 * GET /api/jobs/:id
 * Get job details by ID
 * Response: Job object
 *
 * DELETE /api/jobs/:id
 * Delete a job
 * Response: { success: true }
 *
 * GET /api/jobs/queue/status
 * Get queue status
 * Response: { queueSize: number, processing: boolean, currentJob: string | null }
 */

export {};
