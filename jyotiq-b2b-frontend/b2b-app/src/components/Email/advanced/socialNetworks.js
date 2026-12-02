/**
 * Social networks for the email builder — brand colors + Simple Icons CDN slugs.
 * @see https://simpleicons.org/
 */

/** @typedef {{ id: string, label: string, slug: string, color: string, defaultUrl: string, aliases?: string[] }} SocialNetworkDef */

/** @type {SocialNetworkDef[]} */
export const SOCIAL_NETWORKS = [
  { id: 'facebook', label: 'Facebook', slug: 'facebook', color: '#1877F2', defaultUrl: 'https://facebook.com/' },
  { id: 'instagram', label: 'Instagram', slug: 'instagram', color: '#E4405F', defaultUrl: 'https://instagram.com/' },
  { id: 'x', label: 'X (Twitter)', slug: 'x', color: '#000000', defaultUrl: 'https://x.com/', aliases: ['twitter'] },
  { id: 'linkedin', label: 'LinkedIn', slug: 'linkedin', color: '#0A66C2', defaultUrl: 'https://linkedin.com/' },
  { id: 'youtube', label: 'YouTube', slug: 'youtube', color: '#FF0000', defaultUrl: 'https://youtube.com/' },
  { id: 'tiktok', label: 'TikTok', slug: 'tiktok', color: '#000000', defaultUrl: 'https://tiktok.com/' },
  { id: 'whatsapp', label: 'WhatsApp', slug: 'whatsapp', color: '#25D366', defaultUrl: 'https://wa.me/' },
  { id: 'telegram', label: 'Telegram', slug: 'telegram', color: '#26A5E4', defaultUrl: 'https://t.me/' },
  { id: 'threads', label: 'Threads', slug: 'threads', color: '#000000', defaultUrl: 'https://threads.net/' },
  { id: 'pinterest', label: 'Pinterest', slug: 'pinterest', color: '#BD081C', defaultUrl: 'https://pinterest.com/' },
  { id: 'snapchat', label: 'Snapchat', slug: 'snapchat', color: '#FFFC00', defaultUrl: 'https://snapchat.com/' },
  { id: 'discord', label: 'Discord', slug: 'discord', color: '#5865F2', defaultUrl: 'https://discord.com/' },
  { id: 'twitch', label: 'Twitch', slug: 'twitch', color: '#9146FF', defaultUrl: 'https://twitch.tv/' },
  { id: 'github', label: 'GitHub', slug: 'github', color: '#181717', defaultUrl: 'https://github.com/' },
  { id: 'reddit', label: 'Reddit', slug: 'reddit', color: '#FF4500', defaultUrl: 'https://reddit.com/' },
  { id: 'bluesky', label: 'Bluesky', slug: 'bluesky', color: '#1185FE', defaultUrl: 'https://bsky.app/' },
  { id: 'mastodon', label: 'Mastodon', slug: 'mastodon', color: '#6364FF', defaultUrl: 'https://mastodon.social/' },
  { id: 'messenger', label: 'Messenger', slug: 'messenger', color: '#0099FF', defaultUrl: 'https://messenger.com/' },
  { id: 'slack', label: 'Slack', slug: 'slack', color: '#4A154B', defaultUrl: 'https://slack.com/' },
  { id: 'spotify', label: 'Spotify', slug: 'spotify', color: '#1DB954', defaultUrl: 'https://open.spotify.com/' },
  { id: 'vimeo', label: 'Vimeo', slug: 'vimeo', color: '#1AB7EA', defaultUrl: 'https://vimeo.com/' },
  { id: 'medium', label: 'Medium', slug: 'medium', color: '#000000', defaultUrl: 'https://medium.com/' },
  { id: 'substack', label: 'Substack', slug: 'substack', color: '#FF6719', defaultUrl: 'https://substack.com/' },
  { id: 'patreon', label: 'Patreon', slug: 'patreon', color: '#000000', defaultUrl: 'https://patreon.com/' },
  { id: 'kick', label: 'Kick', slug: 'kick', color: '#53FC18', defaultUrl: 'https://kick.com/' },
  { id: 'signal', label: 'Signal', slug: 'signal', color: '#3B45FD', defaultUrl: 'https://signal.org/' },
  { id: 'behance', label: 'Behance', slug: 'behance', color: '#1769FF', defaultUrl: 'https://behance.net/' },
  { id: 'dribbble', label: 'Dribbble', slug: 'dribbble', color: '#EA4C89', defaultUrl: 'https://dribbble.com/' },
  { id: 'line', label: 'LINE', slug: 'line', color: '#00C300', defaultUrl: 'https://line.me/' },
  { id: 'wechat', label: 'WeChat', slug: 'wechat', color: '#07C160', defaultUrl: 'https://wechat.com/' },
  { id: 'tumblr', label: 'Tumblr', slug: 'tumblr', color: '#36465D', defaultUrl: 'https://tumblr.com/' },
  { id: 'flickr', label: 'Flickr', slug: 'flickr', color: '#0063DC', defaultUrl: 'https://flickr.com/' },
  { id: 'soundcloud', label: 'SoundCloud', slug: 'soundcloud', color: '#FF5500', defaultUrl: 'https://soundcloud.com/' },
  { id: 'xing', label: 'Xing', slug: 'xing', color: '#006567', defaultUrl: 'https://xing.com/' },
];

const BY_ID = new Map();
const BY_ALIAS = new Map();

SOCIAL_NETWORKS.forEach((net) => {
  BY_ID.set(net.id, net);
  (net.aliases || []).forEach((alias) => BY_ALIAS.set(alias, net));
});

/** @param {string} [networkId] */
export function normalizeSocialNetworkId(networkId) {
  const raw = String(networkId || '').trim().toLowerCase();
  if (!raw) return 'facebook';
  if (BY_ID.has(raw)) return raw;
  const aliased = BY_ALIAS.get(raw);
  if (aliased) return aliased.id;
  return raw;
}

/** @param {string} [networkId] */
export function getSocialNetworkById(networkId) {
  const id = normalizeSocialNetworkId(networkId);
  return BY_ID.get(id) || BY_ALIAS.get(id) || null;
}

/** Pinned Simple Icons package — all slugs verified on jsDelivr (cdn.simpleicons.org 404s for linkedin, slack). */
export const SIMPLE_ICONS_VERSION = '11.14.0';

/**
 * Brand SVG URL for email <img> and builder preview (full-color logo on light tile).
 * @param {string} slug
 */
export function getSocialBrandSvgUrl(slug) {
  const s = String(slug || '').trim();
  if (!s) return null;
  return `https://cdn.jsdelivr.net/npm/simple-icons@${SIMPLE_ICONS_VERSION}/icons/${encodeURIComponent(s)}.svg`;
}

/** @param {string} [networkId] */
export function getSocialIconUrlForNetwork(networkId) {
  const net = getSocialNetworkById(networkId);
  if (!net) return null;
  return getSocialBrandSvgUrl(net.slug);
}

/** @deprecated Use square brand tiles; kept for callers that passed icon hex. */
export function getSocialIconCdnUrl(slug) {
  return getSocialBrandSvgUrl(slug);
}

/** @deprecated Brand SVGs are full-color; no foreground tint. */
export function getSocialIconForeground() {
  return 'ffffff';
}
