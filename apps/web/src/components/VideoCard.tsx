import React from 'react';
import { Clapperboard, Play } from 'lucide-react';
import type { Video } from '../types';
import { formatCount, formatDuration, timeAgo } from '../utils/format';
import { Avatar } from './Avatar';

type CardProps = {
  video: Video;
  onOpen: (video: Video) => void;
  onOpenChannel: (handle: string) => void;
};

export function VideoCard({ video, onOpen, onOpenChannel }: CardProps) {
  return (
    <article className="video-card" onClick={() => onOpen(video)}>
      <div className="thumb-wrap">
        {video.thumbnail ? (
          <img className="thumb-media" src={video.thumbnail} alt={video.title} loading="lazy" />
        ) : (
          <video className="thumb-media" src={video.url} preload="metadata" muted playsInline />
        )}
        <span className="duration-badge">
          {video.duration > 0 ? formatDuration(video.duration) : 'HD'}
        </span>
        <span className="play-hover">
          <Play size={22} fill="currentColor" />
        </span>
      </div>

      <div className="card-body">
        <Avatar
          name={video.author.name}
          avatar={video.author.avatar}
          size="md"
          onClick={(e) => {
            e.stopPropagation();
            onOpenChannel(video.author.handle);
          }}
        />
        <div className="card-text">
          <h3>{video.title}</h3>
          <button
            type="button"
            className="author-link"
            onClick={(e) => {
              e.stopPropagation();
              onOpenChannel(video.author.handle);
            }}
          >
            {video.author.name}
          </button>
          <p>
            {formatCount(video.views)} ko‘rish · {timeAgo(video.createdAt)}
          </p>
        </div>
      </div>
    </article>
  );
}

export function ShortCard({
  video,
  onOpen,
}: {
  video: Video;
  onOpen: (video: Video) => void;
}) {
  return (
    <article className="short-card" onClick={() => onOpen(video)}>
      <div className="short-thumb">
        {video.thumbnail ? (
          <img className="thumb-media" src={video.thumbnail} alt={video.title} loading="lazy" />
        ) : (
          <video className="thumb-media" src={video.url} preload="metadata" muted playsInline />
        )}
        <span className="short-pill">
          <Clapperboard size={12} /> Shorts
        </span>
        <div className="short-overlay">
          <h3>{video.title}</h3>
          <span>{formatCount(video.views)} ko‘rish</span>
        </div>
      </div>
    </article>
  );
}
