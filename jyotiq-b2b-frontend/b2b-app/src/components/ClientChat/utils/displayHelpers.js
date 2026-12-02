// ── Helpers ───────────────────────────────────────────────────────────────────
const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const initials = (name) => name ? name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() : '?';
const avatarColor = (id) => 'bg-[#dbeafe] text-[#1e40af]';

export { formatDate, initials, avatarColor };

