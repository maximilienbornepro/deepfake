import React from 'react';
import styles from './VideoPlayer.module.css';

interface VideoPlayerProps {
  videoUrl: string | null;
  onClose: () => void;
}

export function VideoPlayer({ videoUrl, onClose }: VideoPlayerProps) {
  if (!videoUrl) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button className={styles.closeBtn} onClick={onClose}>X</button>
        <video
          className={styles.video}
          src={videoUrl}
          controls
          autoPlay
          loop
        />
        <div className={styles.actions}>
          <a
            href={videoUrl}
            download
            className={styles.downloadBtn}
          >
            Telecharger
          </a>
        </div>
      </div>
    </div>
  );
}
