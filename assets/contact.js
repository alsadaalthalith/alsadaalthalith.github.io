'use strict';
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSfmnqh_Oqr-IUxU8nc3Yoh4JIz8PbIVzUJpYoHlnZ87n8CHhQ/formResponse', KIND = 'entry.1682421979', TEXT = 'entry.1563719967';
const $ = id => document.getElementById(id), form = $('form'), msg = $('msg'), opened = Date.now(), MAX = 1000, WAIT = 20000;
let busy = false;
const pause = ms => new Promise(k => setTimeout(k, ms));
// النص محفوظ في هذا التبويب وحده حتى لا يضيع إن انقطع الاتصال أو أُعيد فتح الصفحة
const keep = { get: k => { try { return sessionStorage.getItem(k) || ''; } catch { return ''; } }, set: (k, v) => { try { if (v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); } catch {} } };
const kind = () => form.elements.kind.value;
const note = (text, bad) => { $('note').textContent = text; $('note').classList.toggle('bad', !!bad); };
const hint = text => { $('hint').textContent = text; $('hint').hidden = !text; if (text) msg.setAttribute('aria-invalid', 'true'); else msg.removeAttribute('aria-invalid'); };
const count = () => { const left = MAX - msg.value.length; $('count').hidden = left > 150; $('count').textContent = left ? 'الحروف المتبقية: ' + left : 'بلغت رسالتك أقصى طول'; };
const tip = () => { $('tip').hidden = kind() !== 'مشكلة'; };
const lock = on => { busy = on; $('send').setAttribute('aria-disabled', on); $('spin').hidden = !on; $('label').textContent = on ? 'نرسل رسالتك' : 'أرسل الرسالة'; msg.readOnly = on; };

msg.value = keep.get('msg');
const was = [...form.elements.kind].find(r => r.value === keep.get('kind'));
if (was) was.checked = true;
count(); tip();
msg.addEventListener('input', () => { keep.set('msg', msg.value); hint(''); note(''); count(); });
form.addEventListener('change', () => { keep.set('kind', kind()); tip(); });

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (busy) return;
  const text = msg.value.trim();
  note('');
  if (text.length < 3) { hint('اكتب رسالتك أولًا'); msg.focus(); return; }
  const rest = WAIT - (Date.now() - Number(keep.get('sent') || 0));
  if (rest > 0) { note('أرسلت رسالة قبل قليل. انتظر ' + (rest > 10000 ? 'نصف دقيقة' : 'ثوانيَ') + ' ثم أعد المحاولة.', true); return; }
  if (!navigator.onLine) { note('لا يوجد اتصال الآن. نص رسالتك باقٍ هنا، فأرسلها حين يعود الاتصال.', true); return; }
  lock(true);
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 30000);
  try {
    await pause(Math.max(0, 3000 - (Date.now() - opened)));
    // لا يسمح المتصفح بقراءة رد النموذج، فنعرف أن الطلب خرج ووصل إلى الخادم فقط
    if (!$('website').value) await fetch(FORM, { method: 'POST', mode: 'no-cors', credentials: 'omit', signal: stop.signal, body: new URLSearchParams({ [KIND]: kind(), [TEXT]: text }) });
    keep.set('sent', String(Date.now())); keep.set('msg', ''); keep.set('kind', '');
    form.hidden = true; $('done').hidden = false; scrollTo(0, 0); $('title').focus({ preventScroll: true });
  } catch {
    note('تعذّر الإرسال. نص رسالتك باقٍ هنا، فتأكد من اتصالك ثم أعد المحاولة.', true);
  }
  clearTimeout(timer); lock(false);
});
$('again').addEventListener('click', () => { form.reset(); hint(''); note(''); count(); tip(); $('done').hidden = true; form.hidden = false; msg.focus(); });
