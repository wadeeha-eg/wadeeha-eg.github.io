// وديها: خدمة صغيرة بتخلي الموقع يتنزّل كتطبيق، وبتفتح بسرعة حتى لو النت ضعيف
const CACHE = 'wadeeha-v13';
const FILES = ['./', 'index.html', 'app.js', 'style.css', 'config.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'logo-head.png', 'logo-full.png', 'mark-head.png', 'mark-head-dark.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// إشعار جاي من السيرفر: لو التطبيق مفتوح قدام المستخدم مش محتاجين نزعجه (التطبيق بيبيّن الحاجة لوحده)
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch (x) { m = {title: 'وديها', body: e.data && e.data.text()}; }
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(list => {
    if (list.some(c => c.visibilityState === 'visible' && c.focused)) return;
    return self.registration.showNotification(m.title || 'وديها', {
      body: m.body || '', tag: m.tag, renotify: true, dir: 'rtl', lang: 'ar',
      icon: 'icon-192.png', badge: 'icon-192.png', vibrate: [200, 100, 200]
    });
  }));
});

// الضغط على الإشعار بيفتح التطبيق
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(list => {
    const w = list.find(c => c.url.startsWith(self.registration.scope));
    return w ? w.focus() : self.clients.openWindow('./');
  }));
});

// ملفات الموقع: بنجيب الجديد من النت الأول، ولو النت فاصل بنفتح النسخة المحفوظة.
// أي حاجة تانية (البيانات، الصور، Supabase) بتعدّي زي ما هي من غير تخزين.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    // cache: 'no-cache' علشان الموبايل يسأل GitHub كل مرة لو فيه نسخة أجدد، وميفضلش على القديمة 10 دقايق
    fetch(e.request, {cache: 'no-cache'})
      .then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('./')))
  );
});
