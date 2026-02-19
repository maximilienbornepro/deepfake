import { useState, useEffect, useCallback } from 'react';
import { Job, CreateJobInput } from '../types';
import { jobsApi } from '../services/api';
import { useSocket } from '../context/SocketContext';

export function useJobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { onJobCreated, onJobUpdated, onJobProgress, onJobCompleted, onJobFailed } = useSocket();

  const fetchJobs = useCallback(async () => {
    try {
      setLoading(true);
      const data = await jobsApi.list();
      setJobs(data);
      setError(null);
    } catch (err) {
      setError('Erreur lors du chargement des jobs');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const createJob = useCallback(async (input: CreateJobInput): Promise<Job> => {
    const job = await jobsApi.create(input);
    setJobs(prev => [job, ...prev]);
    return job;
  }, []);

  const deleteJob = useCallback(async (id: string) => {
    await jobsApi.delete(id);
    setJobs(prev => prev.filter(j => j.id !== id));
  }, []);

  // Listen to socket events
  useEffect(() => {
    const unsubCreated = onJobCreated((job) => {
      setJobs(prev => {
        if (prev.some(j => j.id === job.id)) return prev;
        return [job, ...prev];
      });
    });

    const unsubUpdated = onJobUpdated((update) => {
      setJobs(prev => prev.map(job =>
        job.id === update.jobId ? { ...job, ...update } : job
      ));
    });

    const unsubProgress = onJobProgress((event) => {
      setJobs(prev => prev.map(job =>
        job.id === event.jobId
          ? { ...job, progress: event.progress, current_step: event.step }
          : job
      ));
    });

    const unsubCompleted = onJobCompleted((event) => {
      setJobs(prev => prev.map(job =>
        job.id === event.jobId
          ? { ...job, status: 'completed', progress: 100, swapped_video_path: event.videoUrl }
          : job
      ));
    });

    const unsubFailed = onJobFailed((event) => {
      setJobs(prev => prev.map(job =>
        job.id === event.jobId
          ? { ...job, status: 'failed', error_message: event.error }
          : job
      ));
    });

    return () => {
      unsubCreated();
      unsubUpdated();
      unsubProgress();
      unsubCompleted();
      unsubFailed();
    };
  }, [onJobCreated, onJobUpdated, onJobProgress, onJobCompleted, onJobFailed]);

  // Initial fetch
  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  return {
    jobs,
    loading,
    error,
    fetchJobs,
    createJob,
    deleteJob,
  };
}
