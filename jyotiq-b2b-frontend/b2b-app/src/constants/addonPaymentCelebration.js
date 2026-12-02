import { BarChart3, Crown, Globe, Mail, MessageSquareText, ShoppingBag } from 'lucide-react';
import {
  ADDON_FEATURE_KEYS,
  FOOTER_ADDON_FEATURE,
  WATERMARK_ADDON_FEATURE,
} from './addonFeatures.js';
import { ANALYTICS_MODULE_PURCHASE_KEY } from './analyticsModuleAddon.js';
import { CATALOG_MODULE_PURCHASE_KEY } from './catalogModuleAddon.js';
import { EMAIL_MODULE_PURCHASE_KEY } from './emailModuleAddon.js';
import { SMS_MODULE_PURCHASE_KEY } from './smsModuleAddon.js';

/** UI config for post-payment celebration modal (modules + features). */
export const ADDON_PAYMENT_CELEBRATIONS = {
  [CATALOG_MODULE_PURCHASE_KEY]: {
    theme: 'catalog',
    icon: ShoppingBag,
    title: 'Catalogue Unlocked!',
    subtitle: 'Your service catalogue is live. Start listing services and accepting bookings.',
    navigateTo: '/dashboard/orders/catalogue3',
  },
  [EMAIL_MODULE_PURCHASE_KEY]: {
    theme: 'email',
    icon: Mail,
    title: 'Email Marketing Unlocked!',
    subtitle: 'Create templates, launch campaigns, and reach clients directly in their inbox.',
    navigateTo: '/dashboard/email/templates',
  },
  [SMS_MODULE_PURCHASE_KEY]: {
    theme: 'sms',
    icon: MessageSquareText,
    title: 'SMS Marketing Unlocked!',
    subtitle: 'Import DLT templates, launch campaigns, and reach clients instantly on their phones.',
    navigateTo: '/dashboard/sms/templates',
  },
  [ANALYTICS_MODULE_PURCHASE_KEY]: {
    theme: 'analytics',
    icon: BarChart3,
    title: 'Advanced Analytics Unlocked!',
    subtitle: 'Explore campaign insights and make smarter, data-driven growth decisions.',
    navigateTo: '/dashboard/analytics/overview',
  },
  [ADDON_FEATURE_KEYS.FOOTER]: {
    theme: 'footer',
    icon: MessageSquareText,
    title: 'Footer Customization Unlocked!',
    subtitle: 'Customize your WhatsApp template footer and make every message truly yours.',
    navigateTo: FOOTER_ADDON_FEATURE.returnPath,
  },
  [ADDON_FEATURE_KEYS.WATERMARK]: {
    theme: 'watermark',
    icon: Crown,
    title: 'Watermark Removed!',
    subtitle: 'Share clean, professional review cards without the GroVIT watermark.',
    navigateTo: WATERMARK_ADDON_FEATURE.returnPath,
  },
  [ADDON_FEATURE_KEYS.LANGUAGE_PT]: {
    theme: 'language',
    icon: Globe,
    title: 'Portuguese Language Unlocked!',
    subtitle: 'Your dashboard is ready in Portuguese — switch language anytime from the top bar.',
    navigateTo: null,
  },
  [ADDON_FEATURE_KEYS.LANGUAGE_ES]: {
    theme: 'language',
    icon: Globe,
    title: 'Spanish Language Unlocked!',
    subtitle: 'Your dashboard is ready in Spanish — switch language anytime from the top bar.',
    navigateTo: null,
  },
};

export function getAddonPaymentCelebration(featureKey) {
  return ADDON_PAYMENT_CELEBRATIONS[featureKey] ?? null;
}

/** @deprecated Use getAddonPaymentCelebration */
export const getModulePaymentCelebration = getAddonPaymentCelebration;
