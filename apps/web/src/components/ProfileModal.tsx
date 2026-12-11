import React, { useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../api';
import type { User } from '../types';

type Props = {
  user: User;
  onClose: () => void;
  onUpdated: (user: User) => void;
};

export function ProfileModal({ user, onClose, onUpdated }: Props) {
  const [name, setName] = useState(user.name);
  const [handle, setHandle] = useState(user.handle);
  const [bio, setBio] = useState(user.bio || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api<{ user: User }>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name: name.trim(), handle: handle.trim(), bio: bio.trim() }),
      });
      onUpdated(res.user);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <form className="modal-card auth-modal" onSubmit={submit}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Yopish">
          <X size={18} />
        </button>

        <h2>Kanalni tahrirlash</h2>

        <label className="field-label">
          <span>Kanal nomi</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} />
        </label>

        <label className="field-label">
          <span>@Handle</span>
          <input required value={handle} onChange={(e) => setHandle(e.target.value)} />
        </label>

        <label className="field-label">
          <span>Kanal haqida (Bio)</span>
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} />
        </label>

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="primary-btn" disabled={busy}>
          {busy ? 'Saqlanmoqda...' : 'Saqlash'}
        </button>
      </form>
    </div>
  );
}
