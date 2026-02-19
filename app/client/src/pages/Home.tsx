import React, { useState, useEffect, useCallback } from 'react';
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
  const { connected, subscribeToJob } = useSocket();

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

  // Subscribe to all active jobs
  useEffect(() => {
    const activeJobs = jobs.filter(j =>
      ['pending', 'uploading', 'generating', 'swapping', 'downloading'].includes(j.status)
    );
    activeJobs.forEach(job => subscribeToJob(job.id));
  }, [jobs, subscribeToJob]);

  const handleCreateJob = async (input: Parameters<typeof createJob>[0]) => {
    const job = await createJob(input);
    subscribeToJob(job.id);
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
