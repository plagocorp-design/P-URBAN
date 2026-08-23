export function getSubdomainSlug(hostname) {
  try {
    const host = (hostname || (typeof window !== 'undefined' ? window.location.hostname : '')) || '';
    // Remove port if present (localhost:5173)
    const clean = host.split(':')[0].toLowerCase();
    const parts = clean.split('.');
    // Ignore known base hosts
    const baseHosts = ['p-urban.web.app', 'p-urban.firebaseapp.com', 'p-urban.com', 'localhost'];
    if (baseHosts.includes(clean)) return null;
    // If localhost with custom subdomain pattern like app.localhost, take first part
    if (clean.endsWith('localhost') && parts.length > 1) {
      return parts[0] === 'www' ? null : parts[0];
    }
    // For domains like slug.p-urban.com or slug.p-urban.web.app
    if (parts.length >= 3) {
      const sub = parts[0];
      return sub === 'www' ? null : sub;
    }
    return null;
  } catch (_) {
    return null;
  }
}

export function getSlugFromQuery() {
  try {
    if (typeof window === 'undefined') return null;
    const url = new URL(window.location.href);
    const qSlug = url.searchParams.get('complex');
    return qSlug || null;
  } catch (_) {
    return null;
  }
}

