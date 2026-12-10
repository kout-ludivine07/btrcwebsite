/* ================================================
   BTRC - Shared Data Fetching & Rendering Helpers
   Attempts to load from the BTRC API. 
   ================================================ */
window.BTRCStore = (function() {
  const API_BASE = '/api';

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
    try {
      const stored = localStorage.getItem('btrc_admin_data');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && Array.isArray(parsed[name]) && parsed[name].length > 0) {
          return parsed[name];
        }
      }
    } catch (e) { }
    const data = window.BTRC_DATA || {};
    return data[name] || [];
  }

  function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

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
