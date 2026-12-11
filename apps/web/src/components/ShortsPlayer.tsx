import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Pause,
  Play,
  Plus,
  Share2,
  ThumbsUp,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { api } from '../api';
import type { CommentItem, User, Video, VideoDetail } from '../types';
import { formatCount, timeAgo } from '../utils/format';
import { Avatar } from './Avatar';

type Props = {
  shorts: Video[];
  initialShortId?: string | null;
  user: User | null;
  onRequireAuth: () => void;
  onOpenChannel: (handle: string) => void;
  onUpdateVideo: (video: Video) => void;
};

export function ShortsPlayer({
  shorts,
  initialShortId,
  user,
  onRequireAuth,
  onOpenChannel,
  onUpdateVideo,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(false);
  const [pausedMap, setPausedMap] = useState<Record<string, boolean>>({});
  const [commentsOpenFor, setCommentsOpenFor] = useState<string | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentText, setCommentText] = useState('');
  const [subscribedMap, setSubscribedMap] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!initialShortId || !shorts.length) return;
    const idx = shorts.findIndex((s) => s.id === initialShortId);
    if (idx >= 0) {
      setActiveIndex(idx);
      const el = containerRef.current?.children[idx] as HTMLElement | undefined;
      el?.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
    }
  }, [initialShortId, shorts.length]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const idx = Number((entry.target as HTMLElement).dataset.index);
          const id = (entry.target as HTMLElement).dataset.id;
          if (!id) continue;
          const vid = videoRefs.current[id];
          if (entry.isIntersecting && entry.intersectionRatio >= 0.65) {
            setActiveIndex(idx);
            if (vid) {
              vid.play().catch(() => {
                vid.muted = true;
                setMuted(true);
                vid.play().catch(() => undefined);
              });
            }
          } else if (vid) {
            vid.pause();
          }
        }
      },
      { root, threshold: [0.65] }
    );

    Array.from(root.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [shorts]);

  const scrollToIndex = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= shorts.length) return;
    const el = containerRef.current?.children[nextIdx] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const togglePlay = (id: string) => {
    const vid = videoRefs.current[id];
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => undefined);
      setPausedMap((m) => ({ ...m, [id]: false }));
    } else {
      vid.pause();
      setPausedMap((m) => ({ ...m, [id]: true }));
    }
  };

  const toggleLike = async (s: Video) => {
    if (!user) return onRequireAuth();
    try {
      const res = await api<{ liked: boolean; likesCount: number }>(`/videos/${s.id}/like`, {
        method: 'POST',
      });
      onUpdateVideo({
        ...s,
        isLiked: res.liked,
        _count: { ...s._count, likes: res.likesCount },
      });
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const openComments = async (s: Video) => {
    setCommentsOpenFor(s.id);
    try {
      const detail = await api<VideoDetail>(`/videos/${s.id}`);
      setComments(detail.comments);
      setSubscribedMap((m) => ({ ...m, [s.authorId]: detail.isSubscribed }));
    } catch {
      setComments([]);
    }
  };

  const sendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return onRequireAuth();
    if (!commentsOpenFor || !commentText.trim()) return;
    try {
      const created = await api<CommentItem>(`/videos/${commentsOpenFor}/comments`, {
        method: 'POST',
        body: JSON.stringify({ text: commentText.trim() }),
      });
      setComments((prev) => [created, ...prev]);
      setCommentText('');
      const target = shorts.find((x) => x.id === commentsOpenFor);
      if (target) {
        onUpdateVideo({
          ...target,
          _count: { ...target._count, comments: target._count.comments + 1 },
        });
      }
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const quickSubscribe = async (authorId: string) => {
    if (!user) return onRequireAuth();
    try {
      const res = await api<{ subscribed: boolean }>(`/channels/${authorId}/subscribe`, {
        method: 'POST',
      });
      setSubscribedMap((m) => ({ ...m, [authorId]: res.subscribed }));
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const shareShort = async (id: string) => {
    const link = `${window.location.origin}/?short=${id}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      alert(link);
    }
  };

  if (!shorts.length) {
    return (
      <div className="empty-box">
        Hali Shorts videolar yuklanmagan. TikTok / Reels uslubidagi birinchi qisqa videoni yuklang!
      </div>
    );
  }

  return (
    <div className="shorts-stage">
      <div className="shorts-feed" ref={containerRef}>
        {shorts.map((s, idx) => {
          const isPaused = Boolean(pausedMap[s.id]);
          const isSubbed = Boolean(subscribedMap[s.authorId]);
          const isOwner = user?.id === s.authorId;

          return (
            <section
              className="short-slide"
              key={s.id}
              data-index={idx}
              data-id={s.id}
            >
              <div className="short-phone">
                <video
                  ref={(el) => {
                    videoRefs.current[s.id] = el;
                  }}
                  src={s.url}
                  loop
                  playsInline
                  muted={muted}
                  onClick={() => togglePlay(s.id)}
                />

                <button
                  type="button"
                  className="short-mute-btn"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}
                >
                  {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                </button>

                {isPaused && (
                  <button
                    type="button"
                    className="short-center-play"
                    onClick={() => togglePlay(s.id)}
                  >
                    <Play size={34} fill="currentColor" />
                  </button>
                )}

                <div className="short-meta-bottom">
                  <div className="short-creator-row">
                    <Avatar
                      name={s.author.name}
                      avatar={s.author.avatar}
                      size="sm"
                      onClick={() => onOpenChannel(s.author.handle)}
                    />
                    <button
                      type="button"
                      className="short-handle"
                      onClick={() => onOpenChannel(s.author.handle)}
                    >
                      @{s.author.handle}
                    </button>
                    {!isOwner && !isSubbed && (
                      <button
                        type="button"
                        className="short-sub-chip"
                        onClick={() => quickSubscribe(s.authorId)}
                      >
                        Obuna
                      </button>
                    )}
                  </div>
                  <h3>{s.title}</h3>
                  {s.description && <p>{s.description}</p>}
                </div>
              </div>

              <div className="short-rail">
                <div className="rail-avatar-wrap">
                  <Avatar
                    name={s.author.name}
                    avatar={s.author.avatar}
                    size="md"
                    onClick={() => onOpenChannel(s.author.handle)}
                  />
                  {!isOwner && !isSubbed && (
                    <button
                      type="button"
                      className="rail-plus"
                      onClick={() => quickSubscribe(s.authorId)}
                      title="Obuna bo‘lish"
                    >
                      <Plus size={12} />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  className={`rail-btn ${s.isLiked ? 'liked' : ''}`}
                  onClick={() => toggleLike(s)}
                >
                  <span>
                    <ThumbsUp size={21} />
                  </span>
                  <small>{formatCount(s._count.likes)}</small>
                </button>

                <button type="button" className="rail-btn" onClick={() => openComments(s)}>
                  <span>
                    <MessageCircle size={21} />
                  </span>
                  <small>{formatCount(s._count.comments)}</small>
                </button>

                <button type="button" className="rail-btn" onClick={() => shareShort(s.id)}>
                  <span>{copiedId === s.id ? <Check size={21} /> : <Share2 size={21} />}</span>
                  <small>{copiedId === s.id ? 'Nusxa' : 'Ulashish'}</small>
                </button>

                <button type="button" className="rail-btn" onClick={() => togglePlay(s.id)}>
                  <span>{isPaused ? <Play size={20} /> : <Pause size={20} />}</span>
                  <small>{isPaused ? 'Davom' : 'Pauza'}</small>
                </button>
              </div>
            </section>
          );
        })}
      </div>

      <div className="shorts-arrows hide-mobile">
        <button
          type="button"
          disabled={activeIndex <= 0}
          onClick={() => scrollToIndex(activeIndex - 1)}
          aria-label="Oldingi Short"
        >
          <ChevronUp size={22} />
        </button>
        <button
          type="button"
          disabled={activeIndex >= shorts.length - 1}
          onClick={() => scrollToIndex(activeIndex + 1)}
          aria-label="Keyingi Short"
        >
          <ChevronDown size={22} />
        </button>
      </div>

      {commentsOpenFor && (
        <div className="short-comments-drawer">
          <div className="drawer-head">
            <h3>Izohlar ({comments.length})</h3>
            <button type="button" onClick={() => setCommentsOpenFor(null)}>
              <X size={18} />
            </button>
          </div>
          <div className="drawer-list">
            {comments.length === 0 ? (
              <p className="muted">Birinchi bo‘lib izoh qoldiring.</p>
            ) : (
              comments.map((c) => (
                <div className="comment-row" key={c.id}>
                  <Avatar name={c.author.name} avatar={c.author.avatar} size="sm" />
                  <div className="comment-body">
                    <div className="comment-head">
                      <span className="comment-author">@{c.author.handle}</span>
                      <span>{timeAgo(c.createdAt)}</span>
                    </div>
                    <p>{c.text}</p>
                  </div>
                </div>
              ))
            )}
          </div>
          <form className="drawer-form" onSubmit={sendComment}>
            <input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Izoh yozing..."
            />
            <button type="submit">Yuborish</button>
          </form>
        </div>
      )}
    </div>
  );
}
