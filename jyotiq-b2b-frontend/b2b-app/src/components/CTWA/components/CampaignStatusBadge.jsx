import React from 'react';
import {
  CheckCircle,
  PauseCircle,
  PlayCircle,
  XCircle,
  Info,
} from 'lucide-react';
import { getStatusStyle } from '../ctwaUtils';

const ICONS = {
  active: PlayCircle,
  paused: PauseCircle,
  completed: CheckCircle,
  deleted: XCircle,
  unknown: Info,
};

export default function CampaignStatusBadge({ status }) {
  const style = getStatusStyle(status);
  const Icon = ICONS[style.icon] || Info;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.bg} ${style.border} ${style.text}`}
    >
      <Icon size={14} />
      {style.label}
    </span>
  );
}
