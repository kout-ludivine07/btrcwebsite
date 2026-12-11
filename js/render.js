/* ================================================
   BTRC - Shared Data Fetching & Rendering Helpers
   Attempts to load from the BTRC API. If the API is
   unavailable (static hosting), falls back to
   bundled data in js/data.js.
   ================================================ */
window.BTRCStore = (function() {
  const API_BASE = '/api';

  // Detect if running under the Node server (api available)
  async function apiAvailable() {
    try {
      const res = await fetch(API_BASE + '/health', { method: 'GET' });
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  async function getCollection(name) {
    if (await apiAvailable()) {
      try {
        const res = await fetch(API_BASE + '/' + name);
        if (res.ok) return await res.json();
      } catch (e) { /* fallback */ }
    }
    // Fallback: prefer admin-edited data from localStorage (same key admin panel uses),
    // otherwise use bundled data in js/data.js.
    try {
      const stored = localStorage.getItem('btrc_admin_data');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && Array.isArray(parsed[name]) && parsed[name].length > 0) {
          return parsed[name];
        }
      }
    } catch (e) { /* ignore corrupt storage */ }
    const data = window.BTRC_DATA || {};
    return data[name] || [];
  }

  function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  }

  // Escapes text before it is put into HTML (stops injected scripts)
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Allows only http(s), mailto, tel and relative links. Anything else (javascript:, data:) becomes the fallback.
  function safeUrl(url, fallback) {
    var u = String(url == null ? '' : url).trim();
    if (!u) return fallback;
    if (u.indexOf('//') === 0) return 'https:' + u;
    if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
    if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return fallback;
    return u;
  }

  function imageTag(src, alt) {
    if (!src) {
      return '<span>' + esc(alt || 'Image') + '</span>';
    }
    return '<img src="' + esc(safeUrl(src, '')) + '" alt="' + esc(alt || '') + '" loading="lazy">';
  }

  return {
    apiAvailable,
    getCollection,
    formatDate,
    imageTag,
    esc,
    safeUrl
  };
})();
