import React from 'react';
import { Clapperboard, Flame, History, Home, PlusSquare, ThumbsUp, Tv, User } from 'lucide-react';
import type { NavSection, User as UserType } from '../types';

type Props = {
  section: NavSection;
  collapsed: boolean;
  user: UserType | null;
  onSelect: (section: NavSection) => void;
  onUpload: () => void;
  onOpenMyChannel: () => void;
};

export function Sidebar({
  section,
  collapsed,
  user,
  onSelect,
  onUpload,
  onOpenMyChannel,
}: Props) {
  return (
    <>
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-group">
          <button
            type="button"
            className={section === 'home' ? 'active' : ''}
            onClick={() => onSelect('home')}
          >
            <Home size={20} />
            <span>Bosh sahifa</span>
          </button>
          <button
            type="button"
            className={section === 'shorts' ? 'active' : ''}
            onClick={() => onSelect('shorts')}
          >
            <Clapperboard size={20} />
            <span>Shorts</span>
          </button>
          <button
            type="button"
            className={section === 'trending' ? 'active' : ''}
            onClick={() => onSelect('trending')}
          >
            <Flame size={20} />
            <span>Trendlar</span>
          </button>
          <button
            type="button"
            className={section === 'subscriptions' ? 'active' : ''}
            onClick={() => onSelect('subscriptions')}
          >
            <Tv size={20} />
            <span>Obunalar</span>
          </button>
        </div>

        <hr />

        <div className="sidebar-group">
          {!collapsed && <small>SIZNING KUTUBXONANGIZ</small>}
          <button
            type="button"
            className={section === 'history' ? 'active' : ''}
            onClick={() => onSelect('history')}
          >
            <History size={20} />
            <span>Ko‘rish tarixi</span>
          </button>
          <button
            type="button"
            className={section === 'liked' ? 'active' : ''}
            onClick={() => onSelect('liked')}
          >
            <ThumbsUp size={20} />
            <span>Yoqtirganlar</span>
          </button>
          <button
            type="button"
            className={section === 'channel' ? 'active' : ''}
            onClick={onOpenMyChannel}
          >
            <User size={20} />
            <span>{user ? 'Mening kanalim' : 'Profil'}</span>
          </button>
        </div>
      </aside>

      <nav className="mobile-nav" aria-label="Mobil navigatsiya">
        <button
          type="button"
          className={section === 'home' ? 'active' : ''}
          onClick={() => onSelect('home')}
        >
          <Home size={20} />
          <span>Asosiy</span>
        </button>
        <button
          type="button"
          className={section === 'shorts' ? 'active' : ''}
          onClick={() => onSelect('shorts')}
        >
          <Clapperboard size={20} />
          <span>Shorts</span>
        </button>
        <button type="button" className="mobile-upload" onClick={onUpload}>
          <PlusSquare size={24} />
        </button>
        <button
          type="button"
          className={section === 'subscriptions' ? 'active' : ''}
          onClick={() => onSelect('subscriptions')}
        >
          <Tv size={20} />
          <span>Obunalar</span>
        </button>
        <button
          type="button"
          className={section === 'channel' ? 'active' : ''}
          onClick={onOpenMyChannel}
        >
          <User size={20} />
          <span>Kanal</span>
        </button>
      </nav>
    </>
  );
}
