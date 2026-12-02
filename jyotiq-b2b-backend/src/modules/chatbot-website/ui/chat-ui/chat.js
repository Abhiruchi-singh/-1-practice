let config = {
  color: '#2563eb',
  greeting: '👋 Hi! How can we help?',
  widgetId: 'demo-widget'
};

// Listen for messages from the parent window (widget.js)
window.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'WIDGET_INIT') {
    config = event.data.config;
    applyConfig(config);
  }
});

function applyConfig(cfg) {
  document.getElementById('chat-header').style.background = cfg.color;
  // Apply brand color to visitor message bubbles via CSS variable
  document.documentElement.style.setProperty('--brand-color', cfg.color);
  
  // Show greeting if messages area is empty
  const messagesEl = document.getElementById('chat-messages');
  const messageCount = messagesEl.querySelectorAll('.message-wrapper:not(#typing-indicator-wrapper)').length;
  if (messageCount === 0) {
    addMessage('bot', cfg.greeting);
  }
}

// Ensure the default config is applied if no WIDGET_INIT is received
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    const messagesEl = document.getElementById('chat-messages');
    const messageCount = messagesEl.querySelectorAll('.message-wrapper:not(#typing-indicator-wrapper)').length;
    if (messageCount === 0) {
      applyConfig(config);
    }
  }, 100); // Wait a tiny bit for postMessage
});

// Phase 1: hardcoded local data
const FAQ_BANK = [
  {
    keywords: ['return', 'refund', 'money back', 'exchange', 'send back'],
    answer: 'You can return any product within 30 days of purchase. Email returns@yoursite.com to start the process.'
  },
  {
    keywords: ['shipping', 'delivery', 'arrive', 'track', 'order status'],
    answer: 'Standard delivery takes 5–7 business days. You will receive a tracking link by email once your order ships.'
  },
  {
    keywords: ['price', 'cost', 'how much', 'pricing', 'plan', 'subscription'],
    answer: 'Our pricing starts at ₹999/month. Visit our pricing page for the full breakdown.'
  },
  {
    keywords: ['contact', 'support', 'help', 'talk', 'human', 'agent', 'phone'],
    answer: 'You can reach our support team at support@yoursite.com or call us at +91-9876543210.'
  },
  {
    keywords: ['cancel', 'cancellation', 'stop', 'end subscription'],
    answer: 'You can cancel your subscription anytime from your account settings. No cancellation fees apply.'
  },
  {
    keywords: ['hours', 'timing', 'open', 'available', 'working hours'],
    answer: 'Our support team is available Monday to Saturday, 9 AM to 6 PM IST.'
  }
];

const FALLBACK_MESSAGE = 'We could not find an answer to your question. Please contact us directly at +91-9876543210.';

// Phase 2: delete this function entirely and replace with API call
function matchFAQ(userMessage) {
  const normalized = userMessage.toLowerCase().trim();

  for (const faq of FAQ_BANK) {
    const hit = faq.keywords.some(kw => normalized.includes(kw.toLowerCase()));
    if (hit) return faq.answer;
  }

  return FALLBACK_MESSAGE;
}

function addMessage(senderType, content) {
  const messagesEl = document.getElementById('chat-messages');

  const wrapper = document.createElement('div');
  wrapper.classList.add('message-wrapper', senderType);

  if (senderType === 'bot') {
    const avatar = document.createElement('div');
    avatar.classList.add('bot-avatar');
    avatar.innerHTML = `<img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Support&backgroundColor=e2e8f0" alt="Avatar" />`;
    wrapper.appendChild(avatar);
  }

  const bubble = document.createElement('div');
  bubble.classList.add('message-bubble', senderType);
  bubble.textContent = content; // use textContent, never innerHTML (XSS prevention)

  wrapper.appendChild(bubble);
  
  // Insert before typing indicator if it exists
  const typingIndicator = document.getElementById('typing-indicator-wrapper');
  if (typingIndicator) {
    messagesEl.insertBefore(wrapper, typingIndicator);
  } else {
    messagesEl.appendChild(wrapper);
  }

  // Scroll to bottom
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function showTypingIndicator() {
  const wrapper = document.getElementById('typing-indicator-wrapper');
  wrapper.style.display = 'flex';
  
  const messagesEl = document.getElementById('chat-messages');
  messagesEl.appendChild(wrapper);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function hideTypingIndicator() {
  document.getElementById('typing-indicator-wrapper').style.display = 'none';
}

async function sendUserMessage(text) {
  const input = document.getElementById('chat-input');
  if (!text) return;

  input.value = '';
  input.disabled = true;
  document.getElementById('suggested-messages').style.display = 'none';

  // 1. Render visitor message immediately
  addMessage('visitor', text);

  // 2. Show typing indicator
  showTypingIndicator();

  // 3. Wait 1000ms (simulates bot thinking)
  await delay(1000);

  // 4. Get bot response (Phase 1: local. Phase 2: API call)
  const answer = matchFAQ(text);

  // 5. Hide typing indicator, render bot response
  hideTypingIndicator();
  addMessage('bot', answer);

  input.disabled = false;
  input.focus();
}

async function handleSend() {
  const input = document.getElementById('chat-input');
  const text = input.value.trim();
  await sendUserMessage(text);
}

// Event Listeners
document.getElementById('chat-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleSend();
  }
});

document.querySelectorAll('.suggested-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    sendUserMessage(btn.textContent);
  });
});

// Add click listeners to header icons to close the widget using postMessage back to parent
document.getElementById('header-close').addEventListener('click', () => {
  window.parent.postMessage({ type: 'WIDGET_CLOSE' }, '*');
});
