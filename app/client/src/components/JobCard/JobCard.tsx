import React from 'react';
import { Job } from '../../types';
import styles from './JobCard.module.css';

interface JobCardProps {
  job: Job;
  onDelete: (id: string) => void;
  onPlay: (videoUrl: string) => void;
}

export function JobCard({ job, onDelete, onPlay }: JobCardProps) {
  const getStatusIcon = () => {
    switch (job.status) {
      case 'pending':
        return '...';
      case 'uploading':
      case 'generating':
      case 'swapping':
      case 'downloading':
        return '...';
      case 'completed':
        return 'OK';
      case 'failed':
        return 'X';
      default:
        return '?';
    }
  };

  const getStatusLabel = () => {
    switch (job.status) {
      case 'pending':
        return 'En attente';
      case 'uploading':
        return 'Upload en cours';
      case 'generating':
        return 'Generation video';
      case 'swapping':
        return 'Face swap';
      case 'downloading':
        return 'Telechargement';
      case 'completed':
        return 'Termine';
      case 'failed':
        return 'Echoue';
      default:
        return job.status;
    }
  };

  const isProcessing = ['uploading', 'generating', 'swapping', 'downloading'].includes(job.status);
  const truncatedPrompt = job.prompt.length > 50 ? job.prompt.slice(0, 50) + '...' : job.prompt;

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleDownload = () => {
    if (job.swapped_video_path) {
      const filename = job.swapped_video_path.split('/').pop();
      const downloadUrl = `/api/videos/${filename}`;

      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = filename || 'video.mp4';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className={`${styles.card} ${styles[job.status]}`}>
      <div className={styles.header}>
        <span className={`${styles.statusIcon} ${styles[job.status]}`}>
          {getStatusIcon()}
        </span>
        <span className={styles.statusLabel}>{getStatusLabel()}</span>
        <span className={styles.date}>{formatDate(job.created_at)}</span>
      </div>

      <p className={styles.prompt}>{truncatedPrompt}</p>

      {isProcessing && (
        <div className={styles.progressContainer}>
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={{ width: `${job.progress}%` }}
            />
          </div>
          <span className={styles.progressText}>
            {job.progress}% - {job.current_step || 'En cours...'}
          </span>
        </div>
      )}

      {job.status === 'failed' && job.error_message && (
        <div className={styles.error}>
          {job.error_message.slice(0, 100)}
        </div>
      )}

      <div className={styles.actions}>
        {job.status === 'completed' && job.swapped_video_path && (
          <>
            <button
              className={styles.playBtn}
              onClick={() => onPlay(job.swapped_video_path!)}
            >
              Voir
            </button>
            <button
              className={styles.downloadBtn}
              onClick={handleDownload}
            >
              Telecharger
            </button>
          </>
        )}
        <button
          className={styles.deleteBtn}
          onClick={() => onDelete(job.id)}
          disabled={isProcessing}
        >
          Supprimer
        </button>
      </div>
    </div>
  );
}
