import axios from 'axios';
import { Job, Profile, CreateJobInput, CreateProfileInput, QueueStatus } from '../types';

const api = axios.create({
  baseURL: '/api',
});

// Jobs API
export const jobsApi = {
  async create(input: CreateJobInput): Promise<Job> {
    const formData = new FormData();
    formData.append('prompt', input.prompt);

    if (input.profile_id) {
      formData.append('profile_id', input.profile_id);
    }

    if (input.video_size) {
      formData.append('video_size', input.video_size);
    }

    if (input.image) {
      formData.append('image', input.image);
    }

    if (input.mode) {
      formData.append('mode', input.mode);
    }

    const response = await api.post<Job>('/jobs', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    return response.data;
  },

  async list(limit = 50): Promise<Job[]> {
    const response = await api.get<Job[]>('/jobs', { params: { limit } });
    return response.data;
  },

  async get(id: string): Promise<Job> {
    const response = await api.get<Job>(`/jobs/${id}`);
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/jobs/${id}`);
  },

  async getQueueStatus(): Promise<QueueStatus> {
    const response = await api.get<QueueStatus>('/jobs/queue/status');
    return response.data;
  },
};

// Profiles API
export const profilesApi = {
  async create(input: CreateProfileInput): Promise<Profile> {
    const formData = new FormData();
    formData.append('name', input.name);
    formData.append('image', input.image);

    const response = await api.post<Profile>('/profiles', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    return response.data;
  },

  async list(): Promise<Profile[]> {
    const response = await api.get<Profile[]>('/profiles');
    return response.data;
  },

  async get(id: string): Promise<Profile> {
    const response = await api.get<Profile>(`/profiles/${id}`);
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/profiles/${id}`);
  },

  getImageUrl(id: string): string {
    return `/api/profiles/${id}/image`;
  },
};

// Health check
export const healthApi = {
  async check(): Promise<{ status: string; database: string; podApi: string; queueSize: number }> {
    const response = await api.get('/health');
    return response.data;
  },
};
