// Dynamic loader for reCAPTCHA Enterprise using Vite env var at runtime.
// This avoids hardcoding the site key in HTML and allows per-environment configuration.

let recaptchaPromise = null;

export function getRecaptchaSiteKey() {
  const key = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_RECAPTCHA_SITE_KEY) || '';
  if (!key) {
    console.warn('[reCAPTCHA] VITE_RECAPTCHA_SITE_KEY is not set. Unsubscribe and other protected actions may fail.');
  }
  return key;
}

export function loadRecaptchaEnterprise() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.grecaptcha && window.grecaptcha.enterprise) {
    return Promise.resolve(window.grecaptcha.enterprise);
  }
  if (recaptchaPromise) return recaptchaPromise;

  const siteKey = getRecaptchaSiteKey();
  if (!siteKey) {
    return Promise.reject(new Error('Missing VITE_RECAPTCHA_SITE_KEY'));
  }

  recaptchaPromise = new Promise((resolve, reject) => {
    // Avoid duplicate script tags
    const existing = document.querySelector('script[data-recaptcha="enterprise"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.grecaptcha?.enterprise || null));
      existing.addEventListener('error', reject);
      return;
    }

    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/enterprise.js?render=${encodeURIComponent(siteKey)}`;
    script.async = true;
    script.defer = true;
    script.setAttribute('data-recaptcha', 'enterprise');
    script.onload = () => {
      // Wait for enterprise to be ready
      if (window.grecaptcha && window.grecaptcha.enterprise) {
        window.grecaptcha.enterprise.ready(() => resolve(window.grecaptcha.enterprise));
      } else {
        resolve(null);
      }
    };
    script.onerror = (e) => reject(e);
    document.head.appendChild(script);
  });

  return recaptchaPromise;
}

export async function executeRecaptcha(action = 'UNSUBSCRIBE') {
  const siteKey = getRecaptchaSiteKey();
  if (!siteKey) throw new Error('Missing VITE_RECAPTCHA_SITE_KEY');

  const gre = await loadRecaptchaEnterprise();
  if (!gre) throw new Error('reCAPTCHA Enterprise failed to load');

  return new Promise((resolve, reject) => {
    gre.ready(async () => {
      try {
        const token = await gre.execute(siteKey, { action });
        resolve(token);
      } catch (err) {
        reject(err);
      }
    });
  });
}
