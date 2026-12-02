import {
  LayoutDashboard,
  FileText,
  Star,
  Calendar,
  LineChart,
  BarChart3,
  Send,
  MessageSquare,
  Share2,
  Library,
  Activity,
  Users,
  LayoutTemplate,
  LayoutList,
  LayoutGrid,
  Filter,
  PlusCircle,
  List,
  ShoppingCart,
  BookOpen,
  CreditCard,
  User,
  UserPlus,
  SlidersHorizontal,
  History,
  QrCode,
  Layers,
  Tag,
  Mail,
  MessageCircle,
  Megaphone,
  Sparkles,
  Wand2,
  ShieldCheck,
} from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import { TbMessageChatbot } from 'react-icons/tb';

export const railItems = [
  { id: 'Dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'ClientChat', label: 'Customers', icon: Users },
  { id: 'WhatsApp', label: 'WhatsApp', icon: FaWhatsapp },
  { id: 'Email', label: 'Email', icon: Mail },
  { id: 'SMS', label: 'SMS', icon: MessageSquare },
  { id: 'Booking', label: 'Bookings', icon: Calendar },
  { id: 'GrovBot', label: 'GrovBot', icon: TbMessageChatbot },
  { id: 'MetaAds', label: 'Meta Ads', icon: Megaphone },
  { id: 'Analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'More', label: 'More', icon: Layers },
];

export const moduleMapping = {
  ClientChat: 'BOOKINGS_MANAGEMENT',
  Booking: 'BOOKINGS_MANAGEMENT',
  WhatsApp: 'WHATSAPP_MARKETING',
  Email: 'EMAIL_MARKETING',
  SMS: 'SMS_MARKETING',
  Campaigns: 'WHATSAPP_MARKETING',
  GrovBot: 'WHATSAPP_MARKETING',
  MetaAds: 'WHATSAPP_MARKETING',
  Analytics: 'ADVANCE_ANALYTICS',
};

export const submenuByPrimary = {
  ClientChat: {
    title: 'Customers',
    items: [
      { id: 'client-chat-clients', label: 'Clients Chat', icon: MessageSquare },
      { id: 'contact-list', label: 'Contact List', icon: Users },
      { id: 'get-new-contacts', label: 'Get New Contacts', icon: UserPlus },
    ],
  },
  WhatsApp: {
    title: 'WhatsApp',
    items: [
      { id: 'create-template', label: 'Create Template', icon: PlusCircle },
      { id: 'template-list', label: 'Template List', icon: LayoutList },
      { id: 'template-library', label: 'Template Library', icon: BookOpen },
      { id: 'create-campaign', label: 'Create Campaign', icon: Send, dividerBefore: true },
      { id: 'campaign-list', label: 'Campaign List', icon: List },
      { id: 'whatsapp-logs', label: 'Campaign Logs', icon: Activity, dividerBefore: true },
      { id: 'message-logs', label: 'Message Logs', icon: History },
      { id: 'whatsapp-qr-codes', label: 'QR Codes', icon: QrCode, dividerBefore: true },
      { id: 'messaging-settings', label: 'Messaging Settings', icon: ShieldCheck },
    ],
  },
  Email: {
    title: 'Email',
    items: [
      { id: 'email-templates', label: 'Template List', icon: LayoutList },
      { id: 'email-create', label: 'Create Template', icon: PlusCircle, dividerBefore: true },
      { id: 'email-builder', label: 'Template Designer', icon: LayoutGrid },
      { id: 'email-send', label: 'Create Campaign', icon: Send },
      { id: 'email-campaign-list', label: 'Campaign List', icon: List, dividerBefore: true },
      { id: 'email-logs', label: 'Logs', icon: History },
    ],
  },
  SMS: {
    title: 'SMS',
    items: [
      { id: 'sms-templates', label: 'Template List', icon: LayoutList },
      { id: 'sms-create-campaign', label: 'Create Campaign', icon: Send, dividerBefore: true },
      { id: 'sms-campaign-list', label: 'Campaign List', icon: List },
      { id: 'sms-logs', label: 'Logs', icon: History },
    ],
  },
  Campaigns: {
    title: 'WhatsApp',
    items: [
      { id: 'create-template', label: 'Create Template', icon: PlusCircle },
      { id: 'template-list', label: 'Template List', icon: LayoutList },
      { id: 'template-library', label: 'Template Library', icon: BookOpen },
      { id: 'create-campaign', label: 'Create Campaign', icon: Send, dividerBefore: true },
      { id: 'campaign-list', label: 'Campaign List', icon: List },
      { id: 'whatsapp-logs', label: 'Campaign Logs', icon: Activity, dividerBefore: true },
      { id: 'message-logs', label: 'Message Logs', icon: History },
      { id: 'whatsapp-qr-codes', label: 'QR Codes', icon: QrCode, dividerBefore: true },
      { id: 'messaging-settings', label: 'Messaging Settings', icon: ShieldCheck },
    ],
  },
  Booking: {
    title: 'Bookings',
    items: [
      { id: 'booking-dashboard', label: 'Booking Dashboard', icon: LayoutDashboard },
      { id: 'manual-booking', label: 'Manual Booking', icon: PlusCircle },
      { id: 'schedule-management', label: 'Slot Management', icon: SlidersHorizontal },
    ],
  },
  GrovBot: {
    title: 'GrovBot',
    items: [
      { id: 'chatbot-flows', label: 'WhatsApp', icon: FaWhatsapp },
    ]
  },
  MetaAds: {
    title: 'Meta Ads',
    items: [
      { id: 'ctwa-create-campaign', label: 'Create Campaign', icon: PlusCircle },
      { id: 'ctwa-campaigns', label: 'Campaign List', icon: List },
      { id: 'ctwa-account', label: 'Account Overview', icon: LayoutDashboard },
    ]
  },
  Analytics: {
    title: 'Analytics',
    items: [
      { id: 'analytics-advanced-analytics', label: 'Advanced Analytics', icon: Layers },
    ],
  },
  More: {
    title: 'More Tools',
    items: [
      {
        id: 'catalogue-group',
        label: 'Catalogue',
        isGroup: true,
        icon: ShoppingCart,
        items: [
          { id: 'catalogue3', label: 'Catalogue', icon: Layers },
          { id: 'catalogue-offers', label: 'Offers', icon: Tag },
          { id: 'catalogue-designer', label: 'Catalogue Designer', icon: LayoutGrid },
        ]
      },
      {
        id: 'reviews-group',
        label: 'Reviews',
        isGroup: true,
        icon: Star,
        items: [
          { id: 'reviews-dashboard', label: 'Reviews Dashboard', icon: LineChart },
          { id: 'request-flow', label: 'Request Review Flow', icon: Send },
          { id: 'management', label: 'Reviews Management', icon: MessageSquare },
          { id: 'sharing', label: 'Review Sharing', icon: Share2 },
        ]
      },
      {
        id: 'content-group',
        label: 'Content',
        isGroup: true,
        icon: FileText,
        items: [
          { id: 'content-dashboard', label: 'Content Dashboard', icon: LayoutDashboard },
          { id: 'content-editor', label: 'Content Editor', icon: FileText },
          { id: 'content-library', label: 'Content Library', icon: Library },
          { id: 'content-distribution', label: 'Content Distribution', icon: Activity },
        ]
      },
      {
        id: 'ai-studio-group',
        label: 'AI Studio',
        isGroup: true,
        icon: Sparkles,
        items: [
          { id: 'ai-studio-home', label: 'Generate', icon: Wand2 },
          { id: 'ai-studio-history', label: 'History', icon: History },
        ]
      },
      {
        id: 'settings-group',
        label: 'Settings',
        isGroup: true,
        icon: SlidersHorizontal,
        items: [
          { id: 'profile', label: 'My Profile', icon: User },
          { id: 'users', label: 'Users', icon: Users },
          { id: 'billing', label: 'Billing & plan', icon: CreditCard },
          { id: 'pricing', label: 'Plans & Modules', icon: CreditCard },
        ]
      }
    ]
  }
};
