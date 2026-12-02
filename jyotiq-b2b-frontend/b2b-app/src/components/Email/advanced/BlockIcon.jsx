import React from 'react';
import {
  Type,
  AlignLeft,
  Image,
  MousePointerClick,
  Minus,
  MoveVertical,
  Code2,
  Share2,
  Smartphone,
  Apple,
} from 'lucide-react';

const MAP = {
  title: Type,
  paragraph: AlignLeft,
  image: Image,
  button: MousePointerClick,
  divider: Minus,
  spacer: MoveVertical,
  html: Code2,
  social: Share2,
  appStore: Apple,
  playStore: Smartphone,
  appDownload: Smartphone,
};

export default function BlockIcon({ name, size = 20, className = '' }) {
  const Icon = MAP[name] || AlignLeft;
  return <Icon size={size} strokeWidth={1.75} className={className} aria-hidden />;
}
