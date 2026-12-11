import React, { useEffect, useState } from 'react';
import { Bell, BellRing, Edit3, Plus } from 'lucide-react';
import { api } from '../api';
import type { ChannelProfile, User, Video } from '../types';
import { formatCount } from '../utils/format';
import { Avatar } from './Avatar';
import { ShortCard, VideoCard } from './VideoCard';

type Props = {
  handleOrId: string;
  user: User | null;
  onRequireAuth: () => void;
  onOpenVideo: (video: Video) => void;
  onOpenShort: (video: Video) => void;
  onOpenChannel: (handle: string) => void;
  onOpenEditProfile: () => void;
  onOpenUpload: () => void;
};

export function ChannelView({
  handleOrId,
  user,
  onRequireAuth,
  onOpenVideo,
  onOpenShort,
  onOpenChannel,
  onOpenEditProfile,
  onOpenUpload,
}: Props) {
  const [channel, setChannel] = useState<ChannelProfile | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [tab, setTab] = useState<'LONG' | 'SHORT'>('LONG');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api<{ channel: ChannelProfile; videos: Video[] }>(`/channels/${encodeURIComponent(handleOrId)}`)
      .then((res) => {
        if (!active) return;
        setChannel(res.channel);
        setVideos(res.videos);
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
  }, [handleOrId, user?.name, user?.handle, user?.bio, user?.avatar]);

  const toggleSubscribe = async () => {
    if (!user) return onRequireAuth();
    if (!channel) return;
    try {
      const res = await api<{ subscribed: boolean; subscribersCount: number }>(
        `/channels/${channel.id}/subscribe`,
        { method: 'POST' }
      );
      setChannel({
        ...channel,
        isSubscribed: res.subscribed,
        _count: { ...channel._count, subscribers: res.subscribersCount },
      });
    } catch (err) {
      alert((err as Error).message);
    }
  };

  if (loading) return <div className="loading-box">Kanal yuklanmoqda...</div>;
  if (error || !channel) return <div className="empty-box">{error || 'Kanal topilmadi'}</div>;

  const isOwner = user?.id === channel.id;
  const longVideos = videos.filter((v) => v.kind === 'LONG');
  const shortVideos = videos.filter((v) => v.kind === 'SHORT');

  return (
    <div className="channel-page">
      <div className="channel-banner" />

      <div className="channel-header">
        <Avatar name={channel.name} avatar={channel.avatar} size="xl" />
        <div className="channel-info">
          <h1>{channel.name}</h1>
          <div className="channel-stats">
            <span>@{channel.handle}</span>
            <span>·</span>
            <span>{formatCount(channel._count.subscribers)} obunachi</span>
            <span>·</span>
            <span>{channel._count.videos} ta video</span>
            <span>·</span>
            <span>{formatCount(channel.totalViews)} ko‘rish</span>
          </div>
          {channel.bio && <p className="channel-bio">{channel.bio}</p>}
        </div>

        <div className="channel-cta">
          {isOwner ? (
            <>
              <button type="button" className="pill-btn" onClick={onOpenEditProfile}>
                <Edit3 size={15} /> Profilni tahrirlash
              </button>
              <button type="button" className="upload-btn" onClick={onOpenUpload}>
                <Plus size={16} /> Video yuklash
              </button>
            </>
          ) : (
            <button
              type="button"
              className={`subscribe-btn ${channel.isSubscribed ? 'subscribed' : ''}`}
              onClick={toggleSubscribe}
            >
              {channel.isSubscribed ? (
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
      </div>

      <div className="channel-tabs">
        <button
          type="button"
          className={tab === 'LONG' ? 'active' : ''}
          onClick={() => setTab('LONG')}
        >
          Videolar ({longVideos.length})
        </button>
        <button
          type="button"
          className={tab === 'SHORT' ? 'active' : ''}
          onClick={() => setTab('SHORT')}
        >
          Shorts ({shortVideos.length})
        </button>
      </div>

      {tab === 'LONG' ? (
        longVideos.length ? (
          <div className="video-grid">
            {longVideos.map((v) => (
              <VideoCard
                key={v.id}
                video={v}
                onOpen={onOpenVideo}
                onOpenChannel={onOpenChannel}
              />
            ))}
          </div>
        ) : (
          <div className="empty-box">Bu kanalda hali oddiy videolar yo‘q.</div>
        )
      ) : shortVideos.length ? (
        <div className="shorts-grid">
          {shortVideos.map((s) => (
            <ShortCard key={s.id} video={s} onOpen={onOpenShort} />
          ))}
        </div>
      ) : (
        <div className="empty-box">Bu kanalda hali Shorts videolar yo‘q.</div>
      )}
    </div>
  );
}
