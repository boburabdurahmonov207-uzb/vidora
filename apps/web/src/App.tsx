import React, { useCallback, useEffect, useState } from 'react';
import { Clapperboard, Plus, Sparkles } from 'lucide-react';
import { api, getToken, setToken } from './api';
import { AuthModal } from './components/AuthModal';
import { ChannelView } from './components/ChannelView';
import { Header } from './components/Header';
import { ProfileModal } from './components/ProfileModal';
import { ShortsPlayer } from './components/ShortsPlayer';
import { Sidebar } from './components/Sidebar';
import { UploadModal } from './components/UploadModal';
import { ShortCard, VideoCard } from './components/VideoCard';
import { WatchView } from './components/WatchView';
import { CATEGORIES, NavSection, User, Video } from './types';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [section, setSection] = useState<NavSection>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [category, setCategory] = useState<string>('Barchasi');
  const [query, setQuery] = useState('');
  const [videos, setVideos] = useState<Video[]>([]);
  const [homeShorts, setHomeShorts] = useState<Video[]>([]);
  const [loading, setLoading] = useState(false);

  const [watchingId, setWatchingId] = useState<string | null>(null);
  const [activeShortId, setActiveShortId] = useState<string | null>(null);
  const [channelTarget, setChannelTarget] = useState<string | null>(null);
  const [modal, setModal] = useState<'auth' | 'upload' | 'profile' | null>(null);

  // URL parametrlarini tekshirish (?v=..., ?short=..., ?channel=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const v = params.get('v');
    const short = params.get('short');
    const ch = params.get('channel');
    if (v) {
      setWatchingId(v);
    } else if (short) {
      setActiveShortId(short);
      setSection('shorts');
    } else if (ch) {
      setChannelTarget(ch);
      setSection('channel');
    }
  }, []);

  // Sessiyani tiklash
  useEffect(() => {
    if (!getToken()) return;
    api<{ user: User }>('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => setToken(null));
  }, []);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      if (section === 'shorts') {
        const list = await api<Video[]>('/videos?kind=SHORT&limit=50');
        setVideos(list);
      } else if (section === 'trending') {
        const list = await api<Video[]>('/videos?sort=trending&limit=48');
        setVideos(list);
      } else if (section === 'subscriptions') {
        if (!getToken()) {
          setVideos([]);
          setLoading(false);
          return;
        }
        const list = await api<Video[]>('/videos?feed=subscriptions&limit=48');
        setVideos(list);
      } else if (section === 'history') {
        if (!getToken()) {
          setVideos([]);
          setLoading(false);
          return;
        }
        const list = await api<Video[]>('/videos?feed=history&limit=48');
        setVideos(list);
      } else if (section === 'liked') {
        if (!getToken()) {
          setVideos([]);
          setLoading(false);
          return;
        }
        const list = await api<Video[]>('/videos?feed=liked&limit=48');
        setVideos(list);
      } else if (section === 'home') {
        const params = new URLSearchParams();
        if (query) {
          params.set('q', query);
        } else {
          params.set('kind', 'LONG');
        }
        if (category !== 'Barchasi') {
          params.set('category', category);
        }

        const [mainList, shortsList] = await Promise.all([
          api<Video[]>(`/videos?${params.toString()}`),
          query ? Promise.resolve([] as Video[]) : api<Video[]>('/videos?kind=SHORT&limit=12'),
        ]);
        setVideos(mainList);
        setHomeShorts(shortsList);
      }
    } catch {
      setVideos([]);
    } finally {
      setLoading(false);
    }
  }, [section, query, category, user?.id]);

  useEffect(() => {
    if (section !== 'channel' && !watchingId) {
      loadFeed();
    }
  }, [section, watchingId, loadFeed]);

  const openVideo = (video: Video) => {
    if (video.kind === 'SHORT') {
      setWatchingId(null);
      setActiveShortId(video.id);
      setSection('shorts');
      return;
    }
    setWatchingId(video.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openChannel = (handleOrId: string) => {
    setWatchingId(null);
    setChannelTarget(handleOrId);
    setSection('channel');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectSection = (next: NavSection) => {
    setWatchingId(null);
    if (next !== 'shorts') setActiveShortId(null);
    if (next !== 'home') setQuery('');
    setSection(next);
  };

  const handleUploadClick = () => {
    if (!user) setModal('auth');
    else setModal('upload');
  };

  const handleMyChannel = () => {
    if (!user) {
      setModal('auth');
      return;
    }
    openChannel(user.handle);
  };

  const handleCreatedVideo = (created: Video) => {
    if (created.kind === 'SHORT') {
      setHomeShorts((prev) => [created, ...prev]);
      setActiveShortId(created.id);
      setSection('shorts');
    } else {
      setVideos((prev) => [created, ...prev]);
      setWatchingId(created.id);
    }
  };

  const updateVideoInState = (updated: Video) => {
    setVideos((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
    setHomeShorts((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    if (section === 'subscriptions' || section === 'history' || section === 'liked') {
      setSection('home');
    }
  };

  const sectionHeading: Record<NavSection, string> = {
    home: query ? `“${query}” bo‘yicha natijalar` : 'Tavsiya etilgan videolar',
    shorts: 'Shorts',
    trending: 'Hozir trendda',
    subscriptions: 'Obunalar lentasi',
    history: 'Ko‘rish tarixi',
    liked: 'Yoqtirgan videolar',
    channel: 'Kanal',
  };

  const needsAuthPrompt =
    !user && (section === 'subscriptions' || section === 'history' || section === 'liked');

  return (
    <div className="app-shell">
      <Header
        user={user}
        query={query}
        onSearch={(q) => {
          setWatchingId(null);
          setQuery(q);
          setSection('home');
        }}
        onUpload={handleUploadClick}
        onOpenAuth={() => setModal('auth')}
        onLogout={logout}
        onOpenChannel={openChannel}
        onGoHome={() => {
          setWatchingId(null);
          setQuery('');
          setCategory('Barchasi');
          setSection('home');
        }}
        onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
      />

      <div className="app-body">
        <Sidebar
          section={section}
          collapsed={sidebarCollapsed}
          user={user}
          onSelect={selectSection}
          onUpload={handleUploadClick}
          onOpenMyChannel={handleMyChannel}
        />

        <main className={`main-content ${section === 'shorts' && !watchingId ? 'shorts-mode' : ''}`}>
          {watchingId ? (
            <WatchView
              videoId={watchingId}
              user={user}
              onBack={() => setWatchingId(null)}
              onRequireAuth={() => setModal('auth')}
              onSelectVideo={openVideo}
              onOpenChannel={openChannel}
              onDeleted={(id) => {
                setWatchingId(null);
                setVideos((prev) => prev.filter((v) => v.id !== id));
              }}
            />
          ) : section === 'channel' && channelTarget ? (
            <ChannelView
              handleOrId={channelTarget}
              user={user}
              onRequireAuth={() => setModal('auth')}
              onOpenVideo={openVideo}
              onOpenShort={openVideo}
              onOpenChannel={openChannel}
              onOpenEditProfile={() => setModal('profile')}
              onOpenUpload={handleUploadClick}
            />
          ) : section === 'shorts' ? (
            <ShortsPlayer
              shorts={videos}
              initialShortId={activeShortId}
              user={user}
              onRequireAuth={() => setModal('auth')}
              onOpenChannel={openChannel}
              onUpdateVideo={updateVideoInState}
            />
          ) : (
            <>
              {section === 'home' && !query && (
                <>
                  <div className="chips-row">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`chip ${category === cat ? 'active' : ''}`}
                        onClick={() => setCategory(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <section className="hero-banner">
                    <div>
                      <span className="hero-kicker">
                        <Sparkles size={13} /> VIDORA PLATFORMASI
                      </span>
                      <h1>
                        Uzun videolar va <span>Shorts</span> bir joyda.
                      </h1>
                      <p>
                        YouTube kabi chuqur kontent, TikTok va Reels kabi tezkor qisqa videolar.
                        Kanalingizni oching va auditoriyangizni yig‘ing.
                      </p>
                      <div className="hero-cta">
                        <button type="button" className="hero-primary" onClick={handleUploadClick}>
                          <Plus size={16} /> Video yuklash
                        </button>
                        <button
                          type="button"
                          className="hero-secondary"
                          onClick={() => selectSection('shorts')}
                        >
                          <Clapperboard size={16} /> Shorts ko‘rish
                        </button>
                      </div>
                    </div>
                  </section>

                  {homeShorts.length > 0 && category === 'Barchasi' && (
                    <section className="shorts-shelf">
                      <div className="section-head">
                        <h2>
                          <Clapperboard size={20} className="accent-icon" /> Shorts
                        </h2>
                        <button
                          type="button"
                          className="text-link"
                          onClick={() => selectSection('shorts')}
                        >
                          Barchasi →
                        </button>
                      </div>
                      <div className="shorts-row">
                        {homeShorts.map((s) => (
                          <ShortCard key={s.id} video={s} onOpen={openVideo} />
                        ))}
                      </div>
                    </section>
                  )}
                </>
              )}

              <div className="section-head">
                <h2>{sectionHeading[section]}</h2>
                <span>{videos.length} ta video</span>
              </div>

              {needsAuthPrompt ? (
                <div className="empty-box">
                  <p>Bu bo‘limni ko‘rish uchun hisobingizga kiring.</p>
                  <button type="button" className="primary-btn inline" onClick={() => setModal('auth')}>
                    Kirish / Ro‘yxatdan o‘tish
                  </button>
                </div>
              ) : loading ? (
                <div className="loading-box">Yuklanmoqda...</div>
              ) : videos.length > 0 ? (
                <div className="video-grid">
                  {videos.map((v) => (
                    <VideoCard
                      key={v.id}
                      video={v}
                      onOpen={openVideo}
                      onOpenChannel={openChannel}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-box">
                  <p>Hozircha bu yerda videolar yo‘q. Birinchi videoni siz yuklang!</p>
                  <button type="button" className="primary-btn inline" onClick={handleUploadClick}>
                    <Plus size={16} /> Video yuklash
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {modal === 'auth' && (
        <AuthModal onClose={() => setModal(null)} onSuccess={(u) => setUser(u)} />
      )}
      {modal === 'upload' && user && (
        <UploadModal onClose={() => setModal(null)} onCreated={handleCreatedVideo} />
      )}
      {modal === 'profile' && user && (
        <ProfileModal user={user} onClose={() => setModal(null)} onUpdated={setUser} />
      )}
    </div>
  );
}
