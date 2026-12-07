// Okere website. Small, vanilla, no dependencies.

// The ONLY place the download URL lives. Every element with [data-apk] links here.
const APK_URL = 'https://github.com/femiayodeji/okere-mem/releases/latest/download/okere.apk';

document.documentElement.classList.remove('no-js');

// Download links (without JavaScript they fall back to #install)
for (const a of document.querySelectorAll('[data-apk]')) {
  a.href = APK_URL;
  a.setAttribute('download', 'okere.apk');
}

// Platform hint near the main button
(function platformNote() {
  const note = document.getElementById('platform-note');
  if (!note) return;
  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (isAndroid) return;
  note.textContent = isIOS
    ? 'Android only for now. This won\'t install on iPhone or iPad.'
    : 'On a computer? Open this page on your Android phone.';
  note.hidden = false;
})();

// Header border once the page scrolls
(function header() {
  const el = document.querySelector('.site-header');
  if (!el) return;
  const update = () => el.classList.toggle('scrolled', window.scrollY > 8);
  update();
  window.addEventListener('scroll', update, { passive: true });
})();

// Footer year
const year = document.getElementById('year');
if (year) year.textContent = String(new Date().getFullYear());
