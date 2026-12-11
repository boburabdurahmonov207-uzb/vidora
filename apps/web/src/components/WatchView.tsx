import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellRing,
  Check,
  Share2,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { api } from '../api';
import type { User, Video, VideoDetail } from '../types';
import { formatCount, formatDuration, timeAgo } from '../utils/format';
import { Avatar } from './Avatar';

type Props = {
  videoId: string;
  user: User | null;
  onBack: () => void;
  onRequireAuth: () => void;
  onSelectVideo: (video: Video) => void;
  onOpenChannel: (handle: string) => void;
  onDeleted: (videoId: string) => void;
};

export function WatchView({
  videoId,
  user,
  onBack,
  onRequireAuth,
  onSelectVideo,
  onOpenChannel,
  onDeleted,
}: Props) {
  const [detail, setDetail] = useState<VideoDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [commentText, setCommentText] = useState('');
  const [posting, setPosting] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setDescExpanded(false);
    api<VideoDetail>(`/videos/${videoId}`)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch((err) => {
        if (active) setError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [videoId]);

  const toggleLike = async () => {
    if (!user) return onRequireAuth();
    if (!detail) return;
    try {
      const res = await api<{ liked: boolean; likesCount: number }>(`/videos/${detail.id}/like`, {
        method: 'POST',
      });
      setDetail({
        ...detail,
        isLiked: res.liked,
        _count: { ...detail._count, likes: res.likesCount },
      });
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const toggleSubscribe = async () => {
    if (!user) return onRequireAuth();
    if (!detail) return;
    try {
      const res = await api<{ subscribed: boolean; subscribersCount: number }>(
        `/channels/${detail.authorId}/subscribe`,
        { method: 'POST' }
      );
      setDetail({
        ...detail,
        isSubscribed: res.subscribed,
        author: {
          ...detail.author,
          _count: { subscribers: res.subscribersCount },
        },
      });
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return onRequireAuth();
    if (!detail || !commentText.trim()) return;
    setPosting(true);
    try {
      const created = await api<VideoDetail['comments'][number]>(`/videos/${detail.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ text: commentText.trim() }),
      });
      setDetail({
        ...detail,
        comments: [created, ...detail.comments],
        _count: { ...detail._count, comments: detail._count.comments + 1 },
      });
      setCommentText('');
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setPosting(false);
    }
  };

  const deleteComment = async (commentId: string) => {
    if (!detail) return;
    try {
      await api(`/videos/${detail.id}/comments/${commentId}`, { method: 'DELETE' });
      setDetail({
        ...detail,
        comments: detail.comments.filter((c) => c.id !== commentId),
        _count: { ...detail._count, comments: Math.max(0, detail._count.comments - 1) },
      });
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const deleteVideo = async () => {
    if (!detail) return;
    if (!confirm('Rostdan ham bu videoni o‘chirmoqchimisiz?')) return;
    try {
      await api(`/videos/${detail.id}`, { method: 'DELETE' });
      onDeleted(detail.id);
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const share = async () => {
    const shareUrl = `${window.location.origin}/?v=${videoId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert(shareUrl);
    }
  };

  if (loading) {
    return (
      <div className="watch-shell">
        <div className="loading-box">Video yuklanmoqda...</div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="watch-shell">
        <button type="button" className="back-pill" onClick={onBack}>
          <ArrowLeft size={16} /> Orqaga
        </button>
        <div className="empty-box">{error || 'Video topilmadi'}</div>
      </div>
    );
  }

  const isOwner = user?.id === detail.authorId;
  const subsCount = detail.author._count?.subscribers ?? 0;

  return (
    <div className="watch-shell">
      <button type="button" className="back-pill" onClick={onBack}>
        <ArrowLeft size={16} /> Bosh sahifaga qaytish
      </button>

      <div className="watch-layout">
        <div className="watch-primary">
          <div className="player-frame">
            <video key={detail.id} src={detail.url} controls autoPlay playsInline />
          </div>

          <h1 className="watch-title">{detail.title}</h1>

          <div className="watch-bar">
            <div className="watch-channel">
              <Avatar
                name={detail.author.name}
                avatar={detail.author.avatar}
                size="lg"
                onClick={() => onOpenChannel(detail.author.handle)}
              />
              <div>
                <button
                  type="button"
                  className="channel-name-btn"
                  onClick={() => onOpenChannel(detail.author.handle)}
                >
                  {detail.author.name}
                </button>
                <span className="sub-count">{formatCount(subsCount)} obunachi</span>
              </div>

              {!isOwner && (
                <button
                  type="button"
                  className={`subscribe-btn ${detail.isSubscribed ? 'subscribed' : ''}`}
                  onClick={toggleSubscribe}
                >
                  {detail.isSubscribed ? (
                    <>
                      <BellRing size={15} /> Obuna bo‘lingan
                    </>
                  ) : (
                    <>
                      <Bell size={15} /> Obuna bo‘lish
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="watch-actions">
              <button
                type="button"
                className={`pill-btn ${detail.isLiked ? 'active' : ''}`}
                onClick={toggleLike}
              >
                <ThumbsUp size={16} />
                <span>{formatCount(detail._count.likes)}</span>
              </button>

              <button type="button" className="pill-btn" onClick={share}>
                {copied ? <Check size={16} /> : <Share2 size={16} />}
                <span>{copied ? 'Nusxalandi' : 'Ulashish'}</span>
              </button>

              {isOwner && (
                <button type="button" className="pill-btn danger" onClick={deleteVideo}>
                  <Trash2 size={16} />
                  <span>O‘chirish</span>
                </button>
              )}
            </div>
          </div>

          <div className="description-box">
            <div className="desc-meta">
              <span>{formatCount(detail.views)} ko‘rish</span>
              <span>·</span>
              <span>{timeAgo(detail.createdAt)}</span>
              {detail.category && (
                <>
                  <span>·</span>
                  <span className="category-tag">{detail.category}</span>
                </>
              )}
            </div>
            {detail.description ? (
              <>
                <p className={descExpanded ? '' : 'clamped'}>{detail.description}</p>
                {detail.description.length > 160 && (
                  <button
                    type="button"
                    className="more-btn"
                    onClick={() => setDescExpanded((v) => !v)}
                  >
                    {descExpanded ? 'Kamroq ko‘rsatish' : 'Davomini o‘qish'}
                  </button>
                )}
              </>
            ) : (
              <p className="muted">Tavsif kiritilmagan.</p>
            )}
          </div>

          <section className="comments-section">
            <h2>{detail._count.comments} ta izoh</h2>

            <form className="comment-form" onSubmit={submitComment}>
              <Avatar name={user?.name || 'M'} avatar={user?.avatar} size="md" />
              <input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={user ? 'Izoh yozing...' : 'Izoh yozish uchun tizimga kiring'}
                onFocus={() => {
                  if (!user) onRequireAuth();
                }}
              />
              <button type="submit" disabled={posting || !commentText.trim()}>
                {posting ? '...' : 'Yuborish'}
              </button>
            </form>

            <div className="comment-list">
              {detail.comments.map((c) => (
                <div className="comment-row" key={c.id}>
                  <Avatar
                    name={c.author.name}
                    avatar={c.author.avatar}
                    size="md"
                    onClick={() => onOpenChannel(c.author.handle)}
                  />
                  <div className="comment-body">
                    <div className="comment-head">
                      <button
                        type="button"
                        className="comment-author"
                        onClick={() => onOpenChannel(c.author.handle)}
                      >
                        @{c.author.handle}
                      </button>
                      <span>{timeAgo(c.createdAt)}</span>
                      {user?.id === c.authorId && (
                        <button
                          type="button"
                          className="comment-del"
                          onClick={() => deleteComment(c.id)}
                          title="O‘chirish"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                    <p>{c.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="watch-related">
          <h3>Keyingi videolar</h3>
          {detail.related.length === 0 ? (
            <p className="muted">Hozircha boshqa videolar yo‘q.</p>
          ) : (
            <div className="related-list">
              {detail.related.map((rv) => (
                <article
                  className="related-card"
                  key={rv.id}
                  onClick={() => onSelectVideo(rv)}
                >
                  <div className="related-thumb">
                    {rv.thumbnail ? (
                      <img src={rv.thumbnail} alt={rv.title} loading="lazy" />
                    ) : (
                      <video src={rv.url} preload="metadata" muted playsInline />
                    )}
                    <span>{rv.duration > 0 ? formatDuration(rv.duration) : 'HD'}</span>
                  </div>
                  <div className="related-meta">
                    <h4>{rv.title}</h4>
                    <p>{rv.author.name}</p>
                    <p>
                      {formatCount(rv.views)} ko‘rish · {timeAgo(rv.createdAt)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
