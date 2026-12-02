(function() {
  const WIDGET_CONFIG = {
    widgetId: 'demo-widget',
    color: '#2563eb', // Sleek modern blue
    greeting: '👋 Hi! How can we help?',
    chatUiUrl: 'http://127.0.0.1:5500/chat-ui/index.html'
  };

  // Step 1 — Inject CSS into <head>
  const style = document.createElement('style');
  style.id = '_cw_styles';
  style.textContent = `
    #_cw_bubble {
      position: fixed;
      bottom: 24px;
      right: 24px;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: ${WIDGET_CONFIG.color};
      cursor: pointer;
      z-index: 999999;
      box-shadow: 0 4px 16px rgba(0,0,0,0.25);
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    #_cw_bubble:hover {
      transform: scale(1.08);
      box-shadow: 0 6px 20px rgba(0,0,0,0.3);
    }
    #_cw_bubble svg {
      width: 24px;
      height: 24px;
      fill: #ffffff;
      transition: transform 0.2s ease, opacity 0.2s ease;
    }
    #_cw_iframe {
      position: fixed;
      bottom: 96px;
      right: 24px;
      width: 370px;
      height: 520px;
      border: none;
      border-radius: 16px;
      background-color: #ffffff;
      z-index: 999998;
      box-shadow: 0 8px 32px rgba(0,0,0,0.15);
      display: none;
      transition: opacity 0.2s ease, transform 0.2s ease;
      opacity: 0;
      transform: translateY(10px);
    }
    #_cw_iframe.open {
      display: block;
      /* Small delay for display: block to apply before animating opacity/transform */
      animation: _cw_fade_in 0.2s forwards ease-out;
    }
    @keyframes _cw_fade_in {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `;
  document.head.appendChild(style);

  // SVG Icons
  const iconChat = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z"/></svg>';
  const iconClose = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>';

  // Step 2 — Create and append the bubble <div>
  const bubble = document.createElement('div');
  bubble.id = '_cw_bubble';
  bubble.innerHTML = iconChat;
  document.body.appendChild(bubble);

  // Step 3 — Create and append the <iframe>
  const iframe = document.createElement('iframe');
  iframe.id = '_cw_iframe';
  iframe.src = WIDGET_CONFIG.chatUiUrl;
  iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
  iframe.setAttribute('title', 'Chat Support');
  document.body.appendChild(iframe);

  // Step 4 — Toggle open/close on bubble click
  let isOpen = false;
  bubble.addEventListener('click', () => {
    isOpen = !isOpen;
    if (isOpen) {
      iframe.classList.add('open');
      bubble.innerHTML = iconClose;
    } else {
      iframe.classList.remove('open');
      // Remove any inline display style so the CSS class can take over again
      iframe.style.display = '';
      bubble.innerHTML = iconChat;
    }
  });

  // Step 5 — Send config to iframe via postMessage after iframe loads
  iframe.addEventListener('load', () => {
    iframe.contentWindow.postMessage({
      type: 'WIDGET_INIT',
      config: WIDGET_CONFIG
    }, '*');
  });

  // Step 6 — Listen for messages from the iframe (e.g. to close the widget)
  window.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'WIDGET_CLOSE') {
      isOpen = false;
      iframe.classList.remove('open');
      iframe.style.display = '';
      bubble.innerHTML = iconChat;
    }
  });

})();
