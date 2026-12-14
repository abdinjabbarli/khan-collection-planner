/** Registers the service worker in production builds only (Pia's boundary). See public/sw.js for the caching rules. */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      /* installability is optional; the app works without it */
    });
  });
}
