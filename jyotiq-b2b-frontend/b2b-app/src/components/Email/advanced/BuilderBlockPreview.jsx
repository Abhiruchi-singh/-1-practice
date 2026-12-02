import React from 'react';
import SocialBrandIcon from './SocialBrandIcon';
import { normalizeSocialNetworkId } from './socialNetworks';
import { ImageIcon } from 'lucide-react';
import AppDownloadBlockPreview from './AppDownloadBlockPreview';
import StoreBadgeImage from './StoreBadgeImage';
import EmailBuilderFormattedText, { getBlockTextStyleProps } from './EmailBuilderFormattedText';

export default function BuilderBlockPreview({ block, linkColor }) {
  const p = block.props || {};

  switch (block.type) {
    case 'title': {
      const size =
        block.props.level === 'h3' ? 'text-lg' : block.props.level === 'h2' ? 'text-xl' : 'text-2xl';
      const textStyle = getBlockTextStyleProps(p);
      return (
        <p
          className={`${size} leading-tight`}
          style={{
            color: textStyle.color,
            textAlign: textStyle.textAlign,
            fontFamily: textStyle.fontFamily,
            fontWeight: textStyle.fontWeight,
            fontStyle: textStyle.fontStyle,
          }}
        >
          <EmailBuilderFormattedText text={p.text || 'Title'} />
        </p>
      );
    }
    case 'paragraph':
      return (
        <p className="text-[13px] leading-relaxed" style={getBlockTextStyleProps(p)}>
          <EmailBuilderFormattedText text={p.text || 'Paragraph'} multiline />
        </p>
      );
    case 'image':
      return p.src ? (
        <img
          src={p.src}
          alt={p.alt || ''}
          className="max-w-full h-auto rounded"
          style={{ width: `${p.width || 100}%`, margin: p.align === 'center' ? '0 auto' : undefined }}
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#d1d5db] bg-[#f9fafb] py-10 text-[#6b7280]">
          <ImageIcon size={28} strokeWidth={1.5} />
          <span className="text-[12px] font-medium">Image — drop or browse in properties</span>
        </div>
      );
    case 'button':
      return (
        <div style={{ textAlign: p.align }}>
          <span
            className="inline-block rounded-md text-[13px] font-semibold"
            style={{
              backgroundColor: p.backgroundColor,
              color: p.textColor,
              padding: `${p.paddingY || 12}px ${p.paddingX || 24}px`,
              borderRadius: p.borderRadius,
            }}
          >
            {p.text || 'Button'}
          </span>
        </div>
      );
    case 'appDownload':
      return <AppDownloadBlockPreview block={block} />;
    case 'appStore':
      return (
        <div style={{ textAlign: p.align }}>
          <StoreBadgeImage store="ios" width={p.width || 140} alt="App Store" />
        </div>
      );
    case 'playStore':
      return (
        <div style={{ textAlign: p.align }}>
          <StoreBadgeImage store="android" width={p.width || 155} alt="Google Play" />
        </div>
      );
    case 'divider':
      return (
        <hr
          style={{
            border: 'none',
            borderTop: `${p.height || 1}px solid ${p.color}`,
            width: `${p.widthPercent || 100}%`,
            margin: '0 auto',
          }}
        />
      );
    case 'spacer':
      return <div style={{ height: p.height || 24 }} aria-hidden />;
    case 'social': {
      const iconSize = Math.min(40, Math.max(20, Number(p.iconSize) || 32));
      const gap = Number(p.gap) || 8;
      const justify =
        p.align === 'center' ? 'center' : p.align === 'right' ? 'flex-end' : 'flex-start';
      return (
        <div
          className="flex flex-wrap items-center"
          style={{ justifyContent: justify, gap }}
        >
          {(p.links || []).map((link, i) => (
            <SocialBrandIcon
              key={`${normalizeSocialNetworkId(link.network)}-${i}`}
              network={link.network}
              size={iconSize}
            />
          ))}
        </div>
      );
    }
    case 'html':
      return (
        <div
          className="text-[12px] text-[#6b7280] rounded border border-[#e5e7eb] bg-[#f9fafb] px-2 py-2 font-mono overflow-hidden"
          dangerouslySetInnerHTML={{ __html: p.code || '<p>HTML</p>' }}
        />
      );
    default:
      return <p className="text-[12px] text-[#9ca3af]">Unknown block</p>;
  }
}
