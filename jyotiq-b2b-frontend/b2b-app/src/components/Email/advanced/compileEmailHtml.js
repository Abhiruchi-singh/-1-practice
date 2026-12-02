import { DEFAULT_SETTINGS } from './constants';
import { getStoreBadgeSrc } from './storeBadgeAssets';
import { embedDesignInHtml } from './designMarker';
import { renderAppDownloadHtml } from './appDownloadRender';
import { renderEmailBuilderInlineHtml } from './emailBuilderTextFormat';
import {
  getSocialIconUrlForNetwork,
  getSocialNetworkById,
  normalizeSocialNetworkId,
} from './socialNetworks';

function esc(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function alignAttr(align) {
  const a = String(align || 'left').toLowerCase();
  if (a === 'center') return 'center';
  if (a === 'right') return 'right';
  return 'left';
}

function cellPad(props) {
  const top = Number(props?.paddingTop ?? 0);
  const bottom = Number(props?.paddingBottom ?? 0);
  return `padding-top:${top}px;padding-bottom:${bottom}px;`;
}

function blockFontFamily(props, settings) {
  return esc(props?.fontFamily || settings.defaultFontFamily);
}

function blockFontWeight(props, fallback = 'normal') {
  return esc(props?.fontWeight || fallback);
}

function blockFontStyle(props) {
  return esc(props?.fontStyle || 'normal');
}

function renderTitle(block, settings) {
  const p = block.props;
  const tag = ['h1', 'h2', 'h3'].includes(p.level) ? p.level : 'h1';
  const size = Number(p.fontSize) || (tag === 'h1' ? 28 : tag === 'h2' ? 22 : 18);
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="${alignAttr(p.align)}" style="${cellPad(p)}">
    <${tag} style="margin:0;font-family:${blockFontFamily(p, settings)};font-size:${size}px;line-height:1.25;font-weight:${blockFontWeight(p, 'bold')};font-style:${blockFontStyle(p)};color:${esc(p.color)};text-align:${alignAttr(p.align)};">${renderEmailBuilderInlineHtml(p.text)}</${tag}>
  </td></tr></table>`;
}

function renderParagraph(block, settings) {
  const p = block.props;
  const lineStyle = `margin:0 0 8px 0;font-family:${blockFontFamily(p, settings)};font-weight:${blockFontWeight(p)};font-style:${blockFontStyle(p)};`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="${alignAttr(p.align)}" style="${cellPad(p)}font-family:${blockFontFamily(p, settings)};font-size:${Number(p.fontSize) || 15}px;line-height:${Number(p.lineHeight) || 1.6};font-weight:${blockFontWeight(p)};font-style:${blockFontStyle(p)};color:${esc(p.color)};text-align:${alignAttr(p.align)};">
    ${String(p.text || '')
      .split('\n')
      .map((line) => `<p style="${lineStyle}">${renderEmailBuilderInlineHtml(line)}</p>`)
      .join('')}
  </td></tr></table>`;
}

function renderImage(block) {
  const p = block.props;
  if (!p.src) {
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="${alignAttr(p.align)}" style="${cellPad(p)}">
      <div style="background:#f3f4f6;border:2px dashed #d1d5db;border-radius:8px;padding:32px;text-align:center;color:#6b7280;font-family:Arial,sans-serif;font-size:13px;">Image placeholder</div>
    </td></tr></table>`;
  }
  const width = Math.min(100, Math.max(10, Number(p.width) || 100));
  const img = `<img src="${esc(p.src)}" alt="${esc(p.alt)}" width="${width}%" style="display:block;max-width:100%;height:auto;border:0;outline:none;text-decoration:none;" />`;
  const inner = p.href
    ? `<a href="${esc(p.href)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">${img}</a>`
    : img;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="${alignAttr(p.align)}" style="${cellPad(p)}">${inner}</td></tr></table>`;
}

function renderButton(block, settings) {
  const p = block.props;
  const radius = Number(p.borderRadius) || 6;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="${alignAttr(p.align)}" style="${cellPad(p)}">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="${alignAttr(p.align)}"><tr>
      <td align="center" bgcolor="${esc(p.backgroundColor)}" style="border-radius:${radius}px;background-color:${esc(p.backgroundColor)};">
        <a href="${esc(p.href)}" target="_blank" style="display:inline-block;padding:${Number(p.paddingY) || 12}px ${Number(p.paddingX) || 24}px;font-family:${esc(settings.defaultFontFamily)};font-size:${Number(p.fontSize) || 15}px;font-weight:600;color:${esc(p.textColor)};text-decoration:none;border-radius:${radius}px;">${esc(p.text)}</a>
      </td>
    </tr></table>
  </td></tr></table>`;
}

function renderStoreBadge(block, badgeSrc) {
  const p = block.props;
  const w = Number(p.width) || 140;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="${alignAttr(p.align)}" style="${cellPad(p)}">
    <a href="${esc(p.href)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;display:inline-block;">
      <img src="${esc(badgeSrc)}" alt="" width="${w}" style="display:block;border:0;height:auto;max-width:100%;" />
    </a>
  </td></tr></table>`;
}

function renderDivider(block) {
  const p = block.props;
  const w = Math.min(100, Math.max(10, Number(p.widthPercent) || 100));
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="${cellPad(p)}">
    <table role="presentation" width="${w}%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="border-top:${Number(p.height) || 1}px solid ${esc(p.color)};font-size:0;line-height:0;">&nbsp;</td>
    </tr></table>
  </td></tr></table>`;
}

function renderSpacer(block) {
  const h = Math.max(4, Number(block.props?.height) || 24);
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td height="${h}" style="height:${h}px;font-size:0;line-height:0;">&nbsp;</td></tr></table>`;
}

function renderHtml(block) {
  const p = block.props;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="${cellPad(p)}">${p.code || ''}</td></tr></table>`;
}

function renderSocial(block, settings) {
  const p = block.props;
  const size = Number(p.iconSize) || 32;
  const gap = Number(p.gap) || 8;
  const links = Array.isArray(p.links) ? p.links : [];
  const cells = links
    .map((link) => {
      const networkId = normalizeSocialNetworkId(link.network);
      const meta = getSocialNetworkById(networkId);
      const iconUrl = getSocialIconUrlForNetwork(networkId);
      const alt = esc(meta?.label || networkId);
      const pad = Math.max(3, Math.round(size * 0.15));
      const inner = iconUrl
        ? `<img src="${esc(iconUrl)}" width="${size}" height="${size}" alt="${alt}" style="display:block;border:0;border-radius:6px;width:${size}px;height:${size}px;object-fit:contain;background:#ffffff;padding:${pad}px;box-sizing:border-box;border:1px solid #e5e7eb;" />`
        : `<span style="display:inline-block;width:${size}px;height:${size}px;line-height:${size}px;border-radius:6px;background:#f3f4f6;color:#64748b;text-align:center;font-family:Arial,sans-serif;font-size:${Math.round(size * 0.4)}px;font-weight:bold;border:1px solid #e5e7eb;">${esc(alt.charAt(0))}</span>`;
      return `<td style="padding:0 ${gap / 2}px;vertical-align:middle;">
        <a href="${esc(link.url)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;text-decoration:none;line-height:0;">${inner}</a>
      </td>`;
    })
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="${alignAttr(p.align)}" style="${cellPad(p)}">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="${alignAttr(p.align)}"><tr>${cells}</tr></table>
  </td></tr></table>`;
}

function renderBlock(block, settings) {
  switch (block.type) {
    case 'title':
      return renderTitle(block, settings);
    case 'paragraph':
      return renderParagraph(block, settings);
    case 'image':
      return renderImage(block);
    case 'button':
      return renderButton(block, settings);
    case 'appDownload':
      return renderAppDownloadHtml(block.props, settings);
    case 'appStore':
      return renderStoreBadge(block, getStoreBadgeSrc('ios', { forEmail: true }));
    case 'playStore':
      return renderStoreBadge(block, getStoreBadgeSrc('android', { forEmail: true }));
    case 'divider':
      return renderDivider(block);
    case 'spacer':
      return renderSpacer(block);
    case 'html':
      return renderHtml(block);
    case 'social':
      return renderSocial(block, settings);
    default:
      return '';
  }
}

function renderColumn(column, settings, contentWidth) {
  const blocksHtml = column.blocks.map((b) => renderBlock(b, settings)).join('');
  const width = Number(column.widthPercent) || 100;
  return `<td width="${width}%" valign="top" style="width:${width}%;vertical-align:top;padding:0 8px;">
    ${blocksHtml || `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:24px 8px;font-family:Arial,sans-serif;font-size:12px;color:#9ca3af;text-align:center;border:2px dashed #e5e7eb;border-radius:6px;">&nbsp;</td></tr></table>`}
  </td>`;
}

function renderRow(row, settings, contentWidth) {
  const cols = row.columns.map((c) => renderColumn(c, settings, contentWidth)).join('');
  return `<table role="presentation" width="${contentWidth}" cellpadding="0" cellspacing="0" border="0" align="center" style="max-width:${contentWidth}px;width:100%;margin:0 auto;background-color:${esc(settings.contentBackgroundColor)};">
    <tr>${cols}</tr>
  </table>`;
}

/**
 * Compile design JSON to email-safe HTML document (without design marker).
 * @param {import('./designDocument').Design} design
 */
export function compileEmailHtml(design) {
  const settings = { ...DEFAULT_SETTINGS, ...(design?.settings || {}) };
  const contentWidth = Math.min(800, Math.max(320, Number(settings.contentWidth) || 600));
  const align = settings.contentAlign === 'left' ? 'left' : 'center';
  const rows = Array.isArray(design?.rows) ? design.rows : [];
  const rowsHtml = rows.length
    ? rows.map((row) => renderRow(row, settings, contentWidth)).join('')
    : `<table role="presentation" width="${contentWidth}" align="center" cellpadding="0" cellspacing="0"><tr><td style="padding:48px 24px;font-family:Arial,sans-serif;font-size:14px;color:#9ca3af;text-align:center;border:2px dashed #d1d5db;">Empty template</td></tr></table>`;

  return `<!DOCTYPE html>
<html lang="${esc(settings.language || 'en')}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>Email Template</title>
  <style type="text/css">
    body { margin:0 !important; padding:0 !important; width:100% !important; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
    table { border-collapse:collapse; mso-table-lspace:0pt; mso-table-rspace:0pt; }
    img { -ms-interpolation-mode:bicubic; border:0; outline:none; text-decoration:none; }
    a { color:${esc(settings.linkColor)}; }
    @media only screen and (max-width: 620px) {
      .email-container { width:100% !important; }
      .stack-column { display:block !important; width:100% !important; max-width:100% !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${esc(settings.backgroundColor)};font-family:${esc(settings.defaultFontFamily)};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${esc(settings.backgroundColor)}">
    <tr>
      <td align="${align}" style="padding:24px 12px;">
        <table role="presentation" class="email-container" width="${contentWidth}" cellpadding="0" cellspacing="0" border="0" align="${align}" style="max-width:${contentWidth}px;width:100%;">
          <tr>
            <td bgcolor="${esc(settings.contentBackgroundColor)}" style="background-color:${esc(settings.contentBackgroundColor)};">
              ${rowsHtml}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function compileForSave(design) {
  const html = compileEmailHtml(design);
  return embedDesignInHtml(html, design);
}
