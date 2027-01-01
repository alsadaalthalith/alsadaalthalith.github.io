'use strict';
// عنوان خدمة الإرسال، يوضع هنا بعد تجهيزها. ليس سرًّا، ولا يفتح الحساب.
const SEND_URL = 'https://script.google.com/macros/s/AKfycbz2-2tTHPaz3ofFZrEoVq3G1G638dH8lcPPp49Q6KSJtQcxFb562daaKWfCQTxqwNzr/exec';

const { animate, inView, hover } = Motion;
const $ = id => document.getElementById(id);
const all = (q, from) => [...(from || document).querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const src = (id, p, large) => 'assets/pages/' + id + '-' + p + (large ? '-l' : '') + '.webp';
const CALENDAR = { qimma: 'سلسلة القمم', madar: 'كوكب الشهر', qamar: 'أقمار السنة' };

/* ---------- الكتاب على الحاسوب ---------- */

// كل زوج صفحتان متقابلتان في الأجندة نفسها: اليمنى ثم اليسرى
const SPREADS = [[6, 7], [48, 49], [22, 23], [150, 151], [78, 79], [134, 135]];
const CAPTION = [null, 'بداية كل شهر وتقويمه', 'أسبوعك في صفحتين', 'كائن الشهر ولوحة للتلوين', 'متاهتان من ألعاب السنة', 'من كائنات السنة وسمائها'];
const EASE = [.3, .7, .2, 1], TIME = .55, SCALE_OFF = .92;
const shelf = document.querySelector('.shelf');
const wideScreen = matchMedia('(min-width: 1120px)');
const isWide = () => document.documentElement.classList.contains('wide');
let size = {};

class Book {
  constructor(el) {
    this.el = el; this.id = el.dataset.id; this.box = el.querySelector('.book');
    this.turnBar = el.querySelector('.turn'); this.at = 0; this.leaves = []; this.timer = 0; this.run = 0;
    this.back = this.turnBar.querySelector('.back'); this.next = this.turnBar.querySelector('.next');
    this.back.onclick = () => { this.stop(); this.go(this.at - 1); };
    this.next.onclick = () => { this.stop(); this.go(this.at + 1); };
  }
  build() {
    if (this.leaves.length) return;
    const face = (p, cls) => {
      const f = document.createElement('div'); f.className = 'face' + cls; f.dataset.p = p;
      const i = new Image(); i.alt = ''; i.decoding = 'async'; i.draggable = false;
      if (p === 1) i.src = src(this.id, 1);
      f.append(i); return f;
    };
    for (let k = 0; k <= SPREADS.length; k++) {
      const leaf = document.createElement('div'); leaf.className = 'leaf';
      leaf.append(face(k ? SPREADS[k - 1][1] : 1, ''));
      if (k < SPREADS.length) leaf.append(face(SPREADS[k][0], ' b'));
      leaf.style.zIndex = 20 - k; leaf.angle = 0;
      leaf.onclick = e => {
        if (!this.el.classList.contains('on')) return;
        this.stop(); openZoom(this.id, SPREADS.flat(), +e.target.closest('.face').dataset.p);
      };
      this.box.append(leaf); this.leaves.push(leaf);
    }
  }
  load() { all('.face', this.box).forEach(f => { const i = f.firstChild; if (!i.src) i.src = src(this.id, f.dataset.p); }); }
  // موضع الغلاف وحجمه حسب حالة البطاقة
  place(state, now) {
    const { pw, ph, idle, off, height } = size;
    let to = { x: 0, y: 0, scale: 1 };
    if (state !== 'on') {
      const w = state === 'off' ? off : idle;
      const room = height - (state === 'off' ? 120 : 214);
      const cover = Math.min(pw, (w - 32) * (state === 'off' ? SCALE_OFF : .8), room / (ph / pw));
      const h = cover * ph / pw;
      const top = state === 'off' ? (height - h - 60) / 2 : 24 + (room - h) / 2;
      if (state === 'off') this.el.style.setProperty('--name', Math.round(top + h + 14) + 'px');
      to = { x: w / 2 - 28 - pw / 2, y: top + h / 2 - 28 - ph / 2, scale: cover / pw };
    }
    this.box.style.transformOrigin = '25% 50%';
    animate(this.box, to, now || calm.matches ? { duration: 0 } : { duration: TIME, ease: EASE });
  }
  leafTo(k, angle, delay) {
    const leaf = this.leaves[k], from = leaf.angle; leaf.angle = angle;
    if (leaf.anim) leaf.anim.stop();
    const paint = v => { leaf.style.transform = v ? 'perspective(1800px) rotateY(' + v + 'deg)' : ''; leaf.now = v; };
    const rest = () => { leaf.style.zIndex = angle ? 20 + k : 20 - k; };
    if (calm.matches || from === angle && (leaf.now || 0) === angle) { paint(angle); rest(); return; }
    leaf.style.zIndex = 60 + (angle ? -k : k);
    leaf.anim = animate(leaf.now || 0, angle, { duration: .8, delay, ease: [.45, .05, .25, 1], onUpdate: paint, onComplete: rest });
  }
  go(n, delay = 0) {
    n = Math.max(0, Math.min(SPREADS.length, n));
    const many = Math.abs(n - this.at) > 1;
    if (n > this.at) for (let k = this.at; k < n; k++) this.leafTo(k, 180, delay + (many ? (k - this.at) * .06 : 0));
    else for (let k = this.at - 1; k >= n; k--) this.leafTo(k, 0, delay + (many ? (this.at - 1 - k) * .04 : 0));
    this.at = n;
    this.turnBar.querySelector('p').textContent = n ? CAPTION[n - 1] || this.el.dataset.open : '';
    this.back.disabled = n <= 1; this.next.disabled = n >= SPREADS.length;
  }
  open() {
    this.load(); this.place('on'); this.go(1, calm.matches ? 0 : .22);
    // تتقلّب الصفحات مرة واحدة ثم تقف، ويوقفها أي ضغط على السهمين
    if (!calm.matches) this.timer = setInterval(() => { if (this.at < SPREADS.length) this.go(this.at + 1); else this.stop(); }, 2600);
  }
  close(state, now) { this.stop(); this.go(0); this.place(state, now); }
  stop() { clearInterval(this.timer); }
}

const books = all('.ag').map(el => new Book(el));
let active = null;

function show(id) {
  if (!isWide() || active === id) return;
  active = id;
  books.forEach(b => {
    const on = b.id === id;
    b.el.classList.toggle('on', on); b.el.classList.toggle('off', !!id && !on);
    on ? b.open() : b.close(id ? 'off' : 'idle');
  });
}

function measure() {
  const wide = wideScreen.matches;
  document.documentElement.classList.toggle('wide', wide);
  active = null;
  books.forEach(b => { b.stop(); b.el.classList.remove('on', 'off'); });
  if (!wide) return;
  const W = shelf.clientWidth - 32, off = Math.round(Math.max(150, W * .15)), on = W - 2 * off;
  const iw = Math.max(208, Math.round(on * .29)), pw = Math.floor((on - iw - 56 - 28) / 2), ph = Math.round(pw * 1.404);
  const s = document.documentElement.style;
  s.setProperty('--pw', pw + 'px'); s.setProperty('--ph', ph + 'px'); s.setProperty('--iw', iw + 'px'); s.setProperty('--grow', on / off);
  size = { pw, ph, off, idle: W / 3, height: shelf.clientHeight };
  books.forEach(b => { b.build(); b.close('idle', true); });
}
measure();
let lastWidth = innerWidth, wait;
addEventListener('resize', () => { if (innerWidth === lastWidth) return; lastWidth = innerWidth; clearTimeout(wait); wait = setTimeout(measure, 150); });

books.forEach(b => {
  let intent;
  hover(b.el, () => {
    intent = setTimeout(() => show(b.id), 90);
    return () => clearTimeout(intent);
  });
  b.el.addEventListener('click', e => { if (!e.target.closest('label,button')) show(b.id); });
  b.el.querySelector('.pick').addEventListener('focus', e => { if (e.target.matches(':focus-visible')) show(b.id); });
});
document.addEventListener('visibilitychange', () => { if (document.hidden) books.forEach(b => b.stop()); });

/* ---------- الصور على الجوال: صفحة مع كل سحبة، ونقاط تبيّن مكانها ---------- */

const phone = matchMedia('(max-width: 39.99rem)');
let nudged = false;
all('.strip').forEach(strip => {
  const items = all('li', strip), dots = all('.dots button', strip.parentNode);
  let now = -1, frame = 0;
  const gap = () => Math.abs(items[1].offsetLeft - items[0].offsetLeft) || 1;
  const paint = () => {
    frame = 0;
    const n = Math.min(items.length - 1, Math.round(Math.abs(strip.scrollLeft) / gap()));
    if (n === now) return;
    now = n;
    items.forEach((li, k) => li.classList.toggle('now', k === n));
    dots.forEach((d, k) => { if (k === n) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
  };
  strip.addEventListener('scroll', () => { nudged = true; frame = frame || requestAnimationFrame(paint); }, { passive: true });
  dots.forEach((d, k) => { d.onclick = () => strip.scrollTo({ left: -k * gap(), behavior: calm.matches ? 'auto' : 'smooth' }); });
  paint();
  // إشارة واحدة خفيفة عند أول ظهور تدل على السحب
  if (!calm.matches && phone.matches) inView(strip, () => {
    if (nudged) return;
    nudged = true;
    animate(items, { x: [0, 30, 0] }, { duration: 1, delay: .5, ease: 'easeInOut' });
  }, { amount: .7 });
});

// الأجهزة اللوحية والنوافذ الضيقة: تخرج الصفحات من خلف الغلاف
if (!calm.matches && !phone.matches) all('.strip').forEach(strip => {
  const items = all('li', strip).slice(1, 3);
  if (isWide()) return;
  items.forEach(li => { li.style.opacity = 0; });
  inView(strip, () => {
    items.forEach((li, k) => {
      const step = li.offsetWidth * (k + 1) * .9;
      animate(li, { x: [step, 0], opacity: [0, 1] }, { type: 'spring', duration: .9, bounce: .12, delay: .1 + k * .12 });
    });
  }, { amount: .35 });
});

/* ---------- تكبير الصفحة ---------- */

const zoom = $('zoom'), big = zoom.querySelector('img');
let set = [], pos = 0, book = '';
const names = {};
all('.page').forEach(b => { names[b.dataset.p] = b.parentNode.querySelector('span').textContent; });
Object.assign(names, { 7: 'هدف السنة', 23: 'أيامه وحكمته', 78: 'متاهة', 134: 'من كائنات السنة' });
function paint() {
  const p = set[pos];
  big.src = src(book, p, true);
  zoom.querySelector('p').textContent = p === 6 ? document.querySelector('.' + book).dataset.first : names[p];
  zoom.querySelector('.back').disabled = pos === 0;
  zoom.querySelector('.next').disabled = pos === set.length - 1;
}
function openZoom(id, pages, p) { book = id; set = pages; pos = Math.max(0, pages.indexOf(p)); paint(); zoom.showModal(); }
function step(d) { const n = pos + d; if (n < 0 || n >= set.length) return; pos = n; paint(); }
zoom.querySelector('.back').onclick = () => step(-1);
zoom.querySelector('.next').onclick = () => step(1);
zoom.querySelector('.close').onclick = () => zoom.close();
zoom.addEventListener('click', e => { if (e.target === zoom) zoom.close(); });
zoom.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(1); if (e.key === 'ArrowRight') step(-1); });
let startX = null;
big.addEventListener('pointerdown', e => { startX = e.isPrimary ? e.clientX : null; });
big.addEventListener('pointerup', e => { if (startX === null) return; const d = e.clientX - startX; startX = null; if (Math.abs(d) > 45) step(d > 0 ? 1 : -1); });
big.draggable = false;
all('.strip').forEach(strip => {
  const id = strip.parentNode.dataset.id, pages = all('.page', strip).map(b => +b.dataset.p);
  strip.addEventListener('click', e => { const b = e.target.closest('.page'); if (b) openZoom(id, pages, +b.dataset.p); });
});

/* ---------- الاختيار ---------- */

const picked = () => document.querySelector('.pick:checked');
all('.pick').forEach(r => r.addEventListener('change', () => {
  all('.mini').forEach(m => m.classList.toggle('sel', m.dataset.id === r.value));
  $('cal').src = 'assets/cal-' + r.value + '.webp';
  $('calname').textContent = 'تقويم «' + CALENDAR[r.value] + '»';
  $('needpick').hidden = true; note(''); prepare();
}));
// بعد الاختيار من البطاقة ينتقل الزائر إلى كتابة بريده
all('.choose').forEach(c => c.addEventListener('click', () => {
  setTimeout(() => $('order').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }), 260);
}));

/* ---------- الإرسال ---------- */

const TYPO = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.cm': 'gmail.com', 'hotmial.com': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'hotmail.co': 'hotmail.com', 'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com', 'iclod.com': 'icloud.com', 'icloud.con': 'icloud.com', 'yaho.com': 'yahoo.com', 'yahoo.con': 'yahoo.com' };
let busy = false, keep = '';
const valid = s => s.length <= 120 && !s.includes('..') &&
  /^[A-Za-z0-9_](?:[A-Za-z0-9._%+-]{0,62}[A-Za-z0-9_+-])?@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/.test(s);

function note(text, bad) { $('note').textContent = text; $('note').classList.toggle('bad', !!bad); }
function hint(text, fix) {
  const h = $('hint');
  h.textContent = text; h.hidden = !text;
  $('email').setAttribute('aria-invalid', String(!!text));
  if (fix) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = fix; b.dir = 'ltr';
    b.onclick = () => { $('email').value = fix; hint(''); $('send').focus(); };
    h.append(' ', b, '؟');
  }
}
function setBusy(on) {
  busy = on;
  $('send').setAttribute('aria-disabled', String(on));
  $('spin').hidden = !on;
  $('label').textContent = on ? 'نرسل أجندتك الآن' : 'أرسل أجندتي';
  all('.pick, #form input').forEach(i => { i.disabled = on; });
}
// تصريح قصير العمر من خدمة الإرسال، يُطلب مبكرًا كي لا ينتظر الزائر
let ticket = null;
const post = async (body, signal) => (await fetch(SEND_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal, body: JSON.stringify(body) })).json();
function prepare() {
  if (ticket && Date.now() - ticket.at < 20 * 60000) return ticket;
  const t = ticket = { at: Date.now() };
  t.ready = post({ step: 'start' }).then(r => { t.got = Date.now(); return r; });
  t.ready.catch(() => { if (ticket === t) ticket = null; });
  return t;
}
const pause = ms => new Promise(k => setTimeout(k, ms));
const K = [], H0 = [];
for (let n = 2; K.length < 64; n++) {
  let prime = true;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) prime = false;
  if (!prime) continue;
  const part = x => (x - Math.floor(x)) * 4294967296 | 0;
  if (H0.length < 8) H0.push(part(Math.sqrt(n)));
  K.push(part(Math.cbrt(n)));
}
const W = new Int32Array(64);
// أول 32 خانة من بصمة نص قصير (أقل من 56 حرفًا إنجليزيًّا)
function firstBits(text) {
  W.fill(0, 0, 16);
  for (let i = 0; i < text.length; i++) W[i >> 2] |= text.charCodeAt(i) << 24 - i % 4 * 8;
  W[text.length >> 2] |= 128 << 24 - text.length % 4 * 8;
  W[15] = text.length * 8;
  let [a, b, c, d, e, f, g, h] = H0;
  for (let i = 0; i < 64; i++) {
    if (i > 15) {
      const x = W[i - 15], y = W[i - 2];
      W[i] = W[i - 16] + W[i - 7] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3) + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10);
    }
    const t = h + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (e & f ^ ~e & g) + K[i] + W[i] | 0;
    const u = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c) | 0;
    h = g; g = f; f = e; e = d + t | 0; d = c; c = b; b = a; a = t + u | 0;
  }
  return a + H0[0] >>> 0;
}
// مسألة صغيرة يحلها المتصفح لكل طلب: لا يشعر بها الزائر، وتبطئ من يرسل طلبات كثيرة
async function solve(text, bits, signal) {
  const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  const seed = [...sum.slice(0, 16)].map(b => b.toString(16).padStart(2, '0')).join('') + ':';
  const limit = 2 ** (32 - bits);
  for (let n = 0; !signal.aborted; n++) {
    if (firstBits(seed + n) < limit) return String(n);
    if (n % 4000 === 3999) await pause(0);
  }
  throw new Error('timeout');
}
async function order(req, signal) {
  let status = 'error';
  for (let turn = 0; turn < 2; turn++) {
    const t = prepare(), { token, bits } = await t.ready;
    ticket = null;                               // لكل طلب تصريح جديد
    if (!token) return 'error';
    const proof = await solve(token + '|' + req.email + '|' + req.agenda, bits, signal);
    await pause(Math.max(0, t.got + 2100 - Date.now()));
    status = (await post({ ...req, token, proof }, signal)).status;
    if (status !== 'again') break;               // انتهى عمر التصريح والصفحة مفتوحة
  }
  return status;
}

function finish(title, parts, more) {
  $('form').hidden = true; $('done').hidden = false;
  $('pic').src = src(picked().value, 1);
  $('title').textContent = title;
  $('body').replaceChildren(...parts);
  $('more').textContent = more || '';
  all('.choose').forEach(c => { c.hidden = true; });
  all('.pick').forEach(c => { c.disabled = true; });
  $('order').scrollIntoView({ block: 'start' });
  $('title').focus({ preventScroll: true });
  if (!calm.matches) animate($('pic'), { y: [40, 0], opacity: [0, 1] }, { type: 'spring', duration: .8, bounce: .2 });
}
const addr = s => { const b = document.createElement('bdi'); b.dir = 'ltr'; b.textContent = s; return b; };

$('email').addEventListener('focus', () => prepare());
$('email').addEventListener('input', () => { hint(''); note(''); });
$('form').addEventListener('submit', async e => {
  e.preventDefault();
  if (busy) return;
  note(''); hint('');
  const pick = picked(), email = $('email').value.trim();
  if (!pick) {
    $('needpick').textContent = 'اختر أجندتك أولًا'; $('needpick').hidden = false;
    document.querySelector('.minis').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'center' });
    return;
  }
  if (!valid(email)) { hint(email ? 'راجع كتابة بريدك' : 'اكتب بريدك لنرسل إليه'); $('email').focus(); return; }
  const at = email.lastIndexOf('@'), fix = TYPO[email.slice(at + 1).toLowerCase()];
  if (fix && keep !== email) { keep = email; hint('هل تقصد', email.slice(0, at + 1) + fix); return; }

  setBusy(true);
  note('قد يستغرق الإرسال دقيقة، أبقِ الصفحة مفتوحة');
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 120000);
  let status = 'error';
  try {
    // نوع نصي بسيط كي تقبله خدمة جوجل دون طلب تمهيدي
    status = await order({ email, agenda: pick.value, news: $('news').checked, website: $('website').value }, stop.signal);
  } catch (err) { status = 'error'; }
  clearTimeout(timer);
  setBusy(false); note('');
  if (status === 'sent' || status === 'waiting') dispatchEvent(new CustomEvent('ordered', { detail: pick.value }));

  // الجواب واحد لمن طلب أول مرة ومن طلب من قبل، حفظًا لخصوصية أصحاب البريد
  const once = 'لكل بريد أجندة واحدة، فإن طلبت من قبل فستجدها في رسالتنا السابقة.';
  if (status === 'sent') finish('استلمنا طلبك', ['تصلك أجندتك خلال دقائق على ', addr(email)], 'إن لم تجدها، فابحث في الرسائل غير المرغوب فيها، وانقلها إلى الوارد لتفتح الملفات. ' + once);
  else if (status === 'waiting') finish('حفظنا طلبك', ['الطلبات كثيرة الآن، وسنرسل أجندتك تلقائيًّا إلى ', addr(email), ' في أقرب وقت.'], 'لا تحتاج إلى إعادة الطلب. ' + once);
  else if (status === 'bad_email') { hint('راجع كتابة بريدك'); $('email').focus(); }
  else if (status === 'busy') note('الطلبات كثيرة الآن، ولم نسجّل طلبك. حاول بعد ساعة.', true);
  else note('تعذّر الإرسال. تأكد من اتصالك ثم أعد المحاولة، ولن تصلك الأجندة مرتين.', true);
});
