import React, { useState, useEffect } from 'react';
import { Profile, CreateProfileInput } from '../../types';
import { profilesApi } from '../../services/api';
import styles from './ProfileManager.module.css';

interface ProfileManagerProps {
  isOpen: boolean;
  onClose: () => void;
  onProfilesChange: () => void;
}

export function ProfileManager({ isOpen, onClose, onProfilesChange }: ProfileManagerProps) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newImage, setNewImage] = useState<File | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProfiles = async () => {
    try {
      setLoading(true);
      const data = await profilesApi.list();
      setProfiles(data);
    } catch (err) {
      console.error('Error fetching profiles:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchProfiles();
    }
  }, [isOpen]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!newName.trim()) {
      setError('Le nom est requis');
      return;
    }

    if (!newImage) {
      setError('Une image est requise');
      return;
    }

    try {
      setCreating(true);
      await profilesApi.create({ name: newName.trim(), image: newImage });
      setNewName('');
      setNewImage(null);
      fetchProfiles();
      onProfilesChange();
    } catch (err) {
      setError('Erreur lors de la creation du profil');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await profilesApi.delete(id);
      setProfiles(profiles.filter(p => p.id !== id));
      onProfilesChange();
    } catch (err) {
      console.error('Error deleting profile:', err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>Gestion des profils</h2>
          <button className={styles.closeBtn} onClick={onClose}>X</button>
        </div>

        <form className={styles.form} onSubmit={handleCreate}>
          <input
            type="text"
            placeholder="Nom du profil"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            disabled={creating}
          />
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setNewImage(e.target.files?.[0] || null)}
            disabled={creating}
          />
          <button type="submit" disabled={creating}>
            {creating ? 'Creation...' : 'Ajouter'}
          </button>
        </form>

        {error && <div className={styles.error}>{error}</div>}

        <div className={styles.list}>
          {loading ? (
            <div className={styles.loading}>Chargement...</div>
          ) : profiles.length === 0 ? (
            <div className={styles.empty}>Aucun profil</div>
          ) : (
            profiles.map((profile) => (
              <div key={profile.id} className={styles.profile}>
                <img
                  src={profilesApi.getImageUrl(profile.id)}
                  alt={profile.name}
                  className={styles.profileImage}
                />
                <span className={styles.profileName}>{profile.name}</span>
                <button
                  className={styles.deleteBtn}
                  onClick={() => handleDelete(profile.id)}
                >
                  Supprimer
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
