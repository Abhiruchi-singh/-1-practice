import React from 'react';
import { Building2, Globe, IndianRupee, Clock } from 'lucide-react';
import { getAccountStatusLabel } from '../ctwaUtils';

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[#e9edef] bg-[#fafbfc] px-4 py-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#dbeafe] text-[#1d4ed8]">
        <Icon size={16} />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-[#8696a0]">{label}</p>
        <p className="mt-0.5 truncate text-[13px] font-semibold text-[#111b21]">{value || '—'}</p>
      </div>
    </div>
  );
}

export default function AccountDetailsCard({ account }) {
  if (!account?.id) {
    return (
      <div className="rounded-2xl border border-dashed border-[#d1d7db] bg-white p-8 text-center">
        <p className="text-[13px] font-medium text-[#667781]">No ad account details available.</p>
        <p className="mt-1 text-[12px] text-[#8696a0]">Connect your Meta ad account or try refreshing.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#e9edef] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#8696a0]">Business</p>
            <h3 className="mt-1 text-lg font-bold text-[#111b21]">
              {account.business?.name || account.name || 'Ad Account'}
            </h3>
            <p className="mt-1 text-[12px] text-[#667781]">Account ID: {account.account_id || account.id}</p>
          </div>
          <span className="rounded-full bg-[#dbeafe] px-3 py-1 text-[11px] font-bold text-[#1e40af]">
            {getAccountStatusLabel(account.account_status)}
          </span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <DetailRow icon={Building2} label="Ad Account" value={account.id} />
        <DetailRow icon={IndianRupee} label="Currency" value={account.currency} />
        <DetailRow icon={Clock} label="Timezone" value={account.timezone_name} />
        <DetailRow
          icon={Globe}
          label="Business ID"
          value={account.business?.id || '—'}
        />
      </div>
    </div>
  );
}
