'use strict';
// عدّاد زيارات بلا بيانات شخصية: يرسل اسم الموقع ونوع الإشارة والصفحة، ولا شيء عن الزائر
(() => {
  const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSdHJxiKn3hnUI3NTVDZ-VbMEEshf1_5014JckxRQtQ61prh-g/formResponse';
  if (location.hostname !== 'alsadaalthalith.github.io' || navigator.webdriver) return;
  const send = (signal, detail) => fetch(FORM, { method: 'POST', mode: 'no-cors', credentials: 'omit', keepalive: true, body: new URLSearchParams({ 'entry.1478388013': 'الصدى الثالث', 'entry.1488985680': signal, 'entry.1396858470': detail }) }).catch(() => {});
  // مرة واحدة لكل مفتاح؛ وإن منع المتصفح الحفظ فلا نعدّ، حتى لا تتكرر الزيارة نفسها
  const once = (store, key) => { try { const s = window[store]; if (s.getItem(key)) return false; s.setItem(key, '1'); return true; } catch { return false; } };
  const page = /contact/.test(location.pathname) ? 'راسلنا' : 'الرئيسية';
  const visit = () => {
    if (once('sessionStorage', 'visit')) send('زيارة', page);
    if (once('localStorage', 'visitor')) send('زائر جديد', page);
  };
  if (document.visibilityState === 'visible') visit();
  else document.addEventListener('visibilitychange', visit, { once: true });
  const NAMES = { qimma: 'القمّة', madar: 'مدار', qamar: 'أكمِل قمرك' };
  addEventListener('ordered', e => { if (once('localStorage', 'ordered')) send('طلب أجندة', NAMES[e.detail] || 'غير معروف'); });
})();
