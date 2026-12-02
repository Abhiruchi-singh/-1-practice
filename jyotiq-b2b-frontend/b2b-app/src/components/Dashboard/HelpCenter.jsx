import React, { useMemo } from 'react';
import { HelpCircle, Mail } from 'lucide-react';
import PageWrapper from '../Layout/PageWrapper';
import Modal from '../ui/Modal';
import { useLanguage } from '../../i18n';

const CARD_BORDER = 'border border-[#f0f2f5]';

const FAQ_KEYS = [
  { q: 'helpCenter.faq1Q', a: 'helpCenter.faq1A' },
  { q: 'helpCenter.faq2Q', a: 'helpCenter.faq2A' },
  { q: 'helpCenter.faq3Q', a: 'helpCenter.faq3A' },
  { q: 'helpCenter.faq4Q', a: 'helpCenter.faq4A' },
  { q: 'helpCenter.faq5Q', a: 'helpCenter.faq5A' },
];

export const HelpCenterFaqContent = () => {
  const { t } = useLanguage();
  const items = useMemo(
    () => FAQ_KEYS.map(({ q, a }) => ({ question: t(q), answer: t(a) })),
    [t],
  );

  return (
    <div className="divide-y divide-[#f0f2f5]">
      {items.map((item) => (
        <div key={item.question} className="py-4 first:pt-0 last:pb-0">
          <h3 className="text-[13px] font-semibold text-[#111b21]">{item.question}</h3>
          <p className="mt-1.5 text-[13px] leading-[1.65] text-[#667781]">{item.answer}</p>
        </div>
      ))}
    </div>
  );
};

export const HelpCenterModal = ({ open, onClose }) => {
  const { t } = useLanguage();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('helpCenter.title')}
      subtitle={t('helpCenter.subtitle')}
      size="md"
      bodyClassName="px-5 py-5"
    >
      <HelpCenterFaqContent />
    </Modal>
  );
};

const HelpCenter = () => {
  const { t } = useLanguage();

  return (
    <PageWrapper
      title={t('helpCenter.title')}
      subtitle={t('helpCenter.subtitle')}
      icon={HelpCircle}
    >
      <div className="flex h-full min-h-0 flex-col overflow-y-auto bg-[#f4f6f8]">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 sm:p-5">
          <section className={`rounded-[12px] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.025)] ${CARD_BORDER}`}>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff]">
                <Mail size={18} className="text-[#2563eb]" />
              </div>
              <div>
                <h2 className="text-[15px] font-semibold text-[#111b21]">{t('helpCenter.contactSupport')}</h2>
                <p className="mt-1 text-[13px] leading-[1.6] text-[#667781]">
                  {t('helpCenter.contactSupportDesc')}{' '}
                  <a
                    href="mailto:support@grovit.com"
                    className="font-medium text-[#2563eb] hover:underline"
                  >
                    support@grovit.com
                  </a>
                </p>
              </div>
            </div>
          </section>

          <section className={`rounded-[12px] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.025)] sm:p-6 ${CARD_BORDER}`}>
            <h2 className="text-[15px] font-semibold text-[#111b21]">{t('helpCenter.faqHeading')}</h2>
            <div className="mt-4">
              <HelpCenterFaqContent />
            </div>
          </section>
        </div>
      </div>
    </PageWrapper>
  );
};

export default HelpCenter;
