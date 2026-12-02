import { PhoneCall } from 'lucide-react';

/**
 * Entry button — campaign-blue brand styling.
 */
export default function AiCallingEntryButton({
  contactCount = 0,
  disabled = false,
  onClick,
}) {
  const labelCount = contactCount.toLocaleString();

  const title = contactCount < 1
    ? 'No contacts in the current status list'
    : `Place AI calls for ${contactCount.toLocaleString()} contacts`;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || contactCount < 1}
      title={title}
      className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#93c5fd] bg-[#1d4ed8] px-3.5 text-[11px] font-semibold text-white shadow-sm shadow-[#1d4ed8]/20 transition-all hover:bg-[#1e40af] hover:shadow-md hover:shadow-[#1d4ed8]/25 disabled:cursor-not-allowed disabled:border-[#e9edef] disabled:bg-[#f1f5f9] disabled:text-[#94a3b8] disabled:shadow-none sm:text-[12px]"
    >
      <PhoneCall size={15} strokeWidth={2.25} className="shrink-0" aria-hidden />
      <span className="truncate">Place call</span>
      {contactCount > 0 ? (
        <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
          {labelCount}
        </span>
      ) : null}
    </button>
  );
}
