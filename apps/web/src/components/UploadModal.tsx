import React, { useState } from 'react';
import { Clapperboard, Film, Image as ImageIcon, Link2, UploadCloud, X } from 'lucide-react';
import { api, CloudinarySignResponse, uploadFileToCloudinary } from '../api';
import { CATEGORIES, Video, VideoKind } from '../types';
import { formatDuration, readVideoMetadata } from '../utils/format';

type Props = {
  onClose: () => void;
  onCreated: (video: Video) => void;
};

export function UploadModal({ onClose, onCreated }: Props) {
  const [mode, setMode] = useState<'file' | 'url'>('file');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [thumbUrl, setThumbUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [kind, setKind] = useState<VideoKind>('LONG');
  const [category, setCategory] = useState<string>('Texnologiya');
  const [meta, setMeta] = useState<{ duration: number; width: number; height: number }>({
    duration: 0,
    width: 0,
    height: 0,
  });
  const [progress, setProgress] = useState<number>(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (file: File | null) => {
    setVideoFile(file);
    setError('');
    if (!file) return;

    if (!title) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }

    const info = await readVideoMetadata(file);
    setMeta(info);

    // Vertikal yoki 65 soniyadan qisqa bo'lsa Shorts ni tavsiya qilamiz
    if ((info.height > info.width && info.width > 0) || (info.duration > 0 && info.duration <= 65)) {
      setKind('SHORT');
    } else {
      setKind('LONG');
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'file' && !videoFile) {
      setError('Iltimos, video faylini tanlang');
      return;
    }
    if (mode === 'url' && !videoUrl.trim()) {
      setError('Iltimos, video havolasini (URL) kiriting');
      return;
    }
    if (!title.trim()) {
      setError('Video sarlavhasini kiriting');
      return;
    }

    setBusy(true);
    setProgress(0);

    try {
      let finalUrl = videoUrl.trim();
      let publicId: string | undefined;
      let duration = meta.duration;
      let width = meta.width || undefined;
      let height = meta.height || undefined;
      let finalThumb = thumbUrl.trim() || undefined;

      if (mode === 'file' && videoFile) {
        const videoSign = await api<CloudinarySignResponse>('/uploads/signature', {
          method: 'POST',
          body: JSON.stringify({ kind }),
        });

        const uploaded = await uploadFileToCloudinary(videoFile, videoSign, setProgress);
        finalUrl = uploaded.secure_url;
        publicId = uploaded.public_id;
        if (uploaded.duration) duration = Math.round(uploaded.duration);
        if (uploaded.width) width = uploaded.width;
        if (uploaded.height) height = uploaded.height;
      }

      if (thumbFile) {
        const thumbSign = await api<CloudinarySignResponse>('/uploads/signature', {
          method: 'POST',
          body: JSON.stringify({ kind: 'THUMBNAIL' }),
        });
        const uploadedThumb = await uploadFileToCloudinary(thumbFile, thumbSign);
        finalThumb = uploadedThumb.secure_url;
      }

      const created = await api<Video>('/videos', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          url: finalUrl,
          publicId,
          thumbnail: finalThumb,
          duration,
          width,
          height,
          kind,
          category,
        }),
      });

      onCreated(created);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <form className="modal-card upload-modal" onSubmit={submit}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Yopish">
          <X size={18} />
        </button>

        <div className="modal-title-row">
          <UploadCloud size={26} className="accent-icon" />
          <div>
            <h2>Video yuklash studiyasi</h2>
            <p>Uzun video (YouTube) yoki qisqa Shorts (TikTok/Reels) joylang</p>
          </div>
        </div>

        <div className="segmented">
          <button
            type="button"
            className={mode === 'file' ? 'active' : ''}
            onClick={() => setMode('file')}
          >
            <UploadCloud size={15} /> Fayl yuklash
          </button>
          <button
            type="button"
            className={mode === 'url' ? 'active' : ''}
            onClick={() => setMode('url')}
          >
            <Link2 size={15} /> Video URL orqali
          </button>
        </div>

        {mode === 'file' ? (
          <label className="drop-zone">
            <input
              type="file"
              accept="video/*"
              onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
            />
            {videoFile ? (
              <div className="file-chosen">
                <strong>{videoFile.name}</strong>
                <span>
                  {(videoFile.size / (1024 * 1024)).toFixed(1)} MB
                  {meta.duration > 0 ? ` · ${formatDuration(meta.duration)}` : ''}
                  {meta.width > 0 ? ` · ${meta.width}×${meta.height}` : ''}
                </span>
              </div>
            ) : (
              <span>Video faylini tanlang (MP4, WebM, MOV)</span>
            )}
          </label>
        ) : (
          <div className="field-group">
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://.../video.mp4"
            />
            <input
              type="url"
              value={thumbUrl}
              onChange={(e) => setThumbUrl(e.target.value)}
              placeholder="Muqova rasm URL (ixtiyoriy)"
            />
          </div>
        )}

        <div className="kind-picker">
          <button
            type="button"
            className={kind === 'LONG' ? 'active' : ''}
            onClick={() => setKind('LONG')}
          >
            <Film size={16} />
            <div>
              <strong>Uzun video</strong>
              <small>YouTube uslubi (16:9)</small>
            </div>
          </button>
          <button
            type="button"
            className={kind === 'SHORT' ? 'active' : ''}
            onClick={() => setKind('SHORT')}
          >
            <Clapperboard size={16} />
            <div>
              <strong>Shorts</strong>
              <small>TikTok / Reels (9:16)</small>
            </div>
          </button>
        </div>

        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Video sarlavhasi"
          maxLength={140}
        />

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Video haqida tavsif..."
          rows={3}
        />

        <div className="two-col">
          <label className="select-wrap">
            <span>Kategoriya</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.filter((c) => c !== 'Barchasi').map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="thumb-picker">
            <ImageIcon size={16} />
            <span>{thumbFile ? thumbFile.name : 'Muqova rasm (ixtiyoriy)'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setThumbFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        {busy && mode === 'file' && (
          <div className="progress-wrap">
            <div className="progress-bar">
              <div style={{ width: `${progress}%` }} />
            </div>
            <span>{progress < 100 ? `Yuklanmoqda: ${progress}%` : 'Saqlanmoqda...'}</span>
          </div>
        )}

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="primary-btn" disabled={busy}>
          {busy ? 'Nashr qilinmoqda...' : 'Nashr qilish'}
        </button>
      </form>
    </div>
  );
}
