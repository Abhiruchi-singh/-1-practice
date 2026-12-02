import React from 'react';
import { ImageIcon } from 'lucide-react';
import {
  getBadgeWidths,
  normalizeAppDownloadProps,
  showsAndroid,
  showsIos,
  showsLogo,
  showsStoreBadges,
} from './appDownloadConfig';
import StoreBadgeImage from './StoreBadgeImage';

export default function AppDownloadBlockPreview({ block }) {
  const p = normalizeAppDownloadProps(block.props);
  const widths = getBadgeWidths(p.badgeSize);
  const alignStyle = { textAlign: p.align };

  return (
    <div className="space-y-3" style={alignStyle}>
      {p.showHeadline && p.headline ? (
        <p className="text-[17px] font-bold leading-snug text-[#111b21]">{p.headline}</p>
      ) : null}

      {showsLogo(p.display) ? (
        <div className="flex justify-center" style={{ justifyContent: p.align === 'left' ? 'flex-start' : p.align === 'right' ? 'flex-end' : 'center' }}>
          {p.logoSrc ? (
            <img
              src={p.logoSrc}
              alt={p.logoAlt}
              style={{ width: p.logoWidth, maxWidth: '100%' }}
              className="rounded-md shadow-sm"
            />
          ) : (
            <div
              className="flex flex-col items-center justify-center rounded-md border-2 border-dashed border-[#d1d5db] bg-[#f9fafb] text-[#9ca3af]"
              style={{ width: p.logoWidth, height: p.logoWidth }}
            >
              <ImageIcon size={22} />
              <span className="mt-1 text-[9px] font-medium">App logo</span>
            </div>
          )}
        </div>
      ) : null}

      {showsStoreBadges(p.display) ? (
        <div
          className="flex flex-wrap items-center gap-3"
          style={{
            justifyContent:
              p.align === 'left' ? 'flex-start' : p.align === 'right' ? 'flex-end' : 'center',
          }}
        >
          {showsIos(p.platform) ? (
            <StoreBadgeImage
              store="ios"
              width={widths.ios}
              alt="Download on the App Store"
            />
          ) : null}
          {showsAndroid(p.platform) ? (
            <StoreBadgeImage
              store="android"
              width={widths.android}
              alt="Get it on Google Play"
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
