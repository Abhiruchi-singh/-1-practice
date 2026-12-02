import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { BuilderFooterNavPrimaryButton } from './BuilderFooterNav';

export default function BuilderReviewContinueButton({ onClick, disabled, className = '' }) {
  const { t } = useLanguage();

  return (
    <BuilderFooterNavPrimaryButton onClick={onClick} disabled={disabled} className={className}>
      {t('email.advancedBuilder.continueToReview')}
      <ArrowRight size={14} strokeWidth={2.25} aria-hidden />
    </BuilderFooterNavPrimaryButton>
  );
}
