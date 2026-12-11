export type VideoKind = 'LONG' | 'SHORT';

export type PublicAuthor = {
  id: string;
  name: string;
  handle: string;
  avatar?: string | null;
  _count?: {
    subscribers: number;
  };
};

export type User = {
  id: string;
  name: string;
  handle: string;
  email?: string;
  avatar?: string | null;
  bio?: string;
  _count?: {
    subscribers: number;
    subscriptions: number;
    videos: number;
  };
};

export type CommentItem = {
  id: string;
  text: string;
  createdAt: string;
  authorId: string;
  author: PublicAuthor;
};

export type Video = {
  id: string;
  title: string;
  description: string;
  url: string;
  publicId?: string | null;
  thumbnail?: string | null;
  duration: number;
  width?: number | null;
  height?: number | null;
  kind: VideoKind;
  category: string;
  views: number;
  createdAt: string;
  authorId: string;
  author: PublicAuthor;
  _count: {
    likes: number;
    comments: number;
  };
  isLiked?: boolean;
};

export type VideoDetail = Video & {
  isSubscribed: boolean;
  comments: CommentItem[];
  related: Video[];
};

export type ChannelProfile = {
  id: string;
  name: string;
  handle: string;
  avatar?: string | null;
  bio: string;
  createdAt: string;
  totalViews: number;
  isSubscribed: boolean;
  _count: {
    subscribers: number;
    subscriptions: number;
    videos: number;
  };
};

export type NavSection =
  | 'home'
  | 'shorts'
  | 'trending'
  | 'subscriptions'
  | 'history'
  | 'liked'
  | 'channel';

export const CATEGORIES = [
  'Barchasi',
  'Texnologiya',
  'Musiqa',
  "O'yinlar",
  "Ta'lim",
  'Sport',
  'Vlog',
  'Kino',
  'Boshqa',
] as const;
