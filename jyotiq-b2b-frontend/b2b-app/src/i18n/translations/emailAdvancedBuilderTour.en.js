/** Visual Email Builder — guided tour (en). */
export default {
  next: 'Next',
  back: 'Back',
  done: 'Got it!',
  progress: '{{current}} of {{total}}',
  guidedTourTitle: 'Need help? Take a tour',
  floatingTip: 'Hint',
  help: {
    toolbar: 'What is this bar?',
    canvas: 'How do I design the email?',
    sidebarTabs: 'What are these tabs?',
    content: 'How do I add blocks?',
    rows: 'How do I add rows?',
    settings: 'What can I change here?',
    reviewFooter: 'How do I finish?',
  },
  steps: {
    toolbar: {
      title: 'Preview toolbar',
      description:
        'See row and block counts, email width, and alignment. Undo and redo changes on the right, and switch desktop or mobile preview width.',
    },
    canvas: {
      title: 'Design canvas',
      description:
        'This is your email. Drag rows and blocks here, click to select, and reorder content. The preview uses your Settings colors and width.',
    },
    sidebarTabs: {
      title: 'Sidebar — Content, Rows, Settings',
      description:
        'Content adds blocks (title, image, button, and more). Rows adds column layouts. Settings controls overall width, colors, and fonts.',
    },
    content: {
      title: 'Content blocks',
      description:
        'Drag a block onto the canvas or click to insert it. Use Add app download for store badges and links in one section.',
    },
    rows: {
      title: 'Row layouts',
      description:
        'Pick a layout (full width, two columns, and more), then drag it onto the canvas or click to add a row at the bottom.',
    },
    settings: {
      title: 'Email settings',
      description:
        'Set content width (for example 600px), outer background, card color, default font, and link color. These apply to the whole template.',
    },
    reviewFooter: {
      title: 'Review and save',
      description:
        'When your layout is ready, tap Review to name your template, set the subject, and preview the inbox view. Tap Hint anytime to replay this tour.',
    },
  },
};
