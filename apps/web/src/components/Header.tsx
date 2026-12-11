import React, { useState } from 'react';
import { LogIn, LogOut, Menu, Play, Plus, Search, User as UserIcon, X } from 'lucide-react';
import type { User } from '../types';
import { Avatar } from './Avatar';

type Props = {
  user: User | null;
  query: string;
  onSearch: (q: string) => void;
  onUpload: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenChannel: (handleOrId: string) => void;
  onGoHome: () => void;
  onToggleSidebar: () => void;
};

export function Header({
  user,
  query,
  onSearch,
  onUpload,
  onOpenAuth,
  onLogout,
  onOpenChannel,
  onGoHome,
  onToggleSidebar,
}: Props) {
  const [input, setInput] = useState(query);
  const [menuOpen, setMenuOpen] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(input.trim());
  };

  const clear = () => {
    setInput('');
    onSearch('');
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn hide-mobile"
          onClick={onToggleSidebar}
          aria-label="Menyu"
        >
          <Menu size={20} />
        </button>
        <button type="button" className="brand" onClick={onGoHome}>
          <span className="brand-mark">
            <Play size={14} fill="currentColor" />
          </span>
          <span>vidora</span>
        </button>
      </div>

      <form className="search-box" onSubmit={submit}>
        <div className="search-input-wrap">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Video, shorts yoki kanal qidiring..."
            aria-label="Qidiruv"
          />
          {input && (
            <button type="button" className="clear-search" onClick={clear} aria-label="Tozalash">
              <X size={15} />
            </button>
          )}
        </div>
        <button type="submit" className="search-submit" aria-label="Qidirish">
          <Search size={18} />
        </button>
      </form>

      <div className="topbar-actions">
        <button type="button" className="upload-btn" onClick={onUpload}>
          <Plus size={18} />
          <span>Yuklash</span>
        </button>

        {user ? (
          <div className="user-menu-wrap">
            <button
              type="button"
              className="user-pill"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Profil menyusi"
            >
              <Avatar name={user.name} avatar={user.avatar} size="sm" />
            </button>

            {menuOpen && (
              <>
                <div className="menu-backdrop" onClick={() => setMenuOpen(false)} />
                <div className="user-dropdown">
                  <div className="dropdown-head">
                    <Avatar name={user.name} avatar={user.avatar} size="md" />
                    <div>
                      <strong>{user.name}</strong>
                      <span>@{user.handle}</span>
                    </div>
                  </div>
                  <hr />
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenChannel(user.handle);
                    }}
                  >
                    <UserIcon size={16} /> Mening kanalim
                  </button>
                  <button
                    type="button"
                    className="danger"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                  >
                    <LogOut size={16} /> Chiqish
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <button type="button" className="signin-btn" onClick={onOpenAuth}>
            <LogIn size={16} />
            <span>Kirish</span>
          </button>
        )}
      </div>
    </header>
  );
}
