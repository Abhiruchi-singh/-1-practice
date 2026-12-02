/**
 * Visible-viewport height lock for the dashboard shell (WhatsApp-style).
 *
 * Bugs this replaces:
 * 1) 100vh / height:100% → taller than the visible screen when the URL bar
 *    is open → bottom UI clipped.
 * 2) #root { position:fixed; top: visualViewport.offsetTop } → URL bar
 *    changes offsetTop → whole app shifts down → bottom clipped.
 * 3) #root { position:fixed } even at top:0 still fights mobile browser
 *    chrome on some tablets.
 * 4) Locking html/body on every route broke scrollable landing pages.
 *
 * Correct model:
 * - Always publish --app-vh / --vh from visualViewport.height.
 * - Only pin overflow/height when .app-shell is mounted (dashboard).
 * - Never use position:fixed / offsetTop on the app root.
 */
function readVisibleHeight() {
  const vv = window.visualViewport;
  return Math.round(
    (vv && vv.height > 0 ? vv.height : window.innerHeight) || 0,
  );
}

function setImportant(el, prop, value) {
  if (!el) return;
  el.style.setProperty(prop, value, 'important');
}

function clearImportant(el, props) {
  if (!el) return;
  for (const prop of props) el.style.removeProperty(prop);
}

function clearFixedPin(el) {
  clearImportant(el, ['position', 'top', 'left', 'right', 'bottom']);
}

function clearDocumentLock(root, body, appRoot) {
  clearImportant(root, ['height', 'max-height', 'overflow']);
  clearImportant(body, ['height', 'max-height', 'margin', 'overflow']);
  if (appRoot) {
    clearFixedPin(appRoot);
    clearImportant(appRoot, [
      'width',
      'height',
      'max-height',
      'min-height',
      'overflow',
      'display',
      'flex-direction',
      'box-sizing',
    ]);
  }
}

function applySize(height) {
  if (height <= 0) return;

  const root = document.documentElement;
  const body = document.body;
  const appRoot = document.getElementById('root');
  const shell = document.querySelector('.app-shell');

  root.style.setProperty('--vh', `${height * 0.01}px`);
  root.style.setProperty('--app-vh', `${height}px`);
  root.classList.add('app-shell-root');

  // Public / non-dashboard routes must keep normal document scroll.
  if (!shell) {
    root.classList.remove('app-viewport-locked');
    clearDocumentLock(root, body, appRoot);
    return;
  }

  root.classList.add('app-viewport-locked');

  setImportant(root, 'height', `${height}px`);
  setImportant(root, 'max-height', `${height}px`);
  setImportant(root, 'overflow', 'hidden');

  if (body) {
    setImportant(body, 'height', `${height}px`);
    setImportant(body, 'max-height', `${height}px`);
    setImportant(body, 'margin', '0px');
    setImportant(body, 'overflow', 'hidden');
  }

  if (appRoot) {
    clearFixedPin(appRoot);
    setImportant(appRoot, 'width', '100%');
    setImportant(appRoot, 'height', `${height}px`);
    setImportant(appRoot, 'max-height', `${height}px`);
    setImportant(appRoot, 'min-height', '0');
    setImportant(appRoot, 'overflow', 'hidden');
    setImportant(appRoot, 'display', 'flex');
    setImportant(appRoot, 'flex-direction', 'column');
    setImportant(appRoot, 'box-sizing', 'border-box');
  }

  clearFixedPin(shell);
  setImportant(shell, 'width', '100%');
  setImportant(shell, 'height', '100%');
  setImportant(shell, 'max-height', '100%');
  setImportant(shell, 'min-height', '0');
  setImportant(shell, 'overflow', 'hidden');
  setImportant(shell, 'flex', '1 1 0%');

  if (typeof window !== 'undefined' && window.scrollY !== 0) {
    window.scrollTo(0, 0);
  }
  if (root.scrollTop !== 0) root.scrollTop = 0;
  if (body && body.scrollTop !== 0) body.scrollTop = 0;
}

let syncScheduled = false;

export function syncAppViewportHeight() {
  if (typeof window === 'undefined') return;
  applySize(readVisibleHeight());
}

export function initAppViewportHeight() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  document.documentElement.classList.add('app-shell-root');

  const run = () => {
    syncScheduled = false;
    syncAppViewportHeight();
  };

  const schedule = () => {
    if (syncScheduled) return;
    syncScheduled = true;
    requestAnimationFrame(run);
  };

  syncAppViewportHeight();
  requestAnimationFrame(syncAppViewportHeight);
  window.setTimeout(syncAppViewportHeight, 0);
  window.setTimeout(syncAppViewportHeight, 100);
  window.setTimeout(syncAppViewportHeight, 300);

  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', () => {
    window.setTimeout(syncAppViewportHeight, 50);
    window.setTimeout(syncAppViewportHeight, 300);
  });
  window.visualViewport?.addEventListener('resize', schedule);

  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'childList') {
        for (const node of [...m.addedNodes, ...m.removedNodes]) {
          if (
            node.nodeType === 1 &&
            (node.classList?.contains('app-shell') ||
              node.querySelector?.('.app-shell'))
          ) {
            schedule();
            return;
          }
        }
      }
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  return () => {
    window.removeEventListener('resize', schedule);
    window.removeEventListener('orientationchange', syncAppViewportHeight);
    window.visualViewport?.removeEventListener('resize', schedule);
    observer.disconnect();
  };
}
