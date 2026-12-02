/** Create WhatsApp Message Template page — guided tour (en). */
export default {
  next: 'Next',
  back: 'Back',
  done: 'Done',
  progress: '{{current}} of {{total}}',
  guidedTourTitle: 'Quick tips for this page',
  help: {
    header: 'Help: photo or title above message',
    body: 'Help: WhatsApp message text',
    footer: 'Help: bottom line',
    buttons: 'Help: tap buttons',
    review: 'Help: message name and settings',
    preview: 'Help: live preview',
  },
  steps: {
    review: {
      title: '1. Name your WhatsApp message',
      description:
        'Choose a short name only you will see in your list — not sent to customers. Example: daily_horoscope or flat_visit_reminder. Use small English letters and underscores (a_z).',
    },
    header: {
      title: '2. Photo or title on top (optional)',
      description:
        'Pick None if you only want text. Or add a photo, video, PDF, or a short title line above your message. Example: your clinic logo above “Your appointment is confirmed”.',
    },
    body: {
      title: '3. Write what customers will read',
      description:
        'Type your WhatsApp message here — like a normal chat. Example: “Hi Rahul, your property visit is tomorrow at 4 PM.” Optional: tap + Placeholder to personalise with {{name}} or {{city}} (see “How to use placeholder?”).',
    },
    footer: {
      title: '4. Small line at the bottom (optional)',
      description:
        'A tiny line under the message, like “Powered by Your Brand”. You can keep the default line or upgrade later to change or remove it.',
    },
    buttons: {
      title: '5. Buttons customers can tap (optional)',
      description:
        'Add up to 3 buttons — for example “Book now”, “Call me”, or “Yes, interested”. WhatsApp allows a maximum of 3 buttons on one message.',
    },
    preview: {
      title: '6. See it like real WhatsApp',
      description:
        'This phone shows how your message may look while you type. It updates as you add text, photos, footer, and buttons.',
    },
  },
};
