import React, { useState, useEffect } from 'react';
import { SlidersHorizontal, Save, Loader2, Plus, X } from 'lucide-react';
import PageWrapper from '../Layout/PageWrapper';
import { getBusinessPillars, upsertBusinessPillars } from '../../services/designStudioService';
import { useToast } from '../shared/Toast';

const CHANNEL_OPTIONS = ['whatsapp', 'instagram', 'email', 'sms'];

const ColorChip = ({ color, onRemove }) => (
  <div className="flex items-center gap-1.5 rounded-full border border-[#e9edef] bg-white px-2 py-1">
    <span className="h-4 w-4 rounded-full border border-[#e9edef]" style={{ background: color }} />
    <span className="text-[11px] font-medium text-[#3b4a54]">{color}</span>
    <button type="button" onClick={onRemove} className="text-[#8696a0] hover:text-[#e53935]">
      <X size={11} />
    </button>
  </div>
);

const Field = ({ label, children }) => (
  <div className="flex flex-col gap-1.5">
    <label className="text-[12px] font-semibold text-[#3b4a54]">{label}</label>
    {children}
  </div>
);

const BrandSettingsPage = () => {
  const toast = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [colorInput, setColorInput] = useState('');

  const [form, setForm] = useState({
    industry: '',
    brandTone: '',
    brandColors: [],
    segmentName: '',
    demographics: { age_range: '', gender: '', location: '' },
    psychographics: { interests: '', values: '' },
    painPoints: { challenges: '' },
    usps: '',
    preferredChannels: [],
    websiteUrl: '',
  });

  useEffect(() => {
    getBusinessPillars()
      .then((data) => {
        if (!data) return;
        setForm({
          industry: data.industry ?? '',
          brandTone: data.brand_tone ?? '',
          brandColors: Array.isArray(data.brand_colors)
            ? data.brand_colors
            : JSON.parse(data.brand_colors || '[]'),
          segmentName: data.segment_name ?? '',
          demographics: {
            age_range: data.demographics?.age ?? data.demographics?.age_range ?? '',
            gender: data.demographics?.gender ?? '',
            location: data.demographics?.location ?? '',
          },
          psychographics: {
            interests: (data.psychographics?.interests ?? []).join(', '),
            values: (data.psychographics?.values ?? []).join(', '),
          },
          painPoints: {
            challenges: (data.pain_points?.challenges ?? data.painPoints?.challenges ?? []).join(', '),
          },
          usps: (data.usps ?? []).join('\n'),
          preferredChannels: data.preferred_channels ?? [],
          websiteUrl: data.website_url ?? '',
        });
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setNested = (parent, key, value) =>
    setForm((f) => ({ ...f, [parent]: { ...f[parent], [key]: value } }));

  const addColor = () => {
    const hex = colorInput.trim();
    if (!hex || form.brandColors.includes(hex)) return;
    setField('brandColors', [...form.brandColors, hex]);
    setColorInput('');
  };

  const toggleChannel = (ch) => {
    setField('preferredChannels',
      form.preferredChannels.includes(ch)
        ? form.preferredChannels.filter((c) => c !== ch)
        : [...form.preferredChannels, ch]
    );
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload = {
        industry: form.industry,
        brandTone: form.brandTone,
        brandColors: form.brandColors,
        segmentName: form.segmentName,
        demographics: {
          age_range: form.demographics.age_range,
          gender: form.demographics.gender,
          location: form.demographics.location,
        },
        psychographics: {
          interests: form.psychographics.interests.split(',').map((s) => s.trim()).filter(Boolean),
          values: form.psychographics.values.split(',').map((s) => s.trim()).filter(Boolean),
        },
        painPoints: {
          challenges: form.painPoints.challenges.split(',').map((s) => s.trim()).filter(Boolean),
        },
        usps: form.usps.split('\n').map((s) => s.trim()).filter(Boolean),
        preferredChannels: form.preferredChannels,
        websiteUrl: form.websiteUrl,
      };
      await upsertBusinessPillars(payload);
      toast.success('Brand settings saved!');
    } catch (err) {
      toast.error(err.message || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <PageWrapper icon={SlidersHorizontal} title="Brand Settings" subtitle="Configure your brand profile to reduce interruptions during generation.">
        <div className="flex h-full items-center justify-center">
          <Loader2 size={28} className="animate-spin text-[#1d4ed8]" />
        </div>
      </PageWrapper>
    );
  }

  const inputCls = 'w-full rounded-lg border border-[#e9edef] bg-white px-3 py-2 text-[13px] text-[#111b21] outline-none transition-colors focus:border-[#93c5fd] focus:ring-2 focus:ring-[#dbeafe] placeholder:text-[#94a3b8]';

  return (
    <PageWrapper
      icon={SlidersHorizontal}
      title="Brand Settings"
      subtitle="Configure your brand profile to reduce interruptions during generation."
      iconWrapperClassName="bg-[#f5f3ff]"
      iconProps={{ className: 'text-[#7C5CFC]' }}
      contentClass="overflow-y-auto"
      headerRight={
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center gap-2 rounded-lg bg-[#1d4ed8] px-4 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-[#1e40af] disabled:opacity-60 transition-colors"
        >
          {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} strokeWidth={2.2} />}
          {isSaving ? 'Saving…' : 'Save Changes'}
        </button>
      }
    >
      <div className="mx-auto max-w-2xl space-y-6 px-6 py-6">

        {/* ─── Brand Identity ─── */}
        <section className="rounded-2xl border border-[#e9edef] bg-white p-5 shadow-[0_1px_3px_rgba(11,20,26,0.06)]">
          <h2 className="mb-4 text-[15px] font-semibold text-[#111b21]">Brand Identity</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Industry">
              <input className={inputCls} placeholder="e.g. Spiritual Jewelry" value={form.industry} onChange={(e) => setField('industry', e.target.value)} />
            </Field>
            <Field label="Brand Tone">
              <input className={inputCls} placeholder="e.g. Calm, Encouraging" value={form.brandTone} onChange={(e) => setField('brandTone', e.target.value)} />
            </Field>
          </div>

          <div className="mt-4">
            <Field label="Brand Colors">
              <div className="flex flex-wrap gap-2 mb-2">
                {form.brandColors.map((c) => (
                  <ColorChip key={c} color={c} onRemove={() => setField('brandColors', form.brandColors.filter((x) => x !== c))} />
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={colorInput || '#1d4ed8'}
                  onChange={(e) => setColorInput(e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded-lg border border-[#e9edef] p-0.5"
                />
                <input
                  className={`${inputCls} flex-1`}
                  placeholder="#C87533"
                  value={colorInput}
                  onChange={(e) => setColorInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addColor()}
                />
                <button type="button" onClick={addColor} className="flex items-center gap-1 rounded-lg border border-[#e9edef] px-3 py-2 text-[12px] font-medium text-[#3b4a54] hover:bg-[#f0f2f5]">
                  <Plus size={13} /> Add
                </button>
              </div>
            </Field>
          </div>

          <div className="mt-4">
            <Field label="Website URL">
              <input className={inputCls} placeholder="https://example.com" value={form.websiteUrl} onChange={(e) => setField('websiteUrl', e.target.value)} />
            </Field>
          </div>
        </section>

        {/* ─── Target Audience ─── */}
        <section className="rounded-2xl border border-[#e9edef] bg-white p-5 shadow-[0_1px_3px_rgba(11,20,26,0.06)]">
          <h2 className="mb-4 text-[15px] font-semibold text-[#111b21]">Target Audience</h2>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Segment Name">
              <input className={inputCls} placeholder="e.g. Busy Moms" value={form.segmentName} onChange={(e) => setField('segmentName', e.target.value)} />
            </Field>
            <Field label="Gender">
              <input className={inputCls} placeholder="e.g. female" value={form.demographics.gender} onChange={(e) => setNested('demographics', 'gender', e.target.value)} />
            </Field>
            <Field label="Age Range">
              <input className={inputCls} placeholder="e.g. 28-45" value={form.demographics.age_range} onChange={(e) => setNested('demographics', 'age_range', e.target.value)} />
            </Field>
            <Field label="Location">
              <input className={inputCls} placeholder="e.g. Urban India" value={form.demographics.location} onChange={(e) => setNested('demographics', 'location', e.target.value)} />
            </Field>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <Field label="Interests (comma-separated)">
              <input className={inputCls} placeholder="mindfulness, yoga, self-care" value={form.psychographics.interests} onChange={(e) => setNested('psychographics', 'interests', e.target.value)} />
            </Field>
            <Field label="Values (comma-separated)">
              <input className={inputCls} placeholder="peace, family, self-care" value={form.psychographics.values} onChange={(e) => setNested('psychographics', 'values', e.target.value)} />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Pain Points / Challenges (comma-separated)">
              <input className={inputCls} placeholder="lack of time for self-care, work-life balance stress" value={form.painPoints.challenges} onChange={(e) => setNested('painPoints', 'challenges', e.target.value)} />
            </Field>
          </div>
        </section>

        {/* ─── Offers & USPs ─── */}
        <section className="rounded-2xl border border-[#e9edef] bg-white p-5 shadow-[0_1px_3px_rgba(11,20,26,0.06)]">
          <h2 className="mb-4 text-[15px] font-semibold text-[#111b21]">USPs & Offers</h2>
          <Field label="Unique Selling Points (one per line)">
            <textarea rows={3} className={inputCls + ' resize-none'} placeholder={"Copper grounding bracelets\nHandcrafted spiritual jewelry"} value={form.usps} onChange={(e) => setField('usps', e.target.value)} />
          </Field>
        </section>

        {/* ─── Channels ─── */}
        <section className="rounded-2xl border border-[#e9edef] bg-white p-5 shadow-[0_1px_3px_rgba(11,20,26,0.06)]">
          <h2 className="mb-4 text-[15px] font-semibold text-[#111b21]">Preferred Channels</h2>
          <div className="flex flex-wrap gap-2">
            {CHANNEL_OPTIONS.map((ch) => {
              const selected = form.preferredChannels.includes(ch);
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => toggleChannel(ch)}
                  className={`rounded-full border px-4 py-1.5 text-[12px] font-medium capitalize transition-all
                    ${selected ? 'border-[#1d4ed8] bg-[#dbeafe] text-[#1d4ed8]' : 'border-[#e9edef] bg-white text-[#667781] hover:border-[#93c5fd]'}`}
                >
                  {ch}
                </button>
              );
            })}
          </div>
        </section>

      </div>
    </PageWrapper>
  );
};

export default BrandSettingsPage;
