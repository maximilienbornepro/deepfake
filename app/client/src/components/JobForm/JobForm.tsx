import React, { useState } from 'react';
import { CreateJobInput, Profile, VIDEO_SIZES, JobMode } from '../../types';
import styles from './JobForm.module.css';

// Prompt par defaut pour optimiser le face swap
const DEFAULT_PROMPT_PREFIX = `A mixed-race man with glasses, facing the camera frontally, full face visible at all times, no profile view, minimal arm movements, arms staying close to the body, `;

// Description des modes
const MODES = [
  {
    value: 'i2v' as JobMode,
    label: 'Image to Video (Phantom)',
    description: 'Preserve votre identite - format paysage uniquement (832x480)',
  },
  {
    value: 't2v_faceswap' as JobMode,
    label: 'Text to Video + Face Swap',
    description: 'Plus flexible - tous formats (portrait/paysage)',
  },
];

interface JobFormProps {
  profiles: Profile[];
  onSubmit: (input: CreateJobInput) => Promise<void>;
  disabled?: boolean;
}

export function JobForm({ profiles, onSubmit, disabled }: JobFormProps) {
  const [mode, setMode] = useState<JobMode>('i2v');
  const [prompt, setPrompt] = useState('');
  const [profileId, setProfileId] = useState<string>('');
  const [videoSize, setVideoSize] = useState('480*832');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [useCustomImage, setUseCustomImage] = useState(false);
  const [useDefaultPrompt, setUseDefaultPrompt] = useState(true);
  const [showDefaultPrompt, setShowDefaultPrompt] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!prompt.trim()) {
      setError('Le prompt est requis');
      return;
    }

    if (!useCustomImage && !profileId) {
      setError('Selectionnez un profil ou uploadez une image');
      return;
    }

    if (useCustomImage && !imageFile) {
      setError('Selectionnez une image');
      return;
    }

    try {
      setSubmitting(true);
      // Only apply default prompt for t2v_faceswap mode
      const finalPrompt = (mode === 't2v_faceswap' && useDefaultPrompt)
        ? DEFAULT_PROMPT_PREFIX + prompt.trim()
        : prompt.trim();

      await onSubmit({
        prompt: finalPrompt,
        profile_id: useCustomImage ? undefined : profileId,
        video_size: videoSize,
        image: useCustomImage ? imageFile! : undefined,
        mode,
      });

      // Reset form
      setPrompt('');
      setImageFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la creation');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      {/* Mode selector */}
      <div className={styles.field}>
        <label>Mode de generation</label>
        <div className={styles.modeSelector}>
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              className={`${styles.modeBtn} ${mode === m.value ? styles.active : ''}`}
              onClick={() => setMode(m.value)}
              disabled={disabled || submitting}
            >
              <span className={styles.modeLabel}>{m.label}</span>
              <span className={styles.modeDesc}>{m.description}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={styles.field}>
        <label htmlFor="prompt">
          {mode === 'i2v' ? 'Prompt (mouvement a generer)' : 'Prompt'}
        </label>
        <textarea
          id="prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={mode === 'i2v'
            ? "Decrivez le mouvement (ex: walking, talking, dancing...)"
            : "Decrivez la video a generer..."}
          rows={3}
          disabled={disabled || submitting}
        />
      </div>

      {/* Default prompt option - only for t2v_faceswap mode */}
      {mode === 't2v_faceswap' && (
        <div className={styles.field}>
          <div className={styles.checkboxRow}>
            <input
              type="checkbox"
              id="useDefaultPrompt"
              checked={useDefaultPrompt}
              onChange={(e) => setUseDefaultPrompt(e.target.checked)}
              disabled={disabled || submitting}
            />
            <label htmlFor="useDefaultPrompt">
              Ajouter instructions par defaut (optimise pour face swap)
            </label>
            <button
              type="button"
              className={styles.infoBtn}
              onClick={() => setShowDefaultPrompt(!showDefaultPrompt)}
            >
              {showDefaultPrompt ? 'Masquer' : 'Voir'}
            </button>
          </div>
          {showDefaultPrompt && (
            <div className={styles.defaultPrompt}>
              <strong>Prompt par defaut :</strong>
              <p>{DEFAULT_PROMPT_PREFIX}</p>
            </div>
          )}
        </div>
      )}

      <div className={styles.field}>
        <label>Photo source</label>
        <div className={styles.sourceToggle}>
          <button
            type="button"
            className={`${styles.toggleBtn} ${!useCustomImage ? styles.active : ''}`}
            onClick={() => setUseCustomImage(false)}
            disabled={disabled || submitting}
          >
            Profil existant
          </button>
          <button
            type="button"
            className={`${styles.toggleBtn} ${useCustomImage ? styles.active : ''}`}
            onClick={() => setUseCustomImage(true)}
            disabled={disabled || submitting}
          >
            Nouvelle image
          </button>
        </div>

        {!useCustomImage ? (
          <select
            value={profileId}
            onChange={(e) => setProfileId(e.target.value)}
            disabled={disabled || submitting}
          >
            <option value="">Selectionnez un profil...</option>
            {profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.name}
              </option>
            ))}
          </select>
        ) : (
          <div className={styles.fileInput}>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={disabled || submitting}
            />
            {imageFile && (
              <span className={styles.fileName}>{imageFile.name}</span>
            )}
          </div>
        )}
      </div>

      <div className={styles.field}>
        <label htmlFor="videoSize">Taille de la video</label>
        <select
          id="videoSize"
          value={videoSize}
          onChange={(e) => setVideoSize(e.target.value)}
          disabled={disabled || submitting}
        >
          {VIDEO_SIZES.map((size) => (
            <option key={size.value} value={size.value}>
              {size.label}
            </option>
          ))}
        </select>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      <button
        type="submit"
        className={styles.submitBtn}
        disabled={disabled || submitting}
      >
        {submitting ? 'Creation en cours...' : 'Generer la video'}
      </button>
    </form>
  );
}
