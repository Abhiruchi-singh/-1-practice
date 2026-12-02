/** Create Campaign page — Driver.js guided tour + section help (en). */
export default {
  next: 'Next',
  back: 'Back',
  done: 'Got it!',
  progress: '{{current}} of {{total}}',
  guidedTourTitle: 'Need help? Take a tour',
  help: {
    stepper: 'How do these steps work?',
    template: 'How do I pick a message?',
    contacts: 'How do I add people?',
    schedule: 'How does scheduling work?',
    testing: 'What is a test message?',
    launch: 'How do I launch?',
    preview: 'What is this preview?',
    searchBar: 'How does search work?',
    modeToggle: 'What are these options?',
    scheduleOptions: 'What is the difference?',
    variables: 'What are these fields?',
  },
  steps: {
    stepper: {
      title: 'Your campaign in 5 easy steps',
      description:
        'This bar shows your progress. Each step has a simple task — pick your message, choose who gets it, decide when to send, try it on your phone, and launch! You can click any step to jump back and change things.',
    },
    template: {
      title: '📝 Step 1 — What to send',
      description:
        'This is where you pick the message you want to send. Just scroll through the list and tap the one you like. You\'ll see a live preview on the right showing exactly how it will look on WhatsApp. If your message has blanks to fill in (like a name or offer), you can type them in below.',
    },
    contacts: {
      title: '👥 Step 2 — Who receives it',
      description:
        'Choose the people who should get your message. You can pick contacts one by one from your list, or if you have a lot of people, upload an Excel file with all the numbers. Use the "All" button to filter by groups.',
    },
    schedule: {
      title: '📅 Step 3 — When to send',
      description:
        'Decide when your message goes out. "Send Now" means it goes immediately after you hit launch. "Schedule for Later" lets you pick a specific date and time — perfect for planning ahead!',
    },
    testing: {
      title: '📱 Step 4 — Try it first',
      description:
        'Before sending to everyone, try it on your own phone! Just enter your WhatsApp number and tap "Send Test". You\'ll receive exactly what your audience will see. This step is optional — you can skip it if you\'re confident.',
    },
    launch: {
      title: '🚀 Step 5 — Review & send',
      description:
        'Almost there! Give your campaign a name (so you can find it later), check the summary to make sure everything looks right, and hit Launch. Your messages will start going out right away or at your scheduled time.',
    },
    preview: {
      title: '💬 Live message preview',
      description:
        'This phone mockup shows exactly how your message will appear in WhatsApp. It updates in real time as you make changes — so what you see here is what your audience will receive!',
    },
    searchBar: {
      title: '🔍 Search & filter',
      description:
        'Use this bar to quickly find what you need. Type a name or number to search, use group buttons to filter by team or category, and use "By tag" to filter by labels you\'ve added to contacts.',
    },
    modeToggle: {
      title: '📋 Two ways to add people',
      description:
        '"Select Contacts" lets you pick people one by one from your saved list. "Upload Excel" lets you upload a spreadsheet with many numbers at once — great for large campaigns!',
    },
    scheduleOptions: {
      title: '⏰ Send Now vs Schedule',
      description:
        '"Send Now" delivers your message right after you launch — no waiting. "Schedule for Later" lets you pick a future date and time. Past dates cannot be selected, so your message always goes out on time.',
    },
    variables: {
      title: '✏️ Make your message personal',
      description:
        'Variables like {{1}}, {{2}} are placeholders that get replaced with real details — like your customer\'s name, a session type, or a link. For example, "Hi {{1}}" becomes "Hi Rahul" when sent. Personalized messages get more attention and replies!',
    },
  },
  variables: {
    badge: 'Personalize your message',
    description: 'Fill in the blanks below. Each field replaces a placeholder in your message — like a customer name, offer, or link. This makes your message feel personal and gets more replies!',
    inputHint: 'Type what should appear in place of',
  },
};
