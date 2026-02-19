import React from 'react';
import { Job } from '../../types';
import { JobCard } from '../JobCard';
import styles from './JobList.module.css';

interface JobListProps {
  jobs: Job[];
  loading: boolean;
  onDelete: (id: string) => void;
  onPlay: (videoUrl: string) => void;
}

export function JobList({ jobs, loading, onDelete, onPlay }: JobListProps) {
  if (loading) {
    return (
      <div className={styles.container}>
        <h2 className={styles.title}>Jobs</h2>
        <div className={styles.loading}>Chargement...</div>
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className={styles.container}>
        <h2 className={styles.title}>Jobs</h2>
        <div className={styles.empty}>
          Aucun job pour le moment. Creez-en un avec le formulaire ci-dessus.
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Jobs ({jobs.length})</h2>
      <div className={styles.list}>
        {jobs.map((job) => (
          <JobCard
            key={job.id}
            job={job}
            onDelete={onDelete}
            onPlay={onPlay}
          />
        ))}
      </div>
    </div>
  );
}
