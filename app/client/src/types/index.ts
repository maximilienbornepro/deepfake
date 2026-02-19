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
  created_at: string;
  completed_at: string | null;
}

export interface Profile {
  id: string;
  name: string;
  image_path: string;
  pod_image_path: string | null;
  created_at: string;
}

export interface CreateJobInput {
  prompt: string;
  profile_id?: string;
  video_size?: string;
  image?: File;
  mode?: JobMode;
}

export interface CreateProfileInput {
  name: string;
  image: File;
}

export interface JobProgressEvent {
  jobId: string;
  progress: number;
  step: string;
  logs?: string;
  timestamp: string;
}

export interface JobCompletedEvent {
  jobId: string;
  videoUrl: string;
  timestamp: string;
}

export interface JobFailedEvent {
  jobId: string;
  error: string;
  timestamp: string;
}

export interface QueueStatus {
  queueSize: number;
  processing: boolean;
  currentJob: string | null;
}

export const VIDEO_SIZES = [
  { value: '480*832', label: '480x832 (Portrait)' },
  { value: '832*480', label: '832x480 (Paysage)' },
  { value: '720*1280', label: '720x1280 (Portrait HD)' },
  { value: '1280*720', label: '1280x720 (Paysage HD)' },
] as const;
