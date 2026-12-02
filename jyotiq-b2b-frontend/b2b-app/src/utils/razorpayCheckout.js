/**
 * Load Razorpay Checkout.js and open the native payment modal.
 */

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';
const DEFAULT_THEME_COLOR = '#1d4ed8';

let scriptLoadPromise = null;

/**
 * @returns {Promise<typeof window.Razorpay>}
 */
export function loadRazorpayScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Razorpay checkout is only available in the browser.'));
  }

  if (window.Razorpay) {
    return Promise.resolve(window.Razorpay);
  }

  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => {
        if (window.Razorpay) resolve(window.Razorpay);
        else reject(new Error('Razorpay SDK failed to load.'));
      });
      existing.addEventListener('error', () => {
        scriptLoadPromise = null;
        reject(new Error('Failed to load Razorpay checkout.'));
      });
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      if (window.Razorpay) resolve(window.Razorpay);
      else {
        scriptLoadPromise = null;
        reject(new Error('Razorpay SDK failed to load.'));
      }
    };
    script.onerror = () => {
      scriptLoadPromise = null;
      reject(new Error('Failed to load Razorpay checkout.'));
    };
    document.body.appendChild(script);
  });

  return scriptLoadPromise;
}

/**
 * Open Razorpay Checkout for an existing order from buy-addon-* APIs.
 *
 * @param {{
 *   key: string,
 *   orderId: string,
 *   amount: number,
 *   currency?: string,
 *   name?: string,
 *   description?: string,
 *   receipt?: string|null,
 *   prefill?: { name?: string, email?: string, contact?: string },
 *   notes?: Record<string, string|number|null|undefined>,
 *   themeColor?: string,
 * }} options
 * @returns {Promise<{
 *   status: 'success'|'cancelled'|'failed',
 *   payment?: { razorpay_payment_id: string, razorpay_order_id: string, razorpay_signature: string },
 *   error?: object,
 *   message?: string,
 * }>}
 */
export async function openRazorpayCheckout(options) {
  const {
    key,
    orderId,
    amount,
    currency = 'INR',
    name = 'GrovIT',
    description = 'Add-on purchase',
    receipt,
    prefill = {},
    notes = {},
    themeColor = DEFAULT_THEME_COLOR,
  } = options || {};

  if (!key || !orderId) {
    throw new Error('Razorpay key and order id are required to open checkout.');
  }

  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error('Invalid payment amount for Razorpay checkout.');
  }

  const Razorpay = await loadRazorpayScript();

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const rzp = new Razorpay({
      key,
      amount: Math.round(numericAmount),
      currency,
      name,
      description,
      order_id: orderId,
      receipt: receipt || undefined,
      prefill: {
        name: prefill.name || '',
        email: prefill.email || '',
        contact: prefill.contact || '',
      },
      notes: Object.fromEntries(
        Object.entries(notes).filter(([, v]) => v != null && v !== ''),
      ),
      theme: { color: themeColor },
      handler(response) {
        finish({
          status: 'success',
          payment: {
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_signature: response.razorpay_signature,
          },
        });
      },
      modal: {
        ondismiss() {
          finish({
            status: 'cancelled',
            message: 'Payment was cancelled.',
          });
        },
      },
    });

    rzp.on('payment.failed', (response) => {
      const err = response?.error;
      finish({
        status: 'failed',
        error: err,
        message: err?.description || err?.reason || 'Payment failed. Please try again.',
      });
    });

    rzp.open();
  });
}
