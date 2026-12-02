import React from 'react';
import { Image, Megaphone } from 'lucide-react';

export default function AdsPlaceholder() {
  return (
    <div className="rounded-xl border-2 border-dashed border-[#e9edef] bg-gradient-to-b from-[#fafbfc] to-white px-6 py-10 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eff6ff] text-[#1d4ed8]">
        <Image size={22} />
      </div>
      <p className="text-[14px] font-bold text-[#111b21]">No ads listed yet</p>
      <p className="mx-auto mt-1 max-w-md text-[12px] leading-relaxed text-[#667781]">
        Ads are the creative people see — photo, message, and WhatsApp button. Create ads when you
        launch a campaign or when the list API is connected.
      </p>
      <div className="mx-auto mt-4 flex max-w-sm items-center justify-center gap-2 rounded-lg border border-[#e9edef] bg-white px-3 py-2 text-[10px] text-[#8696a0]">
        <Megaphone size={12} className="shrink-0 text-[#1d4ed8]" />
        Ad list & create APIs coming from backend
      </div>
    </div>
  );
}
