/* Standalone app shim: runs only in the app build (site/), never inside Claude.
   It stands in for the one Claude feature the app needs today (downloads).
   Saving falls back to this browser; Report a Problem opens an email. */
window.NCIT_APP = { reportTo: 'gschmidt@walser.com' };
document.documentElement.classList.add('ncapp');
(function () {
  if (window.claude && window.claude.use) return;
  const downloads = {
    async save(o) {
      const blob = o.data instanceof Blob ? o.data : new Blob([o.data]);
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = o.filename || 'download'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      return { ok: true };
    }
  };
  window.claude = { use: async n => (n === 'downloads' ? downloads : null) };
})();
