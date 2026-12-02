import React, { useState } from 'react';
import emailjs from '@emailjs/browser';
import { CheckCircle, ChevronDown, Loader2, Send, X } from 'lucide-react';

const INPUT_CLS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm transition-all placeholder:text-slate-300 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30';
const LABEL_CLS = 'mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500';

const SUBJECT_OPTIONS = [
  'General Inquiry',
  'Pricing Information',
  'Request Demo',
  'Technical Support',
  'Partnership',
  'other',
];

/**
 * Shared contact / sales form (Contact page + billing upgrade modal).
 */
const ContactSalesForm = ({
  defaultSubject = 'General Inquiry',
  className = '',
  onSubmitted,
}) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    phone: '',
    subject: defaultSubject,
    otherSubject: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      company: '',
      phone: '',
      subject: defaultSubject,
      otherSubject: '',
      message: '',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);

    try {
      const finalSubject = formData.subject === 'other' ? formData.otherSubject : formData.subject;
      const response = await emailjs.send(
        'service_mqkcx79',
        'template_2980ja4',
        {
          from_name: formData.name,
          from_email: formData.email,
          reply_to: formData.email,
          to_email: 'support@grovit.ai',
          name: formData.name,
          email: formData.email,
          company: formData.company || 'Not provided',
          phone: formData.phone || 'Not provided',
          subject: finalSubject,
          message: formData.message,
          time: new Date().toLocaleString(),
          title: `Contact Form: ${finalSubject}`,
        },
        'htB-yfjv2hIb_DspF',
      );

      if (response.status === 200) {
        setSubmitStatus('success');
        onSubmitted?.();
        setTimeout(() => {
          setSubmitStatus(null);
          resetForm();
        }, 3000);
      }
    } catch {
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitStatus === 'success') {
    return (
      <div className={`py-8 flex flex-col items-center gap-3 text-center ${className}`.trim()}>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-500">
          <CheckCircle size={24} />
        </div>
        <h3 className="text-sm font-extrabold text-slate-900">Message Sent!</h3>
        <p className="text-[12px] text-slate-500">
          Thanks for reaching out. We&apos;ll get back to you shortly.
        </p>
        <button
          type="button"
          onClick={() => setSubmitStatus(null)}
          className="mt-1 text-[11px] font-bold text-indigo-600 hover:underline"
        >
          Send another →
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={`space-y-3.5 ${className}`.trim()}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className={LABEL_CLS}>
            Name <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            name="name"
            required
            value={formData.name}
            onChange={handleChange}
            className={INPUT_CLS}
            placeholder="Sarah Smith"
          />
        </div>
        <div>
          <label className={LABEL_CLS}>
            Email <span className="text-red-400">*</span>
          </label>
          <input
            type="email"
            name="email"
            required
            value={formData.email}
            onChange={handleChange}
            className={INPUT_CLS}
            placeholder="sarah@co.com"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className={LABEL_CLS}>Company</label>
          <input
            type="text"
            name="company"
            value={formData.company}
            onChange={handleChange}
            className={INPUT_CLS}
            placeholder="Acme Inc."
          />
        </div>
        <div>
          <label className={LABEL_CLS}>Phone</label>
          <input
            type="text"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            className={INPUT_CLS}
            placeholder="+91 99999..."
          />
        </div>
      </div>

      <div>
        <label className={LABEL_CLS}>Subject</label>
        <div className="relative">
          <select
            name="subject"
            value={formData.subject}
            onChange={handleChange}
            className={`${INPUT_CLS} appearance-none pr-8`}
          >
            {SUBJECT_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option === 'other' ? 'Other' : option}
              </option>
            ))}
          </select>
          <ChevronDown
            size={13}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
        </div>
      </div>

      {formData.subject === 'other' ? (
        <div>
          <label className={LABEL_CLS}>
            Specify subject <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            name="otherSubject"
            required
            value={formData.otherSubject}
            onChange={handleChange}
            className={INPUT_CLS}
            placeholder="Your inquiry..."
          />
        </div>
      ) : null}

      <div>
        <label className={LABEL_CLS}>
          Message <span className="text-red-400">*</span>
        </label>
        <textarea
          name="message"
          required
          rows={4}
          value={formData.message}
          onChange={handleChange}
          className={`${INPUT_CLS} resize-none`}
          placeholder="How can we help you..."
        />
      </div>

      {submitStatus === 'error' ? (
        <div className="flex items-center gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-500">
          <X size={12} /> Could not send message. Please try again.
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-200 transition-all hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? (
          <>
            <Loader2 size={15} className="animate-spin" /> Sending...
          </>
        ) : (
          <>
            <Send size={14} /> Send Message
          </>
        )}
      </button>
    </form>
  );
};

export default ContactSalesForm;
