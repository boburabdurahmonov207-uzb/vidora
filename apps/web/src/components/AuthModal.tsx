import React, { useState } from 'react';
import { Play, X } from 'lucide-react';
import { api, setToken } from '../api';
import type { User } from '../types';

type Props = {
  onClose: () => void;
  onSuccess: (user: User) => void;
};

export function AuthModal({ onClose, onSuccess }: Props) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api<{ token: string; user: User }>(
        `/auth/${isRegister ? 'register' : 'login'}`,
        {
          method: 'POST',
          body: JSON.stringify(isRegister ? { name, email, password } : { email, password }),
        }
      );
      setToken(res.token);
      onSuccess(res.user);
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

        <div className="auth-brand">
          <span className="brand-mark">
            <Play size={14} fill="currentColor" />
          </span>
          <strong>vidora</strong>
        </div>

        <h2>{isRegister ? 'Yangi kanal ochish' : 'Hisobga kirish'}</h2>

        {isRegister && (
          <input
            required
            placeholder="Ismingiz yoki kanal nomi"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
        <input
          required
          type="email"
          placeholder="Email manzil"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          required
          type="password"
          placeholder="Parol (kamida 6 ta belgi)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="primary-btn" disabled={busy}>
          {busy ? 'Kuting...' : isRegister ? 'Ro‘yxatdan o‘tish' : 'Kirish'}
        </button>

        <button
          type="button"
          className="switch-link"
          onClick={() => {
            setIsRegister((v) => !v);
            setError('');
          }}
        >
          {isRegister ? 'Hisobingiz bormi? Kirish' : 'Hisobingiz yo‘qmi? Ro‘yxatdan o‘ting'}
        </button>
      </form>
    </div>
  );
}
