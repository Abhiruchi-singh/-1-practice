/** Email Create Campaign — Driver.js guided tour (en). */
export default {
  next: 'Next',
  back: 'Back',
  done: 'Got it!',
  progress: '{{current}} of {{total}}',
  guidedTourTitle: 'Need help? Take a tour',
  floatingTip: 'Hint',
  help: {
    stepper: 'How do these steps work?',
    template: 'How do I pick a template?',
    variables: 'What are merge fields?',
    contacts: 'How do I add recipients?',
    searchBar: 'How does search work?',
    modeToggle: 'What are these options?',
    schedule: 'How does scheduling work?',
    scheduleOptions: 'What is the difference?',
    testing: 'What is a test email?',
    launch: 'How do I launch?',
    preview: 'What is this preview?',
    floating: 'Help: navigation bar',
  },
  steps: {
    stepper: {
      title: 'Your email campaign in 5 steps',
      description:
        'This bar shows your progress. Pick a template, choose who receives it, schedule delivery, send a test email, then launch. Click any completed step to go back and edit.',
    },
    template: {
      title: 'Step 1 — Choose a template',
      description:
        'Select an email template from your library. The live preview on the right updates as you choose. If the template has merge fields like {{name}}, you will fill them on the next screen.',
    },
    variables: {
      title: 'Step 1 — Personalize merge fields',
      description:
        'These values apply to every email in the campaign (for example a date or offer code). Per-recipient details can be added in step 2 using contacts or Excel.',
    },
    contacts: {
      title: 'Step 2 — Who receives it',
      description:
        'Only contacts with an email address are shown. Select people from your list, or switch to Excel upload for bulk recipients with optional per-row variables.',
    },
    searchBar: {
      title: 'Search contacts',
      description: 'Type a name or email to quickly find people in your contact list.',
    },
    modeToggle: {
      title: 'Two ways to add recipients',
      description:
        '"Select contacts" picks people from your saved list. "Upload Excel" imports many rows at once — download the sample sheet first for the correct columns.',
    },
    schedule: {
      title: 'Step 3 — When to send',
      description:
        'Send now delivers right after launch. Schedule for later lets you pick a date and time for the campaign to start.',
    },
    scheduleOptions: {
      title: 'Send now vs schedule',
      description:
        '"Send now" starts delivery immediately after you launch. "Schedule for later" uses the date and time you pick — past dates are not allowed.',
    },
    testing: {
      title: 'Step 4 — Try it first',
      description:
        'Send one test email to yourself using the same template and merge values. This step is optional but helps you verify subject, body, and formatting.',
    },
    launch: {
      title: 'Step 5 — Review & launch',
      description:
        'Name your campaign, review the summary, then launch. Instant campaigns send right away; scheduled ones start at your chosen time.',
    },
    preview: {
      title: 'Live email preview',
      description:
        'See how the email looks in desktop or mobile inbox view. The preview updates when you change the template or merge field values.',
    },
    floating: {
      title: 'Navigate your campaign',
      description:
        'Use Previous and Continue to move between steps. Tap Hint anytime to replay this tour or get help on the current section.',
    },
  },
};
