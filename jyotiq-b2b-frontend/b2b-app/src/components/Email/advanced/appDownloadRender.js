import {
  getBadgeWidths,
  normalizeAppDownloadProps,
  resolveLogoHref,
  showsAndroid,
  showsIos,
  showsLogo,
  showsStoreBadges,
} from './appDownloadConfig';
import { getStoreBadgeSrc } from './storeBadgeAssets';

function esc(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function alignAttr(align) {
  const a = String(align || 'center').toLowerCase();
  if (a === 'left') return 'left';
  if (a === 'right') return 'right';
  return 'center';
}

function renderBadgeCell(href, src, width, gapPx) {
  if (!href?.trim()) return '';
  return `<td align="center" valign="middle" style="padding:0 ${gapPx / 2}px;">
    <a href="${esc(href)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;display:inline-block;">
      <img src="${esc(src)}" alt="" width="${width}" style="display:block;border:0;height:auto;max-width:100%;" />
    </a>
  </td>`;
}

function renderBadgesRow(p) {
  const widths = getBadgeWidths(p.badgeSize);
  const gap = Number(p.gap) || 12;
  const cells = [];
  if (showsIos(p.platform)) {
    cells.push(
      renderBadgeCell(p.iosUrl, getStoreBadgeSrc('ios', { forEmail: true }), widths.ios, gap),
    );
  }
  if (showsAndroid(p.platform)) {
    cells.push(
      renderBadgeCell(
        p.androidUrl,
        getStoreBadgeSrc('android', { forEmail: true }),
        widths.android,
        gap,
      ),
    );
  }
  if (!cells.length) return '';
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="${alignAttr(p.align)}"><tr>${cells.join('')}</tr></table>`;
}

function renderLogoHtml(p) {
  if (!p.logoSrc?.trim()) {
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="${alignAttr(p.align)}" style="padding:8px;">
      <div style="display:inline-block;width:${p.logoWidth}px;height:${p.logoWidth}px;border-radius:16px;background:#f3f4f6;border:2px dashed #d1d5db;"></div>
    </td></tr></table>`;
  }
  const href = resolveLogoHref(p);
  const img = `<img src="${esc(p.logoSrc)}" alt="${esc(p.logoAlt)}" width="${p.logoWidth}" style="display:block;border:0;height:auto;max-width:100%;border-radius:6px;" />`;
  const inner = href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">${img}</a>` : img;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="${alignAttr(p.align)}" style="padding-bottom:${p.gap}px;">${inner}</td></tr></table>`;
}

function renderHeadlineHtml(p, fontFamily) {
  if (!p.showHeadline || !p.headline?.trim()) return '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="${alignAttr(p.align)}" style="padding-bottom:${p.gap}px;font-family:${esc(fontFamily)};font-size:18px;font-weight:700;color:#111b21;line-height:1.3;">
    ${esc(p.headline)}
  </td></tr></table>`;
}

/**
 * Email-safe HTML for the unified app download block.
 */
export function renderAppDownloadHtml(rawProps, settings = {}) {
  const p = normalizeAppDownloadProps(rawProps);
  const font = settings.defaultFontFamily || 'Arial, Helvetica, sans-serif';
  const parts = [];

  parts.push(renderHeadlineHtml(p, font));

  if (showsLogo(p.display)) {
    parts.push(renderLogoHtml(p));
  }

  if (showsStoreBadges(p.display)) {
    parts.push(renderBadgesRow(p));
  }

  if (!parts.filter(Boolean).length) {
    parts.push(renderBadgesRow({ ...p, platform: 'both' }));
  }

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="${alignAttr(p.align)}" style="padding-top:${p.paddingTop}px;padding-bottom:${p.paddingBottom}px;">
    ${parts.join('')}
  </td></tr></table>`;
}
