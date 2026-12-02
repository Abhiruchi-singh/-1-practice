/** Create Email Template page — guided tour (en). */
export default {
  next: 'Next',
  back: 'Back',
  done: 'Done',
  progress: '{{current}} of {{total}}',
  guidedTourTitle: 'Quick tips for this page',
  help: {
    details: 'Help: template name and subject',
    body: 'Help: email message body',
    preview: 'Help: live preview',
  },
  steps: {
    details: {
      title: '1. Name and subject',
      description:
        'Give your template an internal name (only you see it in the list) and the subject line recipients see in their inbox. Example name: order_confirmation — subject: Your order is on the way!',
    },
    body: {
      title: '2. Write your email',
      description:
        'Compose the message with bold, lists, and links. Use + Add variable to personalize each recipient’s email. Tap “How to use variable?” for a quick visual guide.',
    },
    preview: {
      title: '3. Live preview',
      description:
        'See desktop or mobile layout as you type. The preview updates instantly so you can check subject and body before saving.',
    },
  },
};
