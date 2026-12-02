const { v4: uuidv4 } = require('uuid');
const widgetRepository = require('./widget.repository');
// NOTE: redis-client lives in the main branch. Stubbed out here until merge.
const AppError = require('../../../common/errors/app-error');
const env = require('../../../config/env');

// No-op cache helpers (Redis unavailable on this branch)
const getCache = async (_key) => null;
const setCache = async (_key, _val, _ttl) => {};
const delCache = async (_key) => {};


const createWidget = async (tenantId, payload) => {
  const widgetData = {
    ...payload,
    uuid: uuidv4(),
    tenantId
  };
  return widgetRepository.createWidget(widgetData);
};

const getWidgetByUuid = async (uuid) => {
  const cacheKey = `widget:config:${uuid}`;
  const cached = await getCache(cacheKey);

  if (cached) {
    return JSON.parse(cached);
  }

  const widget = await widgetRepository.getWidgetByUuid(uuid);
  if (!widget) {
    throw new AppError('Widget not found.', 404, '04');
  }

  // Cache it
  await setCache(cacheKey, JSON.stringify(widget), 300);

  return widget;
};

const listWidgets = async (tenantId) => {
  return widgetRepository.getWidgetsByTenantId(tenantId);
};

const updateWidget = async (uuid, tenantId, payload) => {
  const widget = await widgetRepository.getWidgetByUuid(uuid);
  if (!widget) {
    throw new AppError('Widget not found.', 404, '04');
  }

  // Ensure widget belongs to tenant
  if (widget.tenant_id !== tenantId) {
    throw new AppError('Unauthorized access to widget.', 403, '06');
  }

  const updated = await widgetRepository.updateWidget(widget.id, payload);

  // Bust cache
  await delCache(`widget:config:${uuid}`);
  await delCache(`widget:bundle:${uuid}`);

  return updated;
};

const deleteWidget = async (uuid, tenantId) => {
  const widget = await widgetRepository.getWidgetByUuid(uuid);
  if (!widget) {
    throw new AppError('Widget not found.', 404, '04');
  }

  // Ensure widget belongs to tenant
  if (widget.tenant_id !== tenantId) {
    throw new AppError('Unauthorized access to widget.', 403, '06');
  }

  await widgetRepository.deleteWidget(widget.id);

  // Bust cache
  await delCache(`widget:config:${uuid}`);
  await delCache(`widget:bundle:${uuid}`);

  return { success: true };
};

const getEmbedScript = async (uuid) => {
  const widget = await widgetRepository.getWidgetByUuid(uuid);
  if (!widget) {
    throw new AppError('Widget not found.', 404, '04');
  }

  const scriptUrl = `${process.env.API_URL || 'http://localhost:4000'}/w/${uuid}.js`;
  const scriptTag = `<!-- Start of Chat Widget Script -->
<script type="text/javascript">
var ChatWidget_LoadStart = new Date();
(function() {
  var s1 = document.createElement("script"), s0 = document.getElementsByTagName("script")[0];
  s1.async = true;
  s1.src = "${scriptUrl}";
  s1.charset = "UTF-8";
  if (s0 && s0.parentNode) {
    s0.parentNode.insertBefore(s1, s0);
  } else {
    document.head.appendChild(s1);
  }
})();
</script>
<!-- End of Chat Widget Script -->`.trim();

  return {
    scriptUrl,
    scriptTag
  };
};

const getWidgetJsBundle = async (uuid) => {
  const cacheKey = `widget:bundle:${uuid}`;
  const cached = await getCache(cacheKey);

  if (cached) {
    return cached;
  }

  const widget = await getWidgetByUuid(uuid);

  const jsBundle = `
(function() {
  const WIDGET_CONFIG = {
    widgetUuid: '${widget.uuid}',
    color: '${widget.brand_color || '#6366f1'}',
    greeting: '${widget.greeting_msg || 'Hello! How can we help you today?'}',
    chatUiUrl: '${env.chatUiUrl}'
  };

  // Step 1 — Inject CSS into <head>
  const style = document.createElement('style');
  style.id = '_cw_styles';
  style.textContent = \`
    #_cw_bubble {
      position: fixed;
      bottom: 24px;
      right: 24px;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: \${WIDGET_CONFIG.color};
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
  \`;
  document.head.appendChild(style);

  // SVG Icons
  const iconChat = '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';
  const iconClose = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" fill="white"/></svg>';

  // Step 2 — Create and append the bubble <div>
  const bubble = document.createElement('div');
  bubble.id = '_cw_bubble';
  bubble.innerHTML = iconChat;
  document.body.appendChild(bubble);

  // Step 3 — Create and append the <iframe>
  const iframe = document.createElement('iframe');
  iframe.id = '_cw_iframe';
  iframe.src = WIDGET_CONFIG.chatUiUrl + '/index.html?widgetUuid=' + WIDGET_CONFIG.widgetUuid;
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
  `.trim();

  // Cache for 300s (5 minutes)
  await setCache(cacheKey, jsBundle, 300);

  return jsBundle;
};

module.exports = {
  createWidget,
  getWidgetByUuid,
  listWidgets,
  updateWidget,
  deleteWidget,
  getEmbedScript,
  getWidgetJsBundle
};
