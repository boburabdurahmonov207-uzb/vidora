import React from 'react';

type Props = {
  name: string;
  avatar?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  onClick?: (e: React.MouseEvent) => void;
};

export function Avatar({ name, avatar, size = 'md', onClick }: Props) {
  const letter = (name || 'V').trim()[0]?.toUpperCase() || 'V';
  return (
    <span
      className={`avatar-badge avatar-${size} ${onClick ? 'clickable' : ''}`}
      onClick={onClick}
      title={name}
    >
      {avatar ? <img src={avatar} alt={name} /> : letter}
    </span>
  );
}
