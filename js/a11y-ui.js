/**
 * NaijaSwap Shared Accessibility, Offline Resilience & Dialog UI Layer
 * - Skip-to-content link injection
 * - Screen-reader live region & accessible toast stack
 * - Accessible Promise-based Confirm & Prompt dialogs (focus-trapped, Escape-safe)
 * - Focus trap utility for custom modals
 * - Password/sensitive-field toggle ARIA state sync
 * - Offline status banner & PWA Service Worker registration
 */

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(', ');

let liveRegionEl = null;
let toastStackEl = null;
let offlineBannerEl = null;
let lastFocusedBeforeModal = new WeakMap();

function ensureLiveRegion() {
  if (liveRegionEl && document.body.contains(liveRegionEl)) return liveRegionEl;
  liveRegionEl = document.getElementById('nsLiveRegion');
  if (!liveRegionEl) {
    liveRegionEl = document.createElement('div');
    liveRegionEl.id = 'nsLiveRegion';
    liveRegionEl.className = 'sr-only';
    liveRegionEl.setAttribute('aria-live', 'polite');
    liveRegionEl.setAttribute('aria-atomic', 'true');
    document.body.appendChild(liveRegionEl);
  }
  return liveRegionEl;
}

export function announce(message, politeness = 'polite') {
  const text = String(message || '').trim();
  if (!text || !document.body) return;
  const region = ensureLiveRegion();
  region.setAttribute('aria-live', politeness === 'assertive' ? 'assertive' : 'polite');
  region.textContent = '';
  requestAnimationFrame(() => {
    region.textContent = text;
  });
}

function ensureToastStack() {
  if (toastStackEl && document.body.contains(toastStackEl)) return toastStackEl;
  toastStackEl = document.getElementById('nsToastStack');
  if (!toastStackEl) {
    toastStackEl = document.createElement('div');
    toastStackEl.id = 'nsToastStack';
    toastStackEl.className = 'ns-toast-stack';
    toastStackEl.setAttribute('role', 'region');
    toastStackEl.setAttribute('aria-label', 'Notifications');
    document.body.appendChild(toastStackEl);
  }
  return toastStackEl;
}

/**
 * Displays an accessible non-blocking toast notification.
 * @param {string} message
 * @param {'info'|'success'|'warning'|'error'} [type='info']
 * @param {number} [duration=4500]
 */
export function showAccessibleToast(message, type = 'info', duration = 4500) {
  const cleanMsg = String(message || '').trim();
  if (!cleanMsg || !document.body) return;

  const stack = ensureToastStack();
  const toast = document.createElement('div');
  toast.className = `ns-toast ns-toast-${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const iconMap = {
    success: '✓',
    error: '⚠',
    warning: '!',
    info: '●'
  };

  const iconSpan = document.createElement('span');
  iconSpan.className = 'ns-toast-icon';
  iconSpan.setAttribute('aria-hidden', 'true');
  iconSpan.textContent = iconMap[type] || '●';

  const msgSpan = document.createElement('span');
  msgSpan.className = 'ns-toast-msg';
  msgSpan.textContent = cleanMsg;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'ns-toast-close';
  closeBtn.setAttribute('aria-label', 'Dismiss notification');
  closeBtn.textContent = '×';

  const dismiss = () => {
    toast.classList.add('ns-toast-leaving');
    setTimeout(() => toast.remove(), 220);
  };
  closeBtn.addEventListener('click', dismiss);

  toast.append(iconSpan, msgSpan, closeBtn);
  stack.appendChild(toast);
  announce(cleanMsg, type === 'error' ? 'assertive' : 'polite');

  if (duration > 0) {
    setTimeout(dismiss, duration);
  }
}

export function getFocusableElements(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter((el) => {
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && el.offsetParent !== null;
  });
}

export function trapModalFocus(modalEl, onClose) {
  if (!modalEl || modalEl.dataset.a11yBound === 'true') return;
  modalEl.dataset.a11yBound = 'true';

  modalEl.addEventListener('keydown', (e) => {
    const isVisible = modalEl.classList.contains('active') ||
      (modalEl.style.display && modalEl.style.display !== 'none');
    if (!isVisible) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      if (typeof onClose === 'function') onClose();
      return;
    }

    if (e.key === 'Tab') {
      const focusables = getFocusableElements(modalEl);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}

export function openAccessibleModal(modalEl, onClose) {
  if (!modalEl) return;
  lastFocusedBeforeModal.set(modalEl, document.activeElement);
  modalEl.setAttribute('aria-hidden', 'false');
  modalEl.style.display = 'flex';
  modalEl.classList.add('active');
  trapModalFocus(modalEl, onClose || (() => closeAccessibleModal(modalEl)));
  requestAnimationFrame(() => {
    const focusables = getFocusableElements(modalEl);
    if (focusables.length > 0) focusables[0].focus();
  });
}

export function closeAccessibleModal(modalEl) {
  if (!modalEl) return;
  modalEl.classList.remove('active');
  modalEl.style.display = 'none';
  modalEl.setAttribute('aria-hidden', 'true');
  const prev = lastFocusedBeforeModal.get(modalEl);
  if (prev && typeof prev.focus === 'function' && document.body.contains(prev)) {
    prev.focus();
  }
}

/**
 * Accessible replacement for window.confirm()
 */
export function showConfirmDialog({
  title = 'Confirm Action',
  message = '',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  danger = false
} = {}) {
  return new Promise((resolve) => {
    const previousFocus = document.activeElement;
    const backdrop = document.createElement('div');
    backdrop.className = 'ns-dialog-backdrop active';
    backdrop.setAttribute('role', 'alertdialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'nsConfirmTitle');
    backdrop.setAttribute('aria-describedby', 'nsConfirmMessage');

    const card = document.createElement('div');
    card.className = 'ns-dialog-card';

    const h2 = document.createElement('h2');
    h2.id = 'nsConfirmTitle';
    h2.className = 'ns-dialog-title';
    h2.textContent = title;

    const p = document.createElement('p');
    p.id = 'nsConfirmMessage';
    p.className = 'ns-dialog-message';
    p.textContent = message;

    const actions = document.createElement('div');
    actions.className = 'ns-dialog-actions';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'ns-dialog-btn ns-dialog-cancel';
    cancelBtn.textContent = cancelText;

    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = `ns-dialog-btn ${danger ? 'ns-dialog-danger' : 'ns-dialog-confirm'}`;
    okBtn.textContent = confirmText;

    const cleanup = (result) => {
      backdrop.remove();
      if (previousFocus && typeof previousFocus.focus === 'function' && document.body.contains(previousFocus)) {
        previousFocus.focus();
      }
      resolve(result);
    };

    cancelBtn.addEventListener('click', () => cleanup(false));
    okBtn.addEventListener('click', () => cleanup(true));
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) cleanup(false);
    });
    backdrop.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cleanup(false);
      } else if (e.key === 'Tab') {
        const focusables = [cancelBtn, okBtn];
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    actions.append(cancelBtn, okBtn);
    card.append(h2, p, actions);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    requestAnimationFrame(() => (danger ? cancelBtn : okBtn).focus());
  });
}

/**
 * Accessible replacement for window.prompt()
 */
export function showPromptDialog({
  title = 'Provide Details',
  message = '',
  label = 'Details',
  placeholder = '',
  defaultValue = '',
  confirmText = 'Submit',
  cancelText = 'Cancel',
  required = true
} = {}) {
  return new Promise((resolve) => {
    const previousFocus = document.activeElement;
    const backdrop = document.createElement('div');
    backdrop.className = 'ns-dialog-backdrop active';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'nsPromptTitle');

    const card = document.createElement('div');
    card.className = 'ns-dialog-card';

    const h2 = document.createElement('h2');
    h2.id = 'nsPromptTitle';
    h2.className = 'ns-dialog-title';
    h2.textContent = title;

    const form = document.createElement('form');
    form.noValidate = true;

    if (message) {
      const p = document.createElement('p');
      p.className = 'ns-dialog-message';
      p.textContent = message;
      form.appendChild(p);
    }

    const labelEl = document.createElement('label');
    labelEl.className = 'ns-dialog-label';
    labelEl.htmlFor = 'nsPromptInput';
    labelEl.textContent = label;

    const textarea = document.createElement('textarea');
    textarea.id = 'nsPromptInput';
    textarea.className = 'ns-dialog-input';
    textarea.rows = 3;
    textarea.placeholder = placeholder;
    textarea.value = defaultValue;

    const errEl = document.createElement('div');
    errEl.className = 'ns-dialog-error';
    errEl.setAttribute('role', 'alert');
    errEl.style.display = 'none';

    const actions = document.createElement('div');
    actions.className = 'ns-dialog-actions';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'ns-dialog-btn ns-dialog-cancel';
    cancelBtn.textContent = cancelText;

    const okBtn = document.createElement('button');
    okBtn.type = 'submit';
    okBtn.className = 'ns-dialog-btn ns-dialog-confirm';
    okBtn.textContent = confirmText;

    const cleanup = (result) => {
      backdrop.remove();
      if (previousFocus && typeof previousFocus.focus === 'function' && document.body.contains(previousFocus)) {
        previousFocus.focus();
      }
      resolve(result);
    };

    cancelBtn.addEventListener('click', () => cleanup(null));
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) cleanup(null);
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = textarea.value.trim();
      if (required && !val) {
        textarea.setAttribute('aria-invalid', 'true');
        textarea.setAttribute('aria-describedby', 'nsPromptError');
        errEl.id = 'nsPromptError';
        errEl.textContent = 'Please enter a response before submitting.';
        errEl.style.display = 'block';
        textarea.focus();
        return;
      }
      cleanup(val);
    });

    backdrop.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cleanup(null);
      } else if (e.key === 'Tab') {
        const focusables = [textarea, cancelBtn, okBtn];
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    actions.append(cancelBtn, okBtn);
    form.append(labelEl, textarea, errEl, actions);
    card.append(h2, form);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
    requestAnimationFrame(() => textarea.focus());
  });
}

function injectSkipLink() {
  if (!document.body || document.querySelector('.skip-link')) return;
  const mainTarget = document.querySelector('main, [role="main"], .dash-main, .auth-main-container');
  if (!mainTarget) return;
  if (!mainTarget.id) mainTarget.id = 'main-content';
  if (!mainTarget.hasAttribute('tabindex')) mainTarget.setAttribute('tabindex', '-1');

  const skipLink = document.createElement('a');
  skipLink.href = `#${mainTarget.id}`;
  skipLink.className = 'skip-link';
  skipLink.textContent = 'Skip to main content';
  document.body.insertBefore(skipLink, document.body.firstChild);
}

function enhancePasswordToggles() {
  const toggles = document.querySelectorAll('.password-toggle-btn, .input-eye-btn');
  toggles.forEach((btn) => {
    if (btn.dataset.a11yToggleBound === 'true') return;
    btn.dataset.a11yToggleBound = 'true';
    if (!btn.hasAttribute('aria-pressed')) {
      btn.setAttribute('aria-pressed', 'false');
    }
    btn.addEventListener('click', () => {
      setTimeout(() => {
        const wrapper = btn.closest('.input-wrapper, .input-eye-wrap');
        const input = wrapper ? wrapper.querySelector('input') : null;
        if (!input) return;
        const isShown = input.type === 'text';
        btn.setAttribute('aria-pressed', isShown ? 'true' : 'false');
        const baseLabel = btn.getAttribute('aria-label') || 'Toggle visibility';
        if (/password/i.test(baseLabel)) {
          btn.setAttribute('aria-label', isShown ? 'Hide password' : 'Show password');
        }
      }, 0);
    });
  });
}

function initOfflineIndicator() {
  if (typeof navigator === 'undefined') return;
  const syncStatus = () => {
    const offline = navigator.onLine === false;
    if (offline) {
      if (!offlineBannerEl) {
        offlineBannerEl = document.createElement('div');
        offlineBannerEl.id = 'nsOfflineBanner';
        offlineBannerEl.className = 'ns-offline-banner';
        offlineBannerEl.setAttribute('role', 'status');
        offlineBannerEl.setAttribute('aria-live', 'polite');
        offlineBannerEl.innerHTML = '<span>📡 You appear to be offline. Cached items remain visible; live swap actions will resume when reconnected.</span>';
        document.body.prepend(offlineBannerEl);
      }
      offlineBannerEl.style.display = 'flex';
      announce('You are currently offline.', 'polite');
    } else if (offlineBannerEl) {
      offlineBannerEl.style.display = 'none';
      announce('Back online.', 'polite');
    }
  };
  window.addEventListener('online', syncStatus);
  window.addEventListener('offline', syncStatus);
  if (navigator.onLine === false) syncStatus();
}

function isCapacitorNative() {
  return typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());
}

function registerServiceWorker() {
  if (isCapacitorNative()) return;
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (location.protocol !== 'https:' && !isLocal) return;
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

function initCapacitorNativeUX() {
  if (!isCapacitorNative()) return;
  const plugins = window.Capacitor?.Plugins || {};

  if (plugins.StatusBar) {
    plugins.StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
    plugins.StatusBar.setBackgroundColor({ color: '#080C0E' }).catch(() => {});
    plugins.StatusBar.setStyle({ style: 'DARK' }).catch(() => {});
  }

  if (plugins.SplashScreen) {
    plugins.SplashScreen.hide().catch(() => {});
  }

  if (plugins.App && !window.__nsBackButtonBound) {
    window.__nsBackButtonBound = true;
    plugins.App.addListener('backButton', ({ canGoBack }) => {
      const openDialog = document.querySelector('#nsDialogOverlay[aria-hidden="false"]');
      if (openDialog) {
        const cancelBtn = openDialog.querySelector('[data-action="cancel"]');
        if (cancelBtn) cancelBtn.click();
        return;
      }

      const activeModal = document.querySelector('.modal.active, .modal-overlay.active, .mobile-drawer.open');
      if (activeModal) {
        activeModal.classList.remove('active', 'open');
        return;
      }

      if (canGoBack || window.history.length > 1) {
        window.history.back();
        return;
      }

      if (typeof plugins.App.minimizeApp === 'function') {
        plugins.App.minimizeApp().catch(() => plugins.App.exitApp?.());
      } else if (typeof plugins.App.exitApp === 'function') {
        plugins.App.exitApp().catch(() => {});
      }
    }).catch(() => {});
  }
}

function initA11yUI() {
  injectSkipLink();
  ensureLiveRegion();
  enhancePasswordToggles();
  initOfflineIndicator();
  registerServiceWorker();
  initCapacitorNativeUX();
}

if (typeof window !== 'undefined') {
  window.NaijaSwapUI = {
    announce,
    showToast: showAccessibleToast,
    confirm: showConfirmDialog,
    prompt: showPromptDialog,
    openModal: openAccessibleModal,
    closeModal: closeAccessibleModal,
    trapFocus: trapModalFocus
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initA11yUI);
  } else {
    initA11yUI();
  }
}
