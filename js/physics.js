// Shared physics loader. Matter.js 0.20.0 (MIT) is self-hosted in assets/vendor/matter/ and loaded once, the first time a
// game that needs it opens. It is a UMD script, so it sets window.Matter.
let loading = null;

export function loadMatter() {
  if (window.Matter) return Promise.resolve(window.Matter);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'assets/vendor/matter/matter.min.js';
      s.onload = () => (window.Matter ? resolve(window.Matter) : reject(new Error('Matter.js did not load')));
      s.onerror = () => reject(new Error('Matter.js did not load'));
      document.head.append(s);
    });
  }
  return loading;
}
