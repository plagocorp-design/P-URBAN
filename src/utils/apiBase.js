export function getApiBase() {
  try {
    const envBase = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_FUNCTIONS_BASE) ? import.meta.env.VITE_FUNCTIONS_BASE : null;
    if (envBase) return envBase.replace(/\/$/, '');
    const host = (typeof window !== 'undefined' ? window.location.host : '') || '';
    const isProdHosting = /web\.app$|firebaseapp\.com$|p-urban\.com$/.test(host);
    // En producción detrás de Hosting, usar rewrite '/api'
    if (isProdHosting) return '/api';
    // En desarrollo sin proxy, usar Cloud Functions directo
    return 'https://us-central1-p-urban.cloudfunctions.net/api';
  } catch (_) {
    return 'https://us-central1-p-urban.cloudfunctions.net/api';
  }
}

