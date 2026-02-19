import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Profile } from '../types';
import { profilesApi } from '../services/api';
import { useJobs } from '../hooks/useJobs';
import { useSocket } from '../hooks/useSocket';
import { JobForm } from '../components/JobForm';
import { JobList } from '../components/JobList';
import { ProfileManager } from '../components/ProfileManager';
import { VideoPlayer } from '../components/VideoPlayer';
import styles from './Home.module.css';

export function Home() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [showProfileManager, setShowProfileManager] = useState(false);
  const [currentVideo, setCurrentVideo] = useState<string | null>(null);
  const { jobs, loading, createJob, deleteJob } = useJobs();
  const { connected, subscribeToJob, unsubscribeFromJob } = useSocket();
  const subscribedJobsRef = useRef<Set<string>>(new Set());

  const fetchProfiles = useCallback(async () => {
    try {
      const data = await profilesApi.list();
      setProfiles(data);
    } catch (err) {
      console.error('Error fetching profiles:', err);
    }
  }, []);

  useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  // Subscribe to active jobs (only new ones)
  useEffect(() => {
    const activeStatuses = ['pending', 'uploading', 'generating', 'swapping', 'downloading'];
    const activeJobIds = new Set(
      jobs.filter(j => activeStatuses.includes(j.status)).map(j => j.id)
    );

    // Subscribe to new active jobs
    activeJobIds.forEach(jobId => {
      if (!subscribedJobsRef.current.has(jobId)) {
        subscribedJobsRef.current.add(jobId);
        subscribeToJob(jobId);
      }
    });

    // Unsubscribe from completed jobs
    subscribedJobsRef.current.forEach(jobId => {
      if (!activeJobIds.has(jobId)) {
        subscribedJobsRef.current.delete(jobId);
        unsubscribeFromJob(jobId);
      }
    });
  }, [jobs, subscribeToJob, unsubscribeFromJob]);

  const handleCreateJob = async (input: Parameters<typeof createJob>[0]) => {
    const job = await createJob(input);
    if (!subscribedJobsRef.current.has(job.id)) {
      subscribedJobsRef.current.add(job.id);
      subscribeToJob(job.id);
    }
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Video Generator</h1>
        <div className={styles.headerRight}>
          <span className={`${styles.status} ${connected ? styles.connected : styles.disconnected}`}>
            {connected ? 'Connecte' : 'Deconnecte'}
          </span>
          <button
            className={styles.profilesBtn}
            onClick={() => setShowProfileManager(true)}
          >
            Profils
          </button>
        </div>
      </header>

      <main className={styles.main}>
        <JobForm
          profiles={profiles}
          onSubmit={handleCreateJob}
        />

        <JobList
          jobs={jobs}
          loading={loading}
          onDelete={deleteJob}
          onPlay={setCurrentVideo}
        />
      </main>

      <ProfileManager
        isOpen={showProfileManager}
        onClose={() => setShowProfileManager(false)}
        onProfilesChange={fetchProfiles}
      />

      <VideoPlayer
        videoUrl={currentVideo}
        onClose={() => setCurrentVideo(null)}
      />
    </div>
  );
}
