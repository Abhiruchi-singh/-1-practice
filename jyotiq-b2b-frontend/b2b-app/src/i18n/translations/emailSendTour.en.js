/** Send Email page — guided tour (en). */
export default {
  next: 'Next',
  back: 'Back',
  done: 'Done',
  progress: '{{current}} of {{total}}',
  guidedTourTitle: 'Hint — how to send email',
  floatingTip: 'Hint',
  help: {
    recipient: 'Help: recipient',
    template: 'Help: choose template',
    merge: 'Help: merge fields',
    send: 'Help: send button',
  },
  steps: {
    recipient: {
      title: '1. Who receives this email?',
      description:
        'Enter the recipient’s name and email address. These are used only for this send — they are not saved to a contact list.',
    },
    template: {
      title: '2. Pick a template',
      description:
        'Choose from your saved templates. Each card shows the subject line and how many merge fields it uses. Use search to find a template quickly.',
    },
    merge: {
      title: '3. Fill merge fields',
      description:
        'Templates with placeholders like {{name}} need a value for this recipient. Fill every field — they are substituted into the subject and body when you send.',
    },
    send: {
      title: '4. Send when ready',
      description:
        'Use the floating Send button at the bottom. It lights up when recipient, template, and merge fields are complete. Tap Hint anytime to replay this tour.',
    },
  },
};
