/**
 * Production CSS shell verification (no auth required).
 * Loads built CSS + a fixture matching DashboardLayout / ClientChat structure.
 *
 * Usage:
 *   CSS_HREF=/assets/index-XXXX.css BASE_URL=http://127.0.0.1:4173 node scripts/verify-shell-fixture.cjs
 */
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173';
const CHROME =
  process.env.CHROME_PATH ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DIST = path.join(__dirname, '..', 'dist');

function findCssHref() {
  if (process.env.CSS_HREF) return process.env.CSS_HREF;
  const assets = path.join(DIST, 'assets');
  const file = fs.readdirSync(assets).find((f) => /^index-.*\.css$/.test(f));
  if (!file) throw new Error('No index-*.css in dist/assets — run npm run build first');
  return `/assets/${file}`;
}

function findClientChatCssHref() {
  const assets = path.join(DIST, 'assets');
  const file = fs.readdirSync(assets).find((f) => /^ClientChat-.*\.css$/.test(f));
  return file ? `/assets/${file}` : null;
}

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'laptop', width: 1280, height: 800 },
  { name: 'tablet-landscape', width: 1024, height: 768 },
  { name: 'tablet-portrait', width: 768, height: 1024 },
  { name: 'phone', width: 390, height: 844 },
];

function fixtureHtml(cssHref, ccCssHref, { chatOpen }) {
  const ccOpen = chatOpen ? 'cc-contacts--chat-open' : '';
  const chatOpenCls = chatOpen ? 'cc-chat--open' : '';
  return `<!doctype html>
<html lang="en" class="app-shell-root app-viewport-locked" style="--app-vh:100%;--app-chrome-h:3.75rem;height:100%;overflow:hidden">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <link rel="stylesheet" href="${BASE}${cssHref}" />
  ${ccCssHref ? `<link rel="stylesheet" href="${BASE}${ccCssHref}" />` : ''}
  <style>
    html, body, #root { height: 100%; margin: 0; overflow: hidden; }
    #root { display: flex; flex-direction: column; }
  </style>
</head>
<body>
  <div id="root">
    <div class="app-shell">
      <div class="relative h-full max-h-full min-h-0 overflow-hidden shrink-0" style="width:96px">
        <aside class="relative flex h-full min-h-0 w-[96px] flex-col overflow-hidden">
          <div class="shrink-0" style="height:3.75rem"></div>
          <nav class="flex min-h-0 flex-1 flex-col"><div class="min-h-0 flex-1 overflow-y-auto">rail</div></nav>
        </aside>
      </div>
      <main class="app-shell__main">
        <header class="app-shell__chrome"></header>
        <div class="app-shell__content">
          <div class="app-page">
            <div class="app-page__body overflow-hidden">
              <div class="cc-page">
                <div class="cc-page__body">
                  <div class="cc-workspace">
                    <div class="cc-contacts ${ccOpen}">
                      <div class="cc-contacts__toolbar">toolbar</div>
                      <div class="cc-contacts__list">contacts</div>
                    </div>
                    <div class="cc-chat ${chatOpenCls}">
                      <div class="cc-chat-fill">
                        <div class="cc-panel">
                          <div class="cc-panel__header">
                            <button type="button" class="lg:hidden" aria-label="Back to contacts">back</button>
                            <span>Chat</span>
                          </div>
                          <div class="cc-panel__messages">messages</div>
                          <div class="cc-panel__composer">composer</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  </div>
  <script>
    (function () {
      var h = Math.round((window.visualViewport && window.visualViewport.height) || window.innerHeight);
      document.documentElement.style.setProperty('--app-vh', h + 'px');
      document.documentElement.style.height = h + 'px';
      document.body.style.height = h + 'px';
      document.getElementById('root').style.height = h + 'px';
    })();
  </script>
</body>
</html>`;
}

(async () => {
  const cssHref = findCssHref();
  const ccCssHref = findClientChatCssHref();
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu'],
  });

  const results = [];
  let failed = false;

  for (const vp of VIEWPORTS) {
    const isNarrow = vp.width < 1024;
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height });
    await page.setContent(fixtureHtml(cssHref, ccCssHref, { chatOpen: isNarrow }), {
      waitUntil: 'load',
      timeout: 30000,
    });
    await new Promise((r) => setTimeout(r, 200));

    const metrics = await page.evaluate((vpName) => {
      const box = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {
          top: Math.round(r.top),
          bottom: Math.round(r.bottom),
          width: Math.round(r.width),
          height: Math.round(r.height),
          display: getComputedStyle(el).display,
        };
      };
      const visible = Math.round(window.visualViewport?.height || window.innerHeight);
      const shell = box(document.querySelector('.app-shell'));
      const contacts = box(document.querySelector('.cc-contacts'));
      const chat = box(document.querySelector('.cc-chat'));
      const composer = box(document.querySelector('.cc-panel__composer'));
      const back = document.querySelector('.cc-panel__header button[aria-label]');
      const backDisplay = back ? getComputedStyle(back).display : null;
      const issues = [];

      if (!shell) issues.push('missing shell');
      if (shell && Math.abs(shell.height - visible) > 4) {
        issues.push(`shell height ${shell.height} != visible ${visible}`);
      }
      if (shell && shell.bottom > visible + 2) issues.push('shell bottom clipped');

      if (vpName === 'desktop' || vpName === 'laptop' || vpName === 'tablet-landscape') {
        if (contacts?.display === 'none') issues.push('desktop contacts hidden');
        if (chat?.display === 'none') issues.push('desktop chat hidden');
        if (contacts && Math.abs(contacts.width - 360) > 2) {
          issues.push(`contacts width ${contacts.width} != 360`);
        }
        if (backDisplay && backDisplay !== 'none') issues.push('back button visible on desktop');
        if (composer && composer.bottom > visible + 2) issues.push('composer clipped on desktop');
        // Both panes side by side
        if (contacts && chat && contacts.display !== 'none' && chat.display !== 'none') {
          if (contacts.width + chat.width > window.innerWidth + 4) {
            issues.push('panes wider than viewport');
          }
        }
      }

      if (vpName === 'tablet-portrait' || vpName === 'phone') {
        // chat-open fixture: contacts hidden, chat visible, composer in view
        if (contacts?.display !== 'none') issues.push('mobile: contacts should hide when chat open');
        if (chat?.display === 'none') issues.push('mobile: chat should show when open');
        if (composer && composer.bottom > visible + 2) issues.push('composer clipped on mobile');
        if (backDisplay === 'none') issues.push('mobile: back button should show');
      }

      return {
        viewport: vpName,
        visible,
        appVh: getComputedStyle(document.documentElement).getPropertyValue('--app-vh').trim(),
        shell,
        contacts,
        chat,
        composer,
        backDisplay,
        issues,
      };
    }, vp.name);

    results.push(metrics);
    if (metrics.issues.length) failed = true;
    await page.close();
  }

  // Scrollable page body (Design Studio pattern)
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.setContent(`<!doctype html>
<html class="app-viewport-locked" style="height:900px;overflow:hidden">
<head><link rel="stylesheet" href="${BASE}${cssHref}" /></head>
<body style="height:900px;margin:0;overflow:hidden">
  <div id="root" style="height:900px;display:flex;flex-direction:column">
    <div class="app-shell" style="flex:1;min-height:0">
      <main class="app-shell__main">
        <header class="app-shell__chrome"></header>
        <div class="app-shell__content">
          <div class="app-page">
            <div class="app-page__body" id="body" style="overflow-y:auto">
              <div style="min-height:2500px;flex-shrink:0">content</div>
            </div>
          </div>
        </div>
      </main>
    </div>
  </div>
</body></html>`, { waitUntil: 'load', timeout: 30000 });
    const scroll = await page.evaluate(() => {
      const el = document.getElementById('body');
      const oy = getComputedStyle(el).overflowY;
      el.scrollTop = 400;
      return { overflowY: oy, scrollTop: el.scrollTop, ok: (oy === 'auto' || oy === 'scroll') && el.scrollTop === 400 };
    });
    results.push({
      viewport: 'design-studio-scroll',
      ...scroll,
      issues: scroll.ok ? [] : [`scroll broken: ${JSON.stringify(scroll)}`],
    });
    if (!scroll.ok) failed = true;
    await page.close();
  }

  console.log(JSON.stringify(results, null, 2));
  await browser.close();
  if (failed) {
    console.error('\nFAIL: production shell fixture checks');
    process.exit(1);
  }
  console.error('\nPASS: production shell fixture checks');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
