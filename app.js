// وديها: كود الموقع
(() => {
const CFG = window.WADEEHA_CONFIG || {};
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r2 = n => Math.round((+n || 0) * 100) / 100;
const money = n => r2(n).toLocaleString('en-US', {maximumFractionDigits: 2}) + '\u00a0ج';
const pad = n => String(n).padStart(2, '0');
const dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const t12 = v => { const m = /^(\d{1,2}):(\d{2})/.exec(v || ''); if (!m) return v || ''; const h = +m[1]; return (h % 12 || 12) + ':' + m[2] + '\u00a0' + (h < 12 ? 'ص' : 'م'); };
const hm = t => { const d = new Date(t), h = d.getHours(); return (h % 12 || 12) + ':' + pad(d.getMinutes()) + '\u00a0' + (h < 12 ? 'ص' : 'م'); };
const ini = n => esc((n || '؟').trim()[0] || '؟');
const sum = (a, f) => a.reduce((s, x) => s + (+f(x) || 0), 0);
// نسبة وديها: العميل بيدفع السعر + نسبته، والسواق بياخد السعر − نسبته
function setPcts(kind) { const s = S.settings, car = kind === 'car'; return {c: +(car ? s.c_car_pct : s.c_moto_pct) || 0, d: +(car ? s.d_car_pct : s.d_moto_pct) || 0}; }
function fees(r) {
  if (!r) return {c: 0, d: 0};
  if (r.c_pct != null) return {c: +r.c_pct || 0, d: +r.d_pct || 0};
  if (r.id && r.fee_pct != null) return {c: 0, d: +r.fee_pct || 0};
  if (r.id) return {c: 0, d: +(r.kind === 'car' ? S.settings.car_pct : S.settings.moto_pct) || 0};
  return setPcts(r.kind);
}
// التقريب لنص جنيه علشان الكاش: العميل لفوق، والسواق لأقرب نص جنيه (المشاوير القديمة زي ما هي)
const newFees = r => !!r && (r.c_pct != null || !r.id);
const up5 = n => Math.ceil(r2(n) * 2) / 2, near5 = n => Math.round(r2(n) * 2) / 2;
const cTot = (p, r) => { const v = r2((+p || 0) * (1 + fees(r).c / 100)); return newFees(r) && fees(r).c ? up5(v) : v; };
const dNet = (p, r) => { const v = r2((+p || 0) * (1 - fees(r).d / 100)); return newFees(r) && fees(r).d ? Math.min(+p || 0, near5(v)) : v; };
const pctTxt = n => r2(n).toLocaleString('en-US') + '%';
const dayRange = d => { const [y, m, dd] = d.split('-').map(Number); return [new Date(y, m - 1, dd).toISOString(), new Date(y, m - 1, dd + 1).toISOString()]; };
const intl = p => { const d = String(p || '').replace(/\D/g, ''); return d.startsWith('0') ? '2' + d : d; };

let tt;
function toast(m) { const t = $('#toast'); t.textContent = String(m).replace(/كلّم (إدارة وديها|الإدارة)/g, 'ابعت شكوى للإدارة'); t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 4000); }
// صوت واحد للتطبيق كله. المتصفح مابيسمحش بالصوت غير بعد أول لمسة، فبنفتحه معاها
let actx;
const audio = () => { try { actx = actx || new AudioContext(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} return actx; };
['pointerdown', 'keydown'].forEach(n => addEventListener(n, audio, {passive: true}));
function tone(f, at, len, vol, type) { const c = audio(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + len - .03); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g).connect(c.destination); o.start(t); o.stop(t + len); }
function beep() { try { tone(880, 0, .25, .15); } catch (e) {} }
// نغمة خفيفة: السواق اشترى صنف
function ding() { try { tone(784, 0, .12, .1); tone(1175, .13, .18, .1); } catch (e) {} }
// صوت المشاكل: نغمتين طالع نازل زي السرينة، 4 مرات
function alarm() { try { for (let i = 0; i < 4; i++) { tone(988, i * .7, .3, .3, 'square'); tone(659, i * .7 + .33, .3, .3, 'square'); } navigator.vibrate?.([500, 150, 500, 150, 500, 150, 900]); } catch (e) {} }
const alertSeen = new Set();
function adminAlert(a) {
  if (!a || !a.id || alertSeen.has(a.id) || S.me?.role !== 'admin') return; alertSeen.add(a.id);
  toast((a.urgent ? '🚨 ' : '') + a.title + (a.body ? ': ' + a.body : '')); a.urgent ? alarm() : beep();
  if (a.urgent && a.kind !== 'test') S.alert = a;
  refresh();
}
function alertCard() {
  const a = S.alert; if (!a) return '';
  return `<div class="card bad-card"><b>🚨 ${esc(a.title)}</b><p class="sub">${esc(a.body || '')}</p><div class="row"><button class="btn sm" data-act="alert-go">افتح المشكلة</button><button class="btn sm alt" data-act="alert-x">شفتها</button></div></div>`;
}
function alertMe(title, body) {
  toast(title + (body ? ': ' + body : '')); beep();
}

if (!CFG.url || /PUT_/.test(CFG.url) || !window.supabase) {
  app.innerHTML = '<div class="card center"><h2>الموقع محتاج إعداد</h2><p class="sub">حط رابط مشروع Supabase والمفتاح في ملف config.js</p></div>';
  return;
}
const sb = window.supabase.createClient(CFG.url, CFG.key);

const S = {
  me: null, settings: {moto_pct: 2, car_pct: 5, c_moto_pct: 2, c_car_pct: 2, d_moto_pct: 1, d_car_pct: 1, vf_number: ''},
  f: {}, auth: 'email', email: '', cView: 'home',
  cur: null, offers: [], updates: [], history: [],
  open: [], myOffers: {}, today: [], settlements: [],
  aTab: 'live', pending: [], drivers: [], live: [], unpaid: [], day: dstr(new Date()), dayTrips: [], daySettled: [], sel: null, inv: false,
  urls: {}
};
const files = {};

const ICON = {
  moto: '<svg viewBox="0 0 120 80"><circle cx="26" cy="58" r="15" fill="currentColor" opacity=".85"/><circle cx="94" cy="58" r="15" fill="currentColor" opacity=".85"/><path d="M26 58 L46 40 H76 L94 58" stroke="var(--main)" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M40 40 Q44 26 64 28 H80 Q86 34 82 44 H50 Z" fill="var(--acc)"/><rect x="10" y="14" width="30" height="24" rx="4" fill="var(--main)"/></svg>',
  car: '<svg viewBox="0 0 120 80"><path d="M10 52 Q12 40 26 38 L40 22 Q44 18 52 18 H78 Q86 18 92 26 L102 38 Q112 40 112 52 V58 H10 Z" fill="var(--main)"/><path d="M44 26 H60 V38 H34 Z M66 26 H80 L90 38 H66 Z" fill="var(--soft)"/><circle cx="32" cy="60" r="11" fill="currentColor" opacity=".85"/><circle cx="90" cy="60" r="11" fill="currentColor" opacity=".85"/></svg>'
};
const DOC = '<svg viewBox="0 0 60 40"><rect x="4" y="4" width="52" height="32" rx="4" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="18" cy="18" r="6" fill="currentColor"/><path d="M30 14h18M30 22h14M10 30h38" stroke="currentColor" stroke-width="3"/></svg>';
const DOCS = [['me', 'صورتك الشخصية'], ['id', 'صورة البطاقة'], ['veh', 'صورة المركبة'], ['lic', 'رخصة المركبة']];
const fv = (id, def = '') => esc(S.f[id] ?? def);
// أرقام الموبايل: من غير مسافات، والأرقام العربي والـ +2 بيتظبطوا لوحدهم
const cleanNum = s => String(s || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s\u200e\u200f-]/g, '').replace(/^(\+|00)?20(?=1\d{9}$)/, '0');
const isMob = s => /^01[0125]\d{8}$/.test(s);
const isIpa = s => /^[a-z0-9._-]{2,50}@instapay$/.test(s);
// المحفظة الأول، واللي لسه مكتبهاش بنرجع لرقم موبايله
const payTo = p => p?.wallet || p?.phone || '';
const ANYW = '<p class="hint">تقدر تحوّل من أي محفظة أو من إنستا باي</p>';
const val = id => String(S.f[id] ?? '').trim();

// ---------- الصور ----------
async function shrink(file, max = 1280) {
  const img = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.8));
}
async function upload(bucket, path, file) {
  const blob = await shrink(file);
  const {error} = await sb.storage.from(bucket).upload(path, blob, {contentType: 'image/jpeg', upsert: true});
  if (error) throw error;
  return path;
}
async function sign(bucket, paths) {
  const need = paths.filter(p => p && !S.urls[p]);
  if (!need.length) return;
  const {data} = await sb.storage.from(bucket).createSignedUrls(need, 3600);
  (data || []).forEach(x => { if (x.signedUrl) S.urls[x.path] = x.signedUrl; });
}

// ---------- تحميل البيانات ----------
// الرقم والإيميل مش بيتقروا من جدول الناس خالص: بيتجابوا من contacts() بس لما يكون مسموح
const PC = 'id,name,role,driver_status,vehicle_type,vehicle_desc,docs,online,rating,rating_count,rating_sum,strikes,blocked,created_at';
const DRV = 'driver:profiles!offers_driver_id_fkey(id,name,vehicle_desc,rating,rating_count)';
const RDRV = 'driver:profiles!requests_driver_id_fkey(id,name,vehicle_desc,rating,rating_count)';
async function addContacts(objs) {
  const list = objs.filter(o => o && o.id);
  const ids = [...new Set(list.map(o => o.id))];
  if (!ids.length) return;
  const {data, error} = await sb.rpc('contacts', {p_ids: ids});
  if (error) { console.error(error); return; }
  list.forEach(o => { o.phone = null; o.wallet = null; });
  const m = Object.fromEntries((data || []).map(x => [x.id, x]));
  list.forEach(o => { const c = m[o.id]; if (c) { o.phone = c.phone; o.wallet = c.wallet || null; if (c.email) o.email = c.email; } });
}
// آخر مشوار خلص في آخر 7 أيام ولسه متقيّمش
async function findToRate(list) {
  S.rateSkip = S.rateSkip || {};
  const recent = list.filter(r => r.status === 'done' && r.done_at && Date.now() - new Date(r.done_at) < 7 * 864e5 && !S.rateSkip[r.id]);
  if (!recent.length) return S.toRate = null;
  const {data} = await sb.from('ratings').select('request_id').in('request_id', recent.map(r => r.id));
  const rated = new Set((data || []).map(x => x.request_id));
  S.toRate = recent.sort((a, b) => new Date(b.done_at) - new Date(a.done_at)).find(r => !rated.has(r.id)) || null;
}
const RCLI = 'client:profiles!requests_client_id_fkey(id,name)';

async function loadMe() {
  const {data: {user}, error: ue} = await sb.auth.getUser(); if (netErr(ue)) throw ue;
  if (!user) { S.me = null; return; }
  const {data, error: pe} = await sb.from('profiles').select(PC).eq('id', user.id).single(); if (netErr(pe)) throw pe;
  S.me = data;
  if (S.me) { S.me.email = user.email; await addContacts([S.me]); }
  const pr = await sb.from('person').select('*').eq('id', user.id).maybeSingle();
  S.person = pr.data || null;
  const st = await sb.from('settings').select('*').single();
  if (st.data) S.settings = st.data;
}
async function loadUpdates() {
  if (!S.cur) { S.updates = []; return; }
  const {data, error} = await sb.from('updates').select('*').eq('request_id', S.cur.id).order('created_at');
  if (error) return console.error(error);
  S.updates = data || [];
  await sign('trip', S.updates.map(u => u.img_path));
}
// فلوس على عميل مردّش على السواق بعد ما اشترى
const OWE = ['due', 'sent', 'denied'];
async function loadOwes(col, join, side) {
  const {data} = await sb.from('requests').select('*,' + join).eq(col, S.me.id).in('owe_status', OWE).order('created_at', {ascending: false}).limit(10);
  S.owes = data || []; if (S.owes.length) await addContacts(S.owes.map(x => x[side]));
}
// باقي مقدم من مشوار خلص ولسه مارجعش أو مستني تأكيد
async function loadBacks(col, join, side) {
  const {data} = await sb.from('requests').select('*,' + join).eq(col, S.me.id).eq('status', 'done').in('back_status', ['want', 'sent', 'denied']).order('created_at', {ascending: false}).limit(10);
  S.backs = (data || []).filter(r => r.back_status !== 'sent' || minsSince(r.back_at) < 7 * 1440); if (S.backs.length) await addContacts(S.backs.map(x => x[side]));
}
// توصيلة مشوار اتلغى ووصلت للسواق: بتتحسب في كسبه زي أي مشوار
async function loadCxFees(from) {
  const {data} = await sb.from('requests').select('*').eq('driver_id', S.me.id).eq('status', 'cancelled').gt('cancel_fee', 0).gte('cancel_fee_at', from);
  return (data || []).map(r => ({...r, cx: 1, done_at: r.cancel_fee_at, price: r2(+r.price * Math.min(1, r.cancel_fee / (cTot(r.price, r) || 1))), pay: 'cash', paid: true, item_cost: null, buy_total: null}));
}
async function loadClient() {
  const {data, error} = await sb.from('requests').select('*,' + RDRV).eq('client_id', S.me.id).order('created_at', {ascending: false}).limit(S.hLim || 20); if (error) throw error;
  const list = data || [], was = S.cur?.status === 'accepted' ? S.cur.id : null; S.hMore = list.length >= (S.hLim || 20);
  S.trips = list.filter(r => r.status === 'open' || r.status === 'accepted');
  S.cur = pickCur(S.trips) || (S.sel === 'home' ? null : list.find(r => r.status === 'done' && r.pay === 'vf' && !r.vf_ref && !r.paid)) || null;
  S.hist = list.filter(r => (r.status === 'done' || r.status === 'cancelled') && r !== S.cur);
  S.history = list.filter(r => r.status === 'done' && r !== S.cur).slice(0, 8);
  const fin = was && S.cur?.id !== was && list.find(r => r.id === was && canRcpt(r)); if (fin && !S.myPage && !S.fbPage && S.dTab !== 'my') rcOpen(fin);
  const dc = await sb.from('requests').select('id', {count: 'exact', head: true}).eq('client_id', S.me.id).eq('status', 'done');
  S.myDone = dc.count || 0;
  await findToRate(list);
  S.lastCx = pickCx(list, 'client');
  const rf = await sb.from('requests').select('*,' + RDRV).eq('client_id', S.me.id).in('refund_status', ['due', 'sent', 'denied', 'review']).order('created_at', {ascending: false}).limit(10);
  S.refunds = rf.data || []; if (S.refunds.length) await addContacts(S.refunds.map(x => x.driver));
  await loadOwes('client_id', RDRV, 'driver'); await loadBacks('client_id', RDRV, 'driver');
  S.offers = [];
  S.offN = {};
  const opn = S.trips.filter(r => r.status === 'open').map(r => r.id);
  if (opn.length) {
    const o = await sb.from('offers').select('*,' + DRV).in('request_id', opn).order('price');
    (o.data || []).forEach(x => { S.offN[x.request_id] = (S.offN[x.request_id] || 0) + 1; });
    S.offers = (o.data || []).filter(x => S.cur && x.request_id === S.cur.id);
  }
  if (S.cur && S.cur.status === 'accepted') await addContacts([S.cur.driver]);
  await loadUpdates();
}
async function loadDriver() {
  if (S.me.driver_status !== 'approved') return;
  const [a, b] = dayRange(dstr(new Date()));
  const [open, cur, mine, today, setl, pay, acct, rf, cx] = await Promise.all([
    sb.from('requests').select('*').eq('status', 'open').eq('kind', S.me.vehicle_type).order('created_at', {ascending: false}).limit(60),
    sb.from('requests').select('*,' + RCLI).eq('driver_id', S.me.id).eq('status', 'accepted').order('accepted_at').limit(20),
    sb.from('offers').select('request_id,price').eq('driver_id', S.me.id).order('created_at', {ascending: false}).limit(100),
    sb.from('requests').select('*,' + RCLI).eq('driver_id', S.me.id).eq('status', 'done').gte('done_at', new Date(Date.now() - 7 * 864e5).toISOString()).order('done_at'),
    sb.from('settlements').select('*').eq('driver_id', S.me.id).order('day', {ascending: false}).limit(14),
    sb.rpc('pay_list', {p_driver: S.me.id, p_back: 30}),
    sb.rpc('pay_acct', {p_driver: S.me.id}),
    sb.from('requests').select('*,' + RCLI).eq('driver_id', S.me.id).in('refund_status', ['due', 'sent', 'denied', 'review']).limit(10),
    sb.from('requests').select('*').eq('driver_id', S.me.id).eq('status', 'cancelled').gte('cancelled_at', new Date(Date.now() - 12 * 3600e3).toISOString()).order('cancelled_at', {ascending: false}).limit(5)
  ]);
  if (cur.error || open.error) throw cur.error || open.error;
  S.open = (open.data || []).filter(r => r.client_id !== S.me.id && (r.start_at ? new Date(r.start_at) : +new Date(r.created_at) + 6 * 3600e3) > Date.now());
  const was = S.cur?.id, wasBusy = drvBusy(); S.trips = cur.data || []; if (S.sel === 'home' || (!wasBusy && drvBusy())) S.sel = null; S.cur = pickCur(S.trips);
  S.myOffers = Object.fromEntries((mine.data || []).map(o => [o.request_id, o.price]));
  S.openN = S.open.filter(r => !S.myOffers[r.id]).length;
  if (drvBusy()) S.open = []; // معاه مشوار: العدد بس، والتفاصيل تظهر لما يخلص
  if (S.cur && S.cur.id !== was) S.dTab = 'trip'; // العميل وافق: افتح المشوار حتى لو كان في «فلوسي»
  if (wasBusy && !drvBusy() && S.dTab === 'trip' && !S.cur?.dispute) { S.dTab = 'jobs'; if (S.openN && S.me.online) toast('الطلبات الجديدة ظهرتلك'); }
  const week = [...(today.data || []), ...await loadCxFees(new Date(Date.now() - 7 * 864e5).toISOString())];
  if (S.dm) S.dm = [...week, ...S.dm.filter(t => !week.some(z => z.id === t.id))];
  const ta = new Date(a), tb = new Date(b);
  S.today = week.filter(t => { const x = new Date(t.done_at); return x >= ta && x < tb; });
  await findToRate(week);
  S.settlements = setl.data || []; S.pay = pay.data || [];
  S.acct = (acct.data || [])[0] || null; S.refunds = rf.data || []; S.lastCx = pickCx((cx.data || []).filter(r => !r.no_show), 'driver');
  if (S.cur) await addContacts([S.cur.client]);
  if (S.cur && S.cur.mode === 'send' && S.cur.kind === 'moto') { const rp = await sb.from('recv_contacts').select('phone').eq('request_id', S.cur.id).maybeSingle(); S.cur.recv_phone = rp.data?.phone || ''; }
  if (S.refunds.length) await addContacts(S.refunds.map(x => x.client));
  await loadOwes('driver_id', RCLI, 'client'); await loadBacks('driver_id', RCLI, 'client');
  await loadUpdates();
  if (S.cur && shopOn(S.cur) && S.cur.stage === 1) { shopGet(S.cur); if (S.sh && !shBusy) { clearTimeout(shT); shT = setTimeout(shopPush, 1200); } }
}
async function loadAdmin() {
  const p = await sb.from('profiles').select(PC).eq('role', 'driver').order('created_at', {ascending: false});
  if (p.error) throw p.error;
  const all = p.data || [];
  S.pending = all.filter(d => d.driver_status === 'pending');
  S.drivers = all.filter(d => d.driver_status !== 'pending');
  const [pl, pa] = await Promise.all([sb.rpc('pay_list', {p_driver: null, p_back: 30}), sb.rpc('pay_acct', {p_driver: null})]);
  S.payAll = pl.data || []; S.acctAll = pa.data || [];
  try { await loadFb(); } catch (e) { console.error(e); }
  const ra = await sb.from('requests').select('*,' + RDRV + ',' + RCLI).in('refund_status', ['due', 'sent', 'denied', 'review']).order('created_at', {ascending: false}).limit(50);
  S.refAll = ra.data || [];
  const oa = await sb.from('requests').select('*,' + RDRV + ',' + RCLI).in('owe_status', OWE).order('created_at', {ascending: false}).limit(50);
  S.oweAll = oa.data || []; S.oweImg = {};
  const ba = await sb.from('requests').select('*,' + RDRV + ',' + RCLI).eq('status', 'done').in('back_status', ['want', 'denied']).order('created_at', {ascending: false}).limit(50);
  S.backAll = ba.data || [];
  if (S.oweAll.length) {
    const im = await sb.from('updates').select('request_id,author_id,img_path').in('request_id', S.oweAll.map(x => x.id)).not('img_path', 'is', null).order('created_at');
    (im.data || []).forEach(u => { if (u.author_id === S.oweAll.find(x => x.id === u.request_id)?.driver_id && !S.oweImg[u.request_id]) S.oweImg[u.request_id] = u.img_path; });
    await sign('trip', Object.values(S.oweImg));
  }
  const hl = await sb.from('requests').select('*,' + RDRV + ',' + RCLI).eq('status', 'accepted').not('dispute', 'is', null).order('dispute_at').limit(50);
  S.held = hl.data || [];
  if (S.aTab === 'pending') {
    await sign('docs', S.pending.flatMap(d => Object.values(d.docs || {})));
    if (S.pending.length) { const pe = await sb.from('person').select('*').in('id', S.pending.map(p => p.id)); S.personMap = Object.assign(S.personMap || {}, Object.fromEntries((pe.data || []).map(x => [x.id, x]))); }
  }
  if (S.aTab === 'live') {
    const J = '*,' + RDRV + ',' + RCLI;
    const [l, u, dn, cx, of, hd, hc] = await Promise.all([
      sb.from('requests').select(J).in('status', ['open', 'accepted']).order('created_at', {ascending: false}).limit(100),
      sb.from('requests').select(J).eq('status', 'done').eq('pay', 'vf').eq('paid', false).order('done_at', {ascending: false}).limit(50),
      sb.from('requests').select(J).eq('status', 'done').eq('admin_hidden', false).order('done_at', {ascending: false}).limit(40),
      sb.from('requests').select(J).eq('status', 'cancelled').order('created_at', {ascending: false}).limit(20),
      sb.from('offers').select('request_id').gte('created_at', new Date(Date.now() - 48 * 3600e3).toISOString()),
      S.showHidden ? sb.from('requests').select(J).eq('status', 'done').eq('admin_hidden', true).order('done_at', {ascending: false}).limit(40) : Promise.resolve({data: []}),
      sb.from('requests').select('id', {count: 'exact', head: true}).eq('status', 'done').eq('admin_hidden', true)
    ]);
    S.hiddenList = hd.data || []; S.hiddenCount = hc.count || 0;
    S.live = l.data || []; S.unpaid = u.data || []; S.doneList = dn.data || []; S.cxList = cx.data || [];
    S.offerCount = {}; (of.data || []).forEach(o => S.offerCount[o.request_id] = (S.offerCount[o.request_id] || 0) + 1);
  }
  if (S.aTab === 'settings') { const bw = await sb.from('bad_words').select('word').order('added_at'); S.badWords = bw.data || []; }
  if (S.aTab === 'people') {
    const [pp, pe, ra] = await Promise.all([
      sb.from('profiles').select(PC).neq('role', 'admin').not('name', 'is', null).order('created_at', {ascending: false}).limit(3000),
      sb.from('person').select('*').limit(2000),
      sb.from('ratings').select('*,from:profiles!ratings_from_id_fkey(name,role),to:profiles!ratings_to_id_fkey(name,role)').order('created_at', {ascending: false}).limit(30)
    ]);
    S.people = pp.data || []; S.personMap = Object.fromEntries((pe.data || []).map(x => [x.id, x])); S.ratingsList = ra.data || [];
  }
  if (S.aTab === 'warn') {
    const [c, n] = await Promise.all([
      sb.from('profiles').select(PC).or('strikes.gt.0,blocked.eq.true').order('strikes', {ascending: false}),
      sb.from('requests').select('*,' + RDRV + ',' + RCLI).eq('no_show', true).order('created_at', {ascending: false}).limit(30)
    ]);
    S.warned = c.data || []; S.noShows = n.data || [];
  }
  if (S.aTab === 'settle') {
    const [a, b] = dayRange(S.day);
    const [t, s] = await Promise.all([
      sb.from('requests').select('*').eq('status', 'done').gte('done_at', a).lt('done_at', b).order('done_at'),
      sb.from('settlements').select('*').eq('day', S.day)
    ]);
    S.dayTrips = t.data || []; S.daySettled = s.data || [];
  }
  // الأدمن بس بيجيله كل الأرقام والإيميلات
  const rows = [...(S.live || []), ...(S.unpaid || []), ...(S.doneList || []), ...(S.cxList || []), ...(S.noShows || []), ...(S.refAll || []), ...(S.oweAll || []), ...(S.backAll || []), ...(S.held || [])];
  await addContacts([...all, ...(S.people || []), ...(S.warned || []), ...rows.flatMap(r => [r.driver, r.client])]);
  if (S.aTab === 'people' && S.pSel) await loadPerson(S.pSel);
}
// الأدمن: مرة في اليوم يمسح صور المشاوير اللي عدّى عليها 7 أيام وورق السواقين المرفوضين من 30 يوم
async function cleanPhotos() {
  const K = 'wadeeha-photos-clean';
  if (Date.now() - (+localStorage.getItem(K) || 0) < 864e5) return;
  try {
    const {data, error} = await sb.rpc('old_photos'); if (error) throw error;
    const done = [];
    for (const bucket of ['trip', 'docs']) {
      const paths = (data || []).filter(x => x.bucket === bucket).map(x => x.path);
      for (let i = 0; i < paths.length; i += 100) {
        const part = paths.slice(i, i + 100);
        const r = await sb.storage.from(bucket).remove(part);
        if (r.error) throw r.error;
        done.push(...part); // لو الملف كان ممسوح أصلاً، برضه نشيل الرابط بتاعه
      }
    }
    if (done.length) { const r = await sb.rpc('photos_removed', {p_paths: done}); if (r.error) throw r.error; }
    localStorage.setItem(K, String(Date.now()));
  } catch (e) { console.error('cleanPhotos', e); }
}
// كل 5 دقايق: أي مشوار طرف أكده والتاني ماأكدش من ساعتين يتقفل لوحده
let staleAt = 0;
async function loadSelf() {
  const id = S.me.id, was = S.me.driver_status;
  const [st, p, fb] = await Promise.all([sb.from('settings').select('*').single(), sb.from('profiles').select(PC).eq('id', id).maybeSingle(),
    sb.from('feedback').select('id,kind,body,reply,replied_at').eq('user_id', id).gte('replied_at', new Date(Date.now() - 14 * 864e5).toISOString()).order('replied_at', {ascending: false}).limit(1)]);
  if (st.data) S.settings = st.data;
  if (p.data && S.me && S.me.id === id) {
    Object.assign(S.me, p.data);
    if (S.me.role === 'driver' && was === 'pending' && p.data.driver_status === 'approved') alertMe('الإدارة وافقت على حسابك 🎉', 'افتح «انت متاح» علشان الطلبات توصلك');
  }
  S.fbRe = (fb.data || [])[0] || null; if (S.fbPage) loadFb().then(render).catch(console.error);
}
async function loadRole() {
  if (!S.me || !S.me.name) return;
  if (Date.now() - staleAt > 5 * 60e3) {
    staleAt = Date.now();
    const {error} = await sb.rpc('close_stale'); if (error) console.error(error);
    sb.rpc('cleanup_old').then(({error: e}) => e && console.error(e)); // تنظيف البيانات القديمة (قاعدة البيانات بتعمله مرة كل ساعة بالكتير)
    if (S.me.role === 'admin') cleanPhotos();
  }
  if (S.me.role === 'admin') { const st = await sb.from('settings').select('*').single(); if (st.data) S.settings = st.data; }
  else await loadSelf();
  if (!S.me) return;
  if (S.me.role === 'admin') await loadAdmin();
  else if (S.me.role === 'driver') await loadDriver();
  else await loadClient();
}
let rt;
const netErr = e => !!e && (/fetch|network|load failed|timeout/i.test((e.message || '') + (e.name || '')) || !navigator.onLine);
const netBar = document.createElement('div'); netBar.id = 'net'; netBar.setAttribute('role', 'status'); netBar.hidden = navigator.onLine; netBar.textContent = '📡 مفيش نت. اللي قدامك آخر حاجة وصلت، وهنكمّل لوحدنا أول ما النت يرجع'; document.body.appendChild(netBar);
addEventListener('offline', () => { netBar.hidden = false; });
addEventListener('online', () => { netBar.hidden = true; if (S.me) { subscribe(); refresh(); } else if (S.netWait) start(); });
function refresh() { clearTimeout(rt); rt = setTimeout(async () => { if (!navigator.onLine) return; try { await loadRole(); render(); } catch (e) { console.error(e); } }, 250); }

// ---------- التحديث اللايف ----------
let ch;
function subscribe() {
  if (ch) sb.removeChannel(ch);
  if (!S.me) return;
  ch = sb.channel('wadeeha')
    .on('postgres_changes', {event: '*', schema: 'public', table: 'requests'}, p => {
      const n = p.new || {};
      if (S.me.role === 'driver' && p.eventType === 'INSERT' && n.status === 'open' && S.me.online && n.client_id !== S.me.id && n.kind === S.me.vehicle_type) drvBusy() ? alertMe('فيه طلب جديد', 'خلّص مشوارك علشان يبانلك') : alertMe('طلب جديد', (n.from_text || '') + ' ← ' + (n.to_text || ''));
      if (S.me.role === 'driver' && p.eventType === 'UPDATE' && n.driver_id === S.me.id && n.status === 'accepted' && !(S.trips || []).some(r => r.id === n.id)) alertMe('العميل وافق على عرضك', 'افتح المشوار وابدأ');
      if (S.me.role === 'client' && p.eventType === 'UPDATE' && S.cur && n.id === S.cur.id && n.stage === 1 && n.shop && shopOn(S.cur)) shopNews(S.cur, n.shop);
      if (S.me.role === 'client' && S.cur && n.id === S.cur.id && n.status === 'done' && S.cur.status !== 'done') alertMe('المشوار خلص', 'شكراً إنك استخدمت وديها');
      refresh();
    })
    .on('postgres_changes', {event: '*', schema: 'public', table: 'offers'}, p => {
      if (p.eventType === 'INSERT' && S.me.role === 'client' && (S.trips || []).some(r => r.id === p.new.request_id)) alertMe('عرض سعر جديد', money(p.new.price));
      refresh();
    })
    .on('postgres_changes', {event: 'INSERT', schema: 'public', table: 'updates'}, p => {
      if (S.cur && p.new.request_id === S.cur.id && p.new.author_id !== S.me.id) alertMe(S.me.role === 'client' ? 'تحديث من السواق' : 'رسالة من العميل', p.new.text || 'صورة');
      refresh();
    });
  if (S.me.role === 'admin') ch.on('postgres_changes', {event: 'INSERT', schema: 'public', table: 'admin_alerts'}, p => adminAlert(p.new));
  ch.subscribe();
}

// ---------- الرسم ----------
// ---------- عداد الأرقام: كام سواق موتوسيكل وكام عربية وكام عميل ----------
// الأرقام جاية من دالة site_stats اللي بترجّع 3 أرقام بس من غير أي بيانات شخصية
const CNT_DONE = new Set(); // الشاشات اللي العداد عدّ فيها خلاص، علشان ميعدّش من الصفر مع كل تحديث
async function loadStats() {
  try {
    const {data, error} = await sb.rpc('site_stats'); if (error) throw error;
    const old = JSON.stringify(S.stats); S.stats = data;
    if (old !== JSON.stringify(data) && document.querySelector('.stats')) render();
  } catch (e) { console.error(e); }
}
function statsBar(key) {
  const st = S.stats;
  const items = [['🛵', 'moto', 'سواق دليفري'], ['🚗', 'car', 'سواق عربية'], ['👤', 'clients', 'عميل']];
  return `<section class="stats" aria-label="أرقام وديها">${items.map(([i, k, l]) => {
    const n = st ? +st[k] || 0 : null;
    return `<div class="stt"><span class="si" aria-hidden="true">${i}</span>${n === null ? '<b class="cnt">—</b>' : cnt(n, 'st-' + key + '-' + k)}<small>${l}</small></div>`;
  }).join('')}</section>`;
}
// أي رقم بيعدّ: بيبدأ من الصفر كل ما الشخص يعدّي عليه وهو بيسكرول، وتحديث الشاشة لوحده مش بيرجّعه للصفر
const fmtCnt = (v, m) => m ? money(v) : Math.round(v).toLocaleString('en-US');
const cnt = (n, key, m) => `<b class="cnt" data-to="${+n || 0}" data-key="${key}"${m ? ' data-m="1"' : ''}>${fmtCnt(CNT_DONE.has(key) ? +n || 0 : 0, m)}</b>`;
const cntIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
  const el = e.target;
  if (!e.isIntersecting) { if (CNT_DONE.has(el.dataset.key)) { el.dataset.out = '1'; el.textContent = fmtCnt(0, el.dataset.m); } return; }
  if (!CNT_DONE.has(el.dataset.key) || el.dataset.out) { delete el.dataset.out; countUp(el); }
}), {threshold: .5}) : null;
function countUp(el) {
  const to = +el.dataset.to, m = el.dataset.m; CNT_DONE.add(el.dataset.key);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !to) { el.textContent = fmtCnt(to, m); return; }
  const t0 = performance.now(), dur = 1500, run = (el.dataset.run = String(t0));
  const step = now => {
    if (el.dataset.run !== run || el.dataset.out) return; // اتلغى لأنه خرج من الشاشة أو بدأ عدّ جديد
    const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    el.textContent = p < 1 ? fmtCnt(m ? Math.round(to * e) : to * e, m) : fmtCnt(to, m);
    if (p < 1) requestAnimationFrame(step); else { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  };
  requestAnimationFrame(step);
}
function statsTick() {
  const els = document.querySelectorAll('.cnt[data-key]');
  if (!cntIO) { els.forEach(el => { if (!CNT_DONE.has(el.dataset.key)) countUp(el); }); return; }
  cntIO.disconnect(); els.forEach(el => cntIO.observe(el));
}
loadStats(); setInterval(() => { if (!document.hidden) loadStats(); }, 5 * 60000);

// ---------- لوجو وديها: بيرجّع للصفحة الرئيسية من أي مكان (حتى من تسجيل الدخول) ----------
async function goHome() {
  if (!S.me) {
    // برة: يرجع لأول شاشة «انت داخل وديها كـ؟»
    S.auth = 'email'; S.picked = false; delete S.f.code; try { localStorage.removeItem(PICK); } catch (x) {}
  } else {
    S.rcpt = null; S.myPage = false; S.fbPage = false; S.editMe = false; S.pSel = null; S.dTab = 'jobs';
    if (S.cView !== 'home') S.cView = 'home';
    if (S.me.role === 'admin' && S.aTab !== 'live') { S.aTab = 'live'; try { await loadAdmin(); } catch (e) { console.error(e); } }
  }
  render(); scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
}
document.querySelectorAll('.js-home').forEach(a => a.addEventListener('click', e => { e.preventDefault(); goHome(); }));
// على الموبايل مفيش «وقوف» بالماوس، فأول ما الصباع يلمس اللوجو بيتحول لأيقونة ثانية وبيرجع
{
  const hm = document.getElementById('goHome'); let mkT = 0;
  hm?.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; hm.classList.add('mk'); clearTimeout(mkT); mkT = setTimeout(() => hm.classList.remove('mk'), 1300); });
  // على الموبايل (مفيش ماوس): اللوجو بيتحول لأيقونة لوحده كل 5 ثواني، ويفضل أيقونة ثانية ونص ويرجع
  if (hm && matchMedia('(hover: none)').matches) setInterval(() => {
    if (document.hidden || hm.classList.contains('mk')) return;
    hm.classList.add('mk'); clearTimeout(mkT); mkT = setTimeout(() => hm.classList.remove('mk'), 1500);
  }, 5000);
}
// ---------- الوضع الليلي والنهاري ----------
// لو محدش اختار، بيمشي على إعداد الموبايل. والاختيار بيتحفظ على الموبايل
const THEME = 'wadeeha-theme';
const isDark = () => { const t = document.documentElement.style.colorScheme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
function paintTheme() {
  const b = $('#thm'); if (!b) return; const d = isDark();
  b.textContent = d ? '☀️' : '🌙'; b.setAttribute('aria-label', d ? 'الوضع النهاري' : 'الوضع الليلي'); b.title = b.getAttribute('aria-label');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', d ? '#060c13' : '#0f2a44');
}
$('#thm')?.addEventListener('click', () => {
  const t = isDark() ? 'light' : 'dark';
  document.documentElement.style.colorScheme = t; try { localStorage.setItem(THEME, t); } catch (e) {}
  paintTheme();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', paintTheme);
paintTheme();

// شارة بتوضّح كل واحد داخل كإيه
function roleTxt() {
  const m = S.me; if (!m) return '';
  if (m.role === 'admin') return '👑 أدمن';
  if (m.role === 'driver') return (m.vehicle_type === 'car' ? '🚗 سواق عربية' : '🛵 سواق موتوسيكل') + (m.driver_status && m.driver_status !== 'approved' ? ' · تحت المراجعة' : '');
  return '👤 عميل';
}
// ارتفاع الهيدر، علشان ليبل الدور يثبت تحته بالظبط
const headH = () => document.documentElement.style.setProperty('--hh', (document.querySelector('header')?.offsetHeight || 0) + 'px');
addEventListener('resize', headH);
// ---------- اتكلم بدل ما تكتب ----------
// بيستخدم خدمة المتصفح نفسه. لو مش موجودة (أو الموقع مفتوح جوه فيسبوك) الزرار مابيظهرش
const SR = window.SpeechRecognition || window.webkitSpeechRecognition, MIC_SEEN = 'wadeeha-mic';
// خانات الكلام بس. الفلوس والأرقام والأسامي لأ، علشان الغلطة فيها بتعمل مشكلة
const MIC_IN = /^(g[np]-.+|it\d|to|from|cfrom|cto|mnote|cnote|msg|fbtxt|fbr-.+|nsnote|cxwhy|nfw|rtw|pbw|rcmt)$/;
const MIC_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
let micOff = !SR || /FBAN|FBAV|FB_IAB|Instagram|; wv\)/.test(navigator.userAgent), mic = null, micDone = '';
function micTick() {
  if (micOff) return;
  app.querySelectorAll('input[id],textarea[id]').forEach(el => {
    if (!MIC_IN.test(el.id) || el.parentNode.classList.contains('micw')) return;
    const box = document.createElement('div'); box.className = 'micw';
    if (el.style.flex) { box.style.flex = el.style.flex; el.style.flex = ''; }
    el.before(box); box.append(el);
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mic'; btn.dataset.mic = el.id; btn.innerHTML = MIC_SVG;
    const st = document.createElement('small'); st.className = 'micst'; st.setAttribute('role', 'status'); box.append(btn, st);
  });
  micPaint();
  if (mic && !document.getElementById(mic.id)) micEnd();
}
function micPaint() {
  app.querySelectorAll('.micw').forEach(box => {
    const b = box.querySelector('.mic'), on = mic?.id === b.dataset.mic;
    box.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'خلصت كلام' : 'اتكلم بدل ما تكتب'); b.title = b.getAttribute('aria-label');
    const t = on ? (mic.live ? '🔴 سامعك، اتكلم… ولما تخلص دوس على المايك' : 'استنى لحظة…') : micDone === b.dataset.mic ? '✅ راجع الكلام وعدّله لو فيه غلطة' : '', s = box.querySelector('.micst');
    if (s.textContent !== t) s.textContent = t;
  });
}
// بنقفل من عندنا على طول، وأي كلام يوصل بعدها مايتكتبش (علشان الخانة ماتتمليش تاني بعد ما الرسالة تتبعت)
function micEnd(done) {
  const m = mic; if (!m) return; mic = null; clearTimeout(m.t); micDone = done && m.got ? m.id : '';
  try { m.rec.abort(); } catch (e) {}
  micPaint();
}
function micStop() { const m = mic; if (!m) return; try { m.rec.stop(); } catch (e) {} clearTimeout(m.t); m.t = setTimeout(() => { if (mic === m) micEnd(true); }, 1500); }
const MIC_ERR = {'not-allowed': 'المايك مقفول. اسمح بيه من علامة القفل 🔒 جنب العنوان فوق وجرّب تاني', 'audio-capture': 'مش لاقيين مايك شغال على الجهاز', network: '📡 تحويل الكلام محتاج نت كويس. جرّب تاني أو اكتب', 'no-speech': 'مسمعناش حاجة. قرّب الموبايل واتكلم تاني'};
function micStart(id) {
  micEnd(); micDone = '';
  const el = document.getElementById(id); if (!el) return;
  const rec = new SR(), m = {id, rec, base: el.value.trim(), got: false, live: false};
  rec.lang = 'ar-EG'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
  const quiet = ms => { clearTimeout(m.t); m.t = setTimeout(() => { if (mic === m) micStop(); }, ms); };
  rec.onstart = () => { if (mic !== m) return; m.live = true; quiet(12000); micPaint(); };
  rec.onresult = e => {
    if (mic !== m) return;
    // بعض الموبايلات بتبعت الجملة من أولها كل مرة، فمانكررهاش
    let t = ''; for (const r of e.results) { const x = r[0].transcript.trim(); t = !t || x.startsWith(t) ? x || t : t + ' ' + x; }
    const f = document.getElementById(id); if (!f || !t) return;
    let v = (m.base ? m.base + ' ' : '') + t; if (f.maxLength > 0) v = v.slice(0, f.maxLength);
    m.got = true; f.value = v; f.dispatchEvent(new Event('input', {bubbles: true})); f.scrollLeft = -f.scrollWidth; f.scrollTop = f.scrollHeight; quiet(5000);
  };
  rec.onerror = e => {
    if (mic !== m || e.error === 'aborted') return;
    if (e.error === 'service-not-allowed' || e.error === 'language-not-supported') { micEnd(); micOff = true; render(); toast('المتصفح ده مابيدعمش الكلام. اكتب عادي، أو افتح الموقع من Chrome'); return; }
    if (e.error === 'no-speech' && m.got) return;
    micEnd(true); toast(MIC_ERR[e.error] || 'الكلام ماتسجّلش. جرّب تاني أو اكتب');
  };
  rec.onend = () => { if (mic === m) micEnd(true); };
  mic = m; micPaint();
  try { rec.start(); } catch (e) { micEnd(); toast('الكلام ماتسجّلش. جرّب تاني أو اكتب'); return; }
  let seen; try { seen = localStorage.getItem(MIC_SEEN); localStorage.setItem(MIC_SEEN, '1'); } catch (e) {}
  if (!seen) toast('صوتك بيتحوّل لكتابة عن طريق خدمة المتصفح (زي جوجل أو أبل)، ووديها مابتسجّلوش');
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('.mic');
  if (b) { e.stopPropagation(); e.preventDefault(); mic?.id === b.dataset.mic ? micStop() : micStart(b.dataset.mic); return; }
  if (e.target.closest?.('button,a')) { micEnd(); micDone = ''; micPaint(); }
}, true);
// لو كتب بإيده وهو بيتكلم، كتابته هي اللي تمشي
document.addEventListener('input', e => { if (!e.isTrusted) return; if (mic?.id === e.target.id) micEnd(); if (micDone) { micDone = ''; micPaint(); } }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) micEnd(true); });
function render() {
  const a = document.activeElement, id = a && a.id;
  let s1, s2; try { s1 = a.selectionStart; s2 = a.selectionEnd; } catch (e) {}
  const wasLand = app.classList.contains('land'), land = isLand();
  app.className = land ? 'land' : S.me && S.me.role === 'admin' ? 'wide' : '';
  app.innerHTML = view();
  micTick();
  if (wasLand && !land) scrollTo(0, 0);
  $('#whoMe').innerHTML = S.me ? `<span class="rolechip">${roleTxt()}</span><span class="me-n">${esc(S.me.name || S.me.email)}</span><span class="me-b">${S.me.name ? `<button data-act="my">حسابي</button>` : ''}<button data-act="logout">خروج</button></span>` : '';
  if (id) { const e = document.getElementById(id); if (e && e.tagName !== 'BUTTON') { e.focus(); try { e.setSelectionRange(s1, s2); } catch (x) {} } }
  placeMarker();
  heroTick();
  statsTick();
  drawBar();
  headH();
}
function view() {
  if (!S.me && S.netWait) return '<div class="card center"><h2>📡 مفيش نت</h2><p class="sub">حسابك ومشوارك محفوظين زي ما هم. أول ما النت يرجع هنفتحهم لوحدنا</p><button class="btn" data-act="retry">جرّب تاني</button></div>';
  if (!S.me) return isLand() ? landing() : login();
  if (!S.me.name || S.cView === 'join' || S.editMe || (S.me.role !== 'admin' && !S.person)) return onboard();
  if (S.rcpt) { if (S.rcpt.at === navAt() && S.me.role !== 'driver') return rcPage(); S.rcpt = null; }
  if (S.fbPage) return fbPage();
  if (S.myPage) return myPage();
  if (getPick()) try { localStorage.removeItem(PICK); } catch (x) {}
  if (S.me.role === 'admin') return admin();
  if (S.me.role === 'driver') return S.me.driver_status === 'approved' ? driver() : pushCard() + fbReCard() + driverWait();
  return (inWiz() && !S.cur ? '' : pushCard() + (S.cur ? '' : fbReCard())) + client();
}

// ---------- صفحة «حسابي»: كل واحد يشوف بياناته ونشاطه ويعدّلها ----------
async function loadMy() {
  const k = S.me.role === 'driver' ? 'driver_id' : 'client_id';
  const [d, a] = await Promise.all([
    sb.from('requests').select('id', {count: 'exact', head: true}).eq(k, S.me.id).eq('status', 'done'),
    sb.from('requests').select('id', {count: 'exact', head: true}).eq(k, S.me.id).in('status', ['open', 'accepted'])
  ]);
  S.my = {done: d.count || 0, live: a.count || 0};
}
function myPage() {
  const m = S.me, P = S.person || {}, my = S.my || {}, drv = m.role === 'driver';
  const tr = (k, v) => v ? `<tr><th>${k}</th><td>${v}</td></tr>` : '';
  const ag = age(P.birth_date);
  return `${drvOn() || cliOn() ? '' : '<button class="back" data-act="my-close">→ رجوع</button>'}
  <div class="card center"><div class="av" style="width:72px;height:72px;font-size:30px;margin:0 auto 8px">${ini(m.name)}</div>
    <h2 style="margin:0">${esc(m.name || '')}</h2><p style="margin:6px 0"><span class="tag">${roleTxt()}</span></p><p class="sub" dir="ltr" style="margin:0">${esc(m.email || '')}</p></div>
  <div class="card"><h3>📊 نشاطك</h3><table class="kv">
    ${tr('تقييمك', stars(m.rating, m.rating_count))}
    ${tr(drv ? 'مشاوير وصّلتها' : 'طلبات خلصت', String(my.done ?? '…'))}
    ${my.live ? tr('شغّالة دلوقتي', String(my.live)) : ''}
    ${tr('معانا من', m.created_at ? new Date(m.created_at).toLocaleDateString('ar-EG-u-nu-latn', {day: 'numeric', month: 'long', year: 'numeric'}) : '')}
    ${drv ? tr('المركبة', `${m.vehicle_type === 'car' ? '🚗' : '🛵'} ${esc(m.vehicle_desc || '')}`) : ''}
    ${drv ? tr('حالة حسابك', m.driver_status === 'approved' ? '<span class="tag ok">متفعّل ✅</span>' : m.driver_status === 'rejected' ? '<span class="tag warn">اترفض</span>' : '<span class="tag warn">تحت المراجعة</span>') : ''}
  </table></div>
  <div class="card"><h3>📝 بياناتك</h3><table class="kv">
    ${tr('الموبايل', `<span dir="ltr">${esc(m.phone || '')}</span>`)}
    ${tr(drv ? 'المحفظة' : 'محفظة أو إنستا باي', m.wallet ? `<span dir="ltr">${esc(m.wallet)}</span>` : m.role === 'admin' ? '' : '<span class="tag warn">لسه مكتوبتش</span>')}
    ${tr('السن', ag != null ? `${ag} سنة` : '')}
    ${tr('النوع', GENDER[P.gender] || '')}
    ${tr('ساكن فين', esc(P.area || ''))}
    ${tr('الحالة الاجتماعية', MARITAL[P.marital] || '')}
    ${tr('الشغل', P.job ? JOB[P.job] + (P.job_title ? ` (${esc(P.job_title)})` : '') : '')}
  </table>
  <p class="hint" style="text-align:start">🔒 بياناتك الشخصية محدش بيشوفها غير إدارة وديها. ${drv ? 'العميل' : 'السواق'} بيشوف اسمك ورقمك ومحفظتك بس وقت ما يحتاجهم في المشوار</p>
  <button class="btn alt" data-act="edit-me">✏️ عدّل بياناتك</button></div>
  ${m.role === 'admin' ? '' : `<button class="fbtile" data-act="fb-open"><span class="fi" aria-hidden="true">💬</span><span><b>شكاوى ومقترحات</b><small>عندك مشكلة أو فكرة؟ اكتبها وهتوصل لإدارة وديها على طول</small></span><i dir="ltr" aria-hidden="true">‹</i></button>`}`;
}
// ---------- شكاوى ومقترحات ----------
// الإرسال بيعدّي على دالة send_feedback (5 رسايل في اليوم بالكتير)، وكل واحد بيشوف رسايله بس
const FBK = {complaint: ['😟', 'شكوى'], idea: ['💡', 'اقتراح']};
const fbWhen = t => new Date(t).toLocaleDateString('ar-EG-u-nu-latn', {day: 'numeric', month: 'short'}) + ' · ' + hm(t);
async function loadFb() {
  const adm = S.me.role === 'admin';
  const sel = 'id,kind,body,reply,status,created_at,replied_at' + (adm ? ',user_id,profiles(id,name,role,vehicle_type,blocked),requests(id,from_text,to_text,what,occasion,' + RDRV + ',' + RCLI + ')' : '');
  const {data, error} = await sb.from('feedback').select(sel).order('created_at', {ascending: false}).limit(adm ? 100 : 30);
  if (error) throw error;
  if (adm) await addContacts((data || []).flatMap(x => [x.profiles, x.requests?.driver, x.requests?.client]));
  S.fb = data || [];
}
const FBSEEN = 'wadeeha-fb-seen';
function fbReCard() {
  const x = S.fbRe, k = x && x.id + '|' + x.replied_at; if (!x || !x.reply || localStorage.getItem(FBSEEN) === k || ['orders', 'trip', 'money', 'owes'].includes(S.dTab)) return '';
  return `<div class="card push"><b>📩 الإدارة ردّت على ${x.kind === 'idea' ? 'اقتراحك' : 'شكوتك'}</b><p class="sub">«${esc(x.reply)}»</p><button class="btn sm alt" data-act="fb-seen" data-k="${esc(k)}">تمام</button></div>`;
}
function fbPage() {
  const k = S.f.fbk === 'idea' ? 'idea' : 'complaint', list = S.fb || [], len = val('fbtxt').length;
  return `<button class="back" data-act="fb-close">→ رجوع</button>
  <div class="card"><h2 style="margin:0 0 4px">💬 شكاوى ومقترحات</h2><p class="sub" style="margin:0">الإدارة هتوصلها رسالتك ومعاها اسمك ورقمك، وهتكلّمك أو ترد عليك هنا</p>${S.fbReq ? `<p class="fbq">📦 بخصوص المشوار: <b>${esc(S.fbReq.t)}</b></p>` : ''}
    ${stp(1, 'عاوز تبعت إيه؟', `<div class="seg"><button data-fbk="complaint" aria-pressed="${k === 'complaint'}">😟 شكوى</button><button data-fbk="idea" aria-pressed="${k === 'idea'}">💡 اقتراح</button></div>`)}
    ${stp(2, k === 'idea' ? 'إيه فكرتك؟' : 'إيه اللي حصل؟', `<textarea id="fbtxt" rows="5" maxlength="1000" placeholder="${k === 'idea' ? 'مثلاً: يا ريت يبقى فيه…' : S.fbReq ? 'احكي اللي حصل' : 'احكي اللي حصل، ولو عن مشوار قول كان إمتى ومع مين'}">${esc(S.f.fbtxt || '')}</textarea><p class="hint" style="text-align:start;margin-top:4px"><span id="fbn">${len}</span> من 1000 حرف</p>`)}
    <button class="btn" data-act="fb-send">ابعت للإدارة</button></div>
  <div class="sec">رسايلك اللي فاتت</div>
  ${list.length ? list.map(x => `<div class="card fbm"><div class="fbm-h"><span class="tag">${FBK[x.kind][0]} ${FBK[x.kind][1]}</span><small>${fbWhen(x.created_at)}</small></div>
    <p class="fbm-b">${esc(x.body)}</p>
    ${x.reply ? `<div class="fbr"><b>👑 رد الإدارة</b><p>${esc(x.reply)}</p><small>${fbWhen(x.replied_at)}</small></div>` : `<p class="hint" style="text-align:start;margin:6px 0 0">${x.status === 'done' ? '✅ الإدارة شافتها وقفلتها' : '⏳ وصلت للإدارة، ولسه مردّتش'}</p>`}</div>`).join('') : '<div class="card empty">لسه مبعتّش حاجة</div>'}`;
}
// تبويب الأدمن
function fbTab() {
  const f = S.fbF === 'done' ? 'done' : 'new', all = S.fb || [], list = all.filter(x => x.status === f);
  const who = p => p ? `<div class="fbw"><div class="av">${ini(p.name)}</div><div><b>${esc(p.name || '')}</b><small>${p.role === 'driver' ? (p.vehicle_type === 'car' ? '🚗 سواق عربية' : '🛵 سواق موتوسيكل') : '👤 عميل'}${p.blocked ? ' · <span class="tag bad">موقوف</span>' : ''}</small></div></div>
    <div class="row fbc">${p.phone ? `<a class="btn sm" href="tel:${esc(p.phone)}">📞 <span dir="ltr">${esc(p.phone)}</span></a><a class="btn sm alt" href="https://wa.me/${intl(p.phone)}" target="_blank" rel="noopener">واتساب</a>` : '<span class="tag warn">مفيش رقم</span>'}<button class="btn sm alt" data-act="fb-who" data-id="${esc(p.id)}">بياناته</button></div>` : '<p class="sub">حساب اتمسح</p>';
  const trip = x => { const r = x.requests; if (!r) return ''; const o = x.user_id === r.driver?.id ? r.client : r.driver;
    return `<p class="fbq">📦 ${esc(r.what || r.occasion || 'مشوار')}<br><small>${esc(r.from_text)} ← ${esc(r.to_text)}</small>${o ? `<br>${o === r.client ? 'العميل' : 'السواق'}: <b>${esc(o.name)}</b>${o.phone ? ` · <a href="tel:${esc(o.phone)}" dir="ltr">${esc(o.phone)}</a>` : ''}` : ''}</p>`; };
  return `<div class="seg" style="margin-bottom:10px"><button data-fbf="new" aria-pressed="${f === 'new'}">جديدة (${all.filter(x => x.status === 'new').length})</button><button data-fbf="done" aria-pressed="${f === 'done'}">اتقفلت (${all.filter(x => x.status === 'done').length})</button></div>
  ${list.length ? list.map(x => `<div class="card fbm"><div class="fbm-h"><span class="tag ${x.kind === 'complaint' ? 'warn' : 'ok'}">${FBK[x.kind][0]} ${FBK[x.kind][1]}</span><small>${fbWhen(x.created_at)}</small></div>
    <p class="fbm-b">${esc(x.body)}</p>${trip(x)}
    ${who(x.profiles)}
    ${x.reply ? `<div class="fbr"><b>ردّك</b><p>${esc(x.reply)}</p><small>${fbWhen(x.replied_at)}</small></div>` : ''}
    ${x.status === 'new' ? `<textarea id="fbr-${x.id}" rows="2" maxlength="1000" placeholder="اكتب ردك (هيظهر له في صفحة الشكاوى)">${esc(S.f['fbr-' + x.id] || '')}</textarea>
    <div class="row" style="margin-top:8px"><button class="btn sm" data-act="fb-reply" data-id="${x.id}">ابعت الرد</button><button class="btn sm alt" data-act="fb-close-it" data-id="${x.id}">خلصت، اقفلها</button></div>` : ''}</div>`).join('') : `<div class="card empty">${f === 'new' ? 'مفيش رسايل جديدة 👌' : 'لسه مفيش رسايل اتقفلت'}</div>`}`;
}
// ---------- إشعارات الموبايل ----------
// S.push: on = شغالة، off = لسه، denied = اترفضت، ios = محتاج يتنزّل الأول، no = الموبايل مش بيدعمها
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function pushCard() {
  const p = S.push, drv = S.me.role === 'driver';
  if (!p || p === 'on' || p === 'no' || S.pushLater || Date.now() - (+localStorage.getItem('wadeeha-push-later') || 0) < 3 * 864e5) return '';
  const why = S.me.role === 'admin' ? 'علشان أي مشكلة محتاجة قرارك توصلك بصوت، حتى لو التطبيق مقفول' : drv ? 'علشان يوصلك كل طلب جديد حتى لو التطبيق مقفول' : 'علشان تعرف أول ما سواق يقدّم سعر أو يوصلك';
  if (p === 'ios') return `<div class="card push"><b>🔔 عاوز إشعارات؟</b><p class="sub">${why}. على الآيفون لازم تنزّل وديها الأول: زرار المشاركة ⬆ وبعدين «إضافة إلى الشاشة الرئيسية»، وافتحه من الأيقونة.</p><button class="back" data-act="push-later">بعدين</button></div>`;
  if (p === 'denied') return `<div class="card push"><b>🔕 الإشعارات مقفولة</b><p class="sub">${why}. افتحها من إعدادات الموبايل: الإعدادات ← التطبيقات ← Chrome ← الإشعارات، أو من علامة القفل 🔒 جنب العنوان فوق.</p><button class="back" data-act="push-later">بعدين</button></div>`;
  return `<div class="card push"><b>🔔 شغّل الإشعارات</b><p class="sub">${why}</p><div class="row"><button class="btn" data-act="push-on">شغّل الإشعارات</button><button class="back" data-act="push-later">بعدين</button></div></div>`;
}
const b64key = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function checkPush(ask) {
  if (!CFG.vapid || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    S.push = isIOS && !standalone() ? 'ios' : 'no'; return S.push;
  }
  if (Notification.permission === 'denied') return S.push = 'denied';
  if (Notification.permission !== 'granted' && !ask) return S.push = 'off';
  if (ask && Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') return S.push = Notification.permission === 'denied' ? 'denied' : 'off';
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64key(CFG.vapid)});
  const j = sub.toJSON();
  const {error} = await sb.rpc('save_push', {p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth});
  if (error) throw error;
  return S.push = 'on';
}
async function stopPush() {
  try {
    const reg = await navigator.serviceWorker?.getRegistration(); const sub = await reg?.pushManager.getSubscription();
    if (sub) { await sb.rpc('delete_push', {p_endpoint: sub.endpoint}); await sub.unsubscribe(); }
  } catch (e) { console.error(e); }
}

// ---------- الدخول ----------
// اللي خرج وراجع خلال 3 أيام بيدخل من غير كود (الجلسة بتفضل محفوظة على الموبايل ده بس)
const SAVED = 'wadeeha-saved', SAVE_DAYS = 3;
function getSaved() {
  try { const s = JSON.parse(localStorage.getItem(SAVED) || 'null'); if (s && s.rt && Date.now() - s.at < SAVE_DAYS * 864e5) return s; } catch (e) {}
  localStorage.removeItem(SAVED); return null;
}
async function quickIn(s) {
  const {data, error} = await sb.auth.refreshSession({refresh_token: s.rt});
  localStorage.removeItem(SAVED);
  if (error || !data.session) { console.error(error); S.f.email = s.email; S.picked = true; toast('محتاجين كود جديد المرة دي، دوس «ابعتلي كود الدخول»'); return false; }
  await start(); return true;
}
// أول خطوة: داخل عميل ولا سواق (وسواق موتوسيكل ولا عربية)، وبيتحفظ على الجهاز لحد ما يخلّص التسجيل
const PICK = 'wadeeha-pick';
const PICKS = {client: ['👤', 'عميل', 'عاوز أطلب مشاوير'], moto: ['🛵', 'سواق موتوسيكل', 'هشتغل بالموتوسيكل بتاعي'], car: ['🚗', 'سواق عربية', 'هشتغل بالعربية بتاعتي']};
const getPick = () => { try { const p = localStorage.getItem(PICK); return PICKS[p] ? p : null; } catch (e) { return null; } };
// رسومات صفحة الزوار
const L_MOTO = `<ellipse cx="98" cy="112" rx="76" ry="4.5" fill="#00000030"/><g class="wh w cw"><circle cx="48" cy="94" r="17.5" fill="#16283b" stroke="#0b1b2c" stroke-width="2"/><circle cx="48" cy="94" r="11.5" fill="#5a6d82"/><path d="M48 83V105M38.5 88.5L57.5 99.5M38.5 99.5L57.5 88.5" stroke="#dfe7f1" stroke-width="2.4"/><circle cx="48" cy="94" r="11.5" fill="none" stroke="#dfe7f1" stroke-width="2.6"/><circle cx="48" cy="94" r="4" fill="#ffb37f" stroke="#0b1b2c" stroke-width="1.6"/></g><g class="wh w cw"><circle cx="151" cy="94" r="17.5" fill="#16283b" stroke="#0b1b2c" stroke-width="2"/><circle cx="151" cy="94" r="11.5" fill="#5a6d82"/><path d="M151 83V105M141.5 88.5L160.5 99.5M141.5 99.5L160.5 88.5" stroke="#dfe7f1" stroke-width="2.4"/><circle cx="151" cy="94" r="11.5" fill="none" stroke="#dfe7f1" stroke-width="2.6"/><circle cx="151" cy="94" r="4" fill="#ffb37f" stroke="#0b1b2c" stroke-width="1.6"/></g><path d="M48 94 82 86" stroke="#0b1b2c" stroke-width="8.1" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M48 94 82 86" stroke="#a9b7c6" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 67H70" stroke="#0b1b2c" stroke-width="5" stroke-linecap="round"/><g stroke="#0b1b2c" stroke-width="2" stroke-linejoin="round"><rect x="17" y="20" width="50" height="45" rx="7" fill="#fff"/><path d="M17 33V27a7 7 0 0 1 7-7h36a7 7 0 0 1 7 7v6z" fill="#ff8a3d"/><path d="M42 40a8 8 0 0 1 8 8c0 5-4 8-8 13-4-5-8-8-8-13a8 8 0 0 1 8-8z" fill="#e2580c"/><circle cx="42" cy="48" r="2.8" fill="#fff"/><path d="M82 76H112L116 98Q100 104 84 98Z" fill="#6b7f94"/><path d="M86 83H113M86 89H114" stroke-width="1.6"/><path d="M27 86Q32 70 50 70H82V79H56Q42 79 35 89Z" fill="#e2580c"/><path d="M62 71Q61 63 71 64L99 66Q102 73 97 76H67Z" fill="#26384c"/><path d="M95 75Q96 57 112 55H127Q137 56 136 66L124 78H101Z" fill="#ff7a2b"/></g><path d="M103 64Q107 60 119 60" stroke="#ffd0ad" stroke-width="3.4" stroke-linecap="round" fill="none"/><path d="M92 101H62" stroke="#0b1b2c" stroke-width="8.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 101H62" stroke="#dfe7f1" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M58 101H38" stroke="#0b1b2c" stroke-width="10.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M58 101H38" stroke="#a9b7c6" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M151 94 135 52" stroke="#0b1b2c" stroke-width="8.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M151 94 135 52" stroke="#dfe7f1" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M131 87Q136 72 151 72 166 72 171 86L165 88Q160 79 151 79 141 79 138 88Z" fill="#ff7a2b" stroke="#0b1b2c" stroke-width="2" stroke-linejoin="round"/><path d="M135 53 131 43H123" stroke="#0b1b2c" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M135 53 131 43H123" stroke="#6b7f94" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M136 50H143Q149 52 149 58 149 64 143 66H137Q134 58 136 50Z" fill="#26384c" stroke="#0b1b2c" stroke-width="2"/><path d="M143 51Q149 53 149 58 149 63 143 65Z" fill="#fff0b8"/><path d="M86 67 111 71 106 91" stroke="#0b1b2c" stroke-width="13.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M86 67 111 71 106 91" stroke="#35506e" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M105 95H115" stroke="#0b1b2c" stroke-width="9.1" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M105 95H115" stroke="#26384c" stroke-width="5.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M75 67Q72 41 87 34H101Q111 46 104 69Z" fill="#1f5c96" stroke="#0b1b2c" stroke-width="2" stroke-linejoin="round"/><path d="M76.5 56Q92 60 106.5 55" stroke="#ffd34d" stroke-width="4.2" fill="none"/><path d="M94 43 106 55 123 44" stroke="#0b1b2c" stroke-width="11.1" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M94 43 106 55 123 44" stroke="#2f74b5" stroke-width="7.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="124.5" cy="43" r="4.8" fill="#26384c" stroke="#0b1b2c" stroke-width="1.6"/><g stroke="#0b1b2c" stroke-width="2" stroke-linejoin="round"><path d="M100 13H115.5Q118 20 116.5 26 114.5 32 106 32H97Z" fill="#f6c79a"/><path d="M83 21Q83 4 101 4 114 4 117 13L103 14Q99 20 103 28L101 34H93Q83 32 83 21Z" fill="#e2580c"/></g><path d="M88 19Q89 9 100 8.5" stroke="#ffb37f" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="111.5" cy="19.5" r="1.7" fill="#0b1b2c"/><path d="M108.5 26Q111.5 28 114 25.5" stroke="#0b1b2c" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;
const L_BAG = `<ellipse cx="60" cy="74" rx="40" ry="4" fill="#00000022"/><path d="M40 26Q34 8 46 10 52 12 50 26Z" fill="#3f9a5f"/><path d="M50 26Q50 2 60 6 68 10 60 26Z" fill="#5fb87c"/><circle cx="75" cy="20" r="11" fill="#d8392b"/><path d="M75 10l-5-3M75 10l5-4" stroke="#3f9a5f" stroke-width="3" stroke-linecap="round"/><path d="M30 24H90L86 74H34Z" fill="#e2580c"/><path d="M30 24H90L89 34H31Z" fill="#b8460a"/><path d="M48 44Q60 60 72 44" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`;
const L_BOX = `<ellipse cx="60" cy="74" rx="42" ry="4" fill="#00000022"/><path d="M24 26H96V74H24Z" fill="#d9a066"/><path d="M24 26 34 10H86L96 26Z" fill="#eabf8b"/><path d="M52 10H68L70 26V44L60 38 50 44V26Z" fill="#2f74b5"/><path d="M76 60H88M80 66H88" stroke="#8a5c2c" stroke-width="3" stroke-linecap="round"/>`;
// ---------- صفحة الزوار: أول حاجة يشوفها اللي لسه مسجلش ----------
const isLand = () => !S.me && S.auth === 'email' && !S.picked;
// مثال تفاعلي: الزائر يختار نوع الطلب ويشوف العروض بتيجي إزاي. كله مثال ومكتوب عليه كده
const DEMO = {
  bring: {t: 'هاتلي حاجة', what: '2 كيلو طماطم وعلبة دوا', from: 'سوق الخضار', to: 'البيت', v: 'سواق موتوسيكل', o: [25, 30, 35]},
  send: {t: 'وصّل حاجة', what: 'شنطة هدوم', from: 'البيت', to: 'شارع المحطة', v: 'سواق موتوسيكل', o: [25, 28, 35]},
  car: {t: 'احجز عربية', what: 'زفة فرح يوم الخميس', from: 'البيت', to: 'قاعة الفرح', v: 'سواق عربية', o: [350, 400, 450]}
};
function demoBox() {
  const k = DEMO[S.demo] ? S.demo : 'bring', x = DEMO[k], on = S.demoO;
  return `<div class="l-demo" id="ldemo">
    <div class="l-tabs" role="group" aria-label="نوع الطلب">${Object.entries(DEMO).map(([i, d]) => `<button data-ldemo="${i}" aria-pressed="${i === k}">${d.t}</button>`).join('')}</div>
    <div class="l-screen">
      <svg class="l-map" viewBox="0 0 360 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g class="blk1"><rect x="16" y="12" width="70" height="38" rx="5"/><rect x="112" y="-10" width="74" height="60" rx="5"/><rect x="212" y="10" width="54" height="40" rx="5"/><rect x="292" y="-8" width="80" height="58" rx="5"/><rect x="-10" y="76" width="96" height="30" rx="5"/><rect x="112" y="76" width="74" height="86" rx="5"/><rect x="212" y="76" width="54" height="30" rx="5"/><rect x="292" y="76" width="80" height="86" rx="5"/><rect x="16" y="130" width="70" height="40" rx="5"/><rect x="212" y="130" width="54" height="40" rx="5"/></g>
        <path class="rt" pathLength="100" d="M314 63 H199 V118 H99 V63 H52"/>
        <circle class="a" cx="314" cy="63" r="8"/><path class="b" d="M52 66c-9-11-13-16-13-23a13 13 0 0 1 26 0c0 7-4 12-13 23z"/><circle cx="52" cy="43" r="5" fill="#fff"/></svg>
      <div class="l-req"><b>${x.what}</b><span>من ${x.from} إلى ${x.to}</span></div>
      <p class="l-hint" aria-live="polite">${on !== null && on !== undefined ? `اتفقتوا على ${x.o[on]} ج، والسواق في الطريق` : 'دوس على العرض اللي يعجبك'}</p>
      <div class="l-offers">${x.o.map((p, i) => `<button data-loffer="${i}" aria-pressed="${on === String(i)}"><span class="l-v"><svg viewBox="${k === 'car' ? '0 34 200 86' : '10 2 166 116'}" aria-hidden="true">${k === 'car' ? CAR_ART : L_MOTO}</svg></span><span class="l-n">${x.v}</span><b>${p} ج</b></button>`).join('')}</div>
      <small class="l-eg">ده مثال، والأسعار بيحددها السواقين</small>
    </div></div>`;
}
function demoDraw(focus) {
  const el = document.getElementById('ldemo'); if (!el) return;
  el.outerHTML = demoBox(); document.querySelector('#ldemo ' + focus)?.focus({preventScroll: true});
}
// أول رسمة الزائر يشوفها: السواق والعربية في شارع في بني مزار
const lScene = () => `<svg class="l-scene" viewBox="0 0 360 176" role="img" aria-label="سواق دليفري على موتوسيكل، وجنبه عربية ملاكي"><rect width="360" height="176" fill="#dbe8f5"/><circle cx="292" cy="44" r="22" fill="#ffc38f"/><g fill="#c0d3e6"><path d="M0 146V84H34V146ZM42 146V62H78V146ZM118 146V74H158V146ZM206 146V88H244V146ZM318 146V80H360V146Z"/><path d="M92 146V54L97 40 102 54V146Z"/><circle cx="97" cy="39" r="3"/></g><g fill="#eef5fb"><path d="M50 74H56V82H50ZM64 74H70V82H64ZM50 92H56V100H50ZM64 92H70V100H64ZM128 86H134V94H128ZM142 86H148V94H142ZM214 98H220V106H214ZM230 98H236V106H230ZM328 92H334V100H328ZM344 92H350V100H344Z"/></g><g transform="translate(-86 -12)"><path d="M272 152Q276 118 270 96" stroke="#8a6a4a" stroke-width="4" fill="none"/><path d="M270 96Q256 86 248 98 260 94 270 96 262 80 252 82 266 84 270 96 274 78 286 80 274 86 270 96 284 88 292 100 280 94 270 96Z" fill="#4e9468"/></g><rect y="138" width="360" height="38" fill="#33475d"/><path d="M0 165H360" stroke="#ffffff80" stroke-width="3" stroke-dasharray="22 18"/><g transform="translate(173 52) scale(.905)">${CAR_ART}</g><g transform="translate(-8 40) scale(1)">${L_MOTO}</g></svg>`;
function landing() {
  const sv = getSaved(), nm = sv?.name ? ' يا ' + esc(sv.name.split(' ')[0]) : '';
  const svc = (go, art, vb, t, s) => `<li><button data-pick="${go}"><svg viewBox="${vb}" aria-hidden="true">${art}</svg><span><b>${t}</b><small>${s}</small></span><i dir="ltr" aria-hidden="true">‹</i></button></li>`;
  const faq = (q, a) => `<details><summary>${q}</summary><p>${a}</p></details>`;
  return `<section class="l-hero"><div class="l-in">
      <div class="l-copy">${sv ? `<div class="l-hi"><b>أهلاً تاني${nm} 👋</b><button class="l-main" data-act="quick-in">ادخل على طول</button></div>` : ''}<h2>اطلب اللي عاوزه، واختار السعر اللي يعجبك</h2>
        <p>توصيل ومشاوير في بني مزار. السواقين يبعتولك أسعارهم، وانت تختار</p>
        <div class="l-cta"><button class="l-main" data-pick="client">اطلب دلوقتي</button><button class="l-ghost" data-lgo="l-drv">اشتغل سواق</button></div>
        <button class="l-link" data-act="have-acc">${sv ? 'ادخل بحساب تاني' : 'عندي حساب، دخّلني'}</button>${lScene()}</div>
      ${demoBox()}</div></section>
    <section class="l-sec"><div class="l-in"><h2>عاوز إيه؟</h2>
      <ul class="l-svc">
        ${svc('client', L_BAG, '0 0 120 80', 'هاتلي حاجة', 'خضار أو دوا أو طلبات البيت، من مكان لحد 5 أماكن')}
        ${svc('client', L_BOX, '0 0 120 80', 'وصّل حاجة', 'شنطة أو ورق أو أي حاجة تتشال على موتوسيكل')}
        ${svc('client', CAR_ART, '0 34 200 86', 'احجز عربية', 'زفة فرح أو مشوار خاص أو سفر')}
      </ul></div></section>
    <section class="l-sec l-how"><div class="l-in"><h2>الطلب في 3 خطوات</h2>
      <ol class="l-steps">
        <li><h3>اكتب طلبك</h3><p>عاوز إيه، ومنين، ولفين</p></li>
        <li><h3>اختار السواق</h3><p>قارن السعر والتقييم قبل ما توافق</p></li>
        <li><h3>تابع لحد ما يوصل</h3><p>بتشوف السواق اشترى إيه، وبتاخد فاتورة في الآخر</p></li>
      </ol></div></section>
    <section class="l-sec"><div class="l-in l-trust"><h2>عارف مين جايلك</h2>
      <dl>
        <div><dt>السواقين متراجعين</dt><dd>الإدارة بتراجع بطاقة كل سواق ورخصته قبل ما يشتغل</dd></div>
        <div><dt>تقييم بعد كل مشوار</dt><dd>بتشوف تقييم السواق جنب سعره، وهو كمان بيشوف تقييمك</dd></div>
        <div><dt>رقمك محمي</dt><dd>مش بيظهر لأي سواق غير اللي تختاره</dd></div>
        <div><dt>السعر واضح من الأول</dt><dd>نسبة وديها محسوبة في السعر قبل ما توافق</dd></div>
      </dl></div></section>
    <section class="l-drv" id="l-drv"><div class="l-in"><div><h2>عندك موتوسيكل أو عربية؟ اشتغل عليها</h2>
        <p>انت بتحدد سعرك ووقتك. سجّل وابعت صور ورقك، والإدارة تراجعه وتفعّل حسابك</p>
        <div class="l-cta"><button class="l-dark" data-pick="moto">سجّل بموتوسيكل</button><button class="l-line" data-pick="car">سجّل بعربية</button></div></div>
      <svg viewBox="10 2 166 116" aria-hidden="true">${L_MOTO}</svg></div></section>
    <section class="l-sec"><div class="l-in l-faq"><h2>أسئلة سريعة</h2><div>
      ${faq('بدفع إزاي؟', 'كاش للسواق، أو تحويل على محفظته. ولو الحاجات تمنها كبير، بتحوّل مقدم قبل ما يشتريها')}
      ${faq('لازم أنزّل تطبيق؟', 'لأ، وديها شغال من المتصفح. ولو عاوزه على شاشة موبايلك، دوس «نزّل التطبيق» فوق')}
      ${faq('بسجّل إزاي؟', 'بإيميلك وكود بيوصلك عليه، أو بحساب جوجل. من غير باسورد جديد تحفظه')}
      </div></div></section>
    <footer class="l-foot"><div class="l-in"><div><img src="logo-head.png" alt="وديها" width="118" height="70"><p>توصيل ومشاوير في مركز بني مزار، المنيا</p></div>
      <nav aria-label="روابط"><a href="privacy.html">سياسة الخصوصية</a><button data-act="have-acc">تسجيل الدخول</button></nav></div></footer>`;
}
function login() {
  const sv = S.auth === 'email' ? getSaved() : null;
  const pk = getPick();
  const chip = pk && S.auth === 'email' ? `<div class="pickchip"><span>داخل كـ <b>${PICKS[pk][0]} ${PICKS[pk][1]}</b></span><button class="back" data-act="repick">غيّر</button></div>` : '';
  const quick = sv ? `<div class="card push center"><b>أهلاً تاني${sv.name ? ' يا ' + esc(sv.name.split(' ')[0]) : ''} 👋</b><p class="sub" dir="ltr">${esc(sv.email)}</p>
    <button class="btn" data-act="quick-in">ادخل على طول</button><button class="back" data-act="forget" style="margin-top:8px">مش انت؟ ادخل بحساب تاني</button></div>` : '';
  if (S.auth === 'email') return '<button class="back" data-act="land">→ رجوع للرئيسية</button>' + quick + chip + `<div class="card"><h2>${pk ? 'سجّل دخولك' : 'أهلاً بيك في وديها'}</h2><p class="sub">اكتب إيميلك وهنبعتلك كود تدخل بيه، من غير باسورد. أول مرة بس، وبعد كده هتفضل داخل على طول</p>
    <label for="email">الإيميل</label><input id="email" type="email" dir="ltr" autocomplete="email" value="${fv('email')}" placeholder="name@gmail.com">
    <button class="btn" data-act="send-code">ابعتلي كود الدخول</button>
    ${CFG.google ? `<div class="or"><span>أو</span></div><button class="btn google" data-act="google"><svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg> ادخل بحساب جوجل</button><p class="hint">لو جوجل طلب باسورد ومش فاكره، ارجع واستخدم كود الإيميل، هيوصلك على Gmail</p>` : ''}</div>`;
  return `<div class="card"><h2>افتح إيميلك</h2><p class="sub">بعتنا إيميل على <b dir="ltr">${esc(S.email)}</b>. اكتب الكود اللي فيه هنا</p>
    <p class="spam"><span aria-hidden="true">📩</span><span><b>ملقتش الكود؟ بص في الـ Spam</b>هتلاقي رسالة من «وديها» فيها الكود</span></p>
    <label for="code">الكود</label><input id="code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" value="${fv('code')}">
    <button class="btn" data-act="verify">دخول</button>
    <div class="row" style="margin-top:10px"><button class="back" data-act="resend">ابعت الكود تاني</button><button class="back" data-act="change-email">غيّر الإيميل</button></div></div>`;
}

// ---------- البيانات الشخصية ----------
const GENDER = {male: 'ذكر', female: 'أنثى'};
const MARITAL = {single: 'أعزب / آنسة', married: 'متجوز / متجوزة', divorced: 'مطلّق / مطلّقة', widowed: 'أرمل / أرملة'};
const JOB = {working: 'بشتغل', student: 'طالب', housewife: 'ربة منزل', none: 'مش بشتغل'};
const JOB3 = {working: 'بيشتغل', student: 'طالب', housewife: 'ربة منزل', none: 'مش بيشتغل'};
const age = b => { if (!b) return null; const d = new Date(b), n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--; return a; };
const ageTxt = b => { const a = age(b); return a != null && a >= 0 ? `<p class="hint" style="text-align:start">سنك ${a} سنة</p>` : ''; };
const stars = (p, n) => n > 0 ? `★ ${esc(p)} <small style="color:var(--mute)">(${n})</small>` : '<span class="tag">جديد</span>';

// ---------- أول مرة: البيانات والتسجيل كسواق ----------
// تاريخ الميلاد: يوم وشهر وسنة، أسهل من التقويم
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const bdParts = () => { const [y, m, d] = String(S.person?.birth_date || '').split('-').map(Number); return {d: +(S.f.bd ?? d) || 0, m: +(S.f.bm ?? m) || 0, y: +(S.f.by ?? y) || 0}; };
const bdMax = p => p.m ? new Date(p.y || 2000, p.m, 0).getDate() : 31;
const bdVal = () => { const p = bdParts(); return p.d && p.m && p.y && p.d <= bdMax(p) ? [p.y, String(p.m).padStart(2, '0'), String(p.d).padStart(2, '0')].join('-') : ''; };
function bdField() {
  const p = bdParts(), top = new Date().getFullYear() - 16;
  const sel = (id, lbl, now, list) => `<select id="${id}" aria-label="${lbl}"><option value="">${lbl}</option>${list.map(([v, t]) => `<option value="${v}" ${v === now ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<label for="bd">تاريخ ميلادك (زي البطاقة)</label><div class="bd">${sel('bd', 'اليوم', p.d, Array.from({length: bdMax(p)}, (_, i) => [i + 1, i + 1]))}${sel('bm', 'الشهر', p.m, MONTHS.map((t, i) => [i + 1, `${i + 1} - ${t}`]))}${sel('by', 'السنة', p.y, Array.from({length: top - 1929}, (_, i) => [top - i, top - i]))}</div>${ageTxt(bdVal())}`;
}
// المحفظة: إجبارية للسواق (رقم)، واختيارية للعميل (رقم أو إنستا باي)
const walNow = () => { const v = String(S.f.wallet ?? S.me.wallet ?? '').trim(); return v.includes('@') ? v.replace(/\s/g, '').toLowerCase() : cleanNum(v); };
const walField = drv => `<label for="wallet">${drv ? 'رقم محفظتك الإلكترونية' : 'رقم محفظة أو إنستا باي <small>(اختياري)</small>'}</label><input id="wallet" type="${drv ? 'tel' : 'text'}" dir="ltr" autocomplete="off" autocapitalize="none" maxlength="60" value="${fv('wallet', S.me.wallet || '')}" placeholder="${drv ? '01xxxxxxxxx' : '01xxxxxxxxx أو name@instapay'}">
  <button class="btn sm alt" data-act="wal-same" type="button">نفس رقم الموبايل</button><p class="hint" style="text-align:start">${drv ? '💳 أي محفظة: فودافون أو اتصالات أو أورنج أو وي أو بنك. العميل بيحوّلك فلوسك عليها' : '💳 لو ليك فلوس راجعة من السواق، هيحوّلهالك عليه'}</p>`;
// سواق مسجّل من قبل الخانة دي
const walNag = () => S.me.role === 'driver' && !S.me.wallet ? '<div class="card push"><b>💳 اكتب رقم محفظتك الإلكترونية</b><p class="sub">العميل بيحوّلك عليه. لحد ما تكتبه، التحويلات بتروح على رقم موبايلك</p><button class="btn" data-act="edit-me">اكتب رقم المحفظة</button></div>' : '';
function onboard() {
  if (S.f.join == null) { const p = getPick(); if (p) { S.f.join = p === 'client' ? 'client' : 'driver'; S.f.rtype = p === 'car' ? 'car' : 'moto'; } }
  const join = !S.editMe && (S.cView === 'join' || S.f.join === 'driver');
  const cur = join ? (S.f.rtype === 'car' ? 'car' : 'moto') : 'client';
  const opts = S.editMe ? [] : S.cView === 'join' ? ['moto', 'car'] : !S.me.name ? ['client', 'moto', 'car'] : [];
  const confirmBox = opts.length ? `<div class="pickbox"><b>✔️ اتأكد: انت داخل وديها كـ</b><div class="picks sm">${opts.map(k => `<button class="pick3" data-pick="${k}" aria-pressed="${cur === k}"><span class="pi" aria-hidden="true">${PICKS[k][0]}</span><b>${PICKS[k][1]}</b></button>`).join('')}</div></div>` : '';
  const first = !S.me.name || !S.person;
  const veh = S.f.rtype === 'car' ? 'العربية' : 'الموتوسيكل';
  const P = S.person || {}, g = S.f.gender || P.gender || '', job = S.f.job || P.job || '';
  return `${S.editMe ? '<button class="back" data-act="edit-cancel">→ رجوع لحسابي</button>' : S.cView === 'join' ? '<button class="back" data-go="home">→ رجوع</button>' : ''}<div class="card">
  <h2>${S.editMe ? '✏️ عدّل بياناتك' : S.cView === 'join' ? 'اشتغل معانا كسواق' : 'كمّل بياناتك'}</h2><p class="sub">${S.editMe ? 'غيّر اللي محتاجه ودوس حفظ. بياناتك الشخصية محدش بيشوفها غير إدارة وديها' : S.cView === 'join' ? 'ابعت بياناتك وصورك، والأدمن هيراجعها' : 'مرة واحدة بس. بياناتك الشخصية محدش بيشوفها غير إدارة وديها، والسواق أو العميل بيشوف اسمك ورقمك بس'}</p>
  ${confirmBox}
  <label for="name">الاسم ثلاثي على الأقل</label><input id="name" autocomplete="name" placeholder="مثلاً: محمد أحمد علي" value="${fv('name', S.me.name || '')}">
  <label for="phone">رقم الموبايل</label><input id="phone" type="tel" dir="ltr" autocomplete="tel" value="${fv('phone', S.me.phone || '')}" placeholder="01xxxxxxxxx"><p class="hint" style="text-align:start">📞 لازم يكون شغال وبيستقبل مكالمات، علشان ${join || S.me.role === 'driver' ? 'العميل' : 'السواق'} يقدر يكلّمك</p>
  ${walField(join || S.me.role === 'driver')}
  ${bdField()}
  <label>النوع</label><div class="seg"><button data-gender="male" aria-pressed="${g === 'male'}">ذكر</button><button data-gender="female" aria-pressed="${g === 'female'}">أنثى</button></div>
  <label for="area">ساكن فين؟</label><input id="area" value="${fv('area', P.area || '')}" placeholder="اسم المدينة أو القرية">
  <label for="marital">الحالة الاجتماعية</label><select id="marital"><option value="">اختار</option>${Object.entries(MARITAL).map(([k, l]) => `<option value="${k}" ${(S.f.marital || P.marital) === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
  <label>بتعمل إيه؟</label><div class="seg wrap">${Object.entries(JOB).map(([k, l]) => `<button data-job="${k}" aria-pressed="${job === k}">${l}</button>`).join('')}</div>
  ${job === 'working' ? `<label for="jobt">شغلتك إيه؟ (اختياري)</label><input id="jobt" value="${fv('jobt', P.job_title || '')}" placeholder="مثلاً: مدرس، نجار، موظف">` : ''}
  ${join ? `<h3 style="margin-top:20px">${PICKS[cur][0]} بيانات ${veh}</h3>
  <label for="rveh">نوع ولون ${veh}</label><input id="rveh" value="${fv('rveh')}" placeholder="مثلاً: هوجن أحمر">
  <label>الصور المطلوبة</label><p class="sub" style="margin:0">صوّر بوضوح، والصور دي محدش هيشوفها غير الأدمن</p>
  <div class="ups">${DOCS.map(([k, l]) => `<label class="up ${files[k] ? 'has' : ''}">${files[k] ? `<img src="${files[k].url}" alt="">` : DOC}<span>${l.replace('المركبة', veh)}</span><input type="file" accept="image/*" data-file="${k}"></label>`).join('')}</div>` : ''}
  <button class="btn" data-act="save-profile">${join ? 'ابعت للمراجعة' : S.editMe ? 'احفظ' : 'يلا نبدأ'}</button></div>`;
}
function driverWait() {
  const s = S.me.driver_status;
  if (s === 'rejected') return `<div class="card center"><h2>طلبك مش متوافق عليه</h2><p class="sub">ممكن الصور مش واضحة أو البيانات ناقصة. تقدر تبعت تاني</p><button class="btn" data-go="join">ابعت بياناتي تاني</button></div>`;
  return `<div class="card center"><h2>طلبك تحت المراجعة</h2><p class="sub">الأدمن بيراجع بياناتك وصورك. أول ما يوافق، الصفحة دي هتفتحلك الطلبات لوحدها</p><button class="btn alt" data-act="reload">شوف وصل لفين</button></div>`;
}

// ---------- مراحل المشوار (شكل مبسّط) ----------
const names = q => q.kind === 'car' ? ['العميل', 'الوجهة'] : q.mode === 'send' ? ['العميل', 'المستلم'] : ['المحل', 'العميل'];
const stageLabels = q => q.kind === 'car' ? ['السواق اتحرك ليك', 'العربية وصلتلك', 'الحجز خلص'] : q.mode === 'send' ? ['السواق جاي يستلم', 'استلم الحاجة', q.return_at ? 'رجّعلك الحاجة' : 'وصلت للمستلم'] : ['السواق رايح المحل', 'اشترى الطلب وجايلك', 'وصل الطلب'];
function pos(q) {
  if (q.status === 'done') return 2;
  const drv = S.updates.filter(u => u.author_id === q.driver_id);
  const n = q.stage >= 2 ? drv.filter(u => q.picked_at && u.created_at >= q.picked_at).length : drv.length;
  return (q.stage >= 2 ? 1 : 0) + 0.12 + Math.min(0.72, 0.18 * n);
}
function info(q) {
  const [a, b] = names(q);
  if (q.status === 'done') return 'المشوار خلص';
  const last = S.updates.filter(u => u.author_id === q.driver_id && u.text).pop();
  return 'السواق رايح ' + (q.stage >= 2 ? b : a) + (last ? '، آخر تحديث: ' + last.text : '');
}
function liveMap(q) {
  const [a, b] = names(q);
  return `<div class="map"><svg viewBox="0 0 320 160" role="img" aria-label="مراحل المشوار">
  <path id="s1" d="M292 122 C255 124 228 52 182 50" fill="none" stroke="var(--line)" stroke-width="7" stroke-linecap="round"/>
  <path id="s2" d="M182 50 C128 48 118 126 34 116" fill="none" stroke="var(--line)" stroke-width="7" stroke-linecap="round"/>
  <path d="M292 122 C255 124 228 52 182 50 C128 48 118 126 34 116" fill="none" stroke="var(--main)" stroke-width="2.5" stroke-dasharray="6 7" opacity=".7"/>
  <circle cx="292" cy="122" r="7" fill="var(--card)" stroke="var(--mute)" stroke-width="3"/>
  <circle cx="182" cy="50" r="9" fill="var(--acc)"/><circle cx="34" cy="116" r="9" fill="var(--main)"/>
  <text x="272" y="148" text-anchor="middle" font-size="12" fill="var(--mute)">السواق</text>
  <text x="182" y="28" text-anchor="middle" font-size="13" font-weight="600" fill="var(--ink)">${esc(a)}: ${esc(q.from_text)}</text>
  <text x="76" y="146" text-anchor="middle" font-size="13" font-weight="600" fill="var(--ink)">${esc(b)}: ${esc(q.to_text)}</text>
  <g class="mk" id="mk" data-pos="${pos(q)}"><circle r="17" fill="var(--main)" opacity=".18"/><circle r="11" fill="var(--main)" stroke="var(--card)" stroke-width="3"/></g>
  </svg><div class="li"><i class="live"></i><span>${esc(info(q))}</span></div></div>`;
}
let lastPt = null;
function placeMarker() {
  const mk = $('#mk'); if (!mk) { lastPt = null; return; }
  const p = +mk.dataset.pos, s = $(p <= 1 ? '#s1' : '#s2'), t = p <= 1 ? p : p - 1;
  const pt = s.getPointAtLength(s.getTotalLength() * t);
  const from = lastPt || pt;
  mk.style.transition = 'none'; mk.style.transform = `translate(${from.x}px,${from.y}px)`; mk.getBoundingClientRect(); mk.style.transition = '';
  mk.style.transform = `translate(${pt.x}px,${pt.y}px)`;
  lastPt = {x: pt.x, y: pt.y};
}
function route(r) {
  const row = (k, v) => `<div><em>${k}</em><span>${v}</span></div>`;
  let h = '';
  if (Array.isArray(r.stops) && r.stops.length) {
    h += r.stops.map((x, i) => stopView(x, r.stops.length > 1 ? i + 1 : 0, '', r, i)).join('');
    h += row('💰 الإجمالي', `حوالي ${money(r.item_cost)}${r.need_deposit ? ' · هيتدفع للسواق مقدم' : ''}`);
    if (r.if_missing) h += row('لو مش موجودة', MISS[r.if_missing] || '');
    h += `<div><em>🏠 إلى</em><b>${esc(r.to_text)}</b></div>`;
  } else {
    h += `<div><em>من</em><b>${esc(r.from_text)}</b></div><div><em>إلى</em><b>${esc(r.to_text)}</b></div>`;
    if (Array.isArray(r.items) && r.items.length) {
      h += row('📦 الحاجات', r.items.map(x => '• ' + esc(x)).join('<br>'));
      if (r.size || r.fragile) h += row('الحجم', `${r.size ? SIZE[r.size][0] + ' (' + SIZE[r.size][1] + ')' : ''}${r.fragile ? ' · <b class="warn">⚠️ قابلة للكسر</b>' : ''}`);
      if (r.receiver) h += row('هيستلمها', esc(r.receiver));
      h += row('⏰ الاستلام', r.pickup_at ? new Date(r.pickup_at).toLocaleString('ar-EG-u-nu-latn', {weekday: 'long', day: 'numeric', month: 'numeric', hour: 'numeric', minute: '2-digit'}) : 'دلوقتي');
    } else if (r.what) h += row('الطلب', esc(r.what));
    if (r.item_cost) h += row('تمنها', `حوالي ${money(r.item_cost)}${r.need_deposit ? ' · هيتدفع للسواق مقدم' : ''}`);
  }
  if (r.kind === 'car') h += row('الميعاد', (r.start_at ? startTxt(r) : `${esc(r.ride_date || '')} ${esc(t12(r.ride_time))}`) + (r.cars > 1 ? ` · ${esc(r.cars)} عربيات` : '')) + (r.note ? row('تفاصيل', esc(r.note)) : '');
  else if (r.note) h += row('تفاصيل', esc(r.note));
  return `<div class="route">${h}</div>`;
}function updList(q) {
  return S.updates.slice().reverse().map(u => `<li class="${u.author_id === S.me.id ? 'mine' : ''}"><time>${hm(u.created_at)}</time><b>${esc(u.text || '')}</b>${u.author_id === S.me.id ? '<small>انت</small>' : ''}${u.img_path && S.urls[u.img_path] ? `<a href="${esc(S.urls[u.img_path])}" target="_blank" rel="noopener"><img src="${esc(S.urls[u.img_path])}" alt="صورة"></a>` : ''}</li>`).join('') || '<li><span></span><span style="color:var(--mute)">لسه مفيش تحديثات</span></li>';
}
// أزرار السواق الرئيسية: ثابتة دايماً قدامه في كل مراحل المشوار
function mainBtns(q) {
  const send2 = q.mode === 'send' && q.kind === 'moto' && q.stage >= 2 && !q.return_at, bring1 = q.kind === 'moto' && q.mode === 'bring' && q.stage < 2;
  const car = q.kind === 'car', in2 = car && q.stage >= 2;
  return [...(in2 ? [] : [[car ? '🚗' : '🛵', 'أنا في الطريق']]), ['🚦', 'الطريق زحمة'], ...(in2 ? [] : bring1 ? (shopOn(q) ? [] : [['🛒', 'بشتري طلبك']]) : (q.stage < 2 && minsSince(q.accepted_at) < 5) || q.arrived_at ? [] : [['🏠', send2 ? 'وصلت عند المستلم' : 'أنا تحت البيت', 'arrived']])];
}
// ---------- التوقيتات بين الطرفين ----------
const MIN = 60e3;
const minsSince = t => t ? (Date.now() - new Date(t)) / MIN : Infinity;
const drvUpdAfter = (q, t) => S.updates.some(u => u.author_id === q.driver_id && new Date(u.created_at) > new Date(t));
function lastDrv(q) {
  const ts = S.updates.filter(u => u.author_id === q.driver_id).map(u => +new Date(u.created_at));
  return new Date(Math.max(+new Date(q.accepted_at || Date.now()), ...ts));
}
const nudgePending = q => !!q.nudge_at && !drvUpdAfter(q, q.nudge_at);
const callLink = (p, label) => p ? `<a class="btn alt" href="tel:${esc(p)}">📞 ${esc(label)} <span dir="ltr">${esc(p)}</span></a>` : '';
function starsPick(label) {
  const s = S.f.stars || 0;
  return `<label>${esc(label)} <span style="color:var(--bad)">*</span></label>
    <div class="stars" role="group" aria-label="${esc(label)}">${[1, 2, 3, 4, 5].map(i => `<button data-star="${i}" aria-pressed="${i <= s}" aria-label="${i} من 5">★</button>`).join('')}</div>
    ${s ? `<input id="rcmt" value="${fv('rcmt')}" placeholder="${s <= 3 ? 'إيه اللي مكانش كويس؟ (اختياري)' : 'عاوز تقول حاجة؟ (اختياري)'}">` : '<p class="hint">التقييم لازم علشان المشوار يخلص</p>'}`;
}
// السواق: بعد ما يقول «أنا تحت البيت» بـ 10 دقايق يقدر يقول «العميل مبيردش» فرقمه يظهر (اتصال بس)
function noAnswerBox(q) {
  if (q.received_at || q.delivered_at || (q.kind === 'moto' && q.mode === 'send' && q.stage >= 2 && !q.return_at)) return '';
  if (isBought(q)) {
    if (!q.arrived_at) return '';
    const m = Math.ceil(10 - minsSince(q.arrived_at));
    return `<div class="card push" style="margin:12px 0"><b>📞 العميل مبيردش؟ اتصل بيه</b>${callLink(q.client?.phone, 'اتصل بالعميل')}${m > 0 ? `<p class="hint">لو برضه مردّش، تقدر تقفل المشوار وتسجّل فلوسك عليه بعد ${m} ${m === 1 ? 'دقيقة' : 'دقايق'}</p>` : noShowBox(q)}</div>`;
  }
  if (q.c_phone_at) return `<div class="card push" style="margin:12px 0"><b>📞 رقم العميل</b><p class="sub">كلّمه دلوقتي. لو برضه مردّش، اقفل المشوار وبلّغ</p>${callLink(q.client?.phone, 'اتصل بالعميل')}${noShowBox()}</div>`;
  if (!q.arrived_at) return '';
  const left = Math.ceil(10 - minsSince(q.arrived_at));
  return left > 0 ? `<p class="hint">لو العميل مبيردش، رقمه هيظهرلك بعد ${left} ${left === 1 ? 'دقيقة' : 'دقايق'}</p>` : '<button class="btn bad" data-act="no-answer">📞 العميل مبيردش، اظهر رقمه</button>';
}
// السواق: إنذار العميل
function nudgeWarn(q) {
  if (!nudgePending(q)) return '';
  const late = minsSince(q.nudge_at) >= 5;
  return `<div class="card" style="margin:12px 0;border-color:var(--bad);background:color-mix(in srgb,var(--bad) 12%,var(--card))"><b>⚠️ العميل بعتلك إنذار</b>
    <p class="sub" style="margin-bottom:0">${late ? 'رقمك ظهر للعميل دلوقتي لأنك ماتابعتش. ابعتله تحديث من الأزرار اللي تحت علشان رقمك يختفي تاني' : 'ابعتله تحديث دلوقتي من الأزرار اللي تحت. لو مابعتش خلال 5 دقايق رقمك هيظهر للعميل'}</p></div>`;
}
// السواق: تم تسليم الأوردر + الحساب + تقييم العميل
function deliverBox(q) {
  const car = q.kind === 'car', third = q.payer === 'receiver' && !q.return_at, due = dueNow(q);
  if (q.delivered_at) return '<p class="tag ok">✅ أكدت التسليم، مستنيين العميل يأكد. لو ماردّش خلال ساعتين المشوار هيتقفل لوحده</p>';
  const p = S.f.dpay || q.pay;
  return `<div class="card push" style="margin:12px 0">${q.received_at ? '<p class="tag ok">العميل أكد إنه استلم ودفع</p>' : ''}
    <label>${backNow(q) > 0 && !q.back_status ? `رجّع للعميل ${money(backNow(q))} كاش، لأن الحاجات أرخص من المقدم` : due <= 0 ? 'الحساب كله اتدفع مقدم ✅' : `استلم ${money(due)} من ${third ? 'المستلم' : 'العميل'}، دفعهم إزاي؟`}</label>${due > 0 ? `<div class="seg"><button data-dpay="cash" aria-pressed="${p === 'cash'}">كاش</button><button data-dpay="vf" aria-pressed="${p === 'vf'}">محفظة إلكترونية</button></div>` : ''}
    ${starsPick('قيّم العميل')}
    <button class="btn" data-act="deliver" ${S.f.stars ? '' : 'disabled'}>${car ? 'المشوار خلص ✅' : q.return_at ? 'رجّعت الحاجة واستلمت الفلوس ✅' : due > 0 ? 'سلّمت واستلمت الفلوس ✅' : 'سلّمت الطلب ✅'}</button>${due > 0 ? problemBox(q) : ''}</div>`;
}
// العميل: إنذار السواق لو بقاله 10 دقايق مابعتش تحديث
function nudgeBox(r) {
  if (r.status !== 'accepted' || r.received_at) return '';
  const d = r.driver || {};
  if (nudgePending(r)) {
    const left = Math.ceil(5 - minsSince(r.nudge_at));
    return left > 0 ? `<p class="tag warn">⚠️ بعت إنذار للسواق. لو ماتابعش خلال ${left} ${left === 1 ? 'دقيقة' : 'دقايق'} رقمه هيظهرلك</p>`
      : `<div class="card push"><b>السواق ماتابعش بعد الإنذار</b><p class="sub">تقدر تكلّمه دلوقتي</p>${callLink(d.phone, 'اتصل بالسواق') || '<p class="hint">حدّث الصفحة علشان الرقم يظهر</p>'}</div>`;
  }
  const m = Math.floor(Math.min(minsSince(lastDrv(r)), S.shAt?.id === r.id ? minsSince(S.shAt.t) : Infinity));
  return m >= 10 ? `<div class="card push"><b>السواق بقاله ${m >= 60 ? 'أكتر من ساعة' : m === 10 ? '10 دقايق' : m + ' دقيقة'} مابعتش تحديث</b><p class="sub">ابعتله إنذار. لو ماتابعش معاك خلال 5 دقايق رقمه هيظهرلك</p><button class="btn bad" data-act="nudge">⚠️ ابعت إنذار للسواق</button></div>` : '';
}
// العميل: تم استلام الأوردر + دفع إزاي + تقييم السواق
function receiveBox(r) {
  if (r.status !== 'accepted' || r.stage < 2 || incWait(r)) return '';
  const car = r.kind === 'car', send = r.mode === 'send' && !car, third = r.payer === 'receiver' && !r.return_at;
  if (r.received_at) return `<div class="card"><p class="tag ok">✅ أكدت، مستنيين السواق يأكد هو كمان</p></div>`;
  if (send && !r.delivered_at && !r.return_at) return '';
  const p = S.f.cpayx || r.pay, due = dueNow(r), legacy = legacyVf(r), num = legacy ? S.settings.vf_number : payTo(r.driver);
  const pay = third ? `<p class="tag">المستلم بيدفع ${money(due)} للسواق</p>` : backNow(r) > 0 && !r.back_status ? `<p class="tag ok">✅ مفيش حاجة تدفعها. استلم من السواق ${money(backNow(r))} كاش</p>` : due <= 0 ? '<p class="tag ok">✅ الحساب كله اتدفع مقدم</p>'
    : `<label>${r.dep_amount != null ? 'فاضل عليك' : 'الحساب'} ${money(due)}، دفعتهم إزاي؟</label><div class="seg"><button data-cpayx="cash" aria-pressed="${p === 'cash'}">كاش</button><button data-cpayx="vf" aria-pressed="${p === 'vf'}">محفظة إلكترونية</button></div>
      ${p === 'vf' ? `<div class="vf">حوّل على الرقم ده:<div class="num" dir="ltr">${esc(num)}</div><button class="btn sm alt" data-act="copy" data-t="${esc(num)}">انسخ الرقم</button></div><label for="ref2">رقم العملية من رسالة التحويل</label><input id="ref2" inputmode="numeric" value="${fv('ref2', r.vf_ref || '')}">` : ''}`;
  const early = !send && !r.return_at && !r.delivered_at && !r.arrived_at;
  const body = `<div class="card push"><b>${car ? 'المشوار خلص؟' : r.return_at ? 'الحاجة رجعتلك؟' : send ? 'الحاجة وصلت للمستلم؟' : 'استلمت الطلب؟'}</b>${r.delivered_at ? '<p class="sub">السواق بيقول إنه سلّم. لو ماردّتش خلال ساعتين المشوار هيتقفل على إنه وصل</p>' : ''}
    ${pay}${starsPick('قيّم السواق')}
    <button class="btn" data-act="receive" ${S.f.stars ? '' : 'disabled'}>${car ? 'المشوار خلص ✅' : send && !r.return_at ? 'أيوه، وصلت ✅' : 'استلمت ✅'}</button>${r.delivered_at ? problemBox(r) : ''}</div>`;
  return early ? `<details class="ns rcv" data-fold="rcv" ${(S.folds || {}).rcv ? 'open' : ''}><summary>${car ? 'المشوار خلص؟ أكّد من هنا' : 'الطلب وصلك؟ أكّد من هنا'}</summary>${body}</details>` : body;
}
function msgBox(q, quick) {
  const main = quick ? mainBtns(q) : [];
  return `${main.length ? `<div class="mainq m3">${main.map(([i, t, act]) => `<button data-act="${act || 'say'}" data-t="${esc(t)}"><span aria-hidden="true">${i}</span>${esc(t)}</button>`).join('')}</div>` : ''}
  <div class="row"><input id="msg" value="${fv('msg')}" placeholder="${quick ? 'أو اكتب رسالة للعميل' : 'اكتب رسالة'}" aria-label="رسالة" style="flex:3 1 180px">
  <label class="att ${files.msg ? 'has' : ''}">${files.msg ? 'الصورة جاهزة' : '📷 صورة'}<input type="file" accept="image/*" data-file="msg"></label>
  <button class="btn sm" data-act="send-msg" style="flex:0 0 auto">ابعت</button></div>`;
}

// ---------- الهيرو: رسمة كرتونية بتتحرك وانت بتسكرول ----------
// --p = قد إيه سكرول (0 لـ 1)، --e = نفس الحركة بس بتهدى في الآخر، --b = فرملة الموتوسيكل
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const wheel = (x, y, r) => `<g class="wh"><circle cx="${x}" cy="${y}" r="${r}" fill="#13253a"/><circle cx="${x}" cy="${y}" r="${r * .45}" fill="#dfe7f1"/><path d="M${x} ${y - r + 3}V${y + r - 3}M${x - r + 3} ${y}H${x + r - 3}" stroke="#5f6f82" stroke-width="2"/></g>`;
const city = `<g class="far" fill="#14365a"><rect x="-40" y="96" width="50" height="70" rx="4"/><rect x="16" y="76" width="40" height="90" rx="4"/><rect x="62" y="104" width="56" height="62" rx="4"/><rect x="200" y="88" width="46" height="78" rx="4"/><rect x="252" y="110" width="60" height="56" rx="4"/><rect x="318" y="84" width="44" height="82" rx="4"/>
  <g fill="#ffd34d55"><rect x="24" y="88" width="6" height="6"/><rect x="40" y="88" width="6" height="6"/><rect x="24" y="104" width="6" height="6"/><rect x="210" y="100" width="6" height="6"/><rect x="226" y="116" width="6" height="6"/><rect x="330" y="96" width="6" height="6"/><rect x="72" y="116" width="6" height="6"/></g></g>`;
const road = `<rect y="160" width="360" height="40" fill="#0b1f33"/><line class="dash" x1="-260" y1="180" x2="620" y2="180" stroke="#ffffff66" stroke-width="3" stroke-dasharray="24 24"/>`;
const CAR_ART = `<g class="tilt"><ellipse cx="100" cy="113.5" rx="93" ry="4.5" fill="#00000030"/><g stroke="#0b1b2c" stroke-width="2" stroke-linejoin="round"><path d="M6 90Q4 77 12 73 20 70 34 69L53 52.5Q61 46 76 45.5H94Q109 45.5 120 54L136 67.5Q172 68 188 75 195 79 194.5 92 194 101 186 101H14Q6 101 6 90Z" fill="#eef2f7"/></g><path d="M8 90H192.5V93Q192 100 186 100H14Q8 100 8 91Z" fill="#b4c1d0"/><path d="M53 52.5Q61 46 76 45.5H94Q109 45.5 120 54L117 56Q107 50 94 50H76Q65 50 57 56Z" fill="#26384c"/><path d="M42 68 58 55Q65 50.5 76 50.5H94Q106 50.5 115.5 58L126.5 68Z" fill="#16304c" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><path d="M64 66 78 52H84L70 66ZM100 66 106 54 111 57 106 66Z" fill="#ffffff3d"/><path d="M89 51V68" stroke="#26384c" stroke-width="4"/><path d="M54 59V68" stroke="#26384c" stroke-width="2.5"/><path d="M14 80Q100 72 184 82" stroke="#fff" stroke-width="2.6" fill="none"/><path d="M20 84Q100 76.5 180 86" stroke="#a5b4c5" stroke-width="1.5" fill="none"/><path d="M89 69V95M56 69Q54 78 62 88M127 69Q131 82 126 95" stroke="#8fa0b3" stroke-width="1.5" fill="none"/><path d="M74 75H84M112 75H122" stroke="#7488a0" stroke-width="2.6" stroke-linecap="round"/><path d="M66 95.5H133" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M119 68Q119 62.5 125 62.5 130 63 130 68Z" fill="#dbe3ec" stroke="#0b1b2c" stroke-width="1.6" stroke-linejoin="round"/><path d="M168 74.5Q181 75 188.5 82L176 84Q169 81 168 74.5Z" fill="#fff0b8" stroke="#0b1b2c" stroke-width="1.6" stroke-linejoin="round"/><path d="M7.5 84Q8 77 14 75L27 74Q26 81 18 82.5Z" fill="#d8392b" stroke="#0b1b2c" stroke-width="1.6" stroke-linejoin="round"/><path d="M183.5 85.5H194.5L194.3 95H185Z" fill="#26384c" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path d="M187.5 86.5V94.5M191 86.5V94.5" stroke="#dbe3ec" stroke-width="1.2"/><path d="M137 71Q160 71 172 74" stroke="#a5b4c5" stroke-width="1.5" fill="none"/><circle cx="41" cy="97" r="18.5" fill="#0b1b2c"/><g class="wh w cw"><circle cx="41" cy="98" r="15.5" fill="#16283b"/><circle cx="41" cy="98" r="11" fill="#eef2f7"/><path d="M39.3 95 38 88.3H44L42.7 95Z" fill="#7488a0" transform="rotate(36 41 98)"/><path d="M39.3 95 38 88.3H44L42.7 95Z" fill="#7488a0" transform="rotate(108 41 98)"/><path d="M39.3 95 38 88.3H44L42.7 95Z" fill="#7488a0" transform="rotate(180 41 98)"/><path d="M39.3 95 38 88.3H44L42.7 95Z" fill="#7488a0" transform="rotate(252 41 98)"/><path d="M39.3 95 38 88.3H44L42.7 95Z" fill="#7488a0" transform="rotate(324 41 98)"/><circle cx="41" cy="98" r="2.6" fill="#26384c"/></g><circle cx="155" cy="97" r="18.5" fill="#0b1b2c"/><g class="wh w cw"><circle cx="155" cy="98" r="15.5" fill="#16283b"/><circle cx="155" cy="98" r="11" fill="#eef2f7"/><path d="M153.3 95 152 88.3H158L156.7 95Z" fill="#7488a0" transform="rotate(36 155 98)"/><path d="M153.3 95 152 88.3H158L156.7 95Z" fill="#7488a0" transform="rotate(108 155 98)"/><path d="M153.3 95 152 88.3H158L156.7 95Z" fill="#7488a0" transform="rotate(180 155 98)"/><path d="M153.3 95 152 88.3H158L156.7 95Z" fill="#7488a0" transform="rotate(252 155 98)"/><path d="M153.3 95 152 88.3H158L156.7 95Z" fill="#7488a0" transform="rotate(324 155 98)"/><circle cx="155" cy="98" r="2.6" fill="#26384c"/></g></g>`;
// العدد مع الكلمة صح: واحد، اتنين، من 3 لـ 10 جمع، وبعدها مفرد
const nWord = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${many}`;
const nTrips = n => nWord(+n || 0, 'مشوار واحد', 'مشوارين', 'مشاوير', 'مشوار');
const greet = () => { const h = new Date().getHours(), am = h >= 5 && h < 12; return (am ? 'صباح الخير' : 'مساء الخير') + ' يا ' + esc((S.me.name || '').split(' ')[0]) + (am ? ' ☀️' : ' 🌙'); };
function hero(kind) {
  const on = S.me.online;
  let art;
  const sub = kind === 'client' ? 'اطلب أي حاجة، وهتوصلك لحد باب البيت'
    : kind === 'car' ? (on ? 'انت متاح، وحجوزات الأفراح والمشاوير هتوصلك' : 'افتح «متاح» تحت والحجوزات هتجيلك')
    : (on ? 'انت متاح، والطلبات هتوصلك أول بأول' : 'افتح «متاح» تحت والطلبات هتجيلك');
  if (kind === 'moto') {
    art = `${city}${road}<g class="mv"><g transform="translate(150 66)">
      ${on ? '<circle class="ring" cx="90" cy="70" r="70" fill="none" stroke="#5fd197" stroke-width="3"/>' : ''}
      <g class="smk"><circle cx="2" cy="98" r="9" fill="#ffffff55"/><circle cx="-16" cy="92" r="12" fill="#ffffff33"/><circle cx="-34" cy="98" r="8" fill="#ffffff22"/></g>
      <g class="tilt"><ellipse cx="100" cy="111" rx="76" ry="5" fill="#00000066"/>
      <rect x="18" y="22" width="54" height="46" rx="8" fill="#e2580c"/><rect x="18" y="22" width="54" height="12" rx="6" fill="#ff8a3d"/><rect x="66" y="22" width="6" height="46" fill="#b8460a"/>
      <rect x="31" y="44" width="28" height="4" rx="2" fill="#ffffffaa"/><rect x="37" y="52" width="16" height="4" rx="2" fill="#ffffff77"/>
      <path d="M40 70 L70 70 L118 64 Q140 62 150 74 L156 88 L44 90 Z" fill="#dfe7f1"/><path d="M44 84 L156 84 L156 90 L44 90 Z" fill="#b5c3d4"/>
      <path d="M118 64 L136 30 L150 30" stroke="#13253a" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="96" cy="44" r="12" fill="#ffcf9e"/><path d="M83 41 Q96 20 109 41 Z" fill="#e2580c"/><rect x="86" y="54" width="22" height="20" rx="6" fill="#13253a"/>
      <circle cx="160" cy="72" r="5" fill="#ffd34d"/>
      ${wheel(52, 92, 18)}${wheel(150, 92, 18)}</g></g></g>`;
  } else if (kind === 'car') {
    art = `<g class="star" fill="#fff"><circle cx="40" cy="30" r="1.6"/><circle cx="120" cy="18" r="1.2"/><circle cx="300" cy="26" r="1.6"/><circle cx="250" cy="60" r="1.1"/><circle cx="80" cy="70" r="1.2"/></g>
      <circle cx="320" cy="40" r="14" fill="#ffe9a8" opacity=".9"/><circle cx="314" cy="36" r="14" fill="#0f2a44"/>${city}${road}
      <g class="mv"><g transform="translate(118 60)">
      ${on ? '<circle class="ring" cx="98" cy="72" r="80" fill="none" stroke="#5fd197" stroke-width="3"/>' : ''}
      <polygon class="beam" points="188,80 330,52 330,118" fill="#ffd34d" opacity=".25"/>
      ${CAR_ART}</g></g>`;
  } else {
    art = `<g fill="#14365a"><rect x="110" y="20" width="70" height="44" rx="6"/><rect x="200" y="30" width="56" height="40" rx="6"/><rect x="130" y="136" width="80" height="44" rx="6"/><rect x="228" y="100" width="44" height="34" rx="6"/><rect x="0" y="140" width="90" height="50" rx="6"/></g>
      <path d="M0 126 H360 M100 0 V200 M196 0 V200 M280 80 V200" stroke="#1d4670" stroke-width="12" fill="none"/>
      <path d="M312 166 C 250 166, 250 112, 184 120 S 104 94, 66 104" stroke="#ffffff40" stroke-width="3" stroke-dasharray="5 7" fill="none"/>
      <path id="hpath" class="route2" d="M312 166 C 250 166, 250 112, 184 120 S 104 94, 66 104" pathLength="400" stroke="#ff8a3d" stroke-width="4" stroke-dasharray="400" fill="none" stroke-linecap="round"/>
      <g><rect x="292" y="150" width="40" height="28" rx="4" fill="#dfe7f1"/><rect x="288" y="143" width="48" height="10" rx="3" fill="#e2580c"/><rect x="306" y="162" width="12" height="16" fill="#8fc1ff"/></g>
      <g><path d="M46 112 L64 94 L82 112 V132 H46 Z" fill="#dfe7f1"/><rect x="60" y="118" width="9" height="14" fill="#e2580c"/><circle cx="64" cy="76" r="9" fill="#e2580c"/><circle cx="64" cy="76" r="3.5" fill="#fff"/><path d="M57 81 L64 92 L71 81 Z" fill="#e2580c"/></g>
      <g class="bag"><rect x="86" y="118" width="16" height="15" rx="3" fill="#ff8a3d"/><path d="M90 118 V114 Q94 108 98 114 V118" stroke="#ff8a3d" stroke-width="2" fill="none"/></g>
      <g id="hdot" transform="translate(312 166)"><circle r="11" fill="#e2580c" stroke="#fff" stroke-width="2.5"/><rect x="-5" y="-5" width="10" height="9" rx="2" fill="#fff"/></g>`;
  }
  return `<div class="hgreet"><b>${greet()}</b><span>${sub}</span></div><div class="hero-wrap"><section class="hero" data-hero="${kind}" aria-hidden="true">
    <svg viewBox="0 0 360 200" aria-hidden="true" preserveAspectRatio="xMidYMax slice">${art}</svg></section></div>`;
}
// بيحط مكان الحركة (p من 0 لـ 1) على الرسمة
function heroSet(h, p) {
  const e = 1 - Math.pow(1 - Math.min(1, p / .85), 3), b = p > .68 && p < 1 ? Math.sin((p - .68) / .32 * Math.PI) : 0;
  h.style.setProperty('--p', p.toFixed(3)); h.style.setProperty('--e', e.toFixed(3)); h.style.setProperty('--b', b.toFixed(3));
  h.classList.toggle('done', e > .98);
  const path = h.querySelector('#hpath'), dot = h.querySelector('#hdot');
  if (path && dot) { const pt = path.getPointAtLength(path.getTotalLength() * e); dot.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`); }
}
// تشغيل الحركة لوحدها في ثانيتين (للصفحة القصيرة أو لما يدوس على الرسمة)
function heroPlay(h) {
  if (RM.matches) return heroSet(h, 1);
  h.dataset.auto = '1'; const t0 = performance.now();
  const step = now => { if (!h.isConnected) return; const p = Math.min(1, (now - t0) / 2000); heroSet(h, p); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
// بيتنادى مع كل سكرول وبعد كل رسم للشاشة
function heroTick() {
  const h = document.querySelector('.hero'); if (!h) return;
  const w = h.parentElement, room = document.documentElement.scrollHeight - innerHeight;
  // صفحة قصيرة مفيهاش سكرول كفاية: الهيرو مش بيتثبت والحركة بتشتغل لوحدها مرة واحدة
  w.classList.toggle('short', room < 160);
  if (RM.matches) return heroSet(h, 1);
  if (room < 160) { if (!h.dataset.auto) heroPlay(h); return; }
  if (h.dataset.auto) return; // اتشغلت لوحدها قبل كده، متبوظهاش
  // الهيرو بيفضل ثابت تحت الهيدر طول ما الحركة شغالة (140 بكسل سكرول)، وبعدين يطلع لفوق عادي
  const top = (document.querySelector('header')?.offsetHeight || 0) + 8; h.style.top = top + 'px';
  heroSet(h, Math.max(0, Math.min(1, (top - w.getBoundingClientRect().top) / 140)));
}
document.addEventListener('click', ev => { const h = ev.target.closest && ev.target.closest('.hero'); if (h) heroPlay(h); });
addEventListener('scroll', () => requestAnimationFrame(heroTick), {passive: true});
addEventListener('resize', () => requestAnimationFrame(heroTick));

// ---------- المواعيد والمشاوير ----------
const isLater = r => !!r.start_at && new Date(r.start_at) - Date.now() > 2 * 3600e3;
const sameTime = (r, drv) => !!r.start_at && (S.trips || []).some(t => t.id !== r.id && t.status === 'accepted' && !t.dispute && t.start_at && (!drv || t.driver_id === drv) && Math.abs(new Date(t.start_at) - new Date(r.start_at)) <= 3 * 3600e3);
const startTxt = r => new Date(r.start_at).toLocaleString('ar-EG-u-nu-latn', {weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit'});
const inWiz = () => ['bring', 'send', 'car', 'moto'].includes(S.cView);
function pickCur(trips) {
  if (S.sel && S.sel !== 'home' && !trips.some(r => r.id === S.sel)) S.sel = null;
  if (S.sel === 'home') return null;
  const now = trips.filter(r => !r.dispute && !(r.status === 'accepted' && isLater(r)));
  return trips.find(r => r.id === S.sel) || (S.me?.role === 'driver' && now.find(busyTrip)) || now.find(r => r.status === 'accepted') || now[0] || null;
}
function fold(k, ic, t, body, side, open) {
  const on = (S.folds || {})[k] ?? !!open;
  return body ? `<details class="fold" data-fold="${k}" ${on ? 'open' : ''}><summary><span aria-hidden="true">${ic}</span><b>${t}</b>${side ? `<small>${side}</small>` : ''}</summary><div class="fold-b">${body}</div></details>` : '';
}
const stripBtn = r => `<button class="tstrip" data-act="trip-open" data-id="${esc(r.id)}"><span class="ti" aria-hidden="true">${r.dispute ? '🔎' : r.status === 'open' || (S.me.role === 'driver' && r.delivered_at) ? '⏳' : '📅'}</span><span class="tw"><b>${r.dispute ? 'الإدارة بتراجع المشوار' : r.status === 'open' ? (S.offN?.[r.id] ? `وصلك ${nWord(S.offN[r.id], 'سعر', 'سعرين', 'أسعار', 'سعر')}` : 'مستنيين الأسعار') : isLater(r) ? startTxt(r) : S.me.role === 'driver' && r.delivered_at ? 'مستنيين العميل يأكد الاستلام' : 'مشوار شغال'}</b><small>${esc(r.from_text)} ← ${esc(r.to_text)}</small></span><i>افتح</i></button>`;
function tripStrip(all) {
  const l = (S.trips || []).filter(r => all || !S.cur || r.id !== S.cur.id); if (!l.length) return '';
  return `<div class="sec">${l.every(r => r.status === 'accepted' && !r.dispute && isLater(r)) ? 'مواعيد جاية' : S.me.role === 'driver' ? 'مشاوير لسه ماخلصتش' : S.cur ? 'طلباتك التانية' : 'طلباتك الشغالة'}</div>` + l.map(stripBtn).join('');
}
function backStrip() { return S.sel && S.sel !== 'home' ? `<button class="back" data-act="trip-open" data-id="home">→ رجوع${S.me.role === 'driver' ? '' : ' للرئيسية'}</button>` : ''; }
function heldCard(r) {
  const drv = S.me.role === 'driver', mine = r.dispute === 'stuck' || (r.dispute === 'not_received' ? !drv : drv), p = drv ? r.client : r.driver;
  const t = r.dispute === 'not_received' ? (drv ? 'العميل بيقول الطلب موصلوش' : 'بلّغت إن الطلب موصلكش') : r.dispute === 'not_paid' ? (drv ? 'بلّغت إنك ماستلمتش الفلوس' : 'السواق بيقول ماستلمش الفلوس') : 'المشوار ده محدش أكد إنه خلص';
  return `<div class="card bad-card"><b>🔎 ${t}</b><p class="sub">${esc(r.dispute_note || '')}<br>الإدارة بتراجع وهتقرر. المشوار ده مش هيتقفل لوحده، وتقدر ${drv ? 'تشتغل على طلبات تانية' : 'تطلب حاجة تانية'} عادي</p>
    ${callLink(p?.phone, drv ? 'اتصل بالعميل' : 'اتصل بالسواق')}${adminMsg('ابعت شكوى للإدارة', r)}${mine ? `<button class="btn" data-act="dispute-clear">${r.dispute === 'not_received' ? 'وصلني خلاص ✅' : r.dispute === 'not_paid' ? 'استلمت الفلوس ✅' : 'نكمّل المشوار'}</button>` : ''}</div>
    ${fold('ord', '📦', 'تفاصيل الطلب', route(r))}${fold('money', '💵', 'الحساب', hasGoods(r) ? billBox(r, drv) : `<p>${money(cTot(r.price, r))}</p>`)}${fold('msgs', '💬', 'الرسايل', msgBox(r) + `<ol class="tl">${updList(r)}</ol>`)}`;
}
function problemBox(q) {
  const drv = S.me.role === 'driver';
  return `<details class="ns" data-fold="prob" ${(S.folds || {}).prob ? 'open' : ''}><summary>${drv ? '❌ ماستلمتش الفلوس' : '❌ الطلب موصلنيش'}</summary><p class="sub">المشوار هيقف، والإدارة هتراجع وتكلّمكم</p>
    <input id="pbw" maxlength="300" value="${fv('pbw')}" aria-label="حصل إيه؟" placeholder="${drv ? 'مثلاً: العميل قال هيدفع بعدين' : 'مثلاً: محدش جه لحد دلوقتي'}"><button class="btn bad" data-act="problem">بلّغ الإدارة</button></details>`;
}
// ---------- أقسام «هاتلي حاجة» ----------
// t الاسم، the بالتعريف، any لو مكتبش محل، req لازم اسم المحل
// kg: الصنف بيبدأ بالكيلو (وإلا بالعدد)، pc: بالعدد بس، cw: ينفع عدد ووزن مع بعض (2 فرخة، الواحدة 3 كيلو). الباقي العميل يختار لكل صنف
const CATS = {
  rest: {cw: 1, ic: '🍽️', t: 'مطعم', the: 'المطعم', any: '', req: 1, ph: 'مثلاً: وجبة فراخ مشوية'},
  hyper: {cw: 1, ic: '🛒', t: 'هايبر', the: 'الهايبر', any: 'أي هايبر قريب', ph: 'مثلاً: زيت كبير'},
  veg: {cw: 1, ic: '🥬', t: 'خضار', the: 'محل الخضار', any: 'أي محل خضار قريب', kg: 1, ph: 'مثلاً: طماطم'},
  fruit: {cw: 1, ic: '🍎', t: 'فاكهة', the: 'محل الفاكهة', any: 'أي محل فاكهة قريب', kg: 1, ph: 'مثلاً: موز'},
  pharm: {ic: '💊', t: 'صيدلية', the: 'الصيدلية', any: 'أقرب صيدلية', pc: 1, ph: 'مثلاً: بنادول أزرق'},
  meat: {cw: 1, ic: '🍗', t: 'لحوم وفراخ وأسماك', the: 'المحل', any: 'أي محل لحوم أو فراخ أو أسماك قريب', kg: 1, ph: 'مثلاً: صدور فراخ'},
  beauty: {ic: '💄', t: 'مستحضرات واكسسوارات', the: 'المحل', any: 'أي محل مستحضرات قريب', pc: 1, ph: 'مثلاً: شامبو'},
  clean: {ic: '🧴', t: 'منظفات', the: 'محل المنظفات', any: 'أي محل منظفات قريب', ph: 'مثلاً: مسحوق غسيل'},
  roast: {ic: '🥜', t: 'محمصة', the: 'المحمصة', any: 'أي محمصة قريبة', kg: 1, ph: 'مثلاً: لب سوري'},
  spice: {ic: '🌿', t: 'عطارة', the: 'محل العطارة', any: 'أي محل عطارة قريب', kg: 1, ph: 'مثلاً: كمون'},
  bake: {cw: 1, ic: '🥐', t: 'مخبوزات وحلويات', the: 'المحل', any: 'أي مخبز أو محل حلويات قريب', ph: 'مثلاً: عيش فينو'},
  other: {cw: 1, ic: '🛍️', t: 'حاجة تانية', the: 'المحل', any: 'أي محل قريب', ph: 'اكتب عاوز إيه'}
};
// المفتاح: اسم القسم (ورقم لو اتكرر)، أو c0 و c1 لما بيغيّر أوردر شغال
const gKey = k => /^c\d$/.test(k) ? chgBase(S.cur)[+k[1]]?.cat : k.replace(/\d+$/, '');
const gCat = k => CATS[gKey(k)] || CATS.other;
const gN = k => Math.min(20, Math.max(1, +S.f['gk-' + k] || 1));
const gCnt = (n, kg) => kg ? n === 1 ? 'نوع واحد' : n === 2 ? 'نوعين' : n <= 10 ? n + ' أنواع' : n + ' نوع' : n === 1 ? 'صنف واحد' : n === 2 ? 'صنفين' : n <= 10 ? n + ' أصناف' : n + ' صنف';
function kgTxt(q) {
  const w = Math.trunc(q), f = r3(q - w), n = {0.125: 'ثمن', 0.25: 'ربع', 0.5: 'نص'}[f];
  return f === 0.75 ? (w ? w + 1 + ' ' : '') + 'كيلو إلا ربع' : f && !n ? r3(q) + ' كيلو' : !w ? n + ' كيلو' : (w === 1 ? 'كيلو' : w + ' كيلو') + (n ? ' و' + n : '');
}
const r3 = n => Math.round(n * 1000) / 1000;
const gQ = v => { v = String(v ?? ''); return {u: v[0] === 'k' ? 'kg' : 'pc', q: r3(+v.replace(/^[kp]/, '') || 0)}; };
const gItem = x => x.c ? `${x.c > 1 ? x.c + ' × ' : ''}${x.n} (${x.c > 1 ? 'الواحدة ' : ''}${kgTxt(r3(x.q / x.c))})` : (x.u === 'kg' ? kgTxt(x.q) + ' ' : x.q > 1 ? x.q + ' × ' : '') + x.n;
// بيقرا القسم من الخانات ويحسبه. الصف الفاضي بيتساب
function gRead(k) {
  const c = gCat(k), rows = Array.from({length: gN(k)}, (_, j) => { const n = String(S.f[`gn-${k}-${j}`] || '').trim(), v = S.f[`gq-${k}-${j}`] ?? (c.kg ? 'k1' : 'p1'), m = v === 'c' ? {c: +(S.f[`gm-${k}-${j}`] ?? 1) || 0, w: +(S.f[`gw-${k}-${j}`] ?? 1) || 0} : null, {u, q} = m ? {u: 'kg', q: r3(m.c * m.w)} : gQ(v), p = r2(+S.f[`gc-${k}-${j}`] || 0); return {j, n, u, q, p, ...m, t: p > 0 && q > 0 ? r2(p * q) : 0}; });
  const l = rows.filter(x => x.n), miss = l.some(x => !(x.p > 0)), est = miss ? r2(+S.f['ge-' + k] || 0) : 0;
  const bad = rows.find(x => !x.n && x.p > 0) ? 'اكتب اسم الصنف اللي كتبت سعره' : !l.length ? 'اكتب أول حاجة عاوزها' : l.find(x => x.n.length < 2) ? 'اكتب اسم الصنف كامل'
    : l.find(x => !(x.q > 0) || (x.u === 'pc' && (x.q % 1 || x.q > 999)) || (x.c != null && (x.c % 1 || x.c < 1 || x.c > 99))) ? 'راجع العدد' : l.find(x => x.u === 'kg' && x.q > 100) ? 'الوزن كبير أوي، راجعه' : l.find(x => x.p < 0 || x.p > 50000) ? 'راجع السعر' : miss && !(est > 0) ? 'اكتب تمن الحاجات اللي من غير سعر تقريباً' : '';
  const total = r2(sum(l, x => x.t) + Math.max(0, est));
  return {rows, l, miss, est, total, kg: r3(sum(l.filter(x => x.u === 'kg'), x => x.q)), bad: bad || (total > 50000 ? 'التمن كبير أوي، راجعه' : '')};
}
const gPlace = k => val('gp-' + k) || gCat(k).any;
function gStop(k) {
  const g = gRead(k);
  return {place: gPlace(k), addr: '', items: g.l.map(gItem).join('، '), cost: g.total, cat: CATS[gKey(k)] ? gKey(k) : 'other', list: g.l.map(x => ({n: x.n, q: x.q, u: x.u, ...(x.c ? {c: x.c} : {}), ...(x.p > 0 ? {p: x.p} : {})})), ...(g.miss ? {est: g.est} : {})};
}
// يحط قسم محفوظ في الخانات
function gLoad(k, x) {
  const l = Array.isArray(x.list) && x.list.length ? x.list : [{n: x.items || '', q: 1, u: 'pc', p: x.cost}];
  S.f['gk-' + k] = l.length;
  l.forEach((i, j) => { S.f[`gn-${k}-${j}`] = i.n; S.f[`gq-${k}-${j}`] = i.c ? 'c' : (i.u === 'kg' ? 'k' : 'p') + i.q; if (i.c) { S.f[`gm-${k}-${j}`] = String(i.c); S.f[`gw-${k}-${j}`] = String(r3(i.q / i.c)); } if (i.p) S.f[`gc-${k}-${j}`] = String(i.p); });
  if (x.est) S.f['ge-' + k] = String(x.est);
}
const gClear = re => Object.keys(S.f).forEach(k => { if (re.test(k)) delete S.f[k]; });
const KGS = [.125, .25, .5, .75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10, 12, 15, 20];
// لو صنف قديم متسجّل بالكيلو في قسم بالعدد بس، الاختيار بيفضل ظاهر
const gUnit = (k, x) => gCat(k).pc && x.u === 'pc' ? '' : `<div class="seg gu" role="group" aria-label="بيتباع إزاي؟">${[['pc', 'بالعدد'], ['kg', 'بالكيلو'], ...(gCat(k).cw || x.c != null ? [['cw', 'عدد ووزن']] : [])].map(([u, t]) => `<button type="button" data-gu="${u}" data-k="${k}" data-j="${x.j}" aria-pressed="${(x.c != null ? 'cw' : x.u) === u}">${t}</button>`).join('')}</div>`;
const gHint = x => x.q > 0 ? `<small>الوزن كله</small><b>${kgTxt(x.q)}</b>` : '';
function gEdit(k) {
  const c = gCat(k), g = gRead(k), n = g.rows.length, w = c.kg ? 'نوع' : 'صنف';
  return g.rows.map(x => { const id = k + '-' + x.j, a = `data-gk="${k}" data-gj="${x.j}"`;
    const price = `<div><label for="gc-${id}" id="gl-${id}">${x.u === 'kg' ? 'سعر الكيلو' : 'سعر الواحدة'}</label><input id="gc-${id}" ${a} type="number" inputmode="decimal" min="0" step="0.5" value="${fv('gc-' + id)}" placeholder="بالجنيه"></div>`;
    const step = (f, v) => `<div><label for="${f}-${id}">العدد</label><div class="stpr"><button type="button" data-gq="-1" data-f="${f}" data-k="${k}" data-j="${x.j}" aria-label="قلّل">−</button><input id="${f}-${id}" ${a} type="number" inputmode="numeric" min="1" value="${v || ''}"><button type="button" data-gq="1" data-f="${f}" data-k="${k}" data-j="${x.j}" aria-label="زوّد">+</button></div></div>`;
    const wsel = (f, t, pre, cur) => `<div><label for="${f}-${id}">${t}</label><select id="${f}-${id}" ${a}>${[...new Set([...KGS, cur])].filter(v => v > 0).sort((p, q) => p - q).map(v => `<option value="${pre}${v}" ${v === cur ? 'selected' : ''}>${kgTxt(v)}</option>`).join('')}</select></div>`;
    const cells = x.c != null ? step('gm', x.c) + wsel('gw', 'وزن الواحدة تقريباً', '', x.w) + price + `<p class="gh" id="gh-${id}">${gHint(x)}</p>` : x.u === 'kg' ? wsel('gq', 'الوزن', 'k', x.q) + price : price + step('gq', x.q);
    return `<div class="gi"><div class="gi-h"><label for="gn-${id}">${w} ${x.j + 1}</label><b id="gt-${id}">${x.t ? money(x.t) : ''}</b>${n > 1 ? `<button type="button" class="x" data-gdel="${x.j}" data-k="${k}" aria-label="امسح ${w} ${x.j + 1}">✕</button>` : ''}</div>
      <input id="gn-${id}" ${a} maxlength="80" value="${fv('gn-' + id)}" placeholder="${x.j ? w + ' تاني' : c.ph}">${gUnit(k, x)}<div class="gi-g">${cells}</div></div>`; }).join('')
    + (n < 20 ? `<button type="button" class="add" data-gadd="${k}">+ ${w} تاني</button>` : '')
    + `<div class="gest" id="gx-${k}" ${g.miss ? '' : 'hidden'}><label for="ge-${k}">كتبت حاجات من غير سعر. تمنها كلها كام تقريباً؟</label><input id="ge-${k}" data-gk="${k}" type="number" inputmode="decimal" min="1" value="${fv('ge-' + k)}" placeholder="بالجنيه"></div><div class="gsum" id="gs-${k}">${gSum(k, g)}</div>`;
}
const gSum = (k, g) => { const c = gCat(k); return `<span>إجمالي ${CATS[gKey(k)] && gKey(k) !== 'other' ? c.t : 'الحاجات'}${g.l.length ? `<small>${gCnt(g.l.length, c.kg)}${g.kg ? ' · الوزن ' + kgTxt(g.kg) : ''}</small>` : ''}</span><b>${money(g.total)}</b>`; };
// وهو بيكتب: الأرقام بتتحسب من غير ما الصفحة تتعاد
function gSync(k) {
  const g = gRead(k), el = i => document.getElementById(i);
  g.rows.forEach(x => { const t = el(`gt-${k}-${x.j}`), l = el(`gl-${k}-${x.j}`), hn = el(`gh-${k}-${x.j}`); if (hn) hn.innerHTML = gHint(x); if (t) t.textContent = x.t ? money(x.t) : ''; if (l) l.textContent = x.u === 'kg' ? 'سعر الكيلو' : 'سعر الواحدة'; });
  if (el('gx-' + k)) el('gx-' + k).hidden = !g.miss; if (el('gs-' + k)) el('gs-' + k).innerHTML = gSum(k, g);
  if (/^c\d$/.test(k) && el('chgb') && S.cur) el('chgb').innerHTML = chgBill(S.cur, sum(chgRows(S.cur), x => x.cost));
}
// عرض المكان بأصنافه: للعميل في المراجعة، وللسواق في الطلب
const stopName = x => { const c = CATS[x.cat]; return !c ? '📍 ' + esc(x.place) : `${c.ic} ${x.place === c.any || x.cat === 'other' ? '' : c.t + ': '}${esc(x.place)}`; };
function stopView(x, no, btn, r, i) {
  const l = Array.isArray(x.list) && x.list.length ? x.list : null, sh = r && r.status !== 'open' && shopOn(r) ? r : null, fin = sh && sh.stage >= 2 && placeSum(sh, i) > 0;
  const st = j => sh ? shopSt(sh, i, j) : '', pd = j => fin && st(j) === 'ok' ? shopGet(sh).m[i + '-' + j].p : 0;
  return `<div class="rstop"><div class="rs-h"><b>${no ? no + '. ' : ''}${stopName(x)}</b>${btn || `<span>${fin ? money(placeSum(sh, i)) : 'حوالي ' + money(+x.cost || 0)}</span>`}</div>${x.addr ? `<small>${esc(x.addr)}</small>` : ''}${l ? `<ul class="gl">${l.map((i, j) => `<li class="${st(j)}"><span>${st(j) === 'ok' ? '✅ ' : ''}${esc(i.n)}</span><small>${i.c ? `العدد ${+i.c}، وزن الواحدة ${kgTxt(r3(i.q / i.c))}<br>${i.c > 1 ? 'الوزن كله ' : ''}${kgTxt(+i.q)}` : i.u === 'kg' ? kgTxt(+i.q) : 'العدد ' + (+i.q)}${i.p ? ` × ${money(i.p)}` : ''}</small><b>${st(j) === 'no' ? '<small>من غيرها</small>' : pd(j) ? money(pd(j)) : fin ? '' : i.p ? money(i.p * i.q) : '<small>من غير سعر</small>'}</b></li>`).join('')}</ul>${x.est && !fin ? `<p class="hint">تمن الحاجات اللي من غير سعر: حوالي ${money(x.est)}</p>` : ''}` : `<p>${esc(x.items)}</p>`}</div>`;
}
const catsOn = () => Array.isArray(S.f.cats) ? S.f.cats : [];
function wizSteps() {
  const f = S.f, k = S.cView === 'moto' ? 'bring' : S.cView, st = [];
  const chips = (id, list) => list.length ? `<div class="qs">${list.map(v => `<button data-fill="${id}" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div>` : '';
  const past = [...new Set((S.history || []).filter(h => h.kind !== 'car').map(h => h.to_text).filter(Boolean))].slice(0, 3);
  if (k === 'bring') {
    const on = catsOn();
    st.push({t: 'عاوز تجيب منين؟', h: 'اختار مكان أو أكتر، لحد 5 أماكن', b: `<div class="gcats">${Object.entries(CATS).map(([k, c]) => { const at = on.some(x => gKey(x) === k); return `<button type="button" data-gcat="${k}" aria-pressed="${at}"><span aria-hidden="true">${c.ic}</span><b>${c.t}</b></button>`; }).join('')}</div>`, c: () => !on.length && 'اختار مكان واحد على الأقل'});
    on.forEach((k, i) => { const c = gCat(k);
      st.push({t: `${c.ic} ${c.t}${on.length > 1 ? ` <small>(${i + 1} من ${on.length})</small>` : ''}`, h: i ? '' : 'اكتب السعر تقريباً، وهتدفع اللي في الفاتورة. لو مش عارف سعر حاجة سيبه فاضي',
        b: `<label for="gp-${k}">${c.req ? `اسم ${c.the}` : `عاوز ${c.the === 'المحل' ? 'محل معين' : c.the + ' باسم معين'}؟ <small>(اختياري)</small>`}</label><input id="gp-${k}" maxlength="80" value="${fv('gp-' + k)}" placeholder="${c.any || 'الاسم ومكانه لو تعرفه'}">${gEdit(k)}`,
        c: () => c.req && val('gp-' + k).length < 2 ? `اكتب اسم ${c.the}` : val('gp-' + k).length === 1 ? 'اكتب اسم المحل كامل' : gRead(k).bad}); });
    st.push({t: 'نوصّله فين؟', b: `<input id="to" maxlength="200" value="${fv('to')}" placeholder="العنوان، ومكان معروف جنبك" aria-label="عنوان التوصيل">${chips('to', past)}`, c: () => val('to').length < 2 && 'اكتب العنوان'});
  } else if (k === 'send') {
    const n = rowsN('nit'), when = f.when || 'now', now = new Date();
    st.push({t: 'هتبعت إيه؟', b: Array.from({length: n}, (_, i) => `<div class="itrow" style="margin-top:8px"><input id="it${i}" maxlength="100" value="${fv('it' + i)}" placeholder="${i ? 'حاجة تانية' : 'مثلاً: شنطة هدوم'}" aria-label="حاجة ${i + 1}">${n > 1 ? xBtn('nit', i, 'امسح الحاجة دي') : ''}</div>`).join('') + (n < 5 ? '<button class="add" data-radd="nit">➕ حاجة تانية</button>' : ''), c: () => !Array.from({length: n}, (_, i) => val('it' + i)).some(x => x.length >= 2) && 'اكتب هتبعت إيه'});
    st.push({t: 'حجمها قد إيه؟', b: `<div class="opts">${Object.entries(SIZE).map(([z, [a, b]]) => `<button data-size="${z}" aria-pressed="${f.size === z}"><b>${a}</b><small>${b}</small></button>`).join('')}</div><button class="frag" data-frag="1" aria-pressed="${!!f.frag}">⚠️ قابلة للكسر${f.frag ? ' ✔️' : ''}</button>`, c: () => !f.size && 'اختار الحجم'});
    st.push({t: 'السواق يستلمها منين؟', b: `<input id="from" maxlength="200" value="${fv('from')}" placeholder="العنوان، ومكان معروف جنبه" aria-label="عنوان الاستلام">`, c: () => val('from').length < 2 && 'اكتب العنوان'});
    st.push({t: 'هتروح لمين وفين؟', b: `<label for="to">العنوان</label><input id="to" maxlength="200" value="${fv('to')}" placeholder="العنوان، ومكان معروف جنبه"><label for="rcv">اسم اللي هيستلم</label><input id="rcv" maxlength="60" value="${fv('rcv')}" placeholder="مثلاً: أم محمد"><label for="rph">رقم موبايله</label><input id="rph" type="tel" dir="ltr" maxlength="15" value="${fv('rph')}" placeholder="01xxxxxxxxx"><p class="hint" style="text-align:start">الرقم بيظهر للسواق اللي تختاره بس</p>`, c: () => val('to').length < 2 ? 'اكتب العنوان' : val('rcv').length < 2 ? 'اكتب اسم اللي هيستلم' : !isMob(cleanNum(val('rph'))) && 'اكتب رقم المستلم صح، 11 رقم'});
    st.push({t: 'السواق يجيلك إمتى؟', b: `<div class="opts"><button data-when="now" aria-pressed="${when === 'now'}"><b>دلوقتي</b></button><button data-when="later" aria-pressed="${when === 'later'}"><b>في ميعاد تاني</b></button></div>${when === 'later' ? `<label for="pat">اليوم والساعة</label><input id="pat" type="datetime-local" min="${localDT(now)}" max="${localDT(new Date(+now + 7 * 864e5))}" value="${fv('pat')}">` : ''}`, c: () => { if (when !== 'later') return motoBusy() && 'عندك طلب شغال دلوقتي، اختار ميعاد تاني'; const d = new Date(val('pat')); return !val('pat') || isNaN(d) ? 'اختار اليوم والساعة' : (d < Date.now() - 6e5 || d > Date.now() + 7 * 864e5) && 'اختار ميعاد من دلوقتي لحد أسبوع قدام'; }});
    st.push({t: 'مين هيدفع التوصيل؟', b: `<div class="opts"><button data-payer="client" aria-pressed="${f.payer !== 'receiver'}"><b>أنا</b></button><button data-payer="receiver" aria-pressed="${f.payer === 'receiver'}"><b>اللي هيستلم</b></button></div>`});
  } else {
    const occ = f.occ;
    st.push({t: 'محتاج العربية لإيه؟', b: `<div class="opts">${['زفة فرح', 'مشوار خاص', 'سفر لمحافظة تانية', 'توصيل مناسبة'].map(o => `<button data-occ="${o}" aria-pressed="${occ === o}"><b>${o}</b></button>`).join('')}</div>`, c: () => !f.occ && 'اختار محتاج العربية لإيه'});
    st.push({t: 'يوم إيه والساعة كام؟', b: `<label for="cdate">اليوم</label><input id="cdate" type="date" min="${dstr(new Date())}" value="${fv('cdate', dstr(new Date()))}"><label for="ctime">الساعة</label><input id="ctime" type="time" value="${fv('ctime', '19:00')}">`, c: () => { const d = new Date((val('cdate') || dstr(new Date())) + 'T' + (val('ctime') || '19:00')); return (isNaN(d) || d < Date.now() - 3e5) && 'الميعاد ده عدّى، اختار ميعاد جاي'; }});
    st.push({t: 'هتتحركوا منين؟', b: `<input id="cfrom" maxlength="200" value="${fv('cfrom')}" placeholder="العنوان، ومكان معروف جنبه" aria-label="مكان التحرك">`, c: () => val('cfrom').length < 2 && 'اكتب مكان التحرك'});
    st.push({t: 'رايحين فين؟', b: `<input id="cto" maxlength="200" value="${fv('cto')}" placeholder="المكان" aria-label="الوجهة">`, c: () => val('cto').length < 2 && 'اكتب رايحين فين'});
    st.push({t: 'محتاج كام عربية؟', h: 'كل عربية بسواق وسعر لوحدها', b: `<div class="opts n5">${[1, 2, 3, 4, 5].map(i => `<button data-ncar="${i}" aria-pressed="${(+f.ccount || 1) === i}"><b>${i}</b></button>`).join('')}</div>`});
  }
  st.push({t: 'راجع طلبك وابعته', end: 1, b: wizEnd(k, st.length)});
  return st;
}
function wizEnd(k) {
  const f = S.f, row = (l, v, i) => `<div class="rv"><small>${l}</small><b>${esc(v)}</b><button data-wgo="${i}" aria-label="غيّر ${l}">غيّر</button></div>`;
  let h = '', pay = k === 'car' ? 'cpay2' : 'cpay', note = k === 'car' ? 'cnote' : 'mnote', pid = k === 'car' ? 'cprice' : 'mprice';
  if (k === 'bring') {
    const on = catsOn(), l = on.map(gStop), T = Math.round(sum(l, x => x.cost)), L = +(S.settings.new_client_limit ?? 150);
    h = l.map((x, i) => stopView(x, l.length > 1 ? i + 1 : 0, `<button data-wgo="${i + 1}" aria-label="غيّر ${gCat(on[i]).t}">غيّر</button>`) + `<div class="gsum">${gSum(on[i], gRead(on[i]))}</div>`).join('')
      + `<button class="add" data-wgo="0">+ مكان تاني</button><div class="bill"><div class="due"><span>إجمالي الطلبات <small>(من غير التوصيل)</small></span><b>${money(T)}</b></div></div>${T > L ? `<p class="hint" style="text-align:start">لأنه أكتر من ${money(L)}، هتحوّل للسواق مقدم قبل ما يشتري</p>` : ''}` + row('هيوصل فين', val('to'), on.length + 1);
  } else if (k === 'send') {
    h = row('هتبعت', Array.from({length: rowsN('nit')}, (_, i) => val('it' + i)).filter(Boolean).join('، '), 0) + row('الحجم', (SIZE[f.size] || [''])[0] + (f.frag ? '، قابلة للكسر' : ''), 1) + row('من', val('from'), 2) + row('إلى', `${val('to')}، ${val('rcv')}`, 3) + row('إمتى', f.when === 'later' ? new Date(val('pat')).toLocaleString('ar-EG-u-nu-latn', {weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit'}) : 'دلوقتي', 4) + row('هيدفع', f.payer === 'receiver' ? 'اللي هيستلم' : 'أنا', 5);
  } else h = row('الحجز', f.occ || 'زفة فرح', 0) + row('الميعاد', `${dayName(val('cdate') || dstr(new Date()))}، ${t12(val('ctime') || '19:00')}`, 1) + row('من', val('cfrom'), 2) + row('إلى', val('cto'), 3) + row('كام عربية', String(+f.ccount || 1), 4);
  const miss = f.miss || 'call';
  return `<div class="rvs">${h}</div>${k === 'bring' ? `<label>لو حاجة مش موجودة؟</label><div class="seg wrap">${Object.entries(MISS).map(([m, l]) => `<button data-miss="${m}" aria-pressed="${miss === m}">${l}</button>`).join('')}</div>` : ''}
    ${k === 'send' && f.payer === 'receiver' ? '' : paySeg(pay)}
    ${fold('wopt', '✏️', 'تحديد سعر أو كتابة ملاحظة', priceField(pid, k === 'car' ? 'car' : 'moto', k === 'car' ? 'هتدفع كام للعربية الواحدة؟' : 'هتدفع كام للتوصيل؟') + `<label for="${note}">ملاحظة للسواق</label><textarea id="${note}" maxlength="500">${fv(note)}</textarea>`, 'اختياري')}`;
}
function wizard() {
  const st = wizSteps(), i = Math.min(Math.max(0, +S.f.w || 0), st.length - 1), x = st[i];
  return `<div class="wz"><div class="wz-top"><button class="back" data-act="w-back">→ رجوع</button><small>${i + 1} من ${st.length}</small></div><div class="wz-bar" aria-hidden="true"><i style="width:${Math.round((i + 1) / st.length * 100)}%"></i></div>
    <div class="card"><h2>${x.t}</h2>${x.h ? `<p class="sub">${x.h}</p>` : ''}${x.b}
    <button class="btn" data-act="${x.end ? (S.cView === 'car' ? 'send-car' : 'send-moto') : 'w-next'}">${x.end ? 'ابعت الطلب' : 'التالي'}</button></div></div>`;
}
function missBox(r) {
  if (r.stage !== 1 || !r.nf_at) return '';
  const nf = S.updates.filter(u => u.author_id === r.driver_id && (u.text || '').startsWith('🔎')).pop(); if (!nf) return '';
  if (S.updates.some(u => u.author_id === S.me.id && new Date(u.created_at) > new Date(nf.created_at))) return '';
  return `<div class="card push"><b>${esc(nf.text.split('. أجيب')[0])}</b><p class="sub">السواق مستني ردك</p><button class="btn" data-act="say" data-t="هات بديل قريب منها">هات بديل قريب</button><button class="btn alt" data-act="say" data-t="كمّل من غيرها">كمّل من غيرها</button><p class="hint">لو مبقتش محتاج الطلب، الغيه من تحت ومش هيتحسب عليك</p></div>`;
}
function comeBox(r) {
  if (!r.arrived_at || r.received_at || r.delivered_at || S.updates.some(u => u.author_id === S.me.id && new Date(u.created_at) > new Date(r.arrived_at))) return '';
  return '<div class="card push"><b>🏠 السواق بيقول إنه وصلك</b><p class="sub">رد عليه علشان يعرف إنك شفته</p><button class="btn" data-act="say" data-t="نازلك حالاً">نازلك حالاً</button><button class="btn alt" data-act="say" data-t="مش شايفك، انت فين؟">مش شايفك، انت فين؟</button></div>';
}
function pickBox() {
  return `<label class="att ${files.pick ? 'has' : ''}" style="display:flex;margin-top:12px">${files.pick ? '✅ الصورة جاهزة (دوس لو عاوز تغيّرها)' : '📷 صوّر الحاجة قبل ما تاخدها'}<input type="file" accept="image/*" data-file="pick"></label><button class="btn" data-act="picked">استلمت الحاجة ✅</button>`;
}
function recvBox(q) {
  if (q.kind === 'car' || q.mode !== 'send' || q.return_at || q.delivered_at) return '';
  return `${callLink(q.recv_phone, 'اتصل بالمستلم')}<details class="ns" data-fold="ret" ${(S.folds || {}).ret ? 'open' : ''}><summary>المستلم مش موجود أو رفض؟</summary><p class="sub">كلّمه الأول. لو مفيش فايدة رجّع الحاجة للعميل، وأجرتك زي ما هي</p><input id="rtw" maxlength="200" value="${fv('rtw')}" aria-label="حصل إيه؟" placeholder="مثلاً: مبيردش على الموبايل"><button class="btn bad" data-act="return">هرجّع الحاجة للعميل</button></details>`;
}
function driverTrip(q) {
  const nt = nowTxt(q), later = isLater(q), send = q.kind === 'moto' && q.mode === 'send', last = S.updates.filter(u => u.author_id !== S.me.id && u.text).pop();
  const step = q.chg_status === 'wait' && q.stage < 2 ? chgCard(q) : later ? '' : q.need_deposit && !q.deposit_ok ? confirmBox(q) : canStart(q) ? `<button class="btn" data-act="say" data-t="${START}">🚀 ابدأ الرحلة</button>` : q.stage < 2 && +q.item_cost > 0 ? buyBox(q) : q.stage < 2 ? (send ? pickBox() : '<button class="btn" data-act="stage">✅ وصلت للعميل واتحركنا</button>') : recvBox(q) + (incWait(q) ? fixBox(q) : backBox(q, true) + deliverBox(q) + (['sent', 'ok'].includes(q.back_status) ? '' : fixBox(q)));
  const due = dueNow(q);
  return `<div class="card trip"><div class="trip-h"><div class="av">${ini(q.client?.name)}</div><div class="who"><b>${esc(q.client?.name)}</b><br><small>${trust(q)}</small></div></div>
    ${later ? '' : nudgeWarn(q)}
    <div class="now">${q.delivered_at || q.buy_ask_status === 'wait' || q.chg_status === 'wait' ? '' : `<small>${turn(q)?.[0] === 'd' ? '👈 خطوتك دلوقتي' : 'خطوتك الجاية'}</small><b>${nt[0]}</b><span>${nt[1]}</span>`}${step}${noAnswerBox(q)}</div>
    ${last ? `<p class="lastm"><small>آخر رسالة من العميل</small>${esc(last.text)}</p>` : ''}
    ${msgBox(q, !later && !q.received_at && !q.delivered_at && started(q) && !(q.need_deposit && !q.deposit_ok))}</div>
    ${fold('ord', '📦', 'الطلب', route(q), '', q.stage < 2 && !(shopOn(q) && !canStart(q) && step.includes('shp')))}
    ${fold('money', '💵', 'الفلوس', tripMoney(q), due > 0 ? `${q.delivered_at && !q.dispute ? 'استلمت' : 'هتستلم'} ${money(due)}` : '')}
    ${q.client_lat ? `<a class="btn alt" href="https://www.google.com/maps?q=${q.client_lat},${q.client_lng}" target="_blank" rel="noopener">🗺️ مكان العميل على الخريطة</a>` : ''}
    ${fold('msgs', '💬', 'الرسايل اللي فاتت', S.updates.length ? `<ol class="tl">${updList(q)}</ol>` : '', String(S.updates.length))}
    ${cancelBox(q)}`;
}
function offerBox(r) {
  const id = esc(r.id), p = S.myOffers[r.id];
  return `<p class="tag ok">قدّمت بـ ${money(p)} (هتاخد ${money(dNet(p, r))})، مستني رد العميل</p>
    <details class="ns" data-fold="of-${id}" ${(S.folds || {})['of-' + r.id] ? 'open' : ''}><summary>عدّل سعرك أو اسحبه</summary><div class="pf"><input id="bid-${id}" data-bid="${id}" type="number" inputmode="decimal" step="0.5" value="${fv('bid-' + r.id)}" placeholder="السعر الجديد" aria-label="السعر الجديد"><div class="pay-out" id="net-${id}">${netOut(+S.f['bid-' + r.id] || 0, r)}</div></div>
    <div class="row" style="margin-top:8px"><button class="btn sm" data-act="offer-edit" data-id="${id}">عدّل السعر</button><button class="btn sm bad" data-act="offer-drop" data-id="${id}">اسحب عرضي</button></div></details>`;
}
function heldAdmin() {
  const l = S.held || []; if (!l.length) return '';
  const T = {not_received: 'العميل بيقول الطلب موصلوش', not_paid: 'السواق بيقول ماستلمش الفلوس', stuck: 'محدش أكد إن المشوار خلص'};
  return `<div class="card bad-card"><h3>⚖️ خلافات مستنية قرارك (${l.length})</h3><p class="sub">كلّم الطرفين الأول، وبعدها اقفل المشوار</p>${l.map(r => { const b = (h, t, c) => `<button class="btn sm ${c}" data-act="a-close" data-id="${esc(r.id)}" data-how="${h}">${t}</button>`;
    return aRow(r, `<span class="tag bad">${T[r.dispute] || ''}</span> <small>${esc(r.dispute_note || '')} · ${when(r.dispute_at)}</small>`, b('cash', 'وصل واتدفع كاش', '') + b('vf', 'وصل، محفظة إلكترونية', 'alt') + b('cancel_d', 'الغيه، السواق غلطان', 'bad') + b('cancel_c', 'الغيه، العميل غلطان', 'bad')); }).join('')}</div>`;
}
function heldNag() {
  const n = (S.held || []).length;
  return n ? `<div class="card push"><b>⚖️ ${n === 1 ? 'خلاف مستني' : n + ' خلافات مستنية'} قرارك</b><div class="row"><button class="btn sm" data-tab="live">افتح</button></div></div>` : '';
}

// ---------- العميل ----------
// ---------- صفحة العميل: الرئيسية، طلباتي، حسابي ----------
const cliOn = () => S.me?.role === 'client' && !!S.me.name && !!S.person && !S.editMe && S.cView !== 'join';
// طلب موتوسيكل شغال دلوقتي: مينفعش يطلب غيره لحد ما يخلص (نفس قاعدة البيانات)
const motoBusy = () => (S.trips || []).some(r => r.kind === 'moto' && !r.dispute && !isLater(r));
function clientHome(top) {
  const busy = motoBusy(); if (busy && ['bring', 'moto'].includes(S.cView)) S.cView = 'home';
  if (inWiz()) return wizard();
  const b = (go, ic, t, s) => `<button class="pickw" data-start="${go}">${ic}<span><b>${t}</b><small>${s}</small></span></button>`;
  const seen = new Set(), again = (S.hist || []).filter(r => { const k = [r.kind, r.mode, r.what, r.to_text].join('|'); return r.status === 'done' && !seen.has(k) && seen.add(k); }).slice(0, 3);
  return `<div class="hgreet"><b>${greet()}</b></div>${top}${tripStrip()}<div class="sec">عاوز إيه النهارده؟</div>
    <div class="bigw">${busy ? '' : b('bring', `<svg viewBox="0 0 120 80" aria-hidden="true">${L_BAG}</svg>`, 'هاتلي حاجة', 'خضار، دوا، طلبات البيت')}${b('send', `<svg viewBox="0 0 120 80" aria-hidden="true">${L_BOX}</svg>`, 'وصّل حاجة', busy ? 'في ميعاد تاني، لأن عندك طلب شغال' : 'من عندك لأي مكان')}${b('car', `<svg viewBox="0 34 200 86" aria-hidden="true">${CAR_ART}</svg>`, 'احجز عربية', 'فرح أو مشوار خاص أو سفر')}</div>
    ${again.length ? `<div class="sec">اطلب تاني بسرعة</div>${again.map(r => `<button class="tstrip" data-act="again" data-id="${esc(r.id)}"><span class="ti" aria-hidden="true">${kindIc(r)}</span><span class="tw"><b>${esc(r.what || r.occasion || '')}</b><small>إلى ${esc(r.to_text)}</small></span><i>اطلبه</i></button>`).join('')}` : ''}
    ${statsBar('client')}`;
}
const kindIc = r => r.kind === 'car' ? '🚗' : r.mode === 'send' ? '📦' : '🛍️';
function ordersPage() {
  const day = r => new Date(r.done_at || r.cancelled_at || r.created_at).toLocaleDateString('ar-EG-u-nu-latn', {weekday: 'long', day: 'numeric', month: 'long'});
  const past = S.hist || [], live = S.trips || [];
  return `<div class="hgreet"><b>طلباتي</b></div>
    ${live.length ? `<div class="sec">الشغالة دلوقتي</div>${live.map(stripBtn).join('')}` : ''}
    ${past.length ? `<div class="sec">اللي فاتت</div>${past.map(r => { const ok = r.status === 'done'; return `<div class="card oc"><div class="oh"><span class="ti" aria-hidden="true">${kindIc(r)}</span><div><b>${esc(r.what || r.occasion || '')}</b><small>${day(r)}</small></div><span class="tag ${ok ? 'ok' : ''}">${ok ? 'خلص' : 'اتلغى'}</span></div>
      <p>${esc(r.from_text)} ← ${esc(r.to_text)}</p>
      <div class="of">${ok && r.price ? `<span><small>${r.payer === 'receiver' ? 'المستلم دفع' : 'دفعت'}</small><b>${money(billTot(r))}</b></span>` : ''}${r.driver?.name ? `<span><small>السواق</small><b>${esc(r.driver.name.split(' ').slice(0, 2).join(' '))}</b></span>` : ''}</div><div class="row">${rcBtn(r)}<button class="btn sm alt" data-act="again" data-id="${esc(r.id)}">اطلبه تاني</button></div>${ok && r.back_status ? `<p class="hint" style="text-align:start">${backTxt(r)}</p>` : ''}${r.cancel_fee > 0 ? `<p class="hint" style="text-align:start">السواق كان راح، فعليك التوصيل ${money(r.cancel_fee)}${r.cancel_fee_at ? ' (اتدفع ✅)' : ''}</p>` : ''}</div>`; }).join('')}${S.hMore ? '<button class="btn alt" data-act="h-more">شوف طلبات أقدم</button>' : ''}` : ''}
    ${live.length || past.length ? '' : '<div class="card center"><h2>لسه ماطلبتش حاجة</h2><p class="sub">أول طلب ليك هيظهر هنا، وتقدر تكرره بدوسة</p><button class="btn" data-act="dtab" data-t="jobs">اطلب دلوقتي</button></div>'}`;
}
// يملا الطلب القديم تاني، ويفتح على أول حاجة لازم تتكتب من جديد
function orderAgain(r) {
  const busy = motoBusy(); if (busy && r.kind !== 'car' && r.mode !== 'send') return toast('عندك طلب شغال، استنى لما يخلص أو الغيه الأول');
  const f = S.f, put = o => Object.entries(o).forEach(([k, v]) => { if (v != null && v !== '') f[k] = String(v); });
  Object.keys(f).forEach(k => { if (/^(s[paic]\d|it\d|nst|nit|from|to|rcv|rph|payer|pat|mprice|mnote|size|frag|when|miss|w|wret|cfrom|cto|cnote|cprice|ccount|cdate|ctime|occ|cats|g[a-z]-.+)$/.test(k)) delete f[k]; });
  if (r.kind === 'car') { put({occ: r.occasion, cfrom: r.from_text, cto: r.to_text, cnote: r.note}); f.w = 1; f.wret = 1; S.cView = 'car'; }
  else if (r.mode === 'send') {
    const it = (Array.isArray(r.items) && r.items.length ? r.items : [r.what]).slice(0, 5); f.nit = it.length; it.forEach((x, i) => put({['it' + i]: x}));
    put({size: r.size, from: r.from_text, to: r.to_text, rcv: r.receiver, payer: r.payer, mnote: r.note}); if (r.fragile) f.frag = true;
    f.w = f.size ? 3 : 1; if (busy) f.when = 'later'; else if (f.size) f.wret = 1; S.cView = 'send';
  } else {
    const st = Array.isArray(r.stops) && r.stops.length ? r.stops : [{place: r.from_text, items: r.what, cost: r.item_cost}]; f.cats = [];
    st.forEach(x => { const b = CATS[x.cat] ? x.cat : 'other'; let k = b, i = 2; while (f.cats.includes(k)) k = b + i++; f.cats.push(k); if (x.place !== CATS[b].any) f['gp-' + k] = [x.place, x.addr].filter(Boolean).join('، ').slice(0, 80); gLoad(k, x); });
    put({to: r.to_text, miss: r.if_missing, mnote: r.note}); S.cView = 'bring'; f.w = wizSteps().length - 1;
  }
  S.dTab = 'jobs'; S.sel = 'home'; S.cur = null; render(); scrollTo(0, 0);
}
function offerCard(o, r, best) {
  const g = hasGoods(r), n = (o.driver?.name || '').split(' ')[0], third = r.payer === 'receiver';
  const tags = `${r.client_price && +o.price === +r.client_price ? '<span class="tag ok">وافق على سعرك</span> ' : ''}${best.low === o.id ? '<span class="tag">الأرخص</span> ' : ''}${best.star === o.id ? '<span class="tag">الأعلى تقييم</span>' : ''}`;
  return `<div class="card oo"><div class="oh"><div class="av">${ini(o.driver?.name)}</div><div><b>${esc(o.driver?.name)}</b><small>${esc(o.driver?.vehicle_desc)}</small><small>${stars(o.driver?.rating, o.driver?.rating_count)}</small></div><p class="op"><b>${money(cTot(o.price, r))}</b><small>${third ? 'المستلم هيدفع' : g ? 'التوصيل' : 'هتدفع'}</small></p></div>
    ${tags.trim() ? `<p class="ot">${tags}</p>` : ''}${g ? `<p class="os"><span>الإجمالي مع الحاجات</span><b>حوالي ${money(billTot({...r, price: o.price}))}</b></p>` : ''}
    ${sameTime(r, o.driver_id) ? '<p class="hint" style="text-align:start">السواق ده اخترته لحجزك التاني في نفس الميعاد، اختار سواق غيره</p>' : `<button class="btn" data-act="accept" data-id="${esc(o.id)}" data-p="${esc(o.price)}">اختار ${esc(n)}</button>`}</div>`;
}
function offersList(r) {
  const l = S.offers; if (!l.length) return '';
  const min = Math.min(...l.map(o => +o.price)), lows = l.filter(o => +o.price === min), rated = l.filter(o => o.driver?.rating_count >= 3).sort((a, b) => b.driver.rating - a.driver.rating);
  const best = l.length < 2 ? {} : {low: lows.length === 1 ? lows[0].id : null, star: rated[0] && (!rated[1] || +rated[0].driver.rating > +rated[1].driver.rating) ? rated[0].id : null};
  return `${r.need_deposit ? '<p class="hint" style="text-align:start">بعد ما تختار، هتحوّل للسواق مقدم علشان يشتري الحاجات</p>' : ''}${l.map(o => offerCard(o, r, best)).join('')}`;
}
function client() {
  if (S.dTab === 'orders') return ordersPage();
  const r = S.cur, top = r ? '' : ((S.owes || []).some(o => o.id === S.lastCx?.id) ? '' : cxCard()) + oweCli() + clientRefunds() + backCards();
  if (!r && S.me.blocked) return top + tripStrip() + `<div class="card center"><h2>حسابك موقوف مؤقتاً</h2><p class="sub">عليك إنذارين، إما لأنك مردّتش على السواق أو لغيت مشاوير كتير بعد الاتفاق. علشان تقدر تطلب تاني ابعت شكوى للإدارة وهتكلّمك</p>
    ${adminMsg('ابعت شكوى للإدارة')}</div>`;
  const warn = S.me.strikes > 0 && !S.me.blocked ? `<div class="card push"><b>⚠️ خد بالك</b><p class="sub" style="margin-bottom:0">عليك إنذار، إما لأنك مردّتش على سواق أو لغيت مشاوير كتير بعد الاتفاق. إنذار كمان وحسابك هيتوقف</p></div>` : '';
  if (!r && oweStop()) return `<div class="hgreet"><b>${greet()}</b></div>` + top + tripStrip();
  if (!r) return clientHome(rcCard() + top + warn + (S.toRate ? rateCard(S.toRate, 'السواق ' + (S.toRate.driver?.name || '')) : ''));
  return backStrip() + turnBar(r) + (r.dispute ? heldCard(r) : clientTrip(r)) + oweCli() + clientRefunds() + backCards() + tripStrip();
}
// أجزاء ثابتة بتقسّم أي شاشة: سيكشن بعنوان وأيقونة، وخطوة مرقّمة في الفورم
const blk = (ic, t, body) => body ? `<section class="blk"><h4 class="blk-h"><span aria-hidden="true">${ic}</span>${t}</h4>${body}</section>` : '';
const stp = (n, t, body, opt) => `<section class="stp"><div class="stp-h"><i>${n}</i><b>${t}</b>${opt ? '<small>اختياري</small>' : ''}</div>${body}</section>`;
const paySeg = k => `<label>هتدفع إزاي؟</label><div class="seg"><button data-cp="${k}" data-v="cash" aria-pressed="${S.f[k] !== 'vf'}">💵 كاش للسواق</button><button data-cp="${k}" data-v="vf" aria-pressed="${S.f[k] === 'vf'}">📱 محفظة إلكترونية</button></div>`;
// ---------- الدور على مين؟ ليبل واحد للطرفين، بيتحسب بنفس الطريقة عند الاتنين ----------
const noReply = (r, t) => !S.updates.some(u => u.author_id === r.client_id && new Date(u.created_at) > new Date(t)); // العميل ماردّش من ساعتها
const nfWait = r => { if (r.stage !== 1 || !r.nf_at) return false; const nf = S.updates.filter(u => u.author_id === r.driver_id && (u.text || '').startsWith('🔎')).pop(); return !!nf && noReply(r, nf.created_at); };
// بترجّع [الدور على مين: c عميل، d سواق، a الإدارة، n محدش، الكلام عند العميل، الكلام عند السواق]
const START = '🚀 الرحلة بدأت';
const started = r => r.stage >= 2 || !!r.nf_at || !!r.buy_ask_status || !!r.arrived_at || S.updates.some(u => u.author_id === r.driver_id && u.text === START);
const canStart = r => r.status === 'accepted' && !isLater(r) && !(r.need_deposit && !r.deposit_ok) && !started(r);
function turn(r) {
  const car = r.kind === 'car', send = r.mode === 'send' && !car, it = send ? 'الحاجة' : 'الطلب';
  if (r.status === 'open') return S.offers?.length ? ['c', 'اختار السعر اللي يعجبك', ''] : ['d', 'مستنيين السواقين يبعتوا أسعارهم', ''];
  if (r.status !== 'accepted') return null;
  if (r.dispute) return ['a', 'مستنيين الإدارة تراجع وتقرر', 'مستنيين الإدارة تراجع وتقرر'];
  if (isLater(r)) return ['n', `مستنيين الميعاد: ${startTxt(r)}`, `مستنيين الميعاد: ${startTxt(r)}`];
  if (r.received_at && !r.delivered_at) return ['d', 'مستنيين السواق يأكد إنه سلّم', due0(r) ? 'أكّد إنك سلّمت' : 'أكّد إنك سلّمت واستلمت فلوسك'];
  if (r.delivered_at && !r.received_at) return ['c', car ? 'أكّد إن المشوار خلص' : r.return_at ? 'أكّد إن الحاجة رجعتلك' : send ? 'أكّد إن الحاجة وصلت' : 'أكّد إنك استلمت الطلب', car ? 'مستنيين العميل يأكد إن المشوار خلص' : 'مستنيين العميل يأكد الاستلام'];
  if (r.chg_status === 'wait' && r.stage < 2) return ['d', 'مستنيين السواق يشوف تعديل الأوردر', 'رد على تعديل الأوردر'];
  if (r.need_deposit && !r.deposit_ok) return r.dep_amount != null && !r.dep_denied ? ['d', 'مستنيين السواق يأكد إن الفلوس وصلته', depWhat(r) ? `العميل حوّلك ${depWhat(r)}، أكّد إنها وصلتك` : 'أكّد إن المقدم وصلك'] : r.dep_amount != null ? ['c', 'الفلوس موصلتش للسواق، راجع رقم العملية', 'مستنيين العميل يراجع التحويل'] : ['c', depPick(r) ? 'حوّل الفلوس للسواق' : 'اختار هتحوّل كام للسواق', 'مستنيين العميل يحوّل الفلوس'];
  if (canStart(r)) return ['d', 'مستنيين السواق يبدأ الرحلة', 'ابدأ الرحلة'];
  if (r.buy_ask_status === 'wait') return ['c', r.stage < 2 ? 'رد على السواق: التمن طلع أغلى' : 'رد على السواق: تمن الحاجات زاد', 'مستنيين العميل يرد على التمن'];
  if (nfWait(r)) return ['c', 'رد على السواق: في حاجة مش موجودة', 'مستنيين العميل يرد على الحاجة الناقصة'];
  if (shopWait(r).length) return ['c', 'رد على سؤال السواق', 'مستنيين رد العميل، كمّل باقي الحاجات'];
  if (r.arrived_at && noReply(r, r.arrived_at)) return ['c', 'السواق وصلك، رد عليه', 'مستنيين العميل يرد عليك'];
  if (r.return_at) return ['d', 'مستنيين السواق يرجّعلك الحاجة', 'رجّع الحاجة للعميل'];
  if (r.stage < 2) return car ? ['d', 'مستنيين السواق ييجيلك', 'روح للعميل'] : send ? ['d', 'مستنيين السواق ييجي يستلم الحاجة', 'روح استلم الحاجة'] : ['d', r.buy_ask_status === 'no' ? 'مستنيين السواق يلاقي تمن أقل' : 'مستنيين السواق يشتري الطلب', r.buy_ask_status === 'no' ? 'اشتري بتمن أقل، أو الغي المشوار' : 'اشتري الطلب'];
  return ['d', car ? 'مستنيين السواق يوصّلك' : send ? 'مستنيين السواق يسلّم الحاجة للمستلم' : 'مستنيين السواق يوصّل الطلب', car ? 'وصّل العميل وأكّد إن المشوار خلص' : `وصّل ${it} وأكّد التسليم`];
}
const due0 = r => dueNow(r) <= 0;
function turnBar(r) {
  const t = turn(r); if (!t) return '';
  const drv = S.me.role === 'driver', mine = t[0] === (drv ? 'd' : 'c');
  const who = mine ? 'الدور عليك' : t[0] === 'a' ? 'الدور على الإدارة' : t[0] === 'n' ? 'لسه بدري' : r.status === 'open' ? 'الدور على السواقين' : drv ? 'الدور على العميل' : 'الدور على السواق';
  return `<div class="turn ${mine ? 'mine' : 'wait'}"><i aria-hidden="true"></i><p><small>${who}</small><b>${esc(t[drv ? 2 : 1])}</b></p></div>`;
}
// خطوات المشوار عند العميل: الفلوس وصلت، الرحلة بدأت، وبعدين باقي الخطوات
function stepList(r, labels) {
  const pay = r.need_deposit && !r.deposit_ok, go = started(r), l = labels.map((t, i) => [i ? t : go ? 'الرحلة بدأت، ' + t : 'السواق يبدأ الرحلة', i < r.stage - 1 || !!r.received_at, !pay && i === r.stage - 1]);
  if (r.need_deposit) l.unshift([pay ? 'السواق يأكد إن الفلوس وصلته' : `السواق أكد إن ${money(r.dep_amount)} وصلته`, !pay, pay]);
  return `<ul class="steps">${l.map(([t, ok, now], i) => `<li class="${ok ? 'done' : now ? 'now' : ''}"><i>${ok ? '✓' : i + 1}</i>${t}</li>`).join('')}</ul>`;
}
function clientTrip(r) {
  const more = r.kind === 'car' || isLater(r) ? '<button class="btn alt" data-act="trip-open" data-id="home">اطلب حاجة تانية</button>' : '';
  if (r.status === 'open') return `${S.offers.length ? '' : `<div class="card center"><h2>بندوّر على ${r.kind === 'car' ? 'عربية' : 'سواق'}…</h2><p class="sub" style="margin:0">${S.push === 'on' ? 'تقدر تقفل التطبيق، وهيجيلك إشعار أول ما سواق يبعت سعره' : 'خليك فاتح، وأول ما سواق يبعت سعره هيظهرلك هنا'}</p><div class="dots"><i></i><i></i><i></i></div></div>`}
    ${offersList(r)}
    ${fold('ord', '📦', 'تفاصيل طلبك', route(r))}${more}
    <button class="btn bad" data-act="cancel">إلغاء الطلب</button>`;
  const d = r.driver || {}, labels = stageLabels(r), later = isLater(r);
  const act = (r.chg_status === 'wait' ? changeBox(r) : '') + (r.need_deposit && !r.deposit_ok ? depBox(r, d) : '') + askBox(r) + shopAsk(r) + missBox(r) + (later || turn(r)?.[0] !== 'd' ? '' : nudgeBox(r)) + comeBox(r) + (incWait(r) ? '' : backBox(r)) + receiveBox(r);
  const last = S.updates.filter(u => u.author_id !== S.me.id && u.text).pop();
  if (r.status !== 'accepted') return payBox(r);
  const prog = shopProg(r);
  return `${act.trim() ? `<div class="sec">${turn(r)?.[0] === 'c' ? '👈 مطلوب منك دلوقتي' : 'حالة المشوار'}</div>${act}` : ''}
    <div class="card"><div class="offer" style="margin:0;border:0;padding:0"><div class="av">${ini(d.name)}</div><div class="who"><b>${esc(d.name)}</b><small>${esc(d.vehicle_desc)}</small><small>${stars(d.rating, d.rating_count)}</small></div><div class="price">${money(billTot(r))}<small>${r.buy_ask_status === 'wait' || r.chg_status === 'wait' ? 'الإجمالي قبل التغيير' : hasGoods(r) ? 'الإجمالي بالحاجات' : r.payer === 'receiver' && !r.return_at ? 'المستلم هيدفع' : 'هتدفع'}</small></div></div>
    ${later ? `<p class="tag ok" style="margin-top:12px">📅 ميعادكم ${startTxt(r)}</p>` : prog ? '' : stepList(r, labels)}
    ${r.return_at ? '<p class="tag warn">↩️ السواق ماقدرش يسلّم، وراجعلك بالحاجة</p>' : ''}
    ${last ? `<p class="lastm"><small>آخر رسالة من السواق</small>${esc(last.text)}</p>` : ''}
    ${later || r.delivered_at || r.received_at ? '' : r.client_lat ? '<p class="tag ok">📍 مكانك اتبعت للسواق</p>' : '<button class="btn alt" data-act="loc">📍 ابعت مكاني للسواق</button>'}</div>
    ${prog}
    ${fold('msgs', '💬', 'كلّم السواق', msgBox(r) + `<ol class="tl">${updList(r)}</ol>`, S.updates.length ? nWord(S.updates.length, 'رسالة واحدة', 'رسالتين', 'رسايل', 'رسالة') : '')}
    ${fold('money', '💵', 'الحساب', payBox(r), money(billTot(r)))}
    ${fold('ord', '📦', 'تفاصيل طلبك', route(r))}
    ${more}${r.chg_status === 'wait' ? '' : changeBox(r)}${cancelBox(r)}`;
}
// طلب الموتوسيكل: «هاتلي حاجة» بالأماكن، و«وصّل حاجة» بالحاجات، كل واحدة في خانة ولحد 5
const ROWS = {nit: ['it']};
const rowsN = k => Math.min(5, Math.max(1, +S.f[k] || 1));
const SIZE = {small: ['صغيرة', 'تتشال في الإيد'], medium: ['وسط', 'زي شنطة'], large: ['كبيرة', 'محتاجة تتربط']};
const MISS = {call: 'كلّمني الأول', alt: 'هات بديل قريب منها', skip: 'متجيبهاش'};
const localDT = d => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const xBtn = (k, i, l) => `<button class="x" data-rdel="${k}" data-i="${i}" aria-label="${l}">✕</button>`;
// تمن الحاجات أكتر من الحد: العميل يحوّله للسواق محفظة إلكترونية قبل ما يشتري، والسواق يأكد إنه وصله
// العميل براحته: يحوّل نص تمن الحاجات + التوصيل، أو الحساب كله. والباقي كاش عند الاستلام
// الحاجات + التوصيل − المقدم. التمن الفعلي أول ما السواق يشتري، وقبلها التقريبي
const legacyVf = r => r.pay === 'vf' && !r.vf_direct;
const hasGoods = r => r.buy_total != null || +r.item_cost > 0;
const est = r => +(r.buy_ask_status === 'ok' ? r.buy_ask : r.item_cost) || 0;
// أثناء الشراء: اللي اتكتب سعره بتمنه الفعلي، والباقي بتقدير العميل. فوق المسموح مابينزلش غير لما العميل يوافق
function goodsLive(r) {
  if (r.stage !== 1 || r.status !== 'accepted' || !S.me || !shopOn(r)) return 0;
  const s = shopGet(r); if (!shopAll(r).some(x => x.st === 'no' || (x.st === 'ok' && +s.m[x.k].p > 0)) && !Object.values(s.t || {}).some(v => +v > 0)) return 0;
  const p = shopProj(r); return p > 0 && p <= buyCap(r) ? p : 0;
}
const goods = r => r.buy_total != null ? r2(r.buy_total) : goodsLive(r) || Math.ceil(est(r));
const depDel = r => legacyVf(r) ? 0 : cTot(r.price, r);
const depTotal = r => r2(goods(r) + depDel(r));
const depAmt = (r, half) => half ? Math.ceil(Math.ceil(est(r)) / 2) + depDel(r) : depTotal(r);
const goodsBase = r => Math.ceil(+r.item_cost || 0), moreOf = r => goodsBase(r) > 0 ? Math.max(0, r2(goods(r) - goodsBase(r))) : 0; // الزيادة عن اللي العميل قدّره
const lessOf = r => goodsBase(r) > 0 ? Math.max(0, r2(goodsBase(r) - goods(r))) : 0; // والعكس: طلعت أرخص
const billLine = r => `${moreOf(r) > 0 ? `الحاجات ${money(goodsBase(r))} + زيادة ${money(moreOf(r))}` : lessOf(r) > 0 ? `الحاجات ${money(goodsBase(r))} ناقص ${money(lessOf(r))}` : `الحاجات ${money(goods(r))}`} + التوصيل ${money(cTot(r.price, r))}`;
const billTot = r => r2(goods(r) + cTot(r.price, r));
// الفرق عند الاستلام: موجب = العميل يدفع، سالب = السواق يرجّع باقي (الحاجات طلعت أرخص من المقدم)
const dueRaw = r => legacyVf(r) && r.dep_amount == null ? cTot(r.price, r) : r2(depTotal(r) - (r.dep_amount != null && !r.dep_denied ? +r.dep_amount : 0));
const dueNow = r => Math.max(0, dueRaw(r));
const backNow = r => Math.max(0, r2(-dueRaw(r)));
// أقصى تمن السواق يشتري بيه من غير ما يسأل العميل (نفس حسبة قاعدة البيانات)
const overPct = () => +(S.settings.over_pct ?? 10);
const buyCap = r => Math.max(Math.ceil(r2((+r.item_cost || 0) * (100 + overPct()) / 100)), r.buy_ask_status === 'ok' ? +r.buy_ask : 0);
// حساب المشوار: نفس الجدول بالظبط عند العميل والسواق
function billBox(r, drv) {
  const real = r.buy_total != null, dep = r.dep_amount != null, back = backNow(r), due = dueNow(r);
  const img = real && S.updates.find(u => u.img_path && S.urls[u.img_path] && (u.text || '').startsWith('🧾 اشتريت'));
  const row = (l, v, c) => `<div${c ? ` class="${c}"` : ''}><span>${l}</span><b>${v}</b></div>`;
  const base = goodsBase(r), more = moreOf(r), less = lessOf(r);
  return `<div class="bill">${more > 0 ? row('الحاجات <small>(المتوقع)</small>', money(base)) + row('➕ زيادة في التمن', '+ ' + money(more), 'more') : less > 0 ? row('الحاجات <small>(المتوقع)</small>', money(base)) + row('➖ التمن طلع أقل', '− ' + money(less), 'less') : row(`الحاجات <small>${real ? '(التمن الفعلي)' : '(تقريباً)'}</small>`, money(goods(r)))}${legacyVf(r) ? '' : row('التوصيل', money(cTot(r.price, r)))}
    ${row('الإجمالي', money(depTotal(r)), 'sumr')}${dep ? row(`${drv ? (r.deposit_ok ? 'استلمت' : 'العميل حوّل') : 'حوّلت'} ${depWhat(r) || 'مقدم'} على المحفظة${r.deposit_ok ? ' ✅' : ' <small>(لسه متأكدش)</small>'}`, money(r.dep_amount)) : ''}
    ${back > 0 ? row(r.back_status ? BACK_ROW[r.back_status][drv ? 0 : 1] : drv ? 'رجّع للعميل كاش' : 'السواق يرجّعلك كاش', money(back), 'due') : row(drv ? (r.delivered_at && !r.dispute ? 'استلمت من العميل' : 'هتستلم من العميل') : r.received_at && !r.dispute ? 'دفعت للسواق' : 'هتدفع عند الاستلام', money(due), 'due')}</div>
    ${shopBill(r)}${img ? `<a class="btn sm alt" href="${esc(S.urls[img.img_path])}" target="_blank" rel="noopener">🧾 شوف صورة الفاتورة</a>` : ''}
    ${real ? '' : `<p class="hint" style="text-align:start">${drv ? `لو التمن طلع أكتر من ${money(buyCap(r))} لازم العميل يوافق قبل ما تشتري` : `الحساب النهائي بالتمن الفعلي اللي في الفاتورة. لو زاد عن ${money(buyCap(r))} السواق هيسألك قبل ما يشتري`}</p>`}`;
}
// باقي المقدم (5 ج فأكتر): كاش أو على المحفظة والعميل يأكد، أو العميل يسيبه للسواق
const BACK_ROW = {ask: ['رجّع للعميل', 'السواق يرجّعلك'], want: ['رجّع للعميل', 'السواق يرجّعلك'], denied: ['العميل بيقول الباقي موصلوش', 'الباقي لسه موصلكش'], sent: ['رجّعت للعميل، مستني يأكد', 'السواق بيقول رجّعلك'], ok: ['الباقي وصل للعميل ✅', 'الباقي وصلك ✅'], tip: ['العميل سابلك الباقي 🎁', 'سبت الباقي للسواق 🎁']};
const backHow = r => r.back_way === 'vf' ? 'محفظة إلكترونية' : 'كاش';
const backTxt = r => !r.back_status ? '' : r.back_status === 'ok' ? `الباقي ${money(r.back_amt)} رجع ${backHow(r)} ✅` : r.back_status === 'tip' ? `الباقي ${money(r.back_amt)} اتساب للسواق 🎁` : `الباقي ${money(r.back_amt)} لسه متأكدش`;
function backBox(r, drv) {
  const s = r.back_status, amt = money(r.back_amt), id = esc(r.id); if (!s) return '';
  const old = r.status === 'done' ? `<p class="hint" style="text-align:start">مشوار «${esc(r.what || '')}»</p>` : '';
  if (s === 'ok' || s === 'tip') return `<p class="tag ok">${BACK_ROW[s][drv ? 0 : 1]}: ${amt}${s === 'ok' ? ' ' + backHow(r) : ''}</p>`;
  if (!drv) {
    if (s === 'sent') return `<div class="card push"><b>💸 السواق بيقول رجّعلك الباقي ${amt} ${backHow(r)}</b>${old}${r.back_ref ? `<p class="sub">رقم العملية <b dir="ltr">${esc(r.back_ref)}</b>. اتأكد من رسالة التحويل الأول</p>` : ''}<div class="row"><button class="btn" data-act="back-yes" data-id="${id}">وصلني ✅</button><button class="btn bad" data-act="back-no" data-id="${id}">موصلنيش ❌</button></div></div>`;
    if (s === 'denied') return `<div class="card"><p class="tag warn">🔎 قلت إن الباقي ${amt} موصلكش، والإدارة بتراجع</p>${old}${callLink(r.driver?.phone, 'اتصل بالسواق')}</div>`;
    return `<div class="card push"><b>💵 ليك باقي ${amt} عند السواق</b>${old}<p class="sub">${s === 'ask' ? 'الحاجات طلعت أرخص من اللي حوّلته. عاوز الباقي ولا تسيبه للسواق؟' : 'السواق هيرجّعهولك كاش أو على المحفظة. أول ما يوصلك هنسألك تأكّد'}</p>
      ${s === 'ask' ? `<button class="btn" data-act="back-want" data-id="${id}">عاوز الباقي يرجعلي</button>` : callLink(r.driver?.phone, 'اتصل بالسواق')}<button class="btn alt" data-act="back-tip" data-id="${id}">🎁 مسامح، سيبه للسواق</button></div>`;
  }
  if (s === 'sent') return `<div class="card"><p class="tag">⏳ رجّعت الباقي ${amt} ${backHow(r)}، مستنيين العميل يأكد</p>${old}</div>`;
  const ph = payTo(r.client);
  return `<div class="card push" style="margin:12px 0"><b>💵 رجّع للعميل الباقي ${amt}</b>${old}${s === 'denied' ? '<p class="tag bad">❌ العميل بيقول الباقي موصلوش، والإدارة بتراجع</p>' : ''}
    <p class="sub">${s === 'ask' ? 'العميل لسه ماختارش ياخده ولا يسيبهولك. لو معاك فكة اديهاله وانت بتسلّم' : `العميل عاوز الباقي. اديهوله كاش أو حوّله${r.status === 'done' ? '، علشان تقدر تاخد طلبات جديدة' : ''}`}</p>
    <button class="btn" data-act="back-cash" data-id="${id}">اديتهوله كاش ✅</button>
    ${ph && s !== 'ask' ? `<details class="ns" data-fold="bvf" ${(S.folds || {}).bvf ? 'open' : ''}><summary>هحوّله على محفظته</summary><div class="vf">رقم العميل:<div class="num" dir="ltr">${esc(ph)}</div><button class="btn sm alt" data-act="copy" data-t="${esc(ph)}">انسخ الرقم</button></div>
    <label for="bref-${id}">بعد ما تحوّل اكتب رقم العملية</label><div class="row"><input id="bref-${id}" inputmode="numeric" maxlength="40" value="${fv('bref-' + r.id)}" placeholder="من رسالة التحويل"><button class="btn sm" data-act="back-vf" data-id="${id}" style="flex:0 0 auto">حوّلته ✅</button></div></details>` : ''}</div>`;
}
const backCards = drv => (S.backs || []).map(r => backBox(r, drv)).join('');
// ---------- رحلة الشراء صنف صنف ----------
// r.shop = {m: {'مكان-صنف': {n, q, p, no}}, t: {'مكان': إجمالي الفاتورة}} بيكتبها السواق، و r.shop_q أسئلته وردود العميل
const shopOn = r => r.kind === 'moto' && (r.mode || 'bring') === 'bring' && Array.isArray(r.stops) && r.stops.length > 0 && +r.item_cost > 0;
const shopL = x => Array.isArray(x.list) && x.list.length ? x.list : [{n: x.items || '', q: 1, one: 1, p: x.cost}];
const shopIt = (r, k) => { const [i, j] = k.split('-'); return shopL(r.stops[i])[j]; };
// اللي السواق علّمه بيتحفظ على موبايله الأول، وبعدها يتبعت. فلو النت قطع مفيش حاجة بتضيع
const SHK = 'wd-shop-';
let shT, shBusy = null;
function shopGet(r) {
  if (S.me.role === 'driver' && r.status === 'accepted' && r.stage === 1) {
    if (S.sh?.id !== r.id) { let v; try { v = JSON.parse(localStorage.getItem(SHK + r.id) || 'null'); } catch (e) {} S.sh = v ? {id: r.id, v} : null; }
    if (S.sh) return S.sh.v;
  }
  return r.shop || {};
}
function shopSet(r, fn) {
  const o = shopGet(r), v = JSON.parse(JSON.stringify({m: o.m || {}, t: o.t || {}, d: o.d || {}})); fn(v);
  S.sh = {id: r.id, v}; try { localStorage.setItem(SHK + r.id, JSON.stringify(v)); } catch (e) {}
  clearTimeout(shT); shT = setTimeout(shopPush, 1200);
}
const shopDrop = id => { S.sh = null; try { localStorage.removeItem(SHK + id); } catch (e) {} };
// بترجّع true لو كل حاجة وصلت
async function shopPush() {
  clearTimeout(shT); if (shBusy) await shBusy; if (!S.sh) return true;
  const one = S.sh;
  shBusy = (async () => {
    let error; try { ({error} = await sb.rpc('shop_save', {p_req: one.id, p_shop: one.v})); } catch (e) { error = e; }
    if (!error) { if (S.cur?.id === one.id) S.cur.shop = one.v; if (S.sh === one) shopDrop(one.id); return true; }
    if (netErr(error)) return false;
    console.error(error); shopDrop(one.id); toast(/[\u0600-\u06FF]/.test(error.message || '') ? error.message : 'العلامات ماتحفظتش، راجعها'); refresh(); return false;
  })();
  try { return await shBusy; } finally { shBusy = null; }
}
async function shopFlush() {
  for (let n = 0; n < 4; n++) { const ok = await shopPush(); if (!ok) { if (S.sh) toast('📡 النت فاصل. علاماتك محفوظة، جرّب تاني لما يرجع'); return false; } if (!S.sh) return true; }
  return !S.sh;
}
// حالة الصنف: ok اشتراه، no من غيره، wait مستني رد العميل، والفاضي لسه
function shopSt(r, i, j) {
  const k = i + '-' + j, m = shopGet(r).m?.[k], a = (r.shop_q || {})[k];
  return m ? m.no ? 'no' : 'ok' : a?.a === 'skip' ? 'no' : a && !a.a && r.stage === 1 ? 'wait' : '';
}
const shopAll = r => r.stops.flatMap((x, i) => shopL(x).map((it, j) => ({i, j, k: i + '-' + j, x: it, st: shopSt(r, i, j)})));
const shopWait = r => r.stage === 1 && r.status === 'accepted' && r.kind === 'moto' && r.shop_q && shopOn(r) ? shopAll(r).filter(x => x.st === 'wait') : [];
const shopGot = r => shopOn(r) ? shopAll(r).filter(x => x.st === 'ok').map(x => x.x.n) : [];
const itEst = x => +x.p > 0 ? r2(x.p * (+x.q || 1)) : 0;
const shopQty = x => x.one ? '' : x.c ? `العدد ${+x.c}، وزن الواحدة ${kgTxt(r3(x.q / x.c))}` : x.u === 'kg' ? kgTxt(+x.q) : 'العدد ' + (+x.q);
const placeAll = (r, i) => shopAll(r).filter(x => x.i === i);
function placeSum(r, i) { const s = shopGet(r); return s.t?.[i] != null ? +s.t[i] || 0 : r2(sum(placeAll(r, i).filter(x => x.st === 'ok'), x => +s.m[x.k].p || 0)); }
// ناقص إيه علشان المكان يخلص
function placeBad(r, i) {
  const s = shopGet(r), l = placeAll(r, i), left = l.filter(x => x.st !== 'ok' && x.st !== 'no'), ok = l.filter(x => x.st === 'ok');
  if (left.length) return left[0].st === 'wait' ? `استنى رد العميل على «${left[0].x.n}»` : `لسه «${left[0].x.n}»: علّم عليها لو اشتريتها، أو ابعت للعميل`;
  if (!ok.length) return '';
  if (s.t?.[i] != null) return +s.t[i] > 0 ? '' : 'اكتب إجمالي فاتورة المكان';
  const np = ok.find(x => !(+s.m[x.k].p > 0)); return np ? `اكتب دفعت كام في «${np.x.n}»` : '';
}
const shopSum = r => r2(sum(r.stops.map((x, i) => i), i => placeSum(r, i)));
// المتوقع: اللي اشتراه بتمنه، واللي لسه بتقدير العميل. علشان يستأذن قبل ما يكمّل مش بعد ما يدفع
function shopProj(r) {
  const s = shopGet(r);
  return r2(sum(r.stops.map((x, i) => i), i => {
    const l = placeAll(r, i), lump = +s.t?.[i] > 0, left = l.filter(x => x.st !== 'no' && (x.st !== 'ok' || !(lump || +s.m[x.k].p > 0)));
    return placeSum(r, i) + sum(left, x => itEst(x.x)) + (left.some(x => !itEst(x.x)) ? +r.stops[i].est || 0 : 0);
  }));
}
const placeCnt = (r, i) => { const l = placeAll(r, i).filter(x => x.st !== 'no'), n = l.filter(x => x.st === 'ok').length; return !placeBad(r, i) ? '✅ خلص' : `${n} من ${l.length}`; };
const shopLeft = r => { const bad = r.stops.map((x, i) => placeBad(r, i)).filter(Boolean); return bad[0] || ''; };
const SHQ = ['ملقتهاش، أجيب نوع تاني؟', 'لقيتها أغلى، أجيبها؟', 'ملقتهاش خالص، أكمّل من غيرها؟'];
const SHA = {take: 'تمام، هاتها', alt: 'هات بديل قريب منها', skip: 'كمّل من غيرها'};
function shopRow(r, o, lump) {
  const {k, x, st} = o, m = shopGet(r).m?.[k], a = (r.shop_q || {})[k], est = itEst(x), late = a && minsSince(a.at) >= 5;
  const free = r.if_missing === 'skip' || (a && (a.a || late)), op = S.nk === k;
  const ans = !a ? '' : a.a ? `<p class="shq ok"><small>${esc(a.t)}</small>العميل: <b>${esc(a.a === 'text' ? a.r : SHA[a.a])}</b></p>` : st === 'wait' ? `<p class="shq"><small>${esc(a.t)}</small>⏳ مستني رد العميل${late ? '. اتأخر، كلّمه أو كمّل من غيرها' : ''}</p>` : '';
  const head = `<div class="shi-h"><button type="button" class="shck" data-shm="${k}" aria-pressed="${st === 'ok'}" aria-label="اشتريت ${esc(x.n)}">✓</button><p><b>${esc(x.n)}</b><small>${[shopQty(x), est ? `العميل مقدّرها ${money(est)}` : ''].filter(Boolean).join('<br>')}</small></p></div>`;
  if (st === 'no') return `<div class="shi no">${head}<p class="shq"><b>من غيرها</b>، مش هتدخل في الحساب</p>${m ? `<button type="button" class="back" data-shno="${k}">رجّعها</button>` : ''}</div>`;
  const price = st !== 'ok' || lump ? '' : `<div class="shp"><label for="sp-${k}">دفعت فيها كام؟</label><input id="sp-${k}" data-shp="${k}" type="number" inputmode="decimal" min="0" step="0.5" value="${m.p ?? ''}" placeholder="بالجنيه"></div>`;
  const note = st === 'ok' ? '' : op ? `<div class="shn"><label for="shn">ملحوظة للعميل عن «${esc(x.n)}»</label><div class="qs">${SHQ.map(t => `<button type="button" data-fill="shn" data-v="${t}">${t}</button>`).join('')}</div><input id="shn" maxlength="200" value="${fv('shn')}" placeholder="أو اكتب بنفسك"><button class="btn" data-act="shop-note" data-k="${k}">ابعت للعميل</button><button type="button" class="back" data-shn="${k}">إلغاء</button></div>`
    : `<div class="shb"><button type="button" class="btn sm alt" data-shn="${k}">✍️ ${a ? 'ابعت ملحوظة تانية' : 'ملحوظة للعميل'}</button>${free ? `<button type="button" class="btn sm alt" data-shno="${k}">كمّل من غيرها</button>` : ''}</div>`;
  return `<div class="shi ${st}">${head}${ans}${price}${note}</div>`;
}
function shopPlaces(r) {
  const s = shopGet(r), first = r.stops.findIndex((x, i) => placeBad(r, i)), many = r.stops.length > 1;
  return r.stops.map((x, i) => {
    const key = `sh-${r.id}-${i}`, on = (S.folds || {})[key] ?? (i === first || !many), lump = s.t?.[i] != null, l = placeAll(r, i), got = l.filter(o => o.st === 'ok').length;
    return `<details class="shpl" id="shp-${i}" data-fold="${key}" ${on ? 'open' : ''}><summary><b>${many ? i + 1 + '. ' : ''}${stopName(x)}${x.addr ? `<small>${esc(x.addr)}</small>` : ''}</b><span id="sh-c-${i}">${placeCnt(r, i)}</span></summary>
      ${l.map(o => shopRow(r, o, lump)).join('')}
      ${lump ? `<div class="shp"><label for="st-${i}">إجمالي فاتورة المكان</label><input id="st-${i}" data-sht="${i}" type="number" inputmode="decimal" min="0" step="0.5" value="${+s.t[i] || ''}" placeholder="بالجنيه"></div>` : ''}
      ${got > 1 || lump ? `<button type="button" class="back" data-shlump="${i}">${lump ? 'اكتب سعر كل صنف لوحده' : '🧾 معاك فاتورة بالمجموع؟ اكتبها مرة واحدة'}</button>` : ''}
      <div class="gsum"><span>إجمالي المكان</span><b id="sh-t-${i}">${money(placeSum(r, i))}</b></div>
      ${many ? `<button class="btn alt" data-act="shop-done" data-i="${i}">خلصت المكان ده</button>` : ''}</details>`; }).join('');
}
const shopOver = r => shopProj(r) > buyCap(r);
const overTxt = r => `المتوقع بقى <b>${money(shopProj(r))}</b>، والمسموح ${money(buyCap(r))}. لازم العميل يوافق قبل ما تشتري الباقي`;
// بيقرا من نفس الحسبة، علشان الأرقام تتحدّث وهو بيكتب من غير ما الصفحة تتعاد
function shopSync(r) {
  const el = i => document.getElementById(i), put = (i, t) => { if (el(i)) el(i).innerHTML = t; };
  r.stops.forEach((x, i) => { put('sh-t-' + i, money(placeSum(r, i))); put('sh-c-' + i, placeCnt(r, i)); });
  const over = shopOver(r), left = shopLeft(r);
  put('sh-all', money(shopSum(r))); put('sh-left', esc(left)); put('sh-over', overTxt(r));
  if (el('sh-left')) el('sh-left').hidden = !left || over; if (el('buy-ok')) el('buy-ok').hidden = over || !!left; if (el('buy-ask')) el('buy-ask').hidden = !over;
}
function shopBox(q) {
  const call = q.client?.phone ? callLink(q.client.phone, 'العميل مردّش، اتصل بيه') : '', wait = q.buy_ask_status === 'wait', over = shopOver(q), left = shopLeft(q);
  const att = (k, t) => `<label class="att ${files[k] ? 'has' : ''}">${files[k] ? '✅ الصورة جاهزة (دوس لو عاوز تغيّرها)' : t}<input type="file" accept="image/*" data-file="${k}"></label>`;
  if (wait) return `<div class="card push shp0" style="margin:12px 0"><b>⏳ مستنيين العميل يوافق على ${money(q.buy_ask)}</b><p class="sub">ماتشتريش الباقي غير لما يرد. لو ماردّش 5 دقايق رقمه هيظهرلك، وتقدر تلغي من غير ما يتحسب عليك</p>${call}
    <details class="ns" data-fold="fixp" ${(S.folds || {}).fixp ? 'open' : ''}><summary>كتبت سعر غلط؟</summary>${shopPlaces(q)}<button class="btn alt" data-act="buy-ask">صلّح التمن</button></details></div>`;
  return `<div class="shp0"><p class="hint" style="text-align:start">دوس ✓ على كل حاجة تشتريها، واكتب دفعت فيها كام${q.if_missing ? `.<br>لو حاجة مش موجودة، العميل قال: <b>${MISS[q.if_missing] || ''}</b>` : ''}</p>${q.note ? `<p class="lastm"><small>ملحوظة العميل على الطلب</small>${esc(q.note)}</p>` : ''}
    ${q.buy_ask_status === 'ok' ? `<p class="tag ok">✅ العميل وافق على ${money(q.buy_ask)}</p>` : q.buy_ask_status === 'no' ? `<p class="tag bad">❌ العميل مش موافق على ${money(q.buy_ask)}</p><p class="sub">اشتري بتمن أقل، أو استنى العميل يغيّر الأوردر. ولو لغيت، ليك توصيلتك ${money(depDel(q))} عند العميل</p>` : ''}
    ${shopPlaces(q)}
    <div class="shend" id="sh-end"><div class="gsum"><span>إجمالي اللي اشتريته</span><b id="sh-all">${money(shopSum(q))}</b></div>
      <p class="hint" id="sh-left" ${!left || over ? 'hidden' : ''}>${esc(left)}</p>
      <div id="buy-ok" ${over || left ? 'hidden' : ''}>${att('rcpt', '📷 صوّر الفاتورة أو الحاجات')}<button class="btn" data-act="bought">اشتريت الطلب ✅</button></div>
      <div id="buy-ask" ${over ? '' : 'hidden'}><p class="tag warn" id="sh-over">${overTxt(q)}</p>${att('ask', '📷 صوّر السعر أو الحاجة في المحل')}<button class="btn" data-act="buy-ask">اسأل العميل الأول</button></div>${q.nf_at ? call : ''}</div></div>`;
}
// العميل: سؤال السواق عن صنف معيّن، والرد بزرار
function shopAsk(r) {
  if (r.chg_status === 'wait') return '';
  const many = shopOn(r) ? shopAll(r).filter(x => x.st !== 'no').length > 1 : false;
  return shopWait(r).map(({k, x}) => { const a = r.shop_q[k], bt = (c, s) => `<button class="btn ${s}" data-act="shop-reply" data-a="${c}" data-k="${k}" data-at="${esc(a.at)}">${SHA[c]}</button>`;
    return `<div class="card push"><b>🛒 ${esc(x.n)}</b>${shopQty(x) ? `<small class="shx">${shopQty(x)}</small>` : ''}<p class="shq"><small>السواق بيقول</small>${esc(a.t)}</p>${a.nf ? '' : bt('take', '')}${bt('alt', a.nf ? '' : 'alt')}${many ? bt('skip', 'alt') : '<p class="hint">دي آخر حاجة في الطلب. لو مبقتش محتاجها الغي الطلب من تحت</p>'}
      <details class="ns inc" data-fold="shr-${k}" ${(S.folds || {})['shr-' + k] ? 'open' : ''}><summary>عاوز تكتب رد تاني؟</summary><input id="shr-${k}" maxlength="200" value="${fv('shr-' + k)}" placeholder="مثلاً: هات اتنين بس" aria-label="ردك على السواق"><button class="btn alt" data-act="shop-reply" data-a="text" data-k="${k}" data-at="${esc(a.at)}">ابعت الرد</button></details></div>`; }).join('');
}
// العميل: بيتابع الشراء مكان مكان وصنف صنف
const placeDone = (r, i) => !!shopGet(r).d?.[i] && placeAll(r, i).every(x => x.st === 'ok' || x.st === 'no');
function shopProg(r) {
  if (r.stage !== 1 || !shopOn(r) || !started(r)) return '';
  const all = shopAll(r).filter(x => x.st !== 'no'), n = all.filter(x => x.st === 'ok').length, many = r.stops.length > 1; if (!all.length) return '';
  const at = r.stops.map((x, i) => i).filter(i => !placeDone(r, i)), now = at.find(i => placeAll(r, i).some(x => x.st)) ?? -1;
  const M = {ok: ['✅', 'اشتراها'], no: ['✖', 'من غيرها'], wait: ['❓', 'مستني ردك'], '': ['⚪', 'لسه']};
  return `<div class="card shlv"><div class="shpr"><p><b>🛒 السواق اشترى ${n} من ${all.length}</b></p><i><u style="width:${Math.round(n / all.length * 100)}%"></u></i></div>${r.stops.map((x, i) => { const dn = placeDone(r, i);
    return `<section class="${dn ? 'dn' : i === now ? 'on' : ''}"><p class="shlv-h"><b>${many ? i + 1 + '. ' : ''}${stopName(x)}</b>${dn ? '<span>✅ خلص منه</span>' : i === now ? '<span>بيشتري دلوقتي</span>' : ''}</p><ul>${placeAll(r, i).map(o => `<li class="${o.st}"><i aria-hidden="true">${M[o.st][0]}</i><span>${esc(o.x.n)}</span><small>${M[o.st][1]}</small></li>`).join('')}</ul></section>`; }).join('')}</div>`;
}
// اللي اتغيّر من آخر مرة: رسالة ونغمة عند العميل. «خلصت المكان» ليها رسالة وإشعار لوحدها
function shopNews(r, next) {
  if (JSON.stringify(next) !== JSON.stringify(r.shop)) S.shAt = {id: r.id, t: Date.now()};
  const old = r.shop || {}, m = next.m || {}, l = Object.keys(m).filter(k => !m[k].no && !(old.m?.[k] && !old.m[k].no)).map(k => m[k].n), dn = Object.keys(next.d || {}).some(k => !old.d?.[k]);
  r.shop = next; if (l.length && !dn) { toast('🛒 السواق اشترى: ' + l.join('، ')); ding(); }
}
// بعد الشراء: كل حاجة اتجابت بكام
function shopBill(r) {
  if (r.buy_total == null || !shopOn(r) || !r.shop?.m || !(shopSum(r) > 0)) return '';
  const d = r2(r.buy_total - shopSum(r));
  return `<details class="ns inc" data-fold="shb" ${(S.folds || {}).shb ? 'open' : ''}><summary>🧾 كل حاجة اتجابت بكام؟</summary>${r.stops.map((x, i) => stopView(x, r.stops.length > 1 ? i + 1 : 0, '', r, i)).join('')}${d ? `<p class="hint" style="text-align:start">التمن اتعدّل بعد الشراء: ${d > 0 ? 'زاد' : 'قل'} ${money(Math.abs(d))}</p>` : ''}</details>`;
}
// ---------- الفاتورة ----------
// كل أرقامها من المشوار نفسه بنفس حسبة «الحساب»، فمفيش رقم هنا يختلف عن اللي العميل دفعه
const rcNo = r => String(r.id).replace(/-/g, '').slice(0, 6).toUpperCase();
const rcQty = x => x.one ? '' : x.c ? `${+x.c} × ${kgTxt(r3(x.q / x.c))}` : x.u === 'kg' ? kgTxt(+x.q) : String(+x.q);
// السواق كتب إجمالي للمكان غير مجموع أصنافه (خصم أو كسور): الفرق يبان
function rcDiff(r, i, row) {
  const ok = placeAll(r, i).filter(x => x.st === 'ok'); if (!ok.length || ok.some(x => !(+r.shop.m[x.k]?.p > 0))) return '';
  const d = r2(placeSum(r, i) - sum(ok, x => +r.shop.m[x.k].p)); return d ? row(d < 0 ? 'خصم من المكان' : 'فرق في الفاتورة', (d < 0 ? '− ' : '+ ') + money(Math.abs(d))) : '';
}
const canRcpt = r => r.status === 'done' && +r.price > 0;
function receipt(r) {
  const adm = S.me.role === 'admin', c = adm ? r.client || {} : S.me, g = hasGoods(r), at = r.done_at || r.created_at, f = fees(r);
  const row = (l, v, k) => `<div class="rc-r${k ? ' ' + k : ''}"><span>${l}</span><b>${v}</b></div>`;
  const inf = (l, v) => v ? `<div><dt>${l}</dt><dd>${v}</dd></div>` : '';
  const sh = shopOn(r), got = sh && r.shop?.m && shopSum(r) > 0, fix = got && r.buy_total != null ? r2(r.buy_total - shopSum(r)) : 0;
  const places = Array.isArray(r.stops) && r.stops.length ? r.stops.map((x, i) => `<section class="rc-p"><h4>${stopName(x)}</h4><table>${i ? '' : '<thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th></tr></thead>'}<tbody>${shopL(x).map((o, j) => { const st = got ? shopSt(r, i, j) : '', p = +(r.shop?.m?.[i + '-' + j]?.p) || 0;
      return `<tr class="${st}"><td>${esc(o.n)}</td><td>${rcQty(o)}</td><td>${st === 'no' ? 'ماتجابش' : got && p ? money(p) : '—'}</td></tr>`; }).join('')}</tbody></table>${got ? rcDiff(r, i, row) + row('إجمالي ' + esc(x.place), money(placeSum(r, i)), 'pt') : ''}</section>`).join('')
    : `<section class="rc-p"><h4>${r.kind === 'car' ? '🚗 حجز عربية' : r.mode === 'send' ? '📦 توصيل حاجة' : '🛍️ الطلب'}</h4><p>${esc((Array.isArray(r.items) && r.items.length ? r.items.join('، ') : r.what) || r.occasion || 'مشوار')}</p></section>`;
  const T = cTot(r.price, r), svc = r2(T - r.price), dep = r.dep_amount != null && !r.dep_denied ? +r.dep_amount : 0, due = dueNow(r), back = backNow(r), who3 = r.payer === 'receiver' ? 'المستلم دفع' : adm ? 'العميل دفع' : 'دفعت';
  return `<article class="rcp" aria-label="فاتورة وديها"><header><img src="logo-full.png" alt="وديها" width="104" height="75"><div><b>فاتورة</b><small>رقم <span dir="ltr">${rcNo(r)}</span></small><small>${new Date(at).toLocaleDateString('ar-EG-u-nu-latn', {day: 'numeric', month: 'long', year: 'numeric'})}، ${hm(at)}</small></div></header>
    <dl>${inf('العميل', esc(c.name || ''))}${inf('الرقم', c.phone ? `<span dir="ltr">${esc(c.phone)}</span>` : '')}${inf('العنوان', esc(r.to_text || ''))}${r.kind === 'car' || r.mode === 'send' ? inf('من', esc(r.from_text || '')) : ''}${inf('السواق', esc(r.driver?.name || ''))}</dl>
    ${places}
    <section class="rc-t">${g ? row('إجمالي الحاجات', money(r2(goods(r) - fix))) : ''}${fix ? row('التمن اتعدّل بعد الشراء', (fix > 0 ? '+ ' : '− ') + money(Math.abs(fix))) : ''}${row(r.kind === 'car' ? 'المشوار' : 'التوصيل', money(r.price))}${svc > 0 ? row(`خدمة وديها <small>(${pctTxt(f.c)} من ${r.kind === 'car' ? 'المشوار' : 'التوصيل'})</small>`, money(svc)) : ''}${row('الإجمالي', money(billTot(r)), 'rtot')}</section>
    <section class="rc-y"><h4>اتدفع إزاي؟</h4>${dep ? row(`مقدم على المحفظة${depWhat(r) ? ` <small>(${depWhat(r)})</small>` : ''}${r.dep_ref ? `<small class="ref">رقم العملية <span dir="ltr">${esc(r.dep_ref)}</span></small>` : ''}`, money(dep)) : ''}${due > 0 ? row(`${who3} ${r.pay === 'vf' ? 'على المحفظة' : 'كاش للسواق'}${dep ? ' عند الاستلام' : ''}`, money(due)) : ''}${back > 0 ? row(r.back_status === 'tip' ? 'الباقي اتساب للسواق 🎁' : r.back_status === 'ok' ? `الباقي رجع ${backHow(r)}` : 'باقي للعميل عند السواق', money(back)) : ''}</section>
    <footer>شكراً إنك اخترت وديها</footer></article>`;
}
// الفاتورة صفحة لوحدها، ولو راح لأي مكان تاني بتتقفل لوحدها
const navAt = () => [S.dTab, S.aTab, S.pSel, S.cView, S.myPage, S.fbPage, S.editMe, S.me?.id].join('|');
const RCK = 'wd-rcpt';
function rcOpen(r) { S.rcpt = {r, at: navAt()}; try { if (S.me.role === 'client') localStorage.setItem(RCK, r.id); } catch (e) {} scrollTo(0, 0); }
function rcPage() {
  const r = S.rcpt.r, rate = S.me.role === 'client' && S.toRate?.id === r.id;
  return `<button class="back" data-act="rc-close">→ رجوع</button>${receipt(r)}${rate ? rateCard(S.toRate, 'السواق ' + (S.toRate.driver?.name || '')) : ''}<button class="btn alt rc-save" data-act="rc-print">🖨️ احفظ الفاتورة أو اطبعها</button>`;
}
// الطلب خلص والعميل كان قافل: الفاتورة بتستناه في الرئيسية يوم كامل لحد ما يفتحها
function rcCard() {
  const r = (S.hist || []).find(x => canRcpt(x) && x.done_at && Date.now() - new Date(x.done_at) < 864e5); let seen; try { seen = localStorage.getItem(RCK); } catch (e) {}
  return r && seen !== r.id ? `<button class="tstrip" data-act="rcpt" data-id="${esc(r.id)}"><span class="ti" aria-hidden="true">🧾</span><span class="tw"><b>فاتورة طلبك جاهزة</b><small>${esc(r.what || r.occasion || '')}</small></span><i>${money(billTot(r))}</i></button>` : '';
}
const rcBtn = r => canRcpt(r) ? `<button class="btn sm" data-act="rcpt" data-id="${esc(r.id)}">🧾 الفاتورة</button>` : '';
// السواق: يكتب التمن الفعلي ويصوّر الفاتورة، ولو التمن عالي يسأل العميل الأول
function buyBox(q) {
  if (shopOn(q)) return shopBox(q);
  const cap = buyCap(q), over = (+S.f.btot || 0) > cap;
  const miss = `<details class="ns" data-fold="nf" ${(S.folds || {}).nf ? 'open' : ''}><summary>في حاجة مش موجودة؟</summary><input id="nfw" maxlength="200" value="${fv('nfw')}" placeholder="مثلاً: الكبدة" aria-label="إيه اللي مش موجود؟">${(() => { const g = (q.stops || []).flatMap(x => (x.list || []).map(i => i.n)).filter(n => n.length <= 40).slice(0, 12); return g.length ? `<div class="qs">${g.map(n => `<button data-fill="nfw" data-v="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''; })()}<button class="btn alt" data-act="item-missing">اسأل العميل</button></details>`;
  const call = q.client?.phone ? callLink(q.client.phone, 'العميل مردّش، اتصل بيه') : '';
  if (q.buy_ask_status === 'wait') return `<div class="card push" style="margin:12px 0"><b>⏳ مستنيين العميل يوافق على ${money(q.buy_ask)}</b><p class="sub">ماتشتريش غير لما يرد. لو ماردّش 5 دقايق رقمه هيظهرلك، وتقدر تلغي من غير ما يتحسب عليك</p>${call}
    <details class="ns" data-fold="fixp" ${(S.folds || {}).fixp ? 'open' : ''}><summary>كتبت التمن غلط؟</summary><input id="btot" type="number" inputmode="decimal" min="1" step="0.5" data-cap="0" value="${fv('btot')}" aria-label="التمن الصح" placeholder="التمن الصح"><button class="btn alt" data-act="buy-ask">صلّح التمن</button></details></div>`;
  return `<div class="card push" style="margin:12px 0"><b>🧾 اشتريت بكام؟</b>
    ${q.buy_ask_status === 'ok' ? `<p class="tag ok">✅ العميل وافق على ${money(q.buy_ask)}</p>` : q.buy_ask_status === 'no' ? `<p class="tag bad">❌ العميل مش موافق على ${money(q.buy_ask)}</p><p class="sub">اشتري بتمن أقل، أو استنى العميل يغيّر الأوردر. ولو لغيت، ليك توصيلتك ${money(depDel(q))} عند العميل</p>` : ''}
    <label for="btot">تمن الحاجات من غير التوصيل</label><input id="btot" type="number" inputmode="decimal" min="1" step="0.5" data-cap="${cap}" value="${fv('btot')}" placeholder="العميل مقدّرهم ${esc(q.item_cost)}">
    <div id="buy-ok" ${over ? 'hidden' : ''}><label class="att ${files.rcpt ? 'has' : ''}">${files.rcpt ? '✅ الصورة جاهزة (دوس لو عاوز تغيّرها)' : '📷 صوّر الفاتورة أو الحاجات'}<input type="file" accept="image/*" data-file="rcpt"></label>
      <button class="btn" data-act="bought">اشتريت الطلب ✅</button></div>
    <div id="buy-ask" ${over ? '' : 'hidden'}><p class="tag warn">التمن أعلى من ${money(cap)}. لازم العميل يوافق قبل ما تشتري</p><label class="att ${files.ask ? 'has' : ''}">${files.ask ? '✅ الصورة جاهزة (دوس لو عاوز تغيّرها)' : '📷 صوّر السعر أو الحاجة في المحل'}<input type="file" accept="image/*" data-file="ask"></label><button class="btn" data-act="buy-ask">اسأل العميل الأول</button></div>${q.nf_at ? call : ''}${miss}</div>`;
}
// العميل يغيّر الحاجات قبل ما السواق يشتري. المكان والتوصيل زي ما هما
const canChg = r => r.status === 'accepted' && r.kind === 'moto' && (r.mode || 'bring') === 'bring' && r.stage === 1 && !r.dispute && (r.dep_amount == null || r.deposit_ok);
const chgBase = r => Array.isArray(r.stops) && r.stops.length ? r.stops : [{place: r.from_text, addr: '', items: r.what || '', cost: +r.item_cost || 0}];
// أول ما يفتح التعديل الأصناف القديمة بتتحط في الخانات
function chgSeed(r) {
  chgBase(r).forEach((x, i) => { const k = 'c' + i, tag = r.id + '|' + (r.chg_at || ''); if (!x.list || S.f['gz-' + k] === tag) return; gClear(new RegExp('^g[a-z]-' + k + '(-|$)')); gLoad(k, x); S.f['gz-' + k] = tag; });
}
const chgRows = r => (chgSeed(r), chgBase(r)).map((x, i) => x.list ? {...gStop('c' + i), i, place: x.place, addr: x.addr || ''} : ({i, place: x.place, addr: x.addr || '', items: String(S.f['chi' + i] ?? x.items).trim(), cost: Math.round(+(S.f['chc' + i] ?? x.cost) || 0)})).filter(x => !S.f['chx' + x.i]);
const chgClear = () => Object.keys(S.f).forEach(k => { if (/^ch[icx]\d$|^g[a-z]-c\d/.test(k)) delete S.f[k]; });
// الحساب بعد التعديل: كام الإجمالي، وفاضل عليه كام أو ليه كام
function chgBill(r, n) {
  const D = depDel(r), T = r2(n + D), lim = +(S.settings.new_client_limit ?? 150), left = r2(T - (r.deposit_ok ? +r.dep_amount : 0)), row = (l, v, c) => `<div${c ? ` class="${c}"` : ''}><span>${l}</span><b>${v}</b></div>`;
  return `${row('الحاجات <small>(تقريباً)</small>', money(n))}${row('التوصيل', money(D))}${row('الإجمالي', money(T), 'sumr')}${r.deposit_ok ? row('اللي اتحوّل مقدم', money(r.dep_amount)) + (left < 0 ? row('باقي للعميل', money(-left), 'due') : left === 0 ? row('مفيش حاجة تتدفع تاني', '✅', 'due') : row(left === D ? 'فاضل التوصيل بس' : 'فاضل عند الاستلام', money(left), 'due')) : n > lim ? row('محتاج مقدم قبل الشراء', '⚠️', 'due') : ''}`;
}
function changeBox(r) {
  if (!canChg(r)) return '';
  if (r.chg_status === 'wait') return `<div class="card push"><b>⏳ مستنيين السواق يشوف التعديل</b><p class="sub">${esc(r.chg?.what || '')}</p><div class="bill">${chgBill(r, +r.chg?.cost || 0)}</div><button class="btn alt" data-act="chg-undo">سحب التعديل</button></div>`;
  const l = chgRows(r), many = chgBase(r).length > 1;
  return `<details class="ns inc" id="chg" data-fold="chg" ${(S.folds || {}).chg ? 'open' : ''}><summary>✏️ عاوز تغيّر الأوردر؟</summary>${r.chg_status === 'no' ? '<p class="tag warn">السواق كان اشترى خلاص، فآخر تعديل مانفعش</p>' : ''}
    <p class="sub">غيّر الحاجات أو قلّلها، والحساب هيتعدّل. المكان والتوصيل زي ما هما</p>${shopGot(r).length ? `<p class="tag ok">السواق اشترى خلاص: ${esc(shopGot(r).join('، '))}. سيبهم زي ما هم</p>` : ''}
    ${l.map(x => x.list ? `<div class="chgr"><b>${stopName(x)}</b>${gEdit('c' + x.i)}${l.length > 1 ? `<button class="back" data-act="chg-del" data-i="${x.i}">✕ شيل المكان ده</button>` : ''}</div>` : `<div class="chgr">${many ? `<b>📍 ${esc(x.place)}</b>` : ''}<label for="chi${x.i}">الحاجات</label><textarea id="chi${x.i}" maxlength="300" rows="2">${esc(S.f['chi' + x.i] ?? x.items)}</textarea><label for="chc${x.i}">تمنها تقريباً</label><input id="chc${x.i}" data-chg="1" type="number" inputmode="decimal" min="1" value="${esc(S.f['chc' + x.i] ?? x.cost)}">${l.length > 1 ? `<button class="back" data-act="chg-del" data-i="${x.i}">✕ شيل المكان ده</button>` : ''}</div>`).join('')}
    <div class="bill" id="chgb">${chgBill(r, sum(l, x => x.cost))}</div><button class="btn" data-act="chg-send">ابعت التعديل للسواق</button>${Object.keys(S.f).some(k => /^chx\d$/.test(k)) ? '<button class="back" data-act="chg-reset">رجّع الأوردر زي ما كان</button>' : ''}</details>`;
}
// السواق: العميل غيّر الأوردر
function chgCard(q) {
  const c = q.chg || {}, l = c.stops || [];
  return `<div class="card push" style="margin:12px 0"><b>✏️ العميل غيّر الأوردر</b><p class="sub">ماتشتريش القديم. ده المطلوب دلوقتي:</p>${shopGot(q).length ? `<p class="tag ok">اشتريت لحد دلوقتي: ${esc(shopGot(q).join('، '))}</p>` : ''}${l.map((x, i) => stopView(x, l.length > 1 ? i + 1 : 0)).join('')}<div class="bill">${chgBill(q, +c.cost || 0)}</div>
    <button class="btn" data-act="chg-yes" data-at="${esc(q.chg_at)}">تمام، هجيب الجديد</button><button class="btn alt" data-act="chg-no" data-at="${esc(q.chg_at)}">اشتريت القديم خلاص</button></div>`;
}
const askImg = r => { const u = S.updates.filter(x => x.author_id === r.driver_id && x.img_path && S.urls[x.img_path] && (x.text || '').startsWith('🧾 تمن الحاجات')).pop(); return u ? `<a class="btn sm alt" href="${esc(S.urls[u.img_path])}" target="_blank" rel="noopener">📷 شوف صورة السعر</a>` : ''; };
// بعد الشراء: السواق يكتب التمن الجديد بس، والزيادة تنزل في الحساب لما العميل يوافق
const incWait = r => isBought(r) && r.buy_ask_status === 'wait' && !r.delivered_at && !r.received_at;
function fixBox(q) {
  if (!isBought(q) || q.delivered_at || q.received_at) return '';
  if (incWait(q)) return `<div class="card push" style="margin:12px 0"><b>⏳ مستنيين العميل يوافق على ${money(q.buy_ask)}</b><p class="sub">الزيادة ${money(r2(q.buy_ask - q.buy_total))}. أول ما يوافق هتنزل في الحساب لوحدها، وبعدها أكّد التسليم</p>${q.client?.phone ? callLink(q.client.phone, 'العميل مردّش، اتصل بيه') : ''}<button class="btn alt" data-act="buy-undo">شيل الزيادة</button></div>`;
  return `<details class="ns inc" data-fold="inc" ${(S.folds || {}).inc ? 'open' : ''}><summary>تمن الحاجات اتغيّر؟</summary>${q.buy_ask_status === 'no' ? `<p class="tag bad">❌ العميل مش موافق على ${money(q.buy_ask)}. الحساب زي ما هو</p>` : ''}
    <label for="nbt">تمن الحاجات كله بعد التغيير، من غير التوصيل</label><input id="nbt" type="number" inputmode="decimal" min="1" step="0.5" value="${fv('nbt')}" placeholder="المكتوب دلوقتي ${esc(q.buy_total)}"><p class="hint" style="text-align:start">لو زاد، العميل هيوافق الأول. ولو قل، هيتعدّل على طول</p><button class="btn alt" data-act="buy-change">عدّل التمن</button></details>`;
}
// العميل: السواق لقى التمن أعلى
function askBox(r) {
  if (r.status !== 'accepted' || !['wait', 'no'].includes(r.buy_ask_status) || r.chg_status === 'wait') return '';
  if (r.buy_ask_status === 'no') return r.stage < 2 ? `<div class="card push"><b>رفضت التمن ${money(r.buy_ask)}</b><p class="sub">السواق هيحاول يجيب بتمن أقل. ولو حابب، غيّر الأوردر بحاجة على قدك</p><button class="btn alt" data-act="chg-open">✏️ غيّر الأوردر</button></div>` : '';
  if (r.stage >= 2) return incWait(r) ? `<div class="card push"><b>🧾 تمن الحاجات زاد ${money(r2(r.buy_ask - r.buy_total))}</b><p class="sub">كان ${money(r.buy_total)} وبقى ${money(r.buy_ask)}. لو وافقت، الإجمالي هيبقى <b>${money(r2(+r.buy_ask + depDel(r)))}</b> بالتوصيل</p>
    <button class="btn" data-act="buy-yes" data-p="${esc(r.buy_ask)}">موافق على الزيادة</button><button class="btn bad" data-act="buy-no" data-p="${esc(r.buy_ask)}">مش موافق</button></div>` : '';
  const lim = +(S.settings.new_client_limit ?? 150), dep = !r.need_deposit && +r.buy_ask > lim;
  return `<div class="card push"><b>🧾 التمن طلع ${money(r.buy_ask)} بدل ${money(r.item_cost)}</b><p class="sub">السواق عند المحل ومستني ردك. الإجمالي هيبقى حوالي <b>${money(r2(+r.buy_ask + depDel(r)))}</b> بالتوصيل${dep ? `. ولأنه أكتر من ${money(lim)}، هتحوّل للسواق مقدم قبل ما يشتري` : ''}</p>${askImg(r)}
    <button class="btn" data-act="buy-yes" data-p="${esc(r.buy_ask)}">موافق، اشتري</button>${canChg(r) ? '<button class="btn alt" data-act="chg-open">✏️ غيّر الأوردر</button>' : ''}<button class="btn bad" data-act="buy-no" data-p="${esc(r.buy_ask)}">مش موافق</button><p class="hint" style="text-align:start">السواق راح المحل فعلاً، فلو المشوار اتلغى هيبقى عليك التوصيل ${money(depDel(r))} بس</p></div>`;
}
const adminMsg = (t, r) => `<button class="btn alt" data-act="fb-open" data-k="1" data-id="${esc(r?.id || '')}" data-t="${r ? `${esc(r.from_text)} ← ${esc(r.to_text)}` : ''}">📝 ${t}</button>`;
// السواق راح فعلاً: التوصيل ونسبة وديها على العميل (نفس _cx_charge في قاعدة البيانات)
function cxFee(r) {
  if (r.kind !== 'moto' || r.status !== 'accepted' || r.stage >= 2 || !(+r.price > 0)) return 0;
  const T = cTot(r.price, r);
  if (S.me.role === 'driver') return r.chg_status !== 'wait' && (r.buy_ask_status === 'no' || (r.buy_ask_status === 'ok' && r.need_deposit && !r.deposit_ok)) ? T : 0;
  if (nudgePending(r) && minsSince(r.nudge_at) > 5) return 0;
  const st = S.updates.find(u => u.author_id === r.driver_id && u.text === START);
  return r.buy_ask_status || (!r.nf_at && st && minsSince(st.created_at) > 5) ? T : 0;
}
// الإلغاء للطرفين: قبل الشراء بسبب، وبعده عن طريق الإدارة
function cancelBox(r) {
  if (r.status !== 'accepted' || r.delivered_at || r.received_at || r.dispute) return '';
  const drv = S.me.role === 'driver', fee = +S.settings.vf_fee || 0, mx = +S.settings.cancel_max || 3;
  if (r.stage >= 2) return `<details class="ns" data-fold="help" ${(S.folds || {}).help ? 'open' : ''}><summary>في مشكلة في المشوار؟</summary><p class="sub">${r.kind === 'car' ? 'المشوار بدأ' : drv ? 'انت استلمت الحاجات' : 'السواق استلم الحاجات'}، فالإلغاء دلوقتي عن طريق الإدارة. ابعتلها وهتكلّمك</p>${adminMsg('ابعت شكوى للإدارة', r)}</details>`;
  const gone = !drv && nudgePending(r) && minsSince(r.nudge_at) > 5;
  const free = gone || (drv ? r.buy_ask_status === 'no' || (r.buy_ask_status === 'ok' && r.deposit_ok) || (r.buy_ask_status === 'wait' && minsSince(r.ask_at) > 5) || (r.nf_at && minsSince(r.nf_at) > 5)
    || (r.need_deposit && r.dep_amount == null && Math.min(minsSince(r.accepted_at), minsSince(r.ask_at)) > 15) : !!r.nf_at || !!r.buy_ask_status);
  const full = gone || (drv && !free), cf = cxFee(r), hasDep = r.dep_amount != null && !r.dep_denied, amt = full ? +r.dep_amount : Math.max(0, r2(r.dep_amount - fee - (hasDep ? cf : 0)));
  const back = r.dep_amount == null ? '' : drv ? `هترجّع للعميل <b>${money(amt)}</b>. ` : `السواق هيرجّعلك <b>${money(amt)}</b>${full ? ' (المقدم كامل)' : ` (المقدم ناقص ${cf && hasDep ? `التوصيل ${money(cf)} و` : ''}${money(fee)} مصاريف التحويل)`}. `;
  return `<details class="ns" id="cx" ${S.cxOpen ? 'open' : ''}><summary>عاوز تلغي المشوار؟</summary>
    ${cf ? `<p class="note">${drv ? `العميل عليه توصيلتك <b>${money(cf)}</b>${hasDep ? '، هتخصمها من المقدم' : '، وهتلاقيه في «عليهم فلوس» في الشريط اللي تحت'}` : `السواق راح فعلاً، فعليك التوصيل <b>${money(cf)}</b> لو لغيت. ${hasDep ? 'هيتخصم من المقدم' : 'تدفعه كاش أو على المحفظة'}`}</p>` : ''}<p class="sub">${back}${free ? 'الإلغاء ده مش هيتحسب عليك إنذار' : `كل ${mx} إلغاءات في الشهر بإنذار، وإنذارين يوقفوا الحساب`}</p>
    <label for="cxwhy">سبب الإلغاء (${drv ? 'العميل' : 'السواق'} هيشوفه)</label><input id="cxwhy" maxlength="200" value="${fv('cxwhy')}" placeholder="${drv ? 'مثلاً: الموتوسيكل عطل' : 'مثلاً: مبقتش محتاج الطلب'}">
    <button class="btn bad" data-act="cancel-trip">الغي المشوار</button></details>`;
}
// الطرف التاني لغى: كارت بالسبب، بيختفي لما يدوس تمام
const CXK = 'wadeeha-cx-seen';
const pickCx = (list, me) => list.filter(r => r.status === 'cancelled' && r.cancelled_at && minsSince(r.cancelled_at) < 720 && (r.closed_by || r.cancel_by !== me))
  .sort((a, b) => new Date(b.cancelled_at) - new Date(a.cancelled_at))[0] || null;
function cxCard() {
  const r = S.lastCx; if (!r || localStorage.getItem(CXK) === r.id) return '';
  const drv = S.me.role === 'driver';
  return `<div class="card bad-card"><b>${r.closed_by === 'auto' ? 'طلبك اتقفل لأنه محصلش عليه اتفاق' : r.closed_by === 'admin' ? 'الإدارة لغت المشوار' : r.no_show ? 'السواق قفل المشوار لأنه معرفش يوصلك' : drv ? 'العميل لغى المشوار' : 'السواق لغى المشوار'}</b>
    <p class="sub" style="margin:4px 0 10px">${esc(r.from_text)} ← ${esc(r.to_text)}${r.cancel_reason || r.no_show_note ? `<br>السبب: ${esc(r.cancel_reason || r.no_show_note)}` : ''}${drv && r.cancel_by === 'client' && r.cancel_fault === 'driver' ? '<br><b>الإلغاء ده محسوب عليك، لأنك ماردّتش على إنذار العميل</b>' : ''}${drv && r.cancel_fee > 0 && !r.no_show ? `<br><b>ليك توصيلتك ${money(r.cancel_fee)}</b>${r.owe_status ? '، هتلاقيها في «عليهم فلوس» تحت' : '، خدها من المقدم'}` : ''}</p><div class="row">${!drv && !r.no_show && !S.me.blocked && !oweStop() ? `<button class="btn sm" data-act="again" data-id="${esc(r.id)}">اطلبه تاني</button>` : ''}<button class="btn sm alt" data-act="cx-seen" data-id="${esc(r.id)}">تمام</button></div></div>`;
}
// العميل: المقدم بتاعه فين
// العميل عليه فلوس لسواق: يدفعها وبعدها يطلب عادي
const oweStop = () => (S.owes || []).some(r => r.owe_status !== 'sent' || minsSince(r.owe_sent_at) < 1440);
function oweCli() {
  return (S.owes || []).map(r => {
    const n = esc(r.driver?.name || ''), id = esc(r.id), ph = payTo(r.driver), amt = +r.owe_amt;
    if (r.owe_status === 'sent') return `<div class="card"><p class="tag">⏳ مستنيين السواق ${n} يأكد إن ${money(amt)} وصلته</p><p class="sub" style="margin:8px 0 0">أول ما يأكد تقدر تطلب عادي. ولو ماردّش خلال 24 ساعة هنفتحلك الطلب</p></div>`;
    return `<div class="card push"><b>💰 عليك ${money(amt)} للسواق ${n}</b>
      ${r.owe_status === 'denied' ? '<p class="tag bad">❌ السواق بيقول الفلوس موصلتوش. راجع رقم العملية وابعته تاني</p>' : ''}
      <p class="sub">${r.no_show ? '' : `السواق راح يجيب «${esc(r.what || 'الطلب')}» والمشوار اتلغى، فده تمن التوصيل. <b>أول ما تدفع والسواق يأكد، تقدر تطلب تاني</b>`}${!r.no_show ? '' : `السواق اشترالك «${esc(r.what || 'الطلب')}» ووصلك ومردّتش عليه. ${r.owe_kept ? 'المبلغ ده تمن الحاجات والتوصيل' : 'الحاجات رجعت للمحل، والمبلغ ده تمن التوصيل بس'}. <b>أول ما تدفع والسواق يأكد، تقدر تطلب تاني</b>`}</p>
      ${r.owe_way === 'cash' ? '<p class="tag ok">💵 السواق عرف إنك هتدفع كاش. كلّمه واتفقوا</p>' : `<button class="btn" data-act="owe-cash" data-id="${id}">💵 هدفعهم كاش للسواق</button>`}
      <div class="vf">أو حوّلهم على محفظة السواق:<div class="num" dir="ltr">${esc(ph)}</div><button class="btn sm alt" data-act="copy" data-t="${esc(ph)}">انسخ الرقم</button></div>
      <label for="oref-${id}">بعد ما تحوّل اكتب رقم العملية</label><div class="row"><input id="oref-${id}" inputmode="numeric" maxlength="40" value="${fv('oref-' + r.id)}" placeholder="من رسالة التحويل"><button class="btn sm" data-act="owe-paid" data-id="${id}" style="flex:0 0 auto">دفعت ✅</button></div>
      ${callLink(r.driver?.phone, 'اتصل بالسواق')}${adminMsg('المبلغ غلط؟ ابعت للإدارة', r)}</div>`;
  }).join('');
}
function clientRefunds() {
  return (S.refunds || []).map(r => {
    const st = r.refund_status, n = esc(r.driver?.name || ''), amt = money(r.refund_due);
    if (st === 'sent') return `<div class="card push"><b>💸 السواق ${n} بيقول رجّعلك ${money(r.refund_amount)}</b><p class="sub">رقم العملية <b dir="ltr">${esc(r.refund_ref)}</b>. اتأكد من رسالة التحويل الأول</p><div class="row"><button class="btn" data-act="ref-yes" data-id="${esc(r.id)}">وصلتني ✅</button><button class="btn bad" data-act="ref-no" data-id="${esc(r.id)}">موصلتش ❌</button></div></div>`;
    return `<div class="card push"><b>💸 المقدم بتاعك: ${money(r.dep_amount)}</b><p class="sub">${st === 'due' ? `السواق ${n} عليه يرجّعلك <b>${amt}</b>${+r.refund_due < +r.dep_amount ? (r.no_show ? ' (المقدم ناقص اللي عليك في المشوار)' : r.cancel_fee > 0 && !r.owe_status ? ` (المقدم ناقص التوصيل ${money(r.cancel_fee)} ومصاريف التحويل، لأن السواق راح فعلاً)` : ' (المقدم ناقص مصاريف التحويل)') : ''}، ومش هيقدر ياخد طلبات جديدة غير لما يرجّعهم` : st === 'denied' ? `قلت إن الفلوس موصلتكش. السواق ${n} متوقف عن الطلبات الجديدة لحد ما الموضوع يتحل، والإدارة بتراجع` : 'الإدارة بتراجع الموضوع وهتبلّغك بالقرار'}</p>
      ${st === 'review' ? adminMsg('ابعت شكوى للإدارة', r) : callLink(r.driver?.phone, 'اتصل بالسواق')}</div>`;
  }).join('');
}
// العميل يختار هيحوّل نص الفلوس ولا كلها، وبعدها بس يظهرله الرقم. الاختيار محفوظ علشان ميضيعش لو راح يحوّل ورجع
const depPick = r => { const k = 'wd-dep-' + r.id; let v = S.f.dhalf; if (v == null) { try { v = localStorage.getItem(k); } catch (e) {} } return v === 'half' || v === 'full' ? v : v === '' ? '' : r.dep_denied && r.dep_half != null ? (r.dep_half ? 'half' : 'full') : ''; };
const depWhat = r => r.dep_half == null ? '' : r.dep_half ? 'نص الفلوس' : 'الفلوس كلها';
function depBox(r, d) {
  const pick = depPick(r), half = pick === 'half', tot = depTotal(r), h = depAmt(r, true), amt = half ? h : tot, bad = r.dep_amount != null && r.dep_denied, del = depDel(r) > 0;
  if (r.dep_amount != null && !bad) return `<div class="card push dep"><b>⏳ مستنيين السواق يأكد إن ${money(r.dep_amount)} وصلته</b><p class="sub" style="margin-bottom:0">${depWhat(r) ? `حوّلت ${depWhat(r)}. ` : ''}رقم العملية ${esc(r.dep_ref || '')}. أول ما يأكد هيبدأ الرحلة</p></div>`;
  const warn = bad ? `<p class="tag bad">❌ السواق بيقول التحويل موصلوش (رقم العملية ${esc(r.dep_ref)}). لو حوّلت فعلاً اكتب الرقم الصح من غير ما تحوّل تاني</p>` : '';
  if (!pick) return `<div class="card push dep"><h3>هتحوّل كام للسواق؟</h3><p class="sub">السواق محتاج الفلوس قبل ما يشتري. اختار، ورقمه هيظهرلك</p>${warn}
    <div class="opts dpk"><button data-dhalf="half"><span><b>هحوّل نص الفلوس</b><b>${money(h)}</b></span><small>نص تمن الحاجات${del ? ' + التوصيل' : ''}. والباقي ${money(r2(tot - h))} لما الطلب يوصلك</small></button>
    <button data-dhalf="full"><span><b>هحوّل الفلوس كلها</b><b>${money(tot)}</b></span><small>${del ? 'الحاجات والتوصيل' : 'تمن الحاجات كله'}. ولو تمن الفاتورة اختلف، الفرق بيتحاسب عند الاستلام</small></button></div></div>`;
  const s = (n, t, b) => `<div class="ds"><i>${n}</i><div><b>${t}</b>${b}</div></div>`;
  return `<div class="card push dep"><button class="back" data-dhalf="">→ رجوع، أغيّر المبلغ</button><h3>هتحوّل ${half ? 'نص الفلوس' : 'الفلوس كلها'}: ${money(amt)}</h3>${warn}
    ${s(1, `حوّل ${money(amt)} على محفظة السواق`, `<div class="num" dir="ltr">${esc(payTo(d))}</div><button class="btn alt" data-act="copy" data-t="${esc(payTo(d))}">انسخ الرقم</button>${ANYW}${half ? `<p class="sub">والباقي ${money(r2(tot - amt))} لما الطلب يوصلك</p>` : ''}`)}
    ${s(2, 'اكتب رقم العملية', `<p class="sub">هتلاقيه في رسالة التحويل اللي جاتلك</p><input id="dref" dir="ltr" maxlength="40" inputmode="numeric" value="${fv('dref')}" aria-label="رقم عملية التحويل">`)}
    ${s(3, 'بلّغ السواق', `<button class="btn" data-act="dep-sent">حوّلت ${money(amt)} ✅</button>`)}</div>`;
}
// الدفع عند العميل (محفظة إلكترونية بيروح للسواق نفسه)
function payBox2(r) {
  const T = cTot(r.price, r), g = hasGoods(r);
  if (r.status === 'accepted') return `<div class="card"><h3>${g ? 'حساب الطلب' : 'الدفع'}</h3>${g ? billBox(r, false) + (dueNow(r) > 0 ? `<p class="sub" style="margin:0">${r.pay === 'vf' ? 'هتحوّلهم على محفظة السواق (هيظهرلك بعد ما يشتري)' : 'هتدفعهم كاش للسواق'} لما الطلب يوصلك</p>` : '')
    : `<p class="sub" style="margin:0">${r.pay === 'vf' ? `هتحوّل <b>${money(T)}</b> على محفظة السواق لما يوصلك (رقمها هيظهرلك وقتها)` : `هتدفع <b>${money(T)}</b> كاش للسواق لما تستلم`}</p>`}</div>`;
  return `<div class="card"><h3>الدفع</h3><p class="sub" style="margin:0">الحساب <b>${money(billTot(r))}</b> اتدفع ${r.pay === 'vf' ? 'على محفظة السواق' : 'كاش للسواق'}${r.dep_amount != null ? ` (وحوّلت ${money(r.dep_amount)} مقدم)` : ''}</p>${r.status === 'done' ? '<button class="btn" data-act="reload">تمام</button>' : ''}</div>`;
}
// خانة السعر اللي العميل مقدّره، وجنبها المفروض يدفع كام بعد نسبة وديها
function priceField(id, kind, label) {
  const f = setPcts(kind), v = +S.f[id] || 0;
  return `<label for="${id}">${label}</label><div class="pf"><input id="${id}" type="number" inputmode="decimal" min="${minP()}" step="0.5" value="${fv(id)}" placeholder="${id === 'cprice' ? 'السعر اللي يناسبك' : `مثلاً ${Math.max(15, minP())}`}" data-kind="${kind}"><div class="pay-out" id="${id}-out">${payOut(v, f)}</div></div>
  <p class="hint" style="text-align:start">${f.c ? `وديها بتضيف ${pctTxt(f.c)} على السعر ده. ` : ''}السواقين يقدروا يوافقوا على سعرك أو يبعتولك سعر تاني. أقل سعر ${money(minP())}</p>`;
}
const payOut = (v, f) => v > 0 ? `المفروض تدفع<b>${money(cTot(v, {c_pct: f.c, d_pct: f.d}))}</b>` : `المفروض تدفع<b>—</b>`;
function payBox(r) {
  if (!(r.pay === 'vf' && !r.vf_direct)) return payBox2(r);
  if (r.status === 'accepted') return `<div class="card"><h3>الدفع</h3><p class="sub" style="margin:0">${r.pay === 'vf' ? `هتحوّل <b>${money(cTot(r.price, r))}</b> على محفظة وديها ${esc(S.settings.vf_number)}، وتكتب رقم العملية وانت بتأكد الاستلام` : `هتدفع <b>${money(cTot(r.price, r))}</b> كاش للسواق لما تستلم`}</p></div>`;
  if (r.pay !== 'vf') return `<div class="card"><h3>الدفع</h3><p class="sub" style="margin:0">هتدفع <b>${money(cTot(r.price, r))}</b> كاش للسواق لما يوصل</p>${r.status === 'done' ? '<button class="btn" data-act="reload">تمام</button>' : ''}</div>`;
  if (r.vf_ref) return `<div class="card"><h3>الدفع بمحفظة إلكترونية</h3><p class="tag ${r.paid ? 'ok' : 'warn'}">${r.paid ? 'الدفع اتأكد، شكراً' : 'رقم العملية ' + esc(r.vf_ref) + ' وصل، والأدمن هيأكد التحويل'}</p></div>`;
  return `<div class="card"><h3>الدفع بمحفظة إلكترونية</h3><div class="vf">حوّل <b>${money(cTot(r.price, r))}</b> على الرقم ده:<div class="num">${esc(S.settings.vf_number)}</div><button class="btn sm alt" data-act="copy" data-t="${esc(S.settings.vf_number)}">انسخ الرقم</button></div>
  <label for="ref">بعد ما تحوّل، اكتب رقم العملية من رسالة التحويل</label><input id="ref" inputmode="numeric" value="${fv('ref')}" placeholder="مثلاً 123456"><button class="btn" data-act="paid">حوّلت</button></div>`;
}

// ---------- السواق ----------
function quick(q) {
  if (q.kind === 'car') return q.stage === 1 ? ['اتحركت ليك', 'قربت أوصل', 'أنا قدام البيت', 'العربية جاهزة ومزينة'] : ['اتحركنا', 'في الطريق', 'قربنا نوصل'];
  if (q.mode === 'send') return q.stage === 1 ? ['جاي أستلم منك', 'قربت أوصل', 'أنا تحت البيت'] : ['في الطريق للعنوان', 'قربت أوصل', 'بكلم المستلم'];
  return q.stage === 1 ? ['وصلت المحل', 'بشتري الطلب دلوقتي', 'الطلب مش موجود، أجيب بديل؟'] : ['في الطريق ليك', 'قربت أوصل', 'أنا تحت البيت'];
}
function stageMsg(q) {
  if (q.stage === 1) return q.kind === 'car' ? 'وصلت واتحركنا' : q.mode === 'send' ? 'استلمت الحاجة ورايح بيها' : 'اشتريت الطلب وجايلك';
  return q.kind === 'car' ? 'وصلنا، الحجز خلص' : 'وصلت، الطلب اتسلّم';
}
// التقييم بعد المشوار (للطرفين)
function rateCard(r, name) {
  const s = S.f.stars || 0;
  return `<div class="card push"><b>⭐ قيّم ${esc(name)}</b><p class="sub">${esc(r.from_text)} ← ${esc(r.to_text)} · ${money(r.price)}</p>
    <div class="stars" role="group" aria-label="التقييم">${[1, 2, 3, 4, 5].map(i => `<button data-star="${i}" aria-pressed="${i <= s}" aria-label="${i} من 5">★</button>`).join('')}</div>
    ${s ? `<input id="rcmt" value="${fv('rcmt')}" placeholder="${s <= 3 ? 'إيه اللي مكانش كويس؟ (اختياري)' : 'عاوز تقول حاجة؟ (اختياري)'}">` : ''}
    <div class="row" style="align-items:center"><button class="btn" data-act="rate" data-id="${esc(r.id)}" ${s ? '' : 'disabled'}>ابعت التقييم</button><button class="back" data-act="rate-later" data-id="${esc(r.id)}" style="flex:0 0 auto">بعدين</button></div></div>`;
}
// تاريخ العميل اللي بيظهر للسواق (أرقام بس، من غير رقمه ولا إيميله)
function trust(r) {
  const t = (r.c_rating ? `<span class="tag">★ ${esc(r.c_rating)}</span> ` : '') + (r.c_strikes > 0 ? `<span class="tag bad">⚠️ عليه ${r.c_strikes === 1 ? 'إنذار' : r.c_strikes + ' إنذارات'}</span>` : '');
  return (r.c_done > 0 ? `<span class="tag ok">✅ خلّص ${nTrips(r.c_done)}</span>` : '<span class="tag">🆕 عميل جديد</span>') + ' ' + t;
}
// العميل الجديد بيحوّل تمن الحاجة للسواق مقدم، والسواق مايشتريش غير لما الفلوس توصله
// آخر رسالة «حوّلتلك» من العميل، علشان السواق يشوف رقم العملية ويقارنه برسالة التحويل
function confirmBox(q) {
  const rest = Math.max(0, r2(depTotal(q) - (q.dep_amount || 0)));
  if (q.dep_amount == null) return '<p class="tag warn" style="margin-top:10px">⏳ العميل لسه ماحوّلش. هيجيلك إشعار لما يحوّل</p>';
  return `<div class="card push" style="margin:12px 0">${q.dep_denied ? '<p class="tag warn">⏳ بلّغت العميل إن التحويل موصلش. لو وصلك دلوقتي أكّد</p>' : ''}${depWhat(q) ? `<p class="dwhat ${q.dep_half ? 'half' : 'all'}"><b>العميل حوّلك ${depWhat(q)}: ${money(q.dep_amount)}</b><small>${q.dep_half ? `فاضل ${money(rest)} تاخدهم لما تسلّم الطلب` : rest > 0 ? `فاضل ${money(rest)} تاخدهم لما تسلّم الطلب` : 'مش هتاخد منه حاجة عند التسليم، إلا لو تمن الفاتورة اختلف'}</small></p>` : ''}<b>وصلك ${money(q.dep_amount)} على محفظتك؟</b><p class="sub">رقم العملية <b dir="ltr">${esc(q.dep_ref || '')}</b>. قارنه برسالة التحويل الأول${rest > 0 && !depWhat(q) ? `. والباقي ${money(rest)} كاش عند التسليم` : ''}</p>
    <button class="btn" data-act="confirm-client" data-amt="${esc(q.dep_amount)}">أيوه، وصلني ✅</button>${q.dep_denied ? '' : '<button class="btn bad" data-act="dep-deny">لأ، موصلنيش</button>'}</div>`;
}
const isBought = q => q.kind === 'moto' && (q.mode || 'bring') === 'bring' && q.stage >= 2 && q.buy_total != null;
// العميل عليه كام: الحاجات (لو لسه مع السواق) + التوصيل ونسبة وديها، ناقص المقدم
const oweOf = (q, kept) => r2((kept ? +q.buy_total : 0) + cTot(q.price, q) - (q.deposit_ok ? (+q.dep_amount || 0) - (['sent', 'ok'].includes(q.back_status) ? +q.back_amt : 0) : 0));
function noShowBox(q) {
  if (q) {
    const k = S.f.nskept, o = (v, t) => { const a = oweOf(q, v === 'yes'); return `<button data-nskept="${v}" aria-pressed="${k === v}"><span><b>${t}</b></span><small>${a > 0 ? `العميل هيبقى عليه ليك ${money(a)}${v === 'yes' ? ' (الحاجات + التوصيل' : ' (التوصيل بس'}${q.deposit_ok ? '، بعد خصم المقدم)' : ')'}` : a < 0 ? `المقدم اللي معاك مغطّيك، والإدارة هتراجع الباقي (${money(-a)})` : 'المقدم اللي معاك مغطّي فلوسك بالظبط'}</small></button>`; };
    return `<details class="ns" id="ns" ${S.nsOpen ? 'open' : ''}><summary>العميل مردّش خالص؟ اقفل المشوار</summary>
    <label>الحاجات فين دلوقتي؟</label><div class="opts dpk nsk">${o('no', 'رجّعتها للمحل')}${o('yes', 'لسه معايا، المحل مارجّعهاش')}</div>
    <label for="nsnote">حصل إيه بالظبط؟</label><textarea id="nsnote" placeholder="مثلاً: اتصلت بيه 3 مرات ومردّش، ووقفت تحت البيت ربع ساعة">${fv('nsnote')}</textarea>
    <p class="hint">العميل مش هيقدر يطلب تاني غير لما يدفعلك. اكتب الحقيقة، لأن الإدارة بتراجع كل بلاغ</p>
    <button class="btn bad" data-act="no-show">اقفل المشوار وبلّغ</button></details>`;
  }
  return `<details class="ns" id="ns" ${S.nsOpen ? 'open' : ''}><summary>العميل مردّش خالص؟</summary>
    <p class="sub">المشوار هيتقفل، والعميل هياخد إنذار. لو اتكررت منه مرتين حسابه هيتوقف. اكتب الحقيقة، لأن الإدارة بتراجع البلاغات</p>
    <textarea id="nsnote" placeholder="مثلاً: اتصلت بيه 3 مرات ومردّش، ووقفت تحت البيت ربع ساعة">${fv('nsnote')}</textarea>
    <button class="btn bad" data-act="no-show">اقفل المشوار وبلّغ</button></details>`;
}
// ---------- تحويلات الحساب (بتأكيد من اللي استلم) ----------
const dayName = d => new Date(d + 'T12:00:00').toLocaleDateString('ar-EG-u-nu-latn', {weekday: 'long', day: 'numeric', month: 'long'});
const isLate = () => !!(S.acct && S.acct.late);
const dueTxt = t => t ? new Date(t).toLocaleDateString('ar-EG-u-nu-latn', {weekday: 'long', day: 'numeric', month: 'long'}) : '';
const minP = () => +S.settings.min_price || 5;
function lateBanner() {
  return isLate() ? `<div class="card bad-card"><b>⛔ مش هتقدر تقدّم على طلبات جديدة</b><p class="sub" style="margin:4px 0 0">عليك <b>${money(S.acct.owed)}</b> لوديها وميعاد تحويلهم عدّى. حوّلهم على ${esc(S.settings.vf_number)} واكتب رقم العملية في «فلوسي»، وهترجع تشتغل على طول</p></div>` : '';
}
// حساب السواق المجمّع مع وديها: owed موجب = عليه، سالب = ليه
function acctRow(x, adm, name) {
  const o = +x.owed || 0, key = adm ? x.driver_id : 'me', ms = +S.settings.min_settle || 50;
  const answer = `<div class="row" style="margin-top:8px"><button class="btn sm" data-act="pay-ok" data-id="${esc(x.pend_id)}">${adm ? 'استلمتها ✅' : 'وصلتني ✅'}</button><button class="btn sm bad" data-act="pay-no" data-id="${esc(x.pend_id)}">موصلتش ❌</button></div>`;
  const form = (lbl, btn) => `<label for="pref-${esc(key)}">${lbl}</label><div class="row"><input id="pref-${esc(key)}" inputmode="numeric" maxlength="40" value="${fv('pref-' + key)}" placeholder="رقم العملية من رسالة التحويل"><button class="btn sm" data-act="pay-send" ${adm ? `data-drv="${esc(x.driver_id)}"` : ''} style="flex:0 0 auto">${btn}</button></div>`;
  const rej = x.rej_dir ? `<p class="tag warn">❌ ${x.rej_dir === 'to_admin' ? (adm ? 'رفضت التحويل اللي فات' : 'وديها قالت إن التحويل اللي فات موصلش') : (adm ? 'السواق قال إن التحويل اللي فات موصلوش' : 'قلت إن التحويل اللي فات موصلكش، ووديها هتراجع')}${x.rej_note ? ' · ' + esc(x.rej_note) : ''}</p>` : '';
  let body;
  if (x.pend_id && x.pend_dir === 'to_admin') body = adm ? `<p class="pay-msg">السواق بيقول حوّل <b>${money(x.pend_amount)}</b> · رقم العملية <b dir="ltr">${esc(x.pend_ref)}</b><br><small>اتأكد من رسالة التحويل قبل ما توافق</small></p>${answer}` : `<p class="tag">⏳ حوّلت ${money(x.pend_amount)} (رقم العملية ${esc(x.pend_ref)})، مستني وديها تأكد</p>`;
  else if (x.pend_id) body = adm ? `<p class="tag">⏳ حوّلته ${money(x.pend_amount)} (رقم العملية ${esc(x.pend_ref)})، مستني السواق يأكد</p>` : `<p class="pay-msg">وديها حوّلتلك <b>${money(x.pend_amount)}</b> · رقم العملية <b dir="ltr">${esc(x.pend_ref)}</b><br><small>اتأكد إنها وصلتك على محفظتك</small></p>${answer}`;
  else if (o >= 1) {
    const pay = `<div class="vf">محفظة وديها:<div class="num" dir="ltr">${esc(S.settings.vf_number)}</div><button class="btn sm alt" data-act="copy" data-t="${esc(S.settings.vf_number)}">انسخ الرقم</button></div>${form('بعد ما تحوّل اكتب رقم العملية', 'حوّلت ✅')}`;
    const soon = x.late || o >= ms || x.rej_dir;
    body = `<p class="pay-msg">${adm ? `عليه <b>${money(o)}</b> لوديها` : `عليك <b>${money(o)}</b> لوديها`}<br><small>${x.late ? '⛔ ميعاد التحويل عدّى' : `آخر ميعاد ${dueTxt(x.due_at)}، أو بعد يوم من ما يوصلوا ${money(ms)}`}</small></p>${rej}${adm ? '' : soon ? pay : `<details class="ns"><summary style="color:var(--brand)">عاوز تحوّلهم دلوقتي؟</summary>${pay}</details>`}`;
  }
  else if (o <= -1) body = `<p class="pay-msg">${adm ? `ليه <b>${money(-o)}</b> عندك (من طلبات قديمة اتدفعت لوديها)` : `ليك <b>${money(-o)}</b> عند وديها، هتتحوّلك على رقمك`}</p>${rej}${adm ? form('حوّله واكتب رقم العملية', 'حوّلت ✅') : ''}`;
  else body = `<p class="tag ok">✅ ${adm ? 'حسابه' : 'حسابك'} متقفل${o > 0.009 ? ` (فاضل ${money(o)} بس، هيتجمع مع اللي جاي)` : ''}</p>`;
  return `<div class="req">${adm ? `<div class="r1"><b>${esc(name)}</b>${x.late ? '<span class="tag bad">متأخر</span>' : ''}</div><small style="color:var(--mute)">${nTrips(x.n)} · نسبة وديها كلها ${money(x.fees)}</small>` : ''}${body}</div>`;
}
function driverPayCard() {
  const x = S.acct; if (!x) return '';
  return `<div class="card"><h3>💰 حسابك مع وديها</h3><p class="sub">نسبة وديها من كل مشوار بتتجمع في حساب واحد، وبتحوّلها مرة واحدة لما توصل ${money(+S.settings.min_settle || 50)} أو كل ${+S.settings.settle_days || 7} أيام، أيهما أقرب</p>${acctRow(x, false)}</div>`;
}
// المشوار اتلغى بعد ما العميل حوّل مقدم: السواق يرجّعه، والعميل يأكد
const refundOwed = () => (S.refunds || []).some(r => ['due', 'denied'].includes(r.refund_status)) || (S.backs || []).some(r => ['want', 'denied'].includes(r.back_status));
function refundCards() {
  return (S.refunds || []).map(r => {
    const amt = +r.refund_due, ph = payTo(r.client), n = esc(r.client?.name || ''), st = r.refund_status;
    if (st === 'sent') return `<div class="card"><p class="tag">⏳ رجّعت ${money(r.refund_amount)} للعميل ${n} (رقم العملية ${esc(r.refund_ref)})، مستنيينه يأكد</p></div>`;
    if (st === 'review') return `<div class="card"><p class="tag warn">🔎 الإدارة بتراجع مقدم العميل ${n} (${money(r.dep_amount)})، وهتبلّغك بالقرار</p></div>`;
    return `<div class="card push"><b>💸 رجّع للعميل ${n} ${money(amt)}</b>
    ${st === 'denied' ? '<p class="tag bad">❌ العميل بيقول الفلوس موصلتوش. راجع رقم العملية وابعته تاني</p>' : ''}
    <p class="sub">المشوار اتلغى بعد ما العميل حوّل ${money(r.dep_amount)} مقدم. ${amt < +r.dep_amount ? `هترجّع المقدم ناقص ${money(r2(r.dep_amount - amt))}${r.cancel_fee > 0 && !r.owe_status ? ` (توصيلتك ${money(r.cancel_fee)} ومصاريف التحويل)` : ''}` : r.cancel_fault === 'driver' ? 'هترجّع المقدم كامل، لأن الإلغاء محسوب عليك' : 'هترجّع المقدم كامل'}. <b>مش هتقدر تقدّم على طلبات جديدة غير لما ترجّعهم</b></p>
    <div class="vf">محفظة العميل:<div class="num" dir="ltr">${esc(ph)}</div><button class="btn sm alt" data-act="copy" data-t="${esc(ph)}">انسخ الرقم</button></div>
    <label for="rref-${esc(r.id)}">بعد ما ترجّعهم اكتب رقم العملية</label><div class="row"><input id="rref-${esc(r.id)}" inputmode="numeric" maxlength="40" value="${fv('rref-' + r.id)}" placeholder="من رسالة التحويل"><button class="btn sm" data-act="dep-refund" data-id="${esc(r.id)}" style="flex:0 0 auto">رجّعتهم ✅</button></div>
    ${r.deposit_ok ? '' : `<details class="ns"><summary>المقدم موصلكش أصلاً؟</summary><p class="sub">العميل كاتب رقم العملية <b dir="ltr">${esc(r.dep_ref || '')}</b>. راجع رسايل المحفظة الأول، ولو مش عندك الإدارة هتراجع</p><button class="btn bad sm" data-act="never-came" data-id="${esc(r.id)}">موصلنيش، راجعوا</button></details>`}</div>`;
  }).join('');
}
// السواق ليه فلوس عند عميل مردّش
function oweDrv(only) {
  return (S.owes || []).filter(r => !only || r.owe_status === only).map(r => {
    const n = esc(r.client?.name || ''), id = esc(r.id), st = r.owe_status;
    if (st === 'sent') return `<div class="card push"><b>💵 العميل ${n} بيقول دفعلك ${money(r.owe_amt)}</b><p class="sub">رقم العملية <b dir="ltr">${esc(r.owe_ref)}</b>. اتأكد من رسالة التحويل الأول</p><div class="row"><button class="btn" data-act="owe-yes" data-id="${id}">وصلتني ✅</button><button class="btn bad" data-act="owe-no" data-id="${id}">موصلتش ❌</button></div></div>`;
    return `<div class="card"><b>💰 ليك ${money(r.owe_amt)} عند العميل ${n}</b><p class="sub">${st === 'denied' ? 'قلت إن الفلوس موصلتكش، والإدارة بتراجع' : r.no_show ? 'مردّش عليك بعد ما اشتريتله' : `توصيلة «${esc(r.what || '')}» اللي اتلغت بعد ما روحت`}. مش هيقدر يطلب تاني غير لما يدفعلك</p>${r.owe_way === 'cash' ? '<p class="tag ok">💵 العميل هيدفع كاش. كلّمه وروح خدهم</p>' : ''}${callLink(r.client?.phone, 'اتصل بالعميل')}<p class="hint" style="text-align:start">لما تاخدهم، أكّد أخدتهم إزاي:</p><div class="row"><button class="btn" data-act="owe-yes" data-way="cash" data-id="${id}">أخدتهم كاش ✅</button><button class="btn alt" data-act="owe-yes" data-way="vf" data-id="${id}">وصلوني على المحفظة ✅</button></div></div>`;
  }).join('');
}
const oweSum = l => r2(sum(l || [], r => +r.owe_amt));
const owesPage = () => `<div class="hgreet"><b>عملاء عليهم فلوس ليك</b></div>${(S.owes || []).length ? `<div class="card"><p class="sumb"><small>الإجمالي: </small><b>${money(oweSum(S.owes))}</b> <small>من ${S.owes.length === 1 ? 'عميل واحد' : S.owes.length === 2 ? 'عميلين' : S.owes.length + ' عملاء'}</small></p></div>${oweDrv()}` : '<div class="card"><p class="empty">مفيش عملاء عليهم فلوس ✅</p><p class="hint">لو عميل لغى بعد ما روحت أو مردّش عليك، هتلاقيه هنا لحد ما تاخد فلوسك</p></div>'}`;
const oweStrip = () => { const l = (S.owes || []).filter(r => r.owe_status !== 'sent'); return l.length ? `<button class="tstrip" data-act="dtab" data-t="owes"><span class="ti" aria-hidden="true">👥</span><span class="tw"><b>ليك ${money(oweSum(l))} عند عملاء</b><small>كلّمهم وأكّد لما تاخد فلوسك</small></span><i>افتح</i></button>` : ''; };
function driverWarn() {
  const me = S.me;
  if (me.blocked) return `<div class="card bad-card"><b>⛔ حسابك موقوف مؤقتاً</b><p class="sub">مش هتقدر تقدّم على طلبات جديدة بسبب الإنذارات اللي عليك. ابعت شكوى للإدارة علشان تفكّه</p>${adminMsg('ابعت شكوى للإدارة')}</div>`;
  return me.strikes > 0 ? '<div class="card push"><b>⚠️ عليك إنذار</b><p class="sub" style="margin-bottom:0">لغيت مشاوير كتير بعد الاتفاق. إنذار كمان وحسابك هيتوقف</p></div>' : '';
}
// فلوس المشوار عند السواق
function tripMoney(q) {
  const T = cTot(q.price, q), f = fees(q);
  if (legacyVf(q)) return `<p class="sub">العميل هيحوّل ${money(T)} على محفظة وديها، ووديها هتحوّلك حقك</p>`;
  const cut = f.c || f.d ? `<p class="hint" style="text-align:start">نسبة وديها ${money(r2(T - dNet(q.price, q)))} من التوصيل بس، وبتتجمع في حسابك معاها</p>` : '';
  if (hasGoods(q)) return `${billBox(q, true)}<div class="money-l"><span>صافي كسبك من التوصيل</span><b>${money(dNet(q.price, q))}</b></div>${cut}`;
  return `<div class="money-l"><span>هتستلم من العميل<br><b>${money(T)}</b> <small style="color:var(--mute)">${q.pay === 'vf' ? 'على محفظتك' : 'كاش'}</small></span><span style="text-align:end">صافيك<br><b>${money(dNet(q.price, q))}</b></span></div>${cut}`;
}
// «خطوتك دلوقتي» للسواق: جملة واحدة تقوله يعمل إيه
function nowTxt(q) {
  const goodsAt = esc((q.stops && q.stops[0] && q.stops[0].place) || q.from_text);
  if (isLater(q)) return ['ميعادك لسه جاي', startTxt(q)];
  if (q.need_deposit && !q.deposit_ok && q.dep_amount != null && !q.dep_denied) return ['أكّد إن الفلوس وصلتك', 'راجع رسالة التحويل الأول، وماتشتريش غير بعد ما تتأكد'];
  if (q.need_deposit && !q.deposit_ok) return ['استنى فلوس الحاجات', 'ماتشتريش غير لما الفلوس توصلك على محفظتك'];
  if (canStart(q)) return ['ابدأ الرحلة', q.deposit_ok ? 'الفلوس وصلتك. دوس لما تتحرك، والعميل هيعرف إن الرحلة بدأت' : 'دوس لما تتحرك، والعميل هيعرف إن الرحلة بدأت'];
  if (q.stage < 2) return q.kind === 'car' ? ['روح للعميل', esc(q.from_text)] : q.mode === 'send' ? ['روح استلم الحاجة', esc(q.from_text)] : ['روح اشتري الطلب', `${goodsAt}${q.stops && q.stops.length > 1 ? ` و${nWord(q.stops.length - 1, 'مكان تاني', 'مكانين تانيين', 'أماكن تانية', 'مكان تاني')}` : ''}`];
  if (q.return_at) return ['رجّع الحاجة للعميل', esc(q.from_text)];
  return [q.kind === 'car' ? 'وصّل العميل' : q.mode === 'send' ? 'وصّل الحاجة للمستلم' : 'وصّل الطلب للعميل', `${esc(q.to_text)}${q.mode === 'send' && q.receiver ? '، ' + esc(q.receiver) : ''}`];
}
// السواق: سعر العميل + يوافق عليه أو يقدّم سعر تاني، وجنبه هياخد كام بعد نسبة وديها
const netOut = (v, r) => v > 0 ? `هتاخد<b>${money(dNet(v, r))}</b>` : `هتاخد<b>—</b>`;
// ---------- صفحة السواق: في شغل؟ هكسب كام؟ عليّا إيه؟ ----------
const drvOn = () => S.me?.role === 'driver' && S.me.driver_status === 'approved' && !!S.me.name && !!S.person && !S.editMe && S.cView !== 'join';
// مشغول = معاه مشوار لسه ماأكدش تسليمه (نفس _busy في القاعدة)
const busyTrip = r => r.status === 'accepted' && !r.dispute && !r.delivered_at && !isLater(r);
const drvBusy = () => (S.trips || []).some(busyTrip);
// حاجة في حسابه مع وديها محتاجة منه خطوة
const acctHot = () => { const x = S.acct || {}; return !!(x.late || x.rej_dir || (x.pend_id && x.pend_dir !== 'to_admin') || (!x.pend_id && +x.owed >= (+S.settings.min_settle || 50))); };
function onlineCard() {
  const me = S.me, on = !!me.online;
  const stop = me.blocked ? 'حسابك موقوف، ابعت شكوى للإدارة' : refundOwed() ? 'رجّع للعميل فلوسه الأول' : isLate() ? `عليك ${money(S.acct.owed)} لوديها وميعادهم عدّى` : drvBusy() ? 'خلّص مشوارك الحالي الأول' : '';
  const note = (t, b) => `<div class="onote"><span>${t}</span>${b || ''}</div>`;
  const push = !on || !S.push || S.push === 'on' ? '' : S.push === 'off' ? note('🔕 الإشعارات مقفولة، والطلبات مش هتوصلك والتطبيق مقفول', '<button class="btn sm" data-act="push-on">شغّلها</button>')
    : S.push === 'denied' ? note('🔕 الإشعارات مقفولة من الموبايل. افتحها من الإعدادات ← التطبيقات ← وديها أو Chrome ← الإشعارات')
    : S.push === 'ios' ? note('🔕 علشان الإشعارات تشتغل على الآيفون: زرار المشاركة ⬆ ← «إضافة إلى الشاشة الرئيسية»، وافتح وديها من الأيقونة') : note('🔕 موبايلك مش بيدعم الإشعارات، فخلّي وديها مفتوح علشان تشوف الطلبات');
  return `<div class="onl ${!on ? '' : stop ? 'halt' : 'on'}"><button class="onb" data-act="online" aria-pressed="${on}"><span class="onk" aria-hidden="true"></span><span><b>${!on ? 'انت مش متاح' : stop ? 'الطلبات واقفة عنك' : 'انت متاح للطلبات'}</b><small>${!on ? 'دوس هنا علشان تستقبل طلبات' : stop || 'دوس هنا لو عاوز تقفل'}</small></span></button>
    ${isLate() && !me.blocked ? note('حوّلهم واكتب رقم العملية، وهترجع تشتغل على طول', '<button class="btn sm" data-act="dtab" data-t="money">حوّل دلوقتي</button>') : ''}${push}</div>`;
}
function sumStrip() {
  const td = calc(S.today || []), ow = S.acct ? +S.acct.owed || 0 : 0;
  return `<button class="dsum" data-act="dtab" data-t="money" aria-label="افتح فلوسي"><span><small>مشاوير اليوم</small>${cnt(td.n, 'd-n')}</span><span><small>كسبك اليوم</small>${cnt(r2(td.earn), 'd-earn', 1)}</span><span class="${ow >= 1 ? 'due' : ''}"><small>${ow <= -1 ? 'ليك عند وديها' : 'عليك لوديها'}</small>${cnt(r2(Math.abs(ow)), 'd-owe', 1)}</span></button>`;
}
function jobCard(r) {
  const st = Array.isArray(r.stops) && r.stops.length ? r.stops : null, it = Array.isArray(r.items) && r.items.length ? r.items : null, id = esc(r.id);
  const from = st ? st.map(x => x.place).join('، وبعدين ') : r.from_text;
  const list = st ? st.map(x => x.list && CATS[x.cat] ? `${CATS[x.cat].t} (${gCnt(x.list.length, CATS[x.cat].kg)})` : x.items) : it || (r.what ? [r.what] : []);
  const flags = `${r.fragile ? '<span class="tag warn">⚠️ قابلة للكسر</span> ' : ''}${r.size === 'large' ? '<span class="tag warn">حجمها كبير</span> ' : ''}${r.payer === 'receiver' ? '<span class="tag">المستلم هو اللي هيدفع</span> ' : ''}`;
  return `<div class="req job"><div class="r1"><span class="tag">${r.kind === 'car' ? esc(r.occasion || 'عربية') : r.mode === 'bring' ? 'هاتلي حاجة' : 'وصّل حاجة'}</span>${r.start_at ? `<b>📅 ${startTxt(r)}</b>` : `<small>${hm(r.created_at)}</small>`}</div>
    <ol class="ft"><li><small>من</small><b>${esc(from)}</b></li><li><small>إلى</small><b>${esc(r.to_text)}</b></li></ol>
    ${list.length && !(r.kind === 'car' && list[0] === r.occasion) ? `<p class="jw"><small>المطلوب</small>${esc(list.join('، '))}</p>` : ''}
    <p class="jt">${flags}${trust(r)}</p>
    <details class="ns jd" data-fold="jd-${id}" ${(S.folds || {})['jd-' + r.id] ? 'open' : ''}><summary>كل تفاصيل الطلب</summary>${route(r)}</details>
    ${S.myOffers[r.id] ? offerBox(r) : bidBox(r)}</div>`;
}
// السعر المختار: اللي داس عليه أو كتبه، ولو مااختارش يبقى سعر العميل
// سعر العميل بيتعرض للموافقة بس لو مش أقل من أقل سعر
const okCp = r => +r.client_price >= minP() ? +r.client_price : 0;
const cutTxt = (p, r) => { const f = fees(r); return !f.d || (p > 0 && dNet(p, r) >= p) ? 'من غير أي خصم' : `بعد نسبة وديها ${pctTxt(f.d)}`; };
const bidVal = r => { const v = S.f['bid-' + r.id]; return v == null || v === '' ? (S.f['bo-' + r.id] ? 0 : okCp(r)) : r2(v); };
const bidLbl = (p, r) => !(p > 0) ? (S.f['bo-' + r.id] || (!okCp(r) && r.kind === 'car') ? 'اكتب سعرك الأول' : 'اختار سعرك الأول') : p === +r.client_price ? `موافق على سعر العميل: ${money(p)}` : `ابعت سعري: ${money(p)}`;
function bidBox(r) {
  const stop = S.me.blocked ? 'حسابك موقوف، ابعت شكوى للإدارة' : refundOwed() ? 'رجّع للعميل فلوسه الأول علشان تقدر تقدّم' : isLate() ? 'حوّل اللي عليك لوديها الأول علشان تقدر تقدّم' : !isLater(r) && drvBusy() ? 'خلّص مشوارك الحالي الأول علشان تقدر تقدّم' : sameTime(r) ? 'عندك حجز تاني في نفس الميعاد' : '';
  if (stop) return `<p class="tag bad" style="margin-top:8px">${stop}</p>`;
  const id = esc(r.id), cp = okCp(r), low = +r.client_price > 0 && !cp, p = bidVal(r);
  const opts = cp ? [0, ...(cp >= 200 ? [25, 50, 100] : [5, 10, 15])].map(s => r2(cp + s)) : r.kind === 'car' ? [] : [0, 5, 10, 15].map(s => r2(Math.max(15, minP()) + s));
  const own = S.f['bo-' + r.id] || !opts.length;
  return `<div class="bb" id="bb-${id}">
    <div class="jm"><div><small>صافي ليك</small><b class="jnet">${p > 0 ? money(dNet(p, r)) : '—'}</b><small class="jcut">${cutTxt(p, r)}</small></div>
    ${hasGoods(r) ? `<div class="g"><small>${r.need_deposit ? 'تمن الحاجات' : 'هتدفع من معاك'}</small><b>${money(goods(r))}</b><small>${r.need_deposit ? 'العميل هيحوّلك مقدم قبل ما تشتري' : 'تقريباً، وترجعلك مع أجرتك'}</small></div>` : ''}</div>
    ${low ? `<p class="note">العميل عارض ${money(r.client_price)}، وأقل سعر للتوصيلة ${money(minP())}. ابعت سعرك وهو يقرر</p>` : ''}
    ${opts.length ? `<div class="chips" role="group" aria-label="سعر التوصيل">${opts.map((v, i) => `<button data-act="bid-set" data-id="${id}" data-p="${v}" aria-pressed="${!own && v === p}"><b>${money(v)}</b>${cp ? `<small>${i ? '+' + r2(v - cp) : 'سعر العميل'}</small>` : ''}</button>`).join('')}</div>` : ''}
    ${own ? `<label for="bid-${id}">${r.kind === 'car' ? 'سعرك للمشوار كله' : 'سعرك للتوصيل'}</label><input id="bid-${id}" data-bid="${id}" type="number" inputmode="decimal" step="0.5" min="${minP()}" placeholder="${r.kind === 'car' ? 'اكتب السعر بالجنيه' : `أقل سعر ${money(minP())}`}" value="${fv('bid-' + r.id)}">` : ''}
    <button class="btn jgo" data-act="bid" data-id="${id}" data-p="${p > 0 ? p : ''}">${bidLbl(p, r)}</button>
    ${own ? '' : `<button class="back jo" data-act="bid-set" data-id="${id}" data-p="own">اكتب سعر تاني</button>`}</div>`;
}
// وهو بيكتب السعر: الصافي والزرار بيتغيروا معاه من غير ما الصفحة تتعاد
function bidSync(id) {
  const box = document.getElementById('bb-' + id), r = (S.open || []).find(x => x.id === id); if (!box || !r) return;
  const p = bidVal(r), go = box.querySelector('.jgo');
  box.querySelector('.jnet').textContent = p > 0 ? money(dNet(p, r)) : '—'; box.querySelector('.jcut').textContent = cutTxt(p, r);
  go.dataset.p = p > 0 ? p : ''; go.textContent = bidLbl(p, r);
}
const tripPage = q => backStrip() + turnBar(q) + driverWarn() + lateBanner() + refundCards() + backCards(true) + (q.dispute ? heldCard(q) : driverTrip(q)) + tripStrip();
// معاه مشوار شغال: بنقوله إن فيه طلبات مستنية من غير أي تفاصيل
function lockPage() {
  const r = S.trips.find(busyTrip), n = S.me.online ? S.openN || 0 : 0, t = turn(r);
  return `<div class="hgreet"><b>الطلبات</b></div><div class="card center lock"><span class="lk" aria-hidden="true">🔒</span><h2>خلّص مشوارك علشان يبانلك الجديد</h2>
    <p class="sub">${n ? `فيه <b>${n === 1 ? 'طلب واحد' : n === 2 ? 'طلبين' : n <= 10 ? n + ' طلبات' : n + ' طلب'}</b> ${n === 1 ? 'مستنيك' : 'مستنيينك'}` : S.me.online ? 'مفيش طلبات جديدة دلوقتي' : 'انت مش متاح، فمش هيوصلك إشعار بالطلبات'}</p>
    ${t ? `<p class="lt"><small>${t[0] === 'd' ? 'الدور عليك' : 'الدور على العميل'}</small><b>${esc(t[2])}</b></p>` : ''}
    <button class="btn" data-act="dtab" data-t="trip">افتح مشواري</button></div>${oweDrv('sent')}`;
}
function driver() {
  const me = S.me, q = S.cur;
  if (S.dTab === 'money') return driverMoney();
  if (S.dTab === 'owes') return owesPage();
  if (S.dTab === 'trip') return q ? tripPage(q) : `<div class="hgreet"><b>مشواري</b></div><div class="card center"><h2>مفيش مشوار شغال دلوقتي</h2><p class="sub">أول ما عميل يوافق على سعرك، المشوار هيفتحلك هنا</p><button class="btn" data-act="dtab" data-t="jobs">شوف الطلبات</button></div>${tripStrip()}`;
  if (drvBusy()) return lockPage();
  const x = S.acct || {}, got = x.pend_id && x.pend_dir !== 'to_admin';
  return `<div class="hgreet"><b>${greet()}</b></div>${onlineCard()}${sumStrip()}${fbReCard()}
  ${walNag()}${cxCard()}${driverWarn()}${oweDrv('sent')}${oweStrip()}${refundCards()}${backCards(true)}
  ${got ? `<button class="tstrip" data-act="dtab" data-t="money"><span class="ti" aria-hidden="true">💸</span><span class="tw"><b>وديها حوّلتلك ${money(x.pend_amount)}</b><small>أكّد إنها وصلتك</small></span><i>افتح</i></button>` : ''}
  ${S.toRate ? rateCard(S.toRate, 'العميل ' + (S.toRate.client?.name || '')) : ''}${tripStrip(1)}
  <div class="sec">طلبات جديدة ${me.online ? `<b>${S.openN || 0}</b>` : ''}</div>
  ${!me.online ? '<p class="empty">الطلبات هتظهر هنا لما تبقى متاح</p>' : (S.open.filter(r => !S.myOffers[r.id]).map(jobCard).join('') || `<p class="empty">مفيش طلبات ${S.open.length ? 'تانية ' : ''}دلوقتي. أول ما عميل يطلب ${S.push === 'on' ? 'هيجيلك إشعار' : 'هتلاقي الطلب هنا'}</p>`) + (S.open.length > (S.openN || 0) ? `<div class="sec">مستني رد العميل عليها</div>${S.open.filter(r => S.myOffers[r.id]).map(jobCard).join('')}` : '')}`;
}
// ---------- فلوسي ----------
async function loadMoney() {
  const n = new Date(), a = new Date(Math.min(new Date(n.getFullYear(), n.getMonth(), 1), new Date(n.getFullYear(), n.getMonth(), n.getDate() - 6)));
  const {data, error} = await sb.from('requests').select('*').eq('driver_id', S.me.id).eq('status', 'done').gte('done_at', a.toISOString()).order('done_at', {ascending: false}).limit(1000);
  S.dmErr = !!error; if (error) throw error;
  S.dm = [...(data || []), ...await loadCxFees(a.toISOString())];
}
function driverMoney() {
  const per = S.dPer || 'day', n = new Date(), x = S.acct || {};
  const from = per === 'day' ? new Date(n.getFullYear(), n.getMonth(), n.getDate()) : per === 'week' ? new Date(n.getFullYear(), n.getMonth(), n.getDate() - 6) : new Date(n.getFullYear(), n.getMonth(), 1);
  const src = S.dm || (per === 'day' ? S.today : null);
  const seg = `<div class="seg dper">${[['day', 'النهارده'], ['week', 'آخر 7 أيام'], ['month', 'الشهر ده']].map(([k, l]) => `<button data-act="dper" data-t="${k}" aria-pressed="${per === k}">${l}</button>`).join('')}</div>`;
  let earn, list = '';
  if (!src) earn = `<div class="card earn">${seg}<p class="empty">${S.dmErr ? 'معرفناش نجيب مشاويرك دلوقتي' : 'بيحمّل…'}</p>${S.dmErr ? `<button class="btn alt" data-act="dper" data-t="${per}">جرّب تاني</button>` : ''}</div>`;
  else {
    const l = src.filter(t => new Date(t.done_at) >= from).sort((a, b) => new Date(b.done_at) - new Date(a.done_at)), c = calc(l);
    const ok = l.filter(t => t.pay === 'cash' || t.paid), got = f => r2(sum(ok.filter(f), t => cTot(t.price, t)));
    const k = got(t => t.pay === 'cash'), v = got(t => t.pay === 'vf' && t.vf_direct), row = (a, b) => `<div><span>${a}</span><b>${b}</b></div>`;
    earn = `<div class="card earn">${seg}<p class="sumb"><small>صافي كسبك</small><b>${money(c.earn)}</b><small>${l.length ? 'من ' + (l.length === 1 ? 'مشوار واحد' : l.length === 2 ? 'مشوارين' : `${l.length} ${l.length < 11 ? 'مشاوير' : 'مشوار'}`) : 'مفيش مشاوير خلصت لسه'}</small></p>
      ${l.length ? `<div class="rsum">${k ? row('أجرة استلمتها كاش', money(k)) : ''}${v ? row('أجرة على محفظتك', money(v)) : ''}${c.vf ? row('تحويلات وصلت لوديها', money(c.vf)) : ''}${c.fee ? row('نسبة وديها', '− ' + money(c.fee)) : ''}</div>` : ''}
      ${c.pend ? `<p class="note">${money(c.pend)} تحويلات لسه متأكدتش، ومش داخلة في الحساب لحد ما تتأكد</p>` : ''}</div>`;
    const show = S.dmAll ? l : l.slice(0, 30), days = [...new Set(show.map(t => dstr(new Date(t.done_at))))];
    list = l.length ? `<div class="sec">كسبت من كل مشوار</div>${days.map(d => { const all = l.filter(t => dstr(new Date(t.done_at)) === d);
      return `<div class="card dl"><h3><span>${d === dstr(n) ? 'النهارده' : dayName(d)}</span><b>${money(calc(all).earn)}</b></h3>${show.filter(t => dstr(new Date(t.done_at)) === d).map(t => `<div class="rl"><time>${hm(t.done_at)}</time><div class="w">${t.cx ? '❌ مشوار اتلغى: ' : ''}${esc(t.from_text)} ← ${esc(t.to_text)}<small>العميل دفع ${money(cTot(t.price, t))} للتوصيل${hasGoods(t) ? `، و${money(goods(t))} تمن الحاجات` : ''}</small></div><div class="a">${money(dNet(t.price, t))}</div></div>`).join('')}</div>`; }).join('')}
      ${show.length < l.length ? `<button class="btn alt" data-act="dm-all">اعرض باقي المشاوير (${l.length - show.length})</button>` : ''}` : '';
  }
  const live = drvBusy() ? `<button class="tstrip" data-act="dtab" data-t="trip"><span class="ti" aria-hidden="true">🛵</span><span class="tw"><b>عندك مشوار شغال</b><small>ارجعله علشان تكمّل الخطوات</small></span><i>افتح</i></button>` : '';
  return `<div class="hgreet"><b>فلوسي</b></div>${live}${acctHot() ? driverPayCard() + earn : earn + driverPayCard()}${list}`;
}
// الشريط الثابت تحت
const dbar = document.createElement('nav'); dbar.id = 'dbar'; dbar.hidden = true; dbar.setAttribute('aria-label', 'صفحات وديها'); document.body.appendChild(dbar);
function drawBar() {
  const cli = cliOn(), on = drvOn() || (cli && !(inWiz() && !S.cur && !S.myPage && !S.fbPage && S.dTab !== 'orders')); dbar.hidden = !on; document.body.classList.toggle('hasbar', on); if (!on) { dbar.innerHTML = ''; return; }
  const cur = S.myPage || S.fbPage ? 'me' : ['money', 'orders', 'trip', 'owes'].includes(S.dTab) ? S.dTab : 'jobs', busy = cli ? !!S.cur : drvBusy();
  const wait = cli && cur !== 'jobs' && (S.trips || []).some(r => r.status === 'open' && S.offN?.[r.id]) || (cli && cur !== 'jobs' && S.cur && turn(S.cur)?.[0] === 'c');
  const news = !cli && S.me.online && cur !== 'jobs' ? S.openN || 0 : 0;
  const ic = {trip: '<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5"/>', home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', orders: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>', jobs: '<path d="M4 7h16v13H4zM8 7V4h8v3M4 12h16"/>', owes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6 1.2 0 2.3.3 3.2.8"/><circle cx="17.5" cy="17" r="4.5"/><path d="M17.5 14.8v4.4M16 17h3"/>', money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>', me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>'};
  dbar.innerHTML = (cli ? [['jobs', busy ? 'طلبي' : 'الرئيسية', wait ? '!' : ''], ['orders', 'طلباتي', ''], ['me', 'حسابي', '']] : [['jobs', 'الطلبات', news], ['trip', 'مشواري', busy && cur !== 'trip' ? '!' : ''], ['money', 'فلوسي', cur !== 'money' && acctHot() ? '!' : ''], ['owes', 'عليهم فلوس', (S.owes || []).length || ''], ['me', 'حسابي', '']])
    .map(([k, l, b]) => `<button data-act="dtab" data-t="${k}"${cur === k ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ic[cli && k === 'jobs' && !busy ? 'home' : k]}</svg><span>${l}</span>${b ? `<i${b === '!' ? ' aria-label="محتاج منك خطوة"' : ` aria-label="${k === 'owes' ? 'العدد ' + b : b + ' جديد'}"`}>${b}</i>` : ''}</button>`).join('');
}
async function goTab(t) {
  S.fbPage = S.editMe = false; S.myPage = t === 'me'; if (S.me.role === 'client') S.cView = 'home';
  if (t !== 'me') S.dTab = t;
  const was = S.cur?.id; if (t === (S.me.role === 'driver' ? 'trip' : 'jobs')) { S.sel = null; S.cur = pickCur(S.trips || []); }
  render(); scrollTo(0, 0);
  if (t === 'me') await loadMy();
  if (t === 'money') await loadMoney();
  if (t !== 'me' && t !== 'money' && t !== 'owes' && S.cur && S.cur.id !== was) await (S.me.role === 'driver' ? loadDriver() : loadClient());
}

// ---------- الحساب ----------
function calc(trips) {
  const ok = trips.filter(t => t.pay === 'cash' || t.paid);
  // العميل بيدفع cTot، والسواق بياخد dNet، والفرق نسبة وديها. محفظة للسواق مباشرة زي الكاش، معاه هو
  const held = t => t.pay === 'cash' || t.vf_direct;
  const cash = r2(sum(ok.filter(held), t => cTot(t.price, t))), vf = r2(sum(ok.filter(t => !held(t)), t => cTot(t.price, t)));
  const pend = r2(sum(trips.filter(t => t.pay === 'vf' && !t.vf_direct && !t.paid), t => cTot(t.price, t)));
  const fee = r2(sum(ok, t => cTot(t.price, t) - dNet(t.price, t)));
  const total = cash + vf;
  return {n: trips.length, cash, vf, pend, total, fee, earn: r2(total - fee), net: r2(vf - fee)};
}
// إيصال اليوم زي وصل الكاشير: سطر لكل مشوار وتحته الحساب
function dayCard(trips, d, adm) {
  const c = calc(trips);
  const payTag = t => t.pay === 'cash' ? 'كاش' : t.vf_direct ? 'محفظة إلكترونية' : t.paid ? 'محفظة وديها ✅' : 'محفظة وديها ⏳';
  const line = t => `<div class="rl"><time>${hm(t.done_at)}</time><div class="w">${esc(t.from_text)} ← ${esc(t.to_text)}<small>${esc(t.what || t.occasion || '')}${fees(t).c ? ` · سعر السواق ${money(t.price)}` : ''}</small></div><div class="a">${money(cTot(t.price, t))}<small>${payTag(t)}</small></div>
    ${hasGoods(t) ? `<small class="x2" style="color:var(--mute)">+ حاجات ${t.buy_total != null ? '' : 'حوالي '}${money(goods(t))}${t.dep_amount != null && t.deposit_ok ? `، والمقدم كان ${money(t.dep_amount)}` : ''}</small>` : ''}
    ${!t.vf_direct && t.pay === 'vf' && !t.paid ? `<small class="x2" style="color:var(--warn)">لسه متأكدش${t.vf_ref ? ` · رقم العملية ${esc(t.vf_ref)}` : ''}</small>${adm ? `<button class="btn sm x2" data-act="confirm" data-id="${esc(t.id)}">أكّد الدفع</button>` : ''}` : ''}</div>`;
  return `<div class="card"><h3>${adm ? 'إيصال ' + esc(d.name) : '🧾 إيصال النهارده'}</h3>
  ${c.n ? `<div class="rcpt"><div class="rcpt-h"><b>وديها</b><small>${new Date(trips[0].done_at).toLocaleDateString('ar-EG-u-nu-latn', {weekday: 'long', day: 'numeric', month: 'long'})} · ${nTrips(c.n)}</small></div>
  ${trips.map(line).join('')}
  <div class="rsum">${(() => { const ok = trips.filter(t => t.pay === 'cash' || t.paid), k = r2(sum(ok.filter(t => t.pay === 'cash'), t => cTot(t.price, t))), v = r2(sum(ok.filter(t => t.pay === 'vf' && t.vf_direct), t => cTot(t.price, t)));
    return `${k ? `<div><span>${adm ? 'استلم' : 'استلمت'} كاش</span><b>${money(k)}</b></div>` : ''}${v ? `<div><span>${adm ? 'على محفظته' : 'على محفظتك'}</span><b>${money(v)}</b></div>` : ''}`; })()}${c.vf ? `<div><span>تحويلات وصلت لوديها</span><b>${money(c.vf)}</b></div>` : ''}<div><span>الإجمالي</span><b>${money(c.total)}</b></div><div><span>نسبة وديها</span><b>− ${money(c.fee)}</b></div><div class="big2"><span>${adm ? 'صافي السواق' : 'صافي كسبك'}</span><b>${money(c.earn)}</b></div></div></div>
  ${c.pend ? `<p class="note">${money(c.pend)} تحويلات لسه متأكدتش، ومش داخلة في الحساب لحد ما تتأكد</p>` : ''}
  ${!c.vf ? `<p class="hint" style="text-align:start">نسبة وديها ${money(c.fee)} اتضافت على ${adm ? 'حسابه' : 'حسابك'} مع وديها</p>` : c.net >= 0 ? `<div class="final in">${adm ? 'هتحوّل للسواق' : 'هيتحوّلك'}<b>${money(c.net)}</b><small>التحويلات اللي وصلت للموقع ${money(c.vf)}، ناقص نسبة الموقع ${money(c.fee)}</small></div>`
    : `<div class="final out">${adm ? 'السواق هيحوّلك' : 'هتحوّل على ' + esc(S.settings.vf_number)}<b>${money(-c.net)}</b><small>نسبة الموقع ${money(c.fee)}، والكاش ${adm ? 'كان مع السواق' : 'كان معاك'}</small></div>`}` : '<p class="empty">مفيش مشاوير خلصت النهارده</p>'}</div>`;
}
function invText(d, trips, day) {
  const c = calc(trips);
  let s = `فاتورة وديها، يوم ${day}\nالسواق: ${d.name}\n\n`;
  trips.forEach((t, i) => { s += `${i + 1}. ${hm(t.done_at)}  ${t.from_text} ← ${t.to_text}  ${money(cTot(t.price, t))}  (${t.pay === 'cash' ? 'كاش' : t.vf_direct ? 'محفظة إلكترونية للسواق' : t.paid ? 'محفظة إلكترونية' : 'محفظة إلكترونية، لسه متأكدش ومش محسوب'})\n`; });
  s += `\nعدد المشاوير: ${c.n}\nالإجمالي: ${money(c.total)}\nمنهم كاش معاك: ${money(c.cash)}\nمنهم تحويلات وصلت للموقع: ${money(c.vf)}\nنسبة الموقع: ${money(c.fee)}\nصافي كسبك: ${money(c.earn)}\n\n`;
  s += !c.vf ? `نسبة وديها ${money(c.fee)} بتتجمع في حسابك المجمّع مع وديها` : c.net >= 0 ? `هيتحوّلك ${money(c.net)} على محفظتك ${payTo(d)}` : `مطلوب منك تحوّل ${money(-c.net)} على رقم ${S.settings.vf_number}`;
  return s;
}

// ---------- الأدمن ----------
const who = (p, l) => p ? `${l} <b>${esc(p.name || '')}</b> <a href="tel:${esc(p.phone)}" dir="ltr">${esc(p.phone || '')}</a>` : '';
const kindTag = r => `<span class="tag">${r.kind === 'car' ? esc(r.occasion || 'عربية') : r.mode === 'bring' ? 'هاتلي حاجة' : 'وصّل حاجة'}</span>`;
const when = t => t ? new Date(t).toLocaleDateString('ar-EG-u-nu-latn', {day: 'numeric', month: 'short'}) + ' ' + hm(t) : '';
function aRow(r, tag, btn) {
  return `<div class="req"><div class="r1"><span>${kindTag(r)} ${tag}</span>${r.price ? `<b>${money(cTot(r.price, r))} · ${r.pay === 'vf' ? 'محفظة إلكترونية' : 'كاش'}</b>` : ''}</div>
    <p class="who2">${who(r.client, '👤 العميل:')}${r.driver ? '<br>' + who(r.driver, '🛵 السواق:') : ''}</p>${route(r)}${r.driver && hasGoods(r) ? `<p class="hint" style="text-align:start">${r.buy_total != null ? 'فعلي' : 'تقريباً'}: ${billLine(r)} = <b>${money(billTot(r))}</b>${r.dep_amount != null ? `<br>مقدم ${money(r.dep_amount)} (رقم العملية ${esc(r.dep_ref || '')})` : ''}${r.back_status ? '<br>' + backTxt(r) : ''}</p>` : ''}${btn ? `<div class="row" style="margin-top:8px">${btn}</div>` : ''}</div>`;
}
function liveTab() {
  const open = S.live.filter(r => r.status === 'open'), run = S.live.filter(r => r.status === 'accepted' && !r.dispute);
  const today = dstr(new Date()), doneToday = S.doneList.filter(r => r.done_at && dstr(new Date(r.done_at)) === today);
  const stageTxt = r => (r.need_deposit && !r.deposit_ok ? '<span class="tag warn">مستني العميل يحوّل تمن الحاجة</span>' : `<span class="tag ok">${esc(stageLabels(r)[Math.max(0, r.stage - 1)])}</span>`)
    + (r.buy_ask_status === 'wait' ? ` <span class="tag warn">🧾 مستني العميل يوافق على ${money(r.buy_ask)}</span>` : '') + (r.dep_denied ? ' <span class="tag bad">السواق بيقول المقدم موصلش</span>' : '')
    + (r.arrived_at ? ' <span class="tag">🏠 وصل للعميل</span>' : '') + (r.c_phone_at ? ' <span class="tag warn">📞 العميل مبيردش</span>' : '')
    + (r.nudge_at ? ' <span class="tag warn">⚠️ العميل بعت إنذار</span>' : '')
    + (r.delivered_at ? ' <span class="tag ok">السواق سلّم</span>' : '') + (r.received_at ? ' <span class="tag ok">العميل استلم</span>' : '');
  return `<div class="kpis" style="margin-bottom:14px"><div class="kpi"><small>مستنية سواق</small><b>${open.length}</b></div><div class="kpi"><small>شغالة دلوقتي</small><b>${run.length}</b></div><div class="kpi"><small>وصلت النهارده</small><b>${doneToday.length}</b></div></div>
  ${heldAdmin()}${backAdmin()}${refAdmin()}
  <div class="card"><h3>⏳ مستنية سواق (${open.length})</h3><p class="sub">طلبات لسه العميل مختارش سواق ليها</p>
    ${open.length ? open.map(r => aRow(r, `<small style="color:var(--mute)">من ${when(r.created_at)} · ${S.offerCount[r.id] ? S.offerCount[r.id] + ' عرض سعر' : '<span class="tag warn">لسه مفيش عروض</span>'}</small>`, `<button class="btn sm bad" data-act="a-del" data-id="${esc(r.id)}">🗑️ احذف الطلب</button>`)).join('') : '<p class="empty">مفيش</p>'}</div>
  <div class="card"><h3>🛵 شغالة دلوقتي (${run.length})</h3><p class="sub">السواق اتفق مع العميل وفي الطريق</p>
    ${run.length ? run.map(r => aRow(r, stageTxt(r) + ` <small style="color:var(--mute)">من ${when(r.accepted_at)}</small>` + (isLater(r) ? ` <span class="tag">📅 ${startTxt(r)}</span>` : minsSince(r.accepted_at) > 180 ? ' <span class="tag bad">⏰ متعلق</span>' : ''))
      + `<details class="ns" style="margin:-6px 0 12px"><summary>⚙️ اقفل المشوار ده بإيدك</summary><p class="sub">استخدمها لو المشوار خلص فعلاً والطرفين ماأكدوش، أو لو في مشكلة</p>
        <div class="row"><button class="btn sm" data-act="a-close" data-id="${esc(r.id)}" data-how="cash">خلص، اتدفع كاش</button><button class="btn sm alt" data-act="a-close" data-id="${esc(r.id)}" data-how="vf">خلص، محفظة إلكترونية</button><button class="btn sm bad" data-act="a-close" data-id="${esc(r.id)}" data-how="cancel_c">الغيه، بسبب العميل</button><button class="btn sm bad" data-act="a-close" data-id="${esc(r.id)}" data-how="cancel_d">الغيه، بسبب السواق</button></div></details>`).join('') : '<p class="empty">مفيش</p>'}</div>
  <div class="card"><h3>💳 تحويلات محافظ مستنية تأكيد (${S.unpaid.length})</h3>
    ${S.unpaid.length ? S.unpaid.map(r => `<div class="req"><div class="r1"><b>${money(r.price)} من ${esc(r.client?.name)}</b><span>${r.vf_ref ? 'رقم العملية ' + esc(r.vf_ref) : '<span class="tag warn">العميل لسه مكتبش رقم العملية</span>'}</span></div><small style="color:var(--mute)">${esc(r.from_text)} ← ${esc(r.to_text)} · السواق ${esc(r.driver?.name)}</small><div style="margin-top:8px"><button class="btn sm" data-act="confirm" data-id="${esc(r.id)}">وصلني، أكّد الدفع</button></div></div>`).join('') : '<p class="empty">مفيش</p>'}</div>
  <div class="card"><h3>✅ وصلت (آخر ${S.doneList.length})</h3>
    ${S.doneList.length ? S.doneList.map(r => aRow(r, `<small style="color:var(--mute)">وصلت ${when(r.done_at)} · ${r.pay === 'vf' ? 'محفظة إلكترونية' : 'كاش'}</small>${r.closed_by === 'auto' ? ' <span class="tag warn">اتقفل لوحده</span>' : r.closed_by === 'admin' ? ' <span class="tag warn">انت قفلته</span>' : ''}${r.d_pay && r.c_pay && r.d_pay !== r.c_pay ? ` <span class="tag bad">⚠️ السواق قال ${r.d_pay === 'vf' ? 'محفظة' : 'كاش'} والعميل قال ${r.c_pay === 'vf' ? 'محفظة' : 'كاش'}</span>` : ''}`, `<button class="btn sm alt" data-act="a-hide" data-h="1" data-id="${esc(r.id)}">👁️ اخفيه من القايمة</button>`)).join('') : '<p class="empty">لسه مفيش</p>'}
    ${S.hiddenCount ? `<button class="btn sm alt" data-act="a-hidden" style="margin-top:10px">${S.showHidden ? 'اقفل المخفية' : `👁️ اعرض المخفية (${S.hiddenCount})`}</button>` : ''}
    ${S.showHidden && S.hiddenList.length ? `<p class="sub" style="margin-top:10px">مخفية من القايمة بس، ولسه محسوبة في الحسابات والنسخة الاحتياطية</p>${S.hiddenList.map(r => aRow(r, `<small style="color:var(--mute)">وصلت ${when(r.done_at)}</small> <span class="tag">مخفي</span>`, `<button class="btn sm alt" data-act="a-hide" data-h="0" data-id="${esc(r.id)}">رجّعه للقايمة</button>`)).join('')}` : ''}</div>
  <div class="card"><h3>❌ اتلغت</h3>
    ${S.cxList.length ? S.cxList.map(r => aRow(r, r.no_show ? `<span class="tag bad">العميل مردّش</span> <small>${esc(r.no_show_note || '')}</small>` : r.closed_by === 'admin' ? `<span class="tag warn">انت لغيته${r.cancel_by ? (r.cancel_by === 'driver' ? '، بسبب السواق' : '، بسبب العميل') : ''}</span>` : r.cancel_by ? `<span class="tag warn">${r.cancel_by === 'driver' ? 'السواق' : 'العميل'} لغى</span> <small>${esc(r.cancel_reason || '')}</small>` : r.closed_by === 'auto' ? '<small style="color:var(--mute)">اتقفلت لوحدها، محصلش اتفاق</small>' : '<small style="color:var(--mute)">العميل لغاها قبل ما يختار سواق</small>', r.no_show || r.owe_status || r.cancel_fee != null || (r.refund_status && r.refund_status !== 'ok') ? '' : `<button class="btn sm bad" data-act="a-del" data-id="${esc(r.id)}">🗑️ احذف الطلب</button>`)).join('') : '<p class="empty">مفيش</p>'}</div>`;
}
// مقدمات مشاوير اتلغت: الإدارة تتابع وتحكم لو فيه خلاف
const refNeeds = () => (S.refAll || []).filter(r => ['denied', 'review'].includes(r.refund_status));
function refAdmin() {
  const need = refNeeds(), l = [...need, ...(S.refAll || []).filter(r => !need.includes(r))]; if (!l.length) return '';
  const T = {due: ['warn', 'السواق لسه مارجّعش'], sent: ['', 'السواق رجّع، مستني العميل يأكد'], denied: ['bad', 'العميل بيقول مرجعتش'], review: ['bad', 'محتاج قرارك']};
  return `<div class="card"><h3>💸 مقدمات لازم ترجع (${l.length})</h3><p class="sub">السواق اللي عليه مقدم متوقف عن الطلبات الجديدة لحد ما يرجّعه. كلّم الطرفين وراجع أرقام العمليات قبل ما تقرر</p>${l.map(r => { const id = esc(r.id), t = T[r.refund_status]; return `<div class="req"><div class="r1"><b>المقدم ${money(r.dep_amount)}</b><span class="tag ${t[0]}">${t[1]}</span></div>
    <p class="who2">${who(r.client, '👤 العميل:')}<br>${who(r.driver, '🛵 السواق:')}</p>
    <p class="hint" style="text-align:start">${r.cancel_by ? `الإلغاء بسبب ${r.cancel_by === 'driver' ? 'السواق' : 'العميل'}${r.cancel_reason ? ': ' + esc(r.cancel_reason) : ''}<br>` : r.no_show ? 'العميل مردّش<br>' : ''}عملية المقدم <b dir="ltr">${esc(r.dep_ref || '')}</b>${r.dep_denied ? ' (السواق بيقول موصلتش)' : ''}${r.refund_ref ? `<br>عملية الرد <b dir="ltr">${esc(r.refund_ref)}</b> (${money(r.refund_amount)})` : ''}${r.buy_total != null ? `<br>السواق كان اشترى الحاجات بـ ${money(r.buy_total)}` : ''}</p>
    <label for="ramt-${id}">السواق يرجّع كام للعميل؟</label><div class="row"><input id="ramt-${id}" type="number" step="0.5" min="1" max="${esc(r.dep_amount)}" value="${fv('ramt-' + r.id, r.refund_due)}"><button class="btn sm" data-act="a-ref-pay" data-id="${id}" style="flex:0 0 auto">يرجّع المبلغ ده</button></div>
    <button class="btn sm alt" data-act="a-ref-ok" data-id="${id}" style="margin-top:8px">الموضوع اتحل، اقفله</button></div>`; }).join('')}</div>`;
}
const oweNeeds = () => (S.oweAll || []).filter(r => r.owe_status === 'denied');
function oweAdmin() {
  const need = oweNeeds(), l = [...need, ...(S.oweAll || []).filter(r => !need.includes(r))]; if (!l.length) return '<div class="card"><h3>👥 عملاء عليهم فلوس لسواقين</h3><p class="empty">مفيش عملاء عليهم فلوس ✅</p></div>';
  const T = {due: ['warn', 'العميل لسه مادفعش'], sent: ['', 'دفع، مستني السواق يأكد'], denied: ['bad', 'السواق بيقول موصلتش']};
  return `<div class="card"><h3>👥 عملاء عليهم فلوس لسواقين (${l.length})</h3><p class="sumb"><small>الإجمالي: </small><b>${money(oweSum(l))}</b></p><p class="sub">العميل متوقف عن الطلب لحد ما يدفع. أول ما السواق يأكد إنه أخدهم كاش أو على المحفظة، العميل بيتشال من هنا ونسبة وديها بتتضاف على السواق. لو السواق غلطان الغي المبلغ</p>${l.map(r => { const id = esc(r.id), t = T[r.owe_status], img = S.urls[(S.oweImg || {})[r.id]]; return `<div class="req"><div class="r1"><b>${money(r.owe_amt)}</b><span class="tag ${t[0]}">${t[1]}</span></div>
    <p class="who2">${who(r.client, '👤 العميل:')}<br>${who(r.driver, '🛵 السواق:')}</p>
    <p class="hint" style="text-align:start">${!r.no_show ? `المشوار اتلغى بعد ما السواق راح${r.cancel_reason ? ': «' + esc(r.cancel_reason) + '»' : ''}` : r.owe_kept ? `مردّش، والحاجات مع السواق (الفاتورة ${money(r.buy_total)})` : 'مردّش، والحاجات رجعت للمحل'} · التوصيل ${money(cTot(r.price, r))}${r.owe_way === 'cash' ? '<br>💵 العميل قال هيدفع كاش' : ''}${r.no_show_note ? `<br>«${esc(r.no_show_note)}»` : ''}${r.owe_ref ? `<br>عملية الدفع <b dir="ltr">${esc(r.owe_ref)}</b>` : ''}</p>
    ${img ? `<a class="btn sm alt" href="${esc(img)}" target="_blank" rel="noopener">📷 ${r.no_show ? 'صورة الفاتورة' : 'صورة السعر'}</a>` : ''}
    <label for="oamt-${id}">العميل عليه كام؟</label><div class="row"><input id="oamt-${id}" type="number" step="0.5" min="1" value="${fv('oamt-' + r.id, r.owe_amt)}"><button class="btn sm alt" data-act="a-owe" data-how="set" data-id="${id}" style="flex:0 0 auto">عدّل المبلغ</button></div>
    <div class="row" style="margin-top:8px"><button class="btn sm" data-act="a-owe" data-how="paid" data-id="${id}">اتدفعت خلاص</button><button class="btn sm bad" data-act="a-owe" data-how="void" data-id="${id}">الغي المبلغ</button></div></div>`; }).join('')}</div>`;
}
// باقي فلوس عند سواق ومارجعش للعميل
function backAdmin() {
  const l = S.backAll || []; if (!l.length) return '';
  return `<div class="card"><h3>💵 باقي لازم يرجع لعملاء (${l.length})</h3><p class="sub">السواق متوقف عن الطلبات الجديدة لحد ما يرجّعه</p>${l.map(r => { const id = esc(r.id); return `<div class="req"><div class="r1"><b>${money(r.back_amt)}</b><span class="tag ${r.back_status === 'denied' ? 'bad' : 'warn'}">${r.back_status === 'denied' ? 'العميل بيقول موصلوش' : 'السواق لسه مارجّعوش'}</span></div><p class="who2">${who(r.client, '👤 العميل:')}<br>${who(r.driver, '🛵 السواق:')}</p>${r.back_way ? `<p class="hint" style="text-align:start">السواق قال رجّعه ${backHow(r)}${r.back_ref ? ` · رقم العملية <b dir="ltr">${esc(r.back_ref)}</b>` : ''}</p>` : ''}<div class="row"><button class="btn sm" data-act="back-yes" data-id="${id}">وصل للعميل، اقفله</button>${r.back_status === 'denied' ? `<button class="btn sm bad" data-act="back-no" data-id="${id}">السواق لازم يرجّعه</button>` : ''}</div></div>`; }).join('')}</div>`;
}
function oweNag() {
  const n = oweNeeds().length;
  return n ? `<div class="card push"><b>💰 ${n === 1 ? 'دفع عميل عليه خلاف مستني' : n + ' خلافات على دفع عملاء مستنية'} قرارك</b><div class="row"><button class="btn sm" data-tab="owe">افتح</button></div></div>` : '';
}
function refNag() {
  const n = refNeeds().length;
  return n ? `<div class="card push"><b>💸 ${n === 1 ? 'مقدم عليه خلاف مستني' : n + ' مقدمات عليها خلاف مستنية'} قرارك</b><div class="row"><button class="btn sm" data-tab="live">افتح</button></div></div>` : '';
}
function pinfo(id) {
  const x = (S.personMap || {})[id]; if (!x) return '';
  const f = x.gender === 'female' ? 1 : 0;
  return `<br><small>${age(x.birth_date)} سنة · ${esc(GENDER[x.gender] || '')} · ساكن ${esc(x.area)} · ${esc((MARITAL[x.marital] || '').split(' / ')[f] || '')} · ${esc(JOB3[x.job] || '')}${x.job_title ? ' (' + esc(x.job_title) + ')' : ''}</small>`;
}
const drvState = p => p.driver_status === 'approved' ? '<span class="tag ok">شغال</span>' : p.driver_status === 'pending' ? '<span class="tag warn">مستني مراجعة</span>' : '<span class="tag bad">موقوف</span>';
const vehName = p => p.vehicle_type === 'car' ? '🚗 عربية' : '🛵 موتوسيكل';
const pSearch = (p, x) => [p.name, p.phone, p.email, x.area, x.job_title, p.vehicle_desc].filter(Boolean).join(' ').toLowerCase();
function peopleTab() {
  if (S.pSel) return personPage();
  const f = S.pFilter || 'client', vf = S.vFilter || 'all', q = (S.f.psearch || '').trim().toLowerCase();
  const drivers = S.people.filter(p => p.role === 'driver'), nC = S.people.filter(p => p.role === 'client').length;
  let list = S.people.filter(p => p.role === f);
  if (f === 'driver' && vf !== 'all') list = list.filter(p => (p.vehicle_type === 'car') === (vf === 'car'));
  const cards = list.map(p => { const x = S.personMap[p.id] || {}, s = pSearch(p, x);
    return `<button class="pcard" data-act="pview" data-id="${esc(p.id)}" data-q="${esc(s)}" ${q && !s.includes(q) ? 'hidden' : ''}>
      <span class="av">${ini(p.name)}</span>
      <span class="pc-main"><b>${esc(p.name)}</b> ${p.blocked ? '<span class="tag bad">محظور</span>' : ''}${p.strikes > 0 && !p.blocked ? `<span class="tag warn">${p.strikes} إنذار</span>` : ''}
        <small>${p.role === 'driver' ? `${vehName(p)} · ${drvState(p)} · ` : ''}${x.birth_date ? age(x.birth_date) + ' سنة · ' : ''}${esc(x.area || 'لسه ما كملش بياناته')}</small></span>
      <span class="pc-side">${stars(p.rating, p.rating_count)}<i aria-hidden="true">‹</i></span></button>`; }).join('');
  return `<div class="seg" style="margin-bottom:10px"><button data-pf="client" aria-pressed="${f === 'client'}">👤 العملاء (${nC})</button><button data-pf="driver" aria-pressed="${f === 'driver'}">السواقين (${drivers.length})</button></div>
  ${f === 'driver' ? `<div class="seg" style="margin-bottom:10px"><button data-vf="all" aria-pressed="${vf === 'all'}">الكل</button><button data-vf="moto" aria-pressed="${vf === 'moto'}">🛵 موتوسيكلات (${drivers.filter(p => p.vehicle_type !== 'car').length})</button><button data-vf="car" aria-pressed="${vf === 'car'}">🚗 عربيات (${drivers.filter(p => p.vehicle_type === 'car').length})</button></div>` : ''}
  <div class="card"><input id="psearch" type="search" value="${fv('psearch')}" placeholder="🔎 دوّر بالاسم أو الرقم أو المنطقة" autocomplete="off">
    <p class="hint" style="text-align:start">دوس على أي حد تشوف كل بياناته وتقييماته ومشاويره</p>
    ${list.length ? cards : '<p class="empty">لسه مفيش</p>'}</div>
  <div class="card"><h3>آخر التقييمات</h3>${S.ratingsList.length ? S.ratingsList.map(r => `<div class="req"><div class="r1"><b>${esc(r.from?.name)} ← ${esc(r.to?.name)} <small style="color:var(--mute)">(${r.to?.role === 'driver' ? 'العميل قيّم السواق' : 'السواق قيّم العميل'})</small></b><span class="rs">${'★'.repeat(r.stars)}<i>${'★'.repeat(5 - r.stars)}</i></span></div>${r.comment ? `<p style="margin:6px 0">«${esc(r.comment)}»</p>` : ''}<small style="color:var(--mute)">${when(r.created_at)}</small></div>`).join('') : '<p class="empty">لسه مفيش تقييمات</p>'}</div>`;
}
// ---------- صفحة شخص واحد (سواق أو عميل) ----------
async function loadPerson(id) {
  const p = S.people.find(x => x.id === id); if (!p) { S.pSel = null; return; }
  const k = p.role === 'driver' ? 'driver_id' : 'client_id';
  const cnt = st => sb.from('requests').select('id', {count: 'exact', head: true}).eq(k, id).eq('status', st);
  const [tr, rin, rout, cd, cc, ns, se] = await Promise.all([
    sb.from('requests').select('*,' + RDRV + ',' + RCLI).eq(k, id).order('created_at', {ascending: false}).limit(S.pLim?.[id] || 20),
    sb.from('ratings').select('*,from:profiles!ratings_from_id_fkey(name,role)').eq('to_id', id).order('created_at', {ascending: false}).limit(300),
    sb.from('ratings').select('*,to:profiles!ratings_to_id_fkey(name,role)').eq('from_id', id).order('created_at', {ascending: false}).limit(20),
    cnt('done'), cnt('cancelled'),
    sb.from('requests').select('id', {count: 'exact', head: true}).eq('client_id', id).eq('no_show', true),
    p.role === 'driver' ? sb.from('settlements').select('trips,total,fee').eq('driver_id', id).limit(1000) : Promise.resolve({data: []})
  ]);
  const trips = tr.data || [];
  await addContacts(trips.flatMap(r => [r.driver, r.client]));
  if (p.docs) await sign('docs', Object.values(p.docs));
  const sum = (a, f) => a.reduce((s, x) => s + (+x[f] || 0), 0);
  S.pData = {id, trips, rin: rin.data || [], rout: rout.data || [], done: cd.count || 0, cx: cc.count || 0, noShow: ns.count || 0,
    earned: sum(se.data || [], 'total'), fee: sum(se.data || [], 'fee'), settled: (se.data || []).length};
}
function personPage() {
  const p = S.people.find(x => x.id === S.pSel), D = S.pData;
  if (!p || !D || D.id !== p.id) return '<div class="card empty">بيحمّل…</div>';
  const x = S.personMap[p.id] || {}, drv = p.role === 'driver', fem = x.gender === 'female';
  const dist = [5, 4, 3, 2, 1].map(s => [s, D.rin.filter(r => r.stars === s).length]), mx = Math.max(1, ...dist.map(d => d[1]));
  const row = (l, v) => `<tr><th>${l}</th><td>${v || '<span style="color:var(--mute)">—</span>'}</td></tr>`;
  return `<button class="back" data-act="pback">→ رجوع لكل ${drv ? 'السواقين' : 'العملاء'}</button>
  <div class="card"><div class="offer" style="margin:0;border:0;padding:0"><div class="av">${ini(p.name)}</div><div class="who"><b>${esc(p.name)}</b>
    <small>${drv ? `${vehName(p)} · ${esc(p.vehicle_desc || '')} · ${drvState(p)}` : '👤 عميل'} ${p.blocked ? '<span class="tag bad">محظور</span>' : ''}</small></div>
    <div class="price" style="font-size:1rem">${stars(p.rating, p.rating_count)}</div></div>
    <div class="row" style="margin-top:12px">${p.phone ? `<a class="btn sm" href="tel:${esc(p.phone)}">📞 <span dir="ltr">${esc(p.phone)}</span></a><a class="btn sm alt" href="https://wa.me/${intl(p.phone)}" target="_blank" rel="noopener">واتساب</a>` : '<span class="tag warn">مفيش رقم</span>'}</div>${p.wallet ? `<p class="sub" style="margin:8px 0 0">💳 المحفظة: <span dir="ltr">${esc(p.wallet)}</span></p>` : ''}
    ${p.email ? `<p class="sub" style="margin:8px 0 0">✉️ <span dir="ltr">${esc(p.email)}</span></p>` : ''}</div>

  <div class="kpis" style="margin-bottom:14px"><div class="kpi"><small>مشاوير خلصت</small><b>${D.done}</b></div><div class="kpi"><small>اتلغت</small><b>${D.cx}</b></div>
    ${drv ? `<div class="kpi"><small>إجمالي المشاوير المقفولة</small><b>${money(D.earned)}</b></div><div class="kpi"><small>عمولة الموقع منه</small><b>${money(D.fee)}</b></div>`
      : `<div class="kpi"><small>مردّش على السواق</small><b>${D.noShow}</b></div><div class="kpi"><small>إنذارات</small><b>${p.strikes || 0}</b></div>`}</div>

  <div class="card"><h3>📝 البيانات اللي سجّلها</h3>${x.birth_date ? `<table class="kv">
    ${row('السن', `${age(x.birth_date)} سنة <small style="color:var(--mute)">(مواليد ${esc(x.birth_date)})</small>`)}${row('النوع', esc(GENDER[x.gender]))}${row('ساكن فين', esc(x.area))}
    ${row('الحالة الاجتماعية', esc((MARITAL[x.marital] || '').split(' / ')[fem ? 1 : 0]))}${row('الشغل', esc(JOB3[x.job] || JOB[x.job]))}${row('المهنة', esc(x.job_title))}
    ${row('اتسجّل في الموقع', when(p.created_at))}${drv ? row('المركبة', `${vehName(p)} · ${esc(p.vehicle_desc || '')}`) : ''}</table>` : '<p class="empty">لسه ما كملش بياناته الشخصية</p>'}</div>

  ${drv ? `<div class="card"><h3>🪪 ورق السواق</h3><div class="docs">${DOCS.map(([k, l]) => { const u = S.urls[(p.docs || {})[k]]; return `<figure>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener"><div class="ph"><img src="${esc(u)}" alt="${l}"></div></a>` : `<div class="ph">${DOC}</div>`}${l}</figure>`; }).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn sm ${p.driver_status === 'approved' ? 'bad' : ''}" data-act="${p.driver_status === 'approved' ? 'reject' : 'approve'}" data-id="${esc(p.id)}">${p.driver_status === 'approved' ? 'إيقاف السواق' : 'تشغيل السواق'}</button></div></div>`
    : `<div class="card"><h3>⚠️ الإنذارات</h3><p class="sub">${p.blocked ? 'العميل ده محظور' : p.strikes ? `عليه ${p.strikes} إنذار` : 'مفيش إنذارات'}</p>
    <div class="row">${p.blocked || p.strikes ? `<button class="btn sm alt" data-act="unblock" data-id="${esc(p.id)}">${p.blocked ? 'فك الحظر وامسح الإنذارات' : 'امسح الإنذارات'}</button>` : ''}${p.blocked ? '' : `<button class="btn sm bad" data-act="block" data-id="${esc(p.id)}">احظره</button>`}</div></div>`}

  <div class="card"><h3>⭐ التقييمات اللي اتعملتله (${D.rin.length})</h3>
    ${D.rin.length ? `<div class="bars">${dist.map(([s, n]) => `<div><span>${s} ★</span><i><b style="width:${Math.round(n / mx * 100)}%"></b></i><span>${n}</span></div>`).join('')}</div>
    ${D.rin.map(r => `<div class="req"><div class="r1"><b>${esc(r.from?.name || '')} <small style="color:var(--mute)">(${r.from?.role === 'driver' ? 'سواق' : 'عميل'})</small></b><span class="rs">${'★'.repeat(r.stars)}<i>${'★'.repeat(5 - r.stars)}</i></span></div>${r.comment ? `<p style="margin:6px 0">«${esc(r.comment)}»</p>` : ''}<small style="color:var(--mute)">${when(r.created_at)}</small></div>`).join('')}`
    : '<p class="empty">لسه محدش قيّمه</p>'}</div>

  ${D.rout.length ? `<div class="card"><h3>✍️ تقييماته هو للناس (آخر ${D.rout.length})</h3>${D.rout.map(r => `<div class="req"><div class="r1"><b>← ${esc(r.to?.name || '')}</b><span class="rs">${'★'.repeat(r.stars)}<i>${'★'.repeat(5 - r.stars)}</i></span></div>${r.comment ? `<p style="margin:6px 0">«${esc(r.comment)}»</p>` : ''}<small style="color:var(--mute)">${when(r.created_at)}</small></div>`).join('')}</div>` : ''}

  <div class="card"><h3>${drv ? '🛵 آخر مشاويره' : '🧾 مشترياته وفواتيره'}</h3>${D.trips.length ? D.trips.map(r => aRow(r, `<span class="tag ${r.status === 'done' ? 'ok' : r.status === 'cancelled' ? 'bad' : 'warn'}">${{open: 'مستني سواق', accepted: 'شغال', done: 'خلص', cancelled: r.no_show ? 'العميل مردّش' : 'اتلغى'}[r.status] || r.status}</span> <small style="color:var(--mute)">${when(r.created_at)}</small>`, rcBtn(r))).join('') + (D.trips.length >= (S.pLim?.[p.id] || 20) ? `<button class="btn alt" data-act="p-more" data-id="${esc(p.id)}">شوف أقدم</button>` : '') : '<p class="empty">لسه مفيش مشاوير</p>'}</div>`;
}
function warnTab() {
  return `<div class="card"><h3>ناس عليها إنذارات (${S.warned.length})</h3><p class="sub">الإنذار بييجي لما العميل مايردّش، أو لما حد يلغي ${+S.settings.cancel_max || 3} مشاوير في الشهر. إنذارين والحساب بيتوقف لوحده. إنت اللي تقرر تفكّه ولا لأ</p>
    ${S.warned.length ? S.warned.map(p => `<div class="req"><div class="r1"><b>${esc(p.name || p.email)} <span class="tag">${p.role === 'driver' ? 'سواق' : 'عميل'}</span> ${p.blocked ? '<span class="tag bad">موقوف</span>' : `<span class="tag warn">${p.strikes} إنذار</span>`}</b>
      <span>${p.blocked ? `<button class="btn sm" data-act="unblock" data-id="${esc(p.id)}">فك الحظر وامسح الإنذارات</button>` : `<button class="btn sm alt" data-act="unblock" data-id="${esc(p.id)}">امسح الإنذار</button> <button class="btn sm bad" data-act="block" data-id="${esc(p.id)}">احظر</button>`}</span></div>
      <small style="color:var(--mute)"><a href="tel:${esc(p.phone)}" dir="ltr">${esc(p.phone || '')}</a> · <span dir="ltr">${esc(p.email || '')}</span></small></div>`).join('') : '<p class="empty">مفيش، الحمد لله</p>'}</div>
  <div class="card"><h3>بلاغات السواقين</h3>
    ${S.noShows.length ? S.noShows.map(r => `<div class="req"><div class="r1"><b>${esc(r.driver?.name)} بلّغ عن ${esc(r.client?.name)}</b><small style="color:var(--mute)">${when(r.accepted_at || r.created_at)}</small></div><p style="margin:6px 0">«${esc(r.no_show_note || '')}»</p>${route(r)}</div>`).join('') : '<p class="empty">مفيش بلاغات</p>'}</div>`;
}
// ---------- النسخة الاحتياطية: ملف Excel حقيقي (xlsx) بيتعمل جوه الموبايل من غير أي مكتبة برة ----------
const BK = 'wadeeha-backup-at';
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (~c) >>> 0; };
function zipBlob(files, type) {
  const enc = new TextEncoder(), parts = [], cent = []; let off = 0;
  for (const f of files) {
    const name = enc.encode(f.name), data = enc.encode(f.text), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(12, 0x21, true);
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true);
    parts.push(h, name, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(14, 0x21, true);
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    cent.push(c, name);
    off += 30 + name.length + data.length;
  }
  const size = cent.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cent, e], {type});
}
const xesc = s => String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const colName = i => { let s = ''; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
const XH = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
function sheetXml(rows) {
  return XH + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData>'
    + rows.map((r, i) => `<row r="${i + 1}">` + r.map((v, j) => {
      if (v === null || v === undefined || v === '') return '';
      const ref = colName(j) + (i + 1);
      return typeof v === 'number' && isFinite(v) ? `<c r="${ref}"><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xesc(v)}</t></is></c>`;
    }).join('') + '</row>').join('') + '</sheetData></worksheet>';
}
function xlsxBlob(sheets) {
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  return zipBlob([
    {name: '[Content_Types].xml', text: XH + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
      + sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') + '</Types>'},
    {name: '_rels/.rels', text: XH + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {name: 'xl/workbook.xml', text: XH + `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>` + sheets.map((s, i) => `<sheet name="${xesc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets></workbook>'},
    {name: 'xl/_rels/workbook.xml.rels', text: XH + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') + '</Relationships>'},
    ...sheets.map((s, i) => ({name: `xl/worksheets/sheet${i + 1}.xml`, text: sheetXml(s.rows)}))
  ], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
async function fetchAll(table, order) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const {data, error} = await sb.from(table).select(table === 'profiles' ? PC : '*').order(order).range(from, from + 999);
    if (error) throw error;
    out.push(...data); if (data.length < 1000) return out;
  }
}
const XT = {id: 'الكود', created_at: 'اتعمل', updated_at: 'اتعدل', name: 'الاسم', phone: 'الموبايل', wallet: 'المحفظة', email: 'الإيميل', role: 'النوع', driver_status: 'حالة السواق',
  vehicle_type: 'المركبة', vehicle_desc: 'وصف المركبة', online: 'متاح', rating: 'التقييم', rating_count: 'عدد التقييمات', strikes: 'الإنذارات', blocked: 'محظور',
  birth_date: 'تاريخ الميلاد', gender: 'النوع (ذكر/أنثى)', area: 'المنطقة', marital: 'الحالة الاجتماعية', job: 'الشغل', job_title: 'المهنة',
  kind: 'نوع الطلب', mode: 'الطريقة', what: 'الطلب', from_text: 'من', to_text: 'إلى', price: 'السعر', pay: 'الدفع', paid: 'اتدفع', status: 'الحالة', stage: 'المرحلة',
  client_price: 'سعر العميل المقترح', c_total: 'العميل دفع', d_net: 'السواق خد', c_pct: 'نسبة العميل %', d_pct: 'نسبة السواق %', fee_pct: 'نسبة الموقع %', fee: 'العمولة', done_at: 'خلص', accepted_at: 'اتقبل', vf_ref: 'رقم عملية التحويل', closed_by: 'اتقفل بواسطة', no_show: 'العميل مردّش',
  client: 'العميل', driver: 'السواق', day: 'اليوم', trips: 'عدد المشاوير', total: 'الإجمالي', cash: 'كاش', vf: 'محفظة إلكترونية', net: 'الصافي',
  stars: 'النجوم', comment: 'التعليق', from: 'من مين', to: 'لمين', request_id: 'كود المشوار', text: 'الرسالة', author: 'كاتبها', added_at: 'اتضافت', word: 'الكلمة',
  dir: 'الاتجاه', amount: 'المبلغ', ref: 'رقم العملية', note: 'ملاحظة', answered_at: 'اترد عليه', body: 'الكلام', reply: 'رد الإدارة', replied_at: 'وقت الرد', user: 'صاحبها',
  item_cost: 'تمن الحاجات التقريبي', buy_total: 'تمن الحاجات الفعلي', dep_amount: 'المقدم', dep_ref: 'رقم عملية المقدم', cancel_by: 'مين لغى', cancel_reason: 'سبب الإلغاء', refund_status: 'رد المقدم', refund_amount: 'اترد كام', refund_ref: 'رقم عملية الرد', owe_amt: 'عليه للسواق', owe_status: 'حالة اللي عليه', cancel_fee: 'توصيلة مشوار ملغي', back_amt: 'باقي المقدم', back_status: 'حالة الباقي'};
const xval = v => v === true ? 'آه' : v === false ? 'لأ' : v && typeof v === 'object' ? JSON.stringify(v)
  : typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(v) ? new Date(v).toLocaleString('en-GB', {hour12: false}).replace(',', '') : typeof v === 'string' && v !== '' && !isNaN(v) && v.length < 12 && !/^\s*[+0]\d/.test(v) ? +v : v;
function toRows(list, cols) {
  const keys = cols || [...new Set(list.flatMap(o => Object.keys(o)))];
  return [keys.map(k => XT[k] || k), ...list.map(o => keys.map(k => xval(o[k])))];
}
async function backup(kind) {
  toast('بجهّز النسخة… استنى ثواني');
  const names = ['profiles', 'person', 'requests', 'offers', 'updates', 'ratings', 'settlements', 'payouts', 'feedback', 'settings', 'bad_words', 'ok_words'];
  const order = {person: 'id', settings: 'id', bad_words: 'word', ok_words: 'word'};
  const D = {}, failed = [];
  for (const t of names) { try { D[t] = await fetchAll(t, order[t] || 'created_at'); } catch (e) { console.error(t, e); failed.push(t); D[t] = []; } }
  await addContacts(D.profiles);
  const P = Object.fromEntries(D.profiles.map(p => [p.id, p])), nm = id => (P[id] || {}).name || '';
  const stamp = dstr(new Date());
  let blob, file;
  if (kind === 'json') {
    blob = new Blob([JSON.stringify({app: 'wadeeha', at: new Date().toISOString(), tables: D}, null, 1)], {type: 'application/json'});
    file = `wadeeha-backup-${stamp}.json`;
  } else {
    const per = Object.fromEntries(D.person.map(x => [x.id, x]));
    const people = D.profiles.map(p => Object.assign({}, p, per[p.id] || {}, {id: p.id, rating_sum: undefined, docs: undefined,
      role: {admin: 'أدمن', driver: 'سواق', client: 'عميل'}[p.role] || p.role, gender: {male: 'ذكر', female: 'أنثى'}[(per[p.id] || {}).gender], marital: MARITAL[(per[p.id] || {}).marital] || (per[p.id] || {}).marital, job: JOB[(per[p.id] || {}).job] || (per[p.id] || {}).job}));
    const trips = D.requests.map(r => ({created_at: r.created_at, status: {open: 'مستني سواق', accepted: 'شغال', done: 'خلص', cancelled: 'اتلغى'}[r.status] || r.status,
      kind: r.kind === 'car' ? 'عربية' : 'موتوسيكل', what: r.what || r.occasion, from_text: r.from_text, to_text: r.to_text, client: nm(r.client_id), driver: nm(r.driver_id),
      client_price: r.client_price, price: r.price, c_total: r.price ? cTot(r.price, r) : '', d_net: r.price ? dNet(r.price, r) : '', c_pct: r.c_pct, d_pct: r.d_pct, pay: r.pay === 'vf' ? 'محفظة إلكترونية' : r.pay ? 'كاش' : '', paid: r.paid, fee_pct: r.fee_pct, fee: r.status === 'done' && r.price ? r2(cTot(r.price, r) - dNet(r.price, r)) : '',
      accepted_at: r.accepted_at, done_at: r.done_at, vf_ref: r.vf_ref, no_show: r.no_show, item_cost: r.item_cost, buy_total: r.buy_total, dep_amount: r.dep_amount, dep_ref: r.dep_ref, cancel_by: {client: 'العميل', driver: 'السواق'}[r.cancel_by] || '', cancel_reason: r.cancel_reason,
      refund_status: {due: 'لسه مارجعش', sent: 'مستني تأكيد العميل', denied: 'العميل بيقول مرجعش', review: 'عند الإدارة', ok: 'اتقفل'}[r.refund_status] || '', refund_amount: r.refund_amount, refund_ref: r.refund_ref, owe_amt: r.owe_amt, owe_status: {due: 'لسه عليه', sent: 'مستني تأكيد السواق', denied: 'السواق بيقول موصلتش', ok: 'اتدفعت', void: 'اتلغت'}[r.owe_status] || '', cancel_fee: r.cancel_fee, back_amt: r.back_amt, back_status: r.back_status ? backTxt(r) : '', closed_by: {auto: 'لوحده', admin: 'الأدمن'}[r.closed_by] || '', id: r.id}));
    blob = xlsxBlob([
      {name: 'المشاوير', rows: toRows(trips)},
      {name: 'الناس', rows: toRows(people.map(p => { const o = Object.assign({}, p); delete o.rating_sum; delete o.docs; return o; }))},
      {name: 'التقفيلات', rows: toRows(D.settlements.map(s => Object.assign({driver: nm(s.driver_id)}, s, {driver_id: undefined})).map(o => { delete o.driver_id; return o; }))},
      {name: 'التقييمات', rows: toRows(D.ratings.map(x => ({created_at: x.created_at, from: nm(x.from_id), to: nm(x.to_id), stars: x.stars, comment: x.comment, request_id: x.request_id})))},
      {name: 'العروض', rows: toRows(D.offers.map(o => ({created_at: o.created_at, driver: nm(o.driver_id), price: o.price, request_id: o.request_id})))},
      {name: 'الرسايل', rows: toRows(D.updates.map(u => ({created_at: u.created_at, author: nm(u.author_id), text: u.text, request_id: u.request_id})))},
      {name: 'تحويلات السواقين', rows: toRows(D.payouts.map(x => ({created_at: x.created_at, driver: nm(x.driver_id), dir: x.dir === 'to_admin' ? 'من السواق لوديها' : 'من وديها للسواق', amount: x.amount, ref: x.ref, status: {sent: 'مستني رد', ok: 'اتأكد', rejected: 'اترفض'}[x.status] || x.status, day: x.day, answered_at: x.answered_at, note: x.note})))},
      {name: 'الشكاوى والاقتراحات', rows: toRows(D.feedback.map(x => ({created_at: x.created_at, user: nm(x.user_id), kind: x.kind === 'complaint' ? 'شكوى' : 'اقتراح', body: x.body, status: x.status === 'done' ? 'اترد عليها' : 'جديدة', reply: x.reply, replied_at: x.replied_at})))}
    ]);
    file = `wadeeha-${stamp}.xlsx`;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  localStorage.setItem(BK, String(Date.now()));
  toast(failed.length ? 'النسخة نزلت، بس في جداول ماتنزلتش: ' + failed.join('، ') : `النسخة نزلت ✅ ${D.requests.length} مشوار و${D.profiles.length} شخص`);
}
function backupDays() { const t = +localStorage.getItem(BK) || 0; return t ? Math.floor((Date.now() - t) / 864e5) : null; }
function backupNag() {
  const d = backupDays();
  if (d !== null && d < 7) return '';
  return `<div class="bkl"><span>💾 ${d === null ? 'لسه مفيش نسخة احتياطية' : `آخر نسخة احتياطية من ${d} ${d < 11 ? 'أيام' : 'يوم'}`}</span><button class="btn sm alt" data-act="backup" data-how="xlsx">نزّل نسخة</button></div>`;
}
const drvName = id => (S.drivers.find(d => d.id === id) || S.pending.find(d => d.id === id) || {}).name || 'سواق';
const payWaiting = () => (S.acctAll || []).filter(x => x.pend_id && x.pend_dir === 'to_admin');
function payNag() {
  const n = payWaiting().length;
  return n ? `<div class="card push"><b>🔔 ${n === 1 ? 'تحويل من سواق مستني' : n + ' تحويلات من السواقين مستنية'} تأكيدك</b><div class="row"><button class="btn sm" data-tab="settle">افتح</button></div></div>` : '';
}
function payAdminCards() {
  const all = S.acctAll || [], wait = payWaiting();
  const open = all.filter(x => !(x.pend_id && x.pend_dir === 'to_admin') && (Math.abs(+x.owed) >= 1 || x.pend_id)).sort((a, b) => (+b.late - +a.late) || (Math.abs(b.owed) - Math.abs(a.owed)));
  const owe = r2(sum(all.filter(x => +x.owed > 0), x => +x.owed)), give = r2(sum(all.filter(x => +x.owed < 0), x => -x.owed));
  return `<div class="card"><h3>🔔 تحويلات مستنية تأكيدك (${wait.length})</h3>${wait.length ? wait.map(x => acctRow(x, true, drvName(x.driver_id))).join('') : '<p class="empty">مفيش</p>'}</div>
  <div class="card"><h3>📒 حسابات السواقين</h3><div class="kpis"><div class="kpi"><small>ليك عند السواقين</small><b>${money(owe)}</b></div><div class="kpi"><small>عليك للسواقين</small><b>${money(give)}</b></div></div>
  ${open.length ? open.map(x => acctRow(x, true, drvName(x.driver_id))).join('') : `<p class="empty">${wait.length ? 'مفيش حسابات تانية مفتوحة' : 'كل الحسابات متقفلة ✅'}</p>`}
  <p class="hint" style="text-align:start">كل سواق بيحوّل نسبتك مرة واحدة لما توصل ${money(+S.settings.min_settle || 50)} أو كل ${+S.settings.settle_days || 7} أيام. لو الميعاد عدّى ومابعتش تحويل، بيتوقف عن التقديم على الطلبات لوحده لحد ما يحوّل</p></div>`;
}
// ---------- نسبة وديها: أول كارت في إعدادات الأدمن ----------
const FEE = {pcm: 'c_moto_pct', pdm: 'd_moto_pct', pcc: 'c_car_pct', pdc: 'd_car_pct'};
const feeVal = k => String(S.f[k] ?? S.settings[FEE[k]] ?? 0).trim();
function feeEx() {
  const line = (ic, p, c, d) => { const r = {c_pct: +c || 0, d_pct: +d || 0}, x = cTot(p, r), y = dNet(p, r); return `<tr><td>${ic} ${money(p)}</td><td>${money(x)}</td><td>${money(y)}</td><td><b>${money(r2(x - y))}</b></td></tr>`; };
  const m = [feeVal('pcm'), feeVal('pdm')], c = [feeVal('pcc'), feeVal('pdc')];
  return `<table class="fee-t"><thead><tr><th>سعر السواق</th><th>العميل يدفع</th><th>السواق ياخد</th><th>وديها</th></tr></thead><tbody>${line('🛵', 15, ...m)}${line('🛵', 30, ...m)}${line('🚗', 400, ...c)}</tbody></table>`;
}
function feeCard() {
  const s = S.settings, p = k => pctTxt(+s[FEE[k]] || 0);
  if (!S.feeOpen) return `<div class="card fee"><h3>💰 نسبة وديها</h3><ul><li><span>🛵 موتوسيكل</span><span>العميل <b>${p('pcm')}</b></span><span>السواق <b>${p('pdm')}</b></span></li><li><span>🚗 عربية</span><span>العميل <b>${p('pcc')}</b></span><span>السواق <b>${p('pdc')}</b></span></li></ul><button class="btn" data-act="fee-open">غيّر النسبة</button></div>`;
  const inp = (k, l) => `<div><label for="${k}">${l}</label><input id="${k}" data-fee="1" type="number" inputmode="decimal" step="0.5" min="0" max="50" value="${esc(feeVal(k))}"></div>`;
  return `<div class="card fee"><h3>💰 غيّر نسبة وديها</h3><p class="sub">هتتطبق على كل الطلبات الجديدة. أي طلب اتبعت قبلها بيكمّل بنسبته القديمة</p>
    <b>🛵 موتوسيكل</b><div class="row">${inp('pcm', 'على العميل %')}${inp('pdm', 'على السواق %')}</div>
    <b>🚗 عربية</b><div class="row">${inp('pcc', 'على العميل %')}${inp('pdc', 'على السواق %')}</div>
    <div id="fee-ex">${feeEx()}</div><p class="hint" style="text-align:start">المبالغ بتتقرّب لنص جنيه علشان الكاش</p>
    <div class="row"><button class="btn" data-act="fee-save">احفظ النسبة</button><button class="btn alt" data-act="fee-close">رجوع</button></div></div>`;
}
function admin() {
  const nfb = (S.fb || []).filter(x => x.status === 'new').length;
  // كل تبويب كبير جواه صفحاته. الرقم الأحمر = حاجة مستنية الأدمن
  const np = S.pending.length, pay = payWaiting().length, owe = oweNeeds().length;
  const tabs = [['live', 'الطلبات', (S.held || []).length + refNeeds().length], ['money', 'الفلوس', pay + owe, [['settle', 'حساب السواقين', pay], ['owe', 'عملاء عليهم فلوس', owe]]], ['ppl', 'الناس', np, [['pending', 'سواقين جداد', np], ['drivers', 'السواقين'], ['people', 'كل الناس'], ['warn', 'الإنذارات']]], ['fb', 'الشكاوى', nfb], ['settings', 'الإعدادات']];
  const on = tabs.find(t => t[0] === S.aTab || t[3]?.some(x => x[0] === S.aTab)) || tabs[0];
  const go = t => !t[3] ? t[0] : t === on ? S.aTab : t[0] === 'money' ? (owe && !pay ? 'owe' : 'settle') : np ? 'pending' : 'people';
  const tb = (k, l, n, p) => `<button data-tab="${k}" aria-pressed="${p}">${l}${n ? `<em>${n}</em>` : ''}</button>`;
  let body = '';
  if (S.aTab === 'pending') body = S.pending.length ? S.pending.map(p => `<div class="card"><div class="row"><div class="av" style="flex:0 0 auto">${ini(p.name)}</div><div style="flex:4"><b>${esc(p.name)}</b> <span class="tag">${p.vehicle_type === 'car' ? 'عربية' : 'موتوسيكل'}</span><br><small style="color:var(--mute)">${esc(p.vehicle_desc)} · <a href="tel:${esc(p.phone)}" dir="ltr">${esc(p.phone)}</a> · <span dir="ltr">${esc(p.email)}</span>${p.wallet ? `<br>💳 المحفظة: <span dir="ltr">${esc(p.wallet)}</span>` : ''}</small>${pinfo(p.id)}</div></div>
    <div class="docs">${DOCS.map(([k, l]) => { const u = S.urls[(p.docs || {})[k]]; return `<figure>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener"><div class="ph"><img src="${esc(u)}" alt="${l}"></div></a>` : `<div class="ph">${DOC}</div>`}${l}</figure>`; }).join('')}</div>
    <div class="row"><button class="btn sm" data-act="approve" data-id="${esc(p.id)}">موافقة</button><button class="btn sm bad" data-act="reject" data-id="${esc(p.id)}">رفض</button></div></div>`).join('') : '<div class="card empty">مفيش سواقين مستنيين مراجعة</div>';
  if (S.aTab === 'live') body = liveTab();
  if (S.aTab === 'owe') body = oweAdmin();
  if (S.aTab === 'warn') body = warnTab();
  if (S.aTab === 'people') body = peopleTab();
  if (S.aTab === 'fb') body = fbTab();
  if (S.aTab === 'settle') {
    const ids = [...new Set(S.dayTrips.map(t => t.driver_id))];
    const people = ids.map(id => ({d: S.drivers.find(x => x.id === id) || S.pending.find(x => x.id === id) || {id, name: 'سواق'}, trips: S.dayTrips.filter(t => t.driver_id === id)}));
    if (!S.sel || !ids.includes(S.sel)) S.sel = ids[0] || null;
    const cur = people.find(x => x.d.id === S.sel);
    const all = calc(S.dayTrips);
    const done = cur && S.daySettled.find(s => s.driver_id === cur.d.id);
    body = `${payAdminCards()}<h3 style="margin-top:18px">📅 حساب يوم بيوم</h3><div class="row" style="margin-bottom:12px"><div><label for="day" style="margin-top:0">اليوم</label><input id="day" type="date" value="${esc(S.day)}"></div></div>
    <div class="kpis"><div class="kpi"><small>كل المشاوير</small><b>${all.n}</b></div><div class="kpi"><small>إجمالي التوصيلات</small><b>${money(all.total)}</b></div><div class="kpi"><small>ربح الموقع</small><b style="color:var(--acc)">${money(all.fee)}</b></div></div>
    ${people.length ? `<div class="cols"><div class="card dlist"><h3>السواقين</h3>${people.map(({d, trips}) => { const c = calc(trips), ok = S.daySettled.some(s => s.driver_id === d.id); return `<button class="it" data-sel="${esc(d.id)}" aria-pressed="${d.id === S.sel}"><div class="av">${ini(d.name)}</div><div style="flex:1"><b>${esc(d.name)}</b><br><small style="color:var(--mute)">${nTrips(c.n)} · ${money(c.total)}</small></div>${ok ? '<span class="tag ok">اتقفل</span>' : c.net >= 0 ? `<span class="tag ok">ليه ${money(c.net)}</span>` : `<span class="tag warn">عليه ${money(-c.net)}</span>`}</button>`; }).join('')}</div>
    <div>${dayCard(cur.trips, cur.d, true)}
    <div class="card"><h3>الفاتورة</h3>${done ? '<p class="tag ok">الحساب ده اتقفل</p>' : ''}<div class="inv">${esc(invText(cur.d, cur.trips, S.day))}</div>
    <div class="row" style="margin-top:12px"><a class="btn sm" href="https://wa.me/${intl(cur.d.phone)}?text=${encodeURIComponent(invText(cur.d, cur.trips, S.day))}" target="_blank" rel="noopener">ابعتها واتساب</a><button class="btn sm alt" data-act="copy" data-t="${esc(invText(cur.d, cur.trips, S.day))}">انسخ</button>${done || S.day >= String(S.settings.pay_since || '').slice(0, 10) ? '' : `<button class="btn sm" data-act="settle" data-id="${esc(cur.d.id)}">اقفل حساب اليوم</button>`}</div></div></div></div>` : '<div class="card empty">مفيش مشاوير خلصت في اليوم ده</div>'}`;
  }
  if (S.aTab === 'drivers') body = `<div class="card">${S.drivers.length ? S.drivers.map(d => `<div class="req"><div class="r1"><b>${esc(d.name)} <span class="tag ${d.driver_status === 'approved' ? 'ok' : 'bad'}">${d.driver_status === 'approved' ? 'شغال' : 'موقوف'}</span> ${d.online ? '<span class="tag ok">متاح دلوقتي</span>' : ''}</b>
    <button class="btn sm ${d.driver_status === 'approved' ? 'bad' : ''}" data-act="${d.driver_status === 'approved' ? 'reject' : 'approve'}" data-id="${esc(d.id)}">${d.driver_status === 'approved' ? 'إيقاف' : 'تشغيل'}</button></div>
    <small style="color:var(--mute)">${d.vehicle_type === 'car' ? 'عربية' : 'موتوسيكل'} · ${esc(d.vehicle_desc)} · <a href="tel:${esc(d.phone)}" dir="ltr">${esc(d.phone)}</a></small></div>`).join('') : '<p class="empty">لسه مفيش سواقين</p>'}</div>`;
  if (S.aTab === 'settings') {
  body = `${feeCard()}<div class="card"><h3>🚨 تنبيه المشاكل</h3><p class="sub">أي خلاف أو شكوى أو مشكلة في الفلوس بتجيلك بإشعار وصوت مختلف. الإشعارات على الجهاز ده: <b>${S.push === 'on' ? 'شغالة ✅' : 'مقفولة ❌'}</b></p>
    <div class="row"><button class="btn sm" data-act="alarm-try">🔊 اسمع الصوت</button>${S.push === 'on' ? '<button class="btn sm alt" data-act="alert-try">ابعتلي إشعار تجربة</button>' : S.push === 'off' ? '<button class="btn sm alt" data-act="push-on">شغّل الإشعارات</button>' : ''}</div>
    <p class="hint" style="text-align:start">والتطبيق مقفول، الموبايل بيستخدم نغمة إشعاراته هو. علشان تميّزها: إعدادات الموبايل ← التطبيقات ← وديها ← الإشعارات ← الصوت، واختار نغمة عالية</p></div>
  <div class="card"><h3>إعدادات الفلوس</h3>
    <label for="pvf">رقم محفظة وديها (السواقين بيحوّلوا عليه نسبتك)</label><input id="pvf" dir="ltr" value="${fv('pvf', S.settings.vf_number)}">
    <label for="plim">«هاتلي حاجة»: أقصى تمن حاجات من غير ما العميل يحوّله للسواق مقدم (جنيه)</label><input id="plim" type="number" min="0" value="${fv('plim', S.settings.new_client_limit ?? 150)}">
    <h3 style="margin-top:20px">💰 حسابات السواقين</h3>
    <div class="row"><div><label for="pms">السواق يحوّل لما اللي عليه يوصل (جنيه)</label><input id="pms" type="number" min="1" value="${fv('pms', S.settings.min_settle ?? 50)}"></div><div><label for="psd">أو كل كام يوم</label><input id="psd" type="number" min="1" max="30" value="${fv('psd', S.settings.settle_days ?? 7)}"></div></div>
    <div class="row"><div><label for="pmp">أقل سعر للتوصيل (جنيه)</label><input id="pmp" type="number" min="1" value="${fv('pmp', S.settings.min_price ?? 5)}"></div><div><label for="pvfee">مصاريف التحويل (في رد المقدم، على اللي لغى)</label><input id="pvfee" type="number" min="0" step="0.5" value="${fv('pvfee', S.settings.vf_fee ?? 1)}"></div></div>
    <div class="row"><div><label for="pover">تمن الحاجات يزيد كام % من غير موافقة العميل</label><input id="pover" type="number" min="0" max="100" value="${fv('pover', S.settings.over_pct ?? 10)}"></div><div><label for="pcmax">كام إلغاء في الشهر بإنذار</label><input id="pcmax" type="number" min="1" max="20" value="${fv('pcmax', S.settings.cancel_max ?? 3)}"></div></div>
    <button class="btn" data-act="save-set">حفظ</button></div>
  <div class="card"><h3>💾 نسخة احتياطية</h3><p class="sub">نزّل كل بيانات الموقع على جهازك: المشاوير، السواقين والعملاء بأرقامهم، التقفيلات، تحويلات السواقين، التقييمات، الرسايل والشكاوى. الصور مش بتنزل معاها. اعملها مرة كل أسبوع وخلّيها في مكان أمان (فلاشة أو Google Drive)، لأن فيها أرقام وبيانات الناس</p>
    <p class="hint" style="text-align:start">${backupDays() === null ? 'لسه ما نزّلتش أي نسخة من الجهاز ده' : backupDays() === 0 ? 'آخر نسخة: النهارده ✅' : `آخر نسخة: من ${backupDays()} يوم`}</p>
    <button class="btn" data-act="backup" data-how="xlsx">📊 نزّل ملف Excel</button>
    <button class="btn alt" data-act="backup" data-how="json">🗄️ نزّل نسخة كاملة (للاسترجاع)</button>
    <p class="hint" style="text-align:start">ملف Excel تفتحه وتقراه. النسخة الكاملة ملف فيه كل حاجة زي ما هي، ده اللي نرجّع منه البيانات لو حصلت مشكلة</p></div>
  <div class="card"><h3>🚫 الكلام الممنوع</h3><p class="sub">أي حد يكتب كلمة من دول في أي خانة (اسم، عنوان، طلب، رسالة، تقييم) الموقع بيرفضها. البرنامج بيمسك كمان الكلمة لو اتكتبت بحروف مكررة أو بنقط بين الحروف</p>
    <div class="row"><input id="bword" value="${fv('bword')}" placeholder="اكتب كلمة أو جملة قصيرة"><button class="btn sm" data-act="add-word" style="flex:0 0 auto">إضافة</button></div>
    <details class="ns"><summary style="color:var(--mute)">اعرض الكلمات (${(S.badWords || []).length})</summary><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${(S.badWords || []).map(w => `<span class="tag">${esc(w.word)} <button class="back" data-act="del-word" data-id="${esc(w.word)}" aria-label="شيل ${esc(w.word)}" style="padding:0 4px;min-height:0">✕</button></span>`).join('')}</div></details></div>
  <div class="sec">أرقام وديها</div>${statsBar('admin')}`; }
  return `${alertCard()}<div class="seg atabs">${tabs.map(t => tb(go(t), t[1], t[2], t === on)).join('')}</div>${on[3] ? `<div class="asub">${on[3].map(x => tb(x[0], x[1], x[2], x[0] === S.aTab)).join('')}</div>` : ''}${pushCard()}${S.aTab === 'live' ? '' : heldNag() + refNag()}${S.aTab === 'owe' ? '' : oweNag()}${S.aTab === 'settle' ? '' : payNag()}${S.aTab === 'settings' ? '' : backupNag()}${body}`;
}

// ---------- الأحداث ----------
document.addEventListener('toggle', e => { if (e.target.id === 'ns') S.nsOpen = e.target.open; if (e.target.id === 'cx') S.cxOpen = e.target.open; if (e.target.dataset?.fold && e.target.isConnected) (S.folds = S.folds || {})[e.target.dataset.fold] = e.target.open; }, true);
document.addEventListener('input', e => {
  const t = e.target; if (t.id && !t.dataset.file) S.f[t.id] = t.value;
  if (t.id === 'fbtxt' && document.getElementById('fbn')) document.getElementById('fbn').textContent = t.value.length;
  if (t.dataset.gk) gSync(t.dataset.gk);
  if (t.dataset.kind && document.getElementById(t.id + '-out')) document.getElementById(t.id + '-out').innerHTML = payOut(+t.value || 0, setPcts(t.dataset.kind));
  if (t.dataset.bid) { const o = document.getElementById('net-' + t.dataset.bid), r = S.open.find(x => x.id === t.dataset.bid); if (o && r) o.innerHTML = netOut(+t.value || 0, r); bidSync(t.dataset.bid); }
  if (t.dataset.shp && S.cur) shopSet(S.cur, v => { const m = v.m[t.dataset.shp]; if (m) { if (+t.value > 0) m.p = r2(t.value); else delete m.p; } });
  if (t.dataset.sht && S.cur) shopSet(S.cur, v => { v.t[t.dataset.sht] = Math.max(0, r2(t.value) || 0); });
  if ((t.dataset.shp || t.dataset.sht) && S.cur) shopSync(S.cur);
  if (t.id === 'btot' && $('#buy-ok')) { const over = +t.value > +t.dataset.cap; $('#buy-ok').hidden = over; $('#buy-ask').hidden = !over; }
  if (t.dataset.chg && $('#chgb') && S.cur) $('#chgb').innerHTML = chgBill(S.cur, sum(chgRows(S.cur), x => x.cost));
  if (t.dataset.fee && $('#fee-ex')) $('#fee-ex').innerHTML = feeEx();
  if (t.id === 'psearch') { const q = t.value.trim().toLowerCase(); document.querySelectorAll('.pcard').forEach(c => { c.hidden = !!q && !c.dataset.q.includes(q); }); }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.file && t.files[0]) { const k = t.dataset.file; if (files[k]) URL.revokeObjectURL(files[k].url); files[k] = {file: t.files[0], url: URL.createObjectURL(t.files[0])}; render(); return; }
  if (t.id === 'rtype' || t.id === 'occ' || t.id === 'cpay' || t.id === 'cpay2' || /^b[dmy]$/.test(t.id) || t.id === 'marital') { S.f[t.id] = t.value; const p = bdParts(); if (p.d > bdMax(p)) S.f.bd = ''; render(); }
  if (t.id === 'pat') S.f.pat = t.value;
  if (t.id === 'day') { S.day = t.value || dstr(new Date()); S.sel = null; await loadAdmin(); render(); }
});

async function act(a, d) {
  const me = S.me;
  switch (a) {
    case 'send-code': case 'resend': {
      const email = a === 'resend' ? S.email : val('email').toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) return toast('اكتب إيميل صحيح');
      const sv = a === 'send-code' ? getSaved() : null;
      if (sv && sv.email.toLowerCase() === email && await quickIn(sv)) return;
      const {error} = await sb.auth.signInWithOtp({email, options: {shouldCreateUser: true, emailRedirectTo: location.origin + location.pathname}});
      if (error) {
        console.error(error);
        if (error.status === 429 || /rate|seconds/i.test(error.message || '')) return toast('استنى دقيقة وجرّب تاني');
        return toast('معرفناش نبعت الإيميل دلوقتي، جرّب تاني بعد شوية');
      }
      S.email = email; S.auth = 'code'; toast('الكود اتبعت على إيميلك'); break;
    }
    case 'change-email': S.auth = 'email'; break;
    case 'google': {
      const {error} = await sb.auth.signInWithOAuth({provider: 'google', options: {redirectTo: location.origin + location.pathname}});
      if (error) { console.error(error); return toast('معرفناش نفتح جوجل دلوقتي، جرّب تاني أو ادخل بالإيميل'); }
      return;
    }
    case 'verify': {
      const token = val('code').replace(/\D/g, '');
      if (token.length < 6) return toast('اكتب الكود كامل');
      const {error} = await sb.auth.verifyOtp({email: S.email, token, type: 'email'});
      if (error) throw new Error('الكود غلط أو انتهى، اطلب كود جديد');
      delete S.f.code; await start(); return;
    }
    case 'push-on': if (await checkPush(true) === 'on') toast('تمام، الإشعارات شغالة'); break;
    case 'retry': await start(); return;
    case 'alert-x': delete S.alert; break;
    case 'alert-go': { const t = S.alert?.tab || 'live'; delete S.alert; S.aTab = t; S.myPage = S.fbPage = false; await loadAdmin(); render(); scrollTo(0, 0); return; }
    case 'alarm-try': alarm(); toast('ده صوت المشاكل'); break;
    case 'alert-try': { const {error} = await sb.rpc('test_alert'); if (error) throw error; toast('ثواني والإشعار يوصلك'); break; }
    case 'push-later': S.pushLater = true; try { localStorage.setItem('wadeeha-push-later', Date.now()); } catch (x) {} break;
    case 'quick-in': { const sv = getSaved(); if (!sv) break; if (await quickIn(sv)) return; break; }
    case 'forget': localStorage.removeItem(SAVED); break;
    case 'have-acc': S.picked = true; try { localStorage.removeItem(PICK); } catch (x) {} break;
    case 'repick': S.picked = false; break;
    case 'land': return goHome();
    case 'logout': {
      await stopPush();
      const {data: {session}} = await sb.auth.getSession();
      if (session && session.refresh_token && session.user?.email) {
        // بنشيل الجلسة من الموقع من غير ما نلغيها، ونحتفظ بيها 3 أيام علشان يرجع من غير كود
        sb.auth.stopAutoRefresh();
        localStorage.setItem(SAVED, JSON.stringify({email: session.user.email, name: me?.name || '', rt: session.refresh_token, at: Date.now()}));
        Object.keys(localStorage).filter(k => /^sb-.*-auth-token/.test(k)).forEach(k => localStorage.removeItem(k));
        scrollTo(0, 0); location.reload(); return;
      }
    }
    // لو مفيش جلسة نكمّل خروج عادي
    case 'logout-full': await sb.auth.signOut(); S.me = null; S.auth = 'email'; S.picked = false; S.cur = null; if (ch) sb.removeChannel(ch); break;
    case 'reload': await loadMe(); await loadRole(); break;
    case 'save-profile': {
      const join = !S.editMe && (S.cView === 'join' || S.f.join === 'driver');
      const name = val('name') || me.name || '', phone = cleanNum(val('phone') || me.phone), wallet = walNow(), needW = join || me.role === 'driver';
      const nParts = name.trim().split(/\s+/);
      if (nParts.length < 3 || nParts.some(x => x.length < 2)) return toast('اكتب اسمك ثلاثي على الأقل (اسمك واسم والدك واسم جدك)');
      if (!phone || (phone !== me.phone && !isMob(phone))) return toast('اكتب رقم موبايل صحيح من 11 رقم، ويكون بيستقبل مكالمات');
      if (needW && !wallet) return toast('اكتب رقم محفظتك الإلكترونية');
      if (wallet && !isMob(wallet) && (needW || !isIpa(wallet))) return toast(needW ? 'رقم المحفظة لازم يكون 11 رقم' : 'اكتب رقم المحفظة من 11 رقم، أو عنوان إنستا باي زي name@instapay');
      const upd = {name, phone, wallet: wallet || null};
      const P = S.person || {};
      const per = {id: me.id, birth_date: bdVal(), gender: S.f.gender || P.gender, area: (val('area') || P.area || '').trim(),
        marital: val('marital') || P.marital, job: S.f.job || P.job, job_title: (S.f.job || P.job) === 'working' ? ((val('jobt') || P.job_title || '').trim() || null) : null, updated_at: new Date().toISOString()};
      const ag = age(per.birth_date);
      if (!per.birth_date || ag == null || ag > 95) return toast('كمّل تاريخ ميلادك: اليوم والشهر والسنة');
      if (ag < 16) return toast('لازم سنك يكون 16 سنة أو أكتر');
      if (join && ag < 18) return toast('السواق لازم يكون سنه 18 سنة أو أكتر');
      if (!per.gender) return toast('اختار النوع');
      if (per.area.length < 2) return toast('اكتب ساكن فين');
      if (!per.marital) return toast('اختار الحالة الاجتماعية');
      if (!per.job) return toast('اختار بتعمل إيه');
      if (join) {
        if (!val('rveh')) return toast('اكتب نوع ولون المركبة');
        if (DOCS.some(([k]) => !files[k])) return toast('ارفع الـ4 صور');
        toast('بنرفع الصور…');
        const docs = {};
        for (const [k] of DOCS) docs[k] = await upload('docs', `${me.id}/${k}-${Date.now()}.jpg`, files[k].file);
        Object.assign(upd, {role: 'driver', driver_status: 'pending', vehicle_type: S.f.rtype === 'car' ? 'car' : 'moto', vehicle_desc: val('rveh'), docs});
      }
      const {error} = await sb.from('profiles').update(upd).eq('id', me.id);
      if (error) throw error;
      const pe = await sb.from('person').upsert(per);
      if (pe.error) throw pe.error;
      ['bd', 'bm', 'by', 'area', 'marital', 'jobt', 'gender', 'job'].forEach(k => delete S.f[k]);
      DOCS.forEach(([k]) => delete files[k]);
      if (S.editMe) { ['name', 'phone', 'wallet'].forEach(k => delete S.f[k]); S.editMe = false; await loadMe(); await loadRole(); await loadMy(); toast('بياناتك اتحفظت ✅'); break; }
      S.cView = 'home';
      await loadMe(); await loadRole(); toast(join ? 'بياناتك اتبعتت للمراجعة' : 'أهلاً بيك'); break;
    }
    case 'send-moto': {
      const mode = S.cView === 'send' ? 'send' : 'bring', mp = r2(+val('mprice')), base = {kind: 'moto', mode, pay: S.f.cpay === 'vf' ? 'vf' : 'cash', note: val('mnote') || null};
      let row;
      if (mode === 'bring') {
        const on = catsOn(), at = on.findIndex((k, i) => wizSteps()[i + 1].c());
        if (!on.length || at >= 0) { S.f.w = at + 1; render(); scrollTo(0, 0); return toast(wizSteps()[at + 1].c()); }
        const stops = on.map(gStop);
        if (!val('to')) return toast('اكتب عنوان التوصيل');
        row = {stops, if_missing: S.f.miss || 'call', item_cost: Math.round(stops.reduce((t, x) => t + x.cost, 0)),
          what: stops.map(x => x.items).join(' + ').slice(0, 500), from_text: stops.map(x => x.place).join(' ← ').slice(0, 200), to_text: val('to')};
      } else {
        const items = [];
        for (let i = 0; i < rowsN('nit'); i++) { const t = val('it' + i); if (t.length >= 2) items.push(t); else if (t) return toast(`اكتب الحاجة رقم ${i + 1} بوضوح`); }
        if (!items.length) return toast('اكتب الحاجة اللي عاوز توصّلها');
        if (!S.f.size) return toast('اختار حجم الحاجة');
        if (!val('from') || !val('to')) return toast('اكتب هيستلمها منين ويوديها فين');
        let pickup_at = null;
        if ((S.f.when || 'now') === 'later') {
          const d = new Date(val('pat'));
          if (!val('pat') || isNaN(d)) return toast('اختار ميعاد الاستلام');
          if (d < Date.now() - 6e5 || d > Date.now() + 7 * 864e5) return toast('اختار ميعاد من دلوقتي لحد أسبوع قدام');
          pickup_at = d.toISOString();
        }
        row = {items, size: S.f.size, fragile: !!S.f.frag, receiver: val('rcv') || null, recv_phone: cleanNum(val('rph')) || null, payer: S.f.payer === 'receiver' ? 'receiver' : 'client', pickup_at, what: items.join('، ').slice(0, 500), from_text: val('from'), to_text: val('to')};
      }
      if (mp && mp < minP()) return toast(`أقل سعر للتوصيل ${money(minP())}`);
      const {error} = await sb.from('requests').insert({...base, ...row, client_price: mp || null});
      if (error) throw error;
      Object.keys(S.f).forEach(k => { if (/^(s[paic]\d|it\d|nst|nit|from|to|rcv|rph|payer|pat|mprice|mnote|size|frag|when|miss|w|cats|g[a-z]-.+)$/.test(k)) delete S.f[k]; });
      S.cView = 'home'; S.sel = null; await loadClient(); scrollTo(0, 0); toast('طلبك وصل للسواقين'); break;
    }    case 'send-car': {
      if (!val('cfrom') || !val('cto')) return toast('اكتب مكان التحرك والوجهة');
      const occ = S.f.occ, cp = r2(+val('cprice'));
      if (cp && cp < minP()) return toast(`أقل سعر للمشوار ${money(minP())}`);
      const {error} = await sb.from('requests').insert(Array.from({length: Math.min(5, Math.max(1, +S.f.ccount || 1))}, () => ({kind: 'car', occasion: occ, what: occ, ride_date: val('cdate') || dstr(new Date()), ride_time: val('ctime') || '19:00', from_text: val('cfrom'), to_text: val('cto'), cars: 1, note: val('cnote') || null, pay: S.f.cpay2 === 'vf' ? 'vf' : 'cash', client_price: cp || null})));
      if (error) throw error;
      ['cfrom', 'cto', 'cnote', 'cprice', 'ccount', 'cdate', 'ctime', 'occ', 'w'].forEach(k => delete S.f[k]); S.cView = 'home'; S.sel = null; await loadClient(); scrollTo(0, 0); toast('طلبك وصل لأصحاب العربيات'); break;
    }
    case 'my': S.myPage = true; S.editMe = false; scrollTo(0, 0); await loadMy(); break;
    case 'my-close': S.myPage = false; S.editMe = false; scrollTo(0, 0); break;
    case 'fb-open': S.fbPage = true; S.fbReq = d.id ? {id: d.id, t: d.t} : null; if (d.k) S.f.fbk = 'complaint'; scrollTo(0, 0); await loadFb(); break;
    case 'rcpt': { const r = [...(S.hist || []), ...(S.pData?.trips || [])].find(x => x.id === d.id); if (r) rcOpen(r); break; }
    case 'rc-close': S.rcpt = null; if (S.me.role === 'client') scrollTo(0, 0); break;
    case 'rc-print': print(); break;
    case 'h-more': S.hLim = (S.hLim || 20) + 30; await loadClient(); break;
    case 'p-more': (S.pLim = S.pLim || {})[d.id] = (S.pLim[d.id] || 20) + 30; await loadPerson(d.id); break;
    case 'fb-seen': try { localStorage.setItem(FBSEEN, d.k); } catch (x) {} S.fbRe = null; break;
    case 'fb-close': S.fbPage = false; S.fbReq = null; scrollTo(0, 0); break;
    case 'fb-send': {
      const t = val('fbtxt');
      if (t.length < 3) return toast('اكتب رسالتك الأول');
      const {error} = await sb.rpc('send_feedback', {p_kind: S.f.fbk === 'idea' ? 'idea' : 'complaint', p_body: t, ...(S.fbReq ? {p_req: S.fbReq.id} : {})}); if (error) throw error;
      delete S.f.fbtxt; S.fbReq = null; await loadFb(); toast(S.f.fbk === 'idea' ? 'وصلت للإدارة، شكراً ليك 🙏' : 'الشكوى وصلت للإدارة، وهيكلّموك على رقمك'); break;
    }
    case 'fb-who': S.aTab = 'people'; S.pSel = d.id; S.pData = null; await loadAdmin(); scrollTo(0, 0); break;
    case 'fb-reply': case 'fb-close-it': {
      const r = a === 'fb-reply' ? val('fbr-' + d.id) : '';
      if (a === 'fb-reply' && !r) return toast('اكتب الرد الأول');
      const {error} = await sb.rpc('reply_feedback', {p_id: +d.id, p_reply: r}); if (error) throw error;
      delete S.f['fbr-' + d.id]; await loadFb(); toast(a === 'fb-reply' ? 'الرد اتبعت' : 'اتقفلت'); break;
    }
    case 'edit-me': S.editMe = true; ['name', 'phone', 'wallet', 'bd', 'bm', 'by', 'area', 'marital', 'jobt', 'gender', 'job'].forEach(k => delete S.f[k]); scrollTo(0, 0); break;
    case 'wal-same': { const p = cleanNum(val('phone') || me.phone); if (!isMob(p)) return toast('اكتب رقم الموبايل الأول'); S.f.wallet = p; break; }
    case 'edit-cancel': S.editMe = false; scrollTo(0, 0); break;
    case 'dep-refund': {
      const ref = val('rref-' + d.id);
      if (ref.length < 4) return toast('اكتب رقم العملية من رسالة التحويل');
      const {error} = await sb.rpc('dep_refund', {p_req: d.id, p_ref: ref});
      if (error) throw error; delete S.f['rref-' + d.id]; await loadDriver(); toast('العميل اتبلّغ إنك رجّعتله الفلوس، مستنيينه يأكد'); break;
    }
    case 'dep-sent': {
      const pick = depPick(S.cur), half = pick === 'half', ref = val('dref'); if (!pick) return toast('اختار هتحوّل كام الأول');
      if (ref.length < 4) return toast('اكتب رقم عملية التحويل من رسالة التحويل');
      const {error} = await sb.rpc('dep_sent', {p_req: S.cur.id, p_half: half, p_ref: ref});
      if (error) throw error; delete S.f.dref; delete S.f.dhalf; try { localStorage.removeItem('wd-dep-' + S.cur.id); } catch (e) {} await loadClient(); toast('السواق وصله إنك حوّلت'); break;
    }
    case 'accept': { const rq = (S.offers || []).find(o => o.id === d.id)?.request_id, {error} = await sb.rpc('accept_offer', {p_offer: d.id, p_price: +d.p}); if (error) { await loadClient(); throw error; } await loadClient(); scrollTo(0, 0); const nw = (S.trips || []).find(t => t.id === rq) || S.cur; toast(nw && isLater(nw) ? 'اتفقتوا على الميعاد ✅ هتلاقيه في «مواعيد جاية»' : nw?.need_deposit ? 'اتفقتوا. حوّل الفلوس علشان السواق يبدأ' : 'تمام، السواق هيبدأ الرحلة'); break; }
    case 'trip-open': S.sel = me.role === 'driver' && d.id === 'home' ? null : d.id; S.cView = 'home'; S.dTab = me.role === 'driver' ? 'trip' : 'jobs'; if (me.role === 'driver') await loadDriver(); else await loadClient(); scrollTo(0, 0); break;
    case 'w-next': {
      const x = wizSteps()[+S.f.w || 0], bad = x && x.c && x.c(); if (bad) return toast(bad);
      S.f.w = S.f.wret ? wizSteps().length - 1 : (+S.f.w || 0) + 1; delete S.f.wret; $('#toast').hidden = true; document.activeElement?.blur(); render(); scrollTo(0, 0); return;
    }
    case 'w-back': if (S.f.wret) { S.f.w = wizSteps().length - 1; delete S.f.wret; } else if (+S.f.w > 0) S.f.w--; else S.cView = 'home'; render(); scrollTo(0, 0); return;
    case 'problem': {
      const t = val('pbw'); if (t.length < 3) return toast('اكتب حصل إيه');
      const {error} = await sb.rpc('report_problem', {p_req: S.cur.id, p_note: t}); if (error) throw error;
      delete S.f.pbw; S.sel = S.cur.id; await loadRole(); scrollTo(0, 0); toast('الإدارة هتراجع'); break;
    }
    case 'dispute-clear': { const {error} = await sb.rpc('dispute_clear', {p_req: S.cur.id}); if (error) throw error; await loadRole(); scrollTo(0, 0); toast('تمام، أكّد من هنا إن المشوار خلص'); break; }
    case 'item-missing': {
      const t = val('nfw'); if (t.length < 2) return toast('اكتب إيه اللي مش موجود');
      const {error} = await sb.rpc('item_missing', {p_req: S.cur.id, p_what: t}); if (error) throw error;
      delete S.f.nfw; if (S.folds) S.folds.nf = false; await loadDriver(); toast('العميل وصله، استنى رده'); break;
    }
    case 'shop-note': {
      const t = val('shn'); if (t.length < 2) return toast('اكتب الملحوظة أو اختار جملة جاهزة');
      if (!await shopFlush()) return;
      const {error} = await sb.rpc('shop_note', {p_req: S.cur.id, p_k: d.k, p_text: t, p_nf: /ملقت|ملقيت|مالقت|مش لاقي|مش موجود|خلصان/.test(t)}); if (error) throw error;
      delete S.f.shn; S.nk = null; await loadDriver(); toast('العميل وصله، كمّل باقي الحاجات لحد ما يرد'); break;
    }
    case 'shop-reply': {
      const t = d.a === 'text' ? val('shr-' + d.k) : ''; if (d.a === 'text' && t.length < 2) return toast('اكتب ردك الأول');
      const {error} = await sb.rpc('shop_reply', {p_req: S.cur.id, p_k: d.k, p_at: d.at, p_ans: d.a, p_text: t || null}); if (error) { await loadClient(); render(); throw error; }
      delete S.f['shr-' + d.k]; await loadClient(); toast('ردك وصل للسواق'); break;
    }
    case 'shop-done': {
      const i = +d.i, no = placeBad(S.cur, i); if (no) return toast(no);
      if (!shopGet(S.cur).d?.[i]) { shopSet(S.cur, v => { v.d[i] = true; }); shopPush(); }
      const F = S.folds = S.folds || {}, key = n => `sh-${S.cur.id}-${n}`, nx = S.cur.stops.findIndex((x, n) => placeBad(S.cur, n)); F[key(i)] = false; if (nx >= 0) F[key(nx)] = true;
      render(); document.getElementById(nx >= 0 ? 'shp-' + nx : 'sh-end')?.scrollIntoView({block: nx >= 0 ? 'start' : 'center', behavior: RM.matches ? 'auto' : 'smooth'}); return;
    }
    case 'picked': {
      if (!files.pick) return toast('صوّر الحاجة الأول');
      toast('بنرفع الصورة…');
      const img = await upload('trip', `${S.cur.id}/p${Date.now()}.jpg`, files.pick.file);
      const {error} = await sb.rpc('driver_picked', {p_req: S.cur.id, p_img: img}); if (error) throw error;
      URL.revokeObjectURL(files.pick.url); delete files.pick; await loadDriver(); scrollTo(0, 0); toast('تمام، وصّلها للمستلم'); break;
    }
    case 'return': {
      const t = val('rtw'); if (t.length < 3) return toast('اكتب حصل إيه مع المستلم');
      if (!confirm('هترجّع الحاجة للعميل؟')) return;
      const {error} = await sb.rpc('start_return', {p_req: S.cur.id, p_note: t}); if (error) throw error;
      delete S.f.rtw; await loadDriver(); scrollTo(0, 0); toast('العميل عرف إنك راجع'); break;
    }
    case 'offer-edit': case 'offer-drop': {
      const drop = a === 'offer-drop', p = drop ? null : r2(+val('bid-' + d.id));
      if (!drop && !(p >= minP())) return toast(`أقل سعر ${money(minP())}`);
      const {error} = await sb.rpc('offer_edit', {p_req: d.id, p_price: p}); if (error) throw error;
      delete S.f['bid-' + d.id]; if (S.folds) S.folds['of-' + d.id] = false; await loadDriver(); toast(drop ? 'سحبت عرضك' : 'سعرك اتعدّل'); break;
    }
    case 'cancel-trip': {
      const why = val('cxwhy'); if (why.length < 3) return toast('اكتب سبب الإلغاء');
      const cf = cxFee(S.cur), cdr = S.me.role === 'driver'; if (!confirm(cf ? (cdr ? `المشوار هيتلغى، والعميل عليه توصيلتك ${money(cf)}. متأكد؟` : `السواق راح فعلاً، فهيبقى عليك التوصيل ${money(cf)}. متأكد إنك عاوز تلغي؟`) : 'متأكد إنك عاوز تلغي المشوار؟')) return;
      const {error} = await sb.rpc('cancel_trip', {p_req: S.cur.id, p_reason: why}); if (error) throw error;
      delete S.f.cxwhy; S.cxOpen = false; await loadMe(); await loadRole(); toast('المشوار اتلغى'); break;
    }
    case 'cx-seen': try { localStorage.setItem(CXK, d.id); } catch (x) {} S.lastCx = null; break;
    case 'buy-ask': {
      const sh = shopOn(S.cur), v = sh ? shopProj(S.cur) : r2(val('btot')); if (!(v > 0)) return toast('اكتب التمن الفعلي');
      if (sh && !await shopFlush()) return;
      const first = S.cur.buy_ask_status !== 'wait'; if (first && !files.ask) return toast('صوّر السعر أو الحاجة الأول، علشان العميل يشوفها');
      let img = null; if (first) { toast('بنرفع الصورة…'); img = await upload('trip', `${S.cur.id}/a${Date.now()}.jpg`, files.ask.file); }
      const {error} = await sb.rpc('buy_ask', {p_req: S.cur.id, p_total: v, p_img: img}); if (error) throw error;
      if (files.ask) { URL.revokeObjectURL(files.ask.url); delete files.ask; } delete S.f.btot; await loadDriver(); toast(S.cur?.buy_ask_status === 'wait' ? 'العميل وصله التمن، استنى رده' : 'التمن اتصلّح، اشتري على طول'); break;
    }
    case 'buy-change': case 'buy-undo': {
      const undo = a === 'buy-undo', v = undo ? r2(S.cur.buy_total) : r2(val('nbt')); if (!(v > 0)) return toast('اكتب تمن الحاجات الجديد كله');
      const old = +S.cur.buy_total;
      if (!undo && v < old && !confirm(`تمن الحاجات كله بقى ${money(v)} بدل ${money(old)}؟ اكتب التمن كله، مش الزيادة بس`)) return;
      const {error} = await sb.rpc('buy_change', {p_req: S.cur.id, p_total: v}); if (error) throw error;
      delete S.f.nbt; if (S.folds) S.folds.inc = false; await loadDriver(); toast(undo ? 'الزيادة اتشالت' : v > old ? 'العميل وصلته الزيادة، استنى رده' : 'التمن اتعدّل في الحساب'); break;
    }
    case 'buy-yes': case 'buy-no': {
      const late = S.cur.stage >= 2;
      const {error} = await sb.rpc('buy_answer', {p_req: S.cur.id, p_ok: a === 'buy-yes', p_total: +d.p}); if (error) { await loadClient(); throw error; }
      await loadClient(); toast(a !== 'buy-yes' ? 'السواق عرف إنك مش موافق' : late ? 'تمام، الزيادة اتضافت على الحساب' : 'تمام، السواق هيشتري'); break;
    }
    case 'bought': {
      const sh = shopOn(S.cur), v = sh ? shopSum(S.cur) : r2(val('btot')), no = sh && S.cur.stops.map((x, i) => placeBad(S.cur, i)).find(Boolean); if (no) return toast(no);
      if (!(v > 0)) return toast('اكتب التمن الفعلي للحاجات');
      if (!files.rcpt) return toast('صوّر الفاتورة أو الحاجات الأول');
      toast('بنرفع الصورة…');
      const img = await upload('trip', `${S.cur.id}/r${Date.now()}.jpg`, files.rcpt.file);
      if (sh && !await shopFlush()) return;
      const {error} = await sb.rpc('driver_bought', {p_req: S.cur.id, p_total: v, p_img: img}); if (error) throw error;
      URL.revokeObjectURL(files.rcpt.url); delete files.rcpt; delete S.f.btot; await loadDriver(); toast('تمام، الحساب اتحدّث عند العميل'); break;
    }
    case 'dep-deny': {
      if (!confirm('متأكد إن التحويل موصلكش؟ راجع رسايل المحفظة الأول')) return;
      const {error} = await sb.rpc('dep_deny', {p_req: S.cur.id}); if (error) throw error; await loadDriver(); toast('العميل اتبلّغ يراجع التحويل'); break;
    }
    case 'never-came': {
      if (!confirm('متأكد إن المقدم موصلكش؟ الإدارة هتراجع رقم العملية')) return;
      const {error} = await sb.rpc('dep_never_came', {p_req: d.id}); if (error) throw error; await loadDriver(); toast('الإدارة هتراجع'); break;
    }
    case 'owe-paid': {
      const ref = val('oref-' + d.id);
      if (ref.length < 4) return toast('اكتب رقم العملية من رسالة التحويل');
      const {error} = await sb.rpc('owe_paid', {p_req: d.id, p_ref: ref});
      if (error) throw error; delete S.f['oref-' + d.id]; await loadClient(); toast('السواق وصله إنك دفعت، مستنيينه يأكد'); break;
    }
    case 'owe-cash': { const {error} = await sb.rpc('owe_cash', {p_req: d.id}); if (error) throw error; await loadClient(); toast('السواق عرف إنك هتدفع كاش'); break; }
    case 'back-want': case 'back-tip': {
      const tip = a === 'back-tip'; if (tip && !confirm('متأكد إنك مسامح في الباقي؟')) return;
      const {error} = await sb.rpc('back_choose', {p_req: d.id, p_tip: tip}); if (error) { await loadClient(); render(); throw error; } await loadClient(); toast(tip ? 'السواق عرف إنك سبتله الباقي 🎁' : 'السواق عرف إنك عاوز الباقي'); break;
    }
    case 'back-cash': case 'back-vf': {
      const vf = a === 'back-vf', ref = val('bref-' + d.id); if (vf && ref.length < 4) return toast('اكتب رقم العملية من رسالة التحويل');
      if (!vf && !confirm('متأكد إنك اديت الباقي للعميل في إيده؟ هنسأله يأكد')) return;
      const {error} = await sb.rpc('back_sent', {p_req: d.id, p_ref: vf ? ref : null}); if (error) throw error;
      delete S.f['bref-' + d.id]; await loadDriver(); toast('العميل وصله، مستنيينه يأكد'); break;
    }
    case 'back-yes': case 'back-no': {
      const ok = a === 'back-yes', adm = S.me.role === 'admin';
      if ((!ok || adm) && !confirm(adm ? (ok ? 'متأكد إن الباقي وصل للعميل؟' : 'السواق لازم يرجّع الباقي للعميل؟') : 'متأكد إن الباقي موصلكش؟')) return;
      const {error} = await sb.rpc('back_answer', {p_req: d.id, p_ok: ok}); if (error) throw error;
      await (adm ? loadAdmin() : loadClient()); toast(ok ? 'تمام، الباقي اتقفل' : adm ? 'السواق اتبلّغ' : 'السواق والإدارة اتبلّغوا'); break;
    }
    case 'chg-open': (S.folds = S.folds || {}).chg = true; render(); document.getElementById('chg')?.scrollIntoView({block: 'center', behavior: 'smooth'}); return;
    case 'chg-del': S.f['chx' + d.i] = 1; break;
    case 'chg-reset': chgClear(); break;
    case 'chg-send': case 'chg-undo': {
      const undo = a === 'chg-undo', l = undo ? [] : chgRows(S.cur), bad = l.find(x => x.items.length < 2 || !(x.cost > 0)), gb = l.filter(x => x.list).map(x => gRead('c' + x.i).bad).find(Boolean);
      if (gb) return toast(gb);
      if (bad) return toast(bad.items.length < 2 ? 'اكتب الحاجات اللي عاوزها' : 'اكتب تمن الحاجات تقريباً');
      const {error} = await sb.rpc('order_change', {p_req: S.cur.id, p_stops: undo ? null : l.map(({i, ...x}) => x)}); if (error) throw error;
      chgClear(); if (S.folds) S.folds.chg = false; await loadClient(); toast(undo ? 'سحبت التعديل' : 'التعديل وصل للسواق، استنى رده'); break;
    }
    case 'chg-yes': case 'chg-no': {
      const ok = a === 'chg-yes'; if (!ok && !confirm('اشتريت الأوردر القديم فعلاً؟ العميل هيعرف إن التعديل مش هينفع')) return;
      const {error} = await sb.rpc('order_answer', {p_req: S.cur.id, p_ok: ok, p_at: d.at}); if (error) { await loadDriver(); render(); throw error; }
      delete S.f.btot; await loadDriver(); toast(ok ? 'الأوردر والحساب اتعدّلوا' : 'العميل عرف. سجّل اللي اشتريته'); break;
    }
    case 'owe-yes': case 'owe-no': {
      const ok = a === 'owe-yes', x = S.owes.find(z => z.id === d.id);
      if (!confirm(ok ? `متأكد إن ${money(x?.owe_amt)} وصلتك؟ العميل هيتشال من القايمة ويقدر يطلب تاني، ونسبة وديها هتتضاف على حسابك` : 'متأكد إن الفلوس موصلتش؟ راجع رسايل المحفظة الأول')) return;
      const {error} = await sb.rpc('owe_answer', {p_req: d.id, p_ok: ok, ...(ok && d.way ? {p_way: d.way} : {})}); if (error) throw error;
      await loadDriver(); toast(ok ? 'تمام، الموضوع خلص' : 'العميل والإدارة اتبلّغوا'); break;
    }
    case 'a-owe': {
      const how = d.how, x = S.oweAll.find(z => z.id === d.id), amt = r2(S.f['oamt-' + d.id] ?? x?.owe_amt);
      if (how === 'set' && !(amt > 0)) return toast('اكتب المبلغ');
      if (!confirm(how === 'set' ? `العميل يبقى عليه للسواق ${money(amt)}؟` : how === 'paid' ? 'متأكد إن الفلوس وصلت للسواق؟' : 'متأكد؟ العميل مش هيبقى عليه فلوس. الإنذار هيفضل، وتقدر تمسحه من «الناس» وبعدها «الإنذارات»')) return;
      const {error} = await sb.rpc('admin_owe', {p_req: d.id, p_how: how, ...(how === 'set' ? {p_amount: amt} : {})}); if (error) throw error;
      delete S.f['oamt-' + d.id]; await loadAdmin(); toast('السواق والعميل اتبلّغوا بالقرار'); break;
    }
    case 'ref-yes': case 'ref-no': {
      if (a === 'ref-no' && !confirm('متأكد إن الفلوس موصلتش؟ راجع رسايل المحفظة الأول')) return;
      const {error} = await sb.rpc('refund_answer', {p_req: d.id, p_ok: a === 'ref-yes'}); if (error) throw error;
      await loadClient(); toast(a === 'ref-yes' ? 'تمام، شكراً' : 'السواق والإدارة اتبلّغوا'); break;
    }
    case 'a-ref-pay': case 'a-ref-ok': {
      const pay = a === 'a-ref-pay', x = S.refAll.find(z => z.id === d.id), amt = r2(S.f['ramt-' + d.id] ?? x?.refund_due);
      if (pay && !(amt > 0)) return toast('اكتب المبلغ');
      if (!confirm(pay ? `السواق يرجّع للعميل ${money(amt)}؟` : 'متأكد إن موضوع المقدم ده اتحل؟')) return;
      const {error} = await sb.rpc('admin_refund', pay ? {p_req: d.id, p_pay: true, p_amount: amt} : {p_req: d.id, p_pay: false}); if (error) throw error;
      delete S.f['ramt-' + d.id]; await loadAdmin(); toast(pay ? 'السواق والعميل اتبلّغوا بالقرار' : 'اتقفل'); break;
    }
    case 'cancel': { const {error} = await sb.rpc('cancel_request', {p_req: S.cur.id}); if (error) throw error; await loadClient(); break; }
    case 'loc': {
      if (!navigator.geolocation) return toast('الموبايل ده مش بيدعم تحديد المكان');
      const p = await new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, no, {enableHighAccuracy: true, timeout: 15000})).catch(() => null);
      if (!p) return toast('اسمح للموقع إنه يعرف مكانك وشغّل الـ GPS');
      const {error} = await sb.rpc('set_client_location', {p_req: S.cur.id, p_lat: p.coords.latitude, p_lng: p.coords.longitude});
      if (error) throw error; await loadClient(); toast('مكانك اتبعت للسواق'); break;
    }
    case 'paid': { if (!val('ref')) return toast('اكتب رقم العملية'); const {error} = await sb.rpc('submit_vf_ref', {p_req: S.cur.id, p_ref: val('ref')}); if (error) throw error; delete S.f.ref; await loadClient(); toast('اتبعت، والأدمن هيأكد التحويل'); break; }
    case 'say': case 'send-msg': {
      const text = a === 'say' ? d.t : val('msg');
      if (!text && !files.msg) return toast('اكتب رسالة أو اختار صورة');
      let img_path = null;
      if (a === 'send-msg' && files.msg) img_path = await upload('trip', `${S.cur.id}/${Date.now()}.jpg`, files.msg.file);
      const {error} = await sb.from('updates').insert({request_id: S.cur.id, text: text || 'بعتلك صورة', img_path});
      if (error) throw error;
      if (a === 'send-msg') { delete S.f.msg; if (files.msg) { URL.revokeObjectURL(files.msg.url); delete files.msg; } }
      await loadUpdates(); toast(text === START ? 'العميل عرف إن الرحلة بدأت' : me.role === 'driver' ? 'التحديث وصل للعميل' : 'رسالتك وصلت للسواق'); break;
    }
    case 'online': {
      const on = !me.online;
      if (on && S.push !== 'on') { try { await checkPush(true); } catch (x) { console.error(x); } }
      const {error} = await sb.from('profiles').update({online: on}).eq('id', me.id);
      if (error) throw error; me.online = on; await loadDriver(); break;
    }
    case 'dtab': S.rcpt = null; await goTab(d.t); break;
    case 'again': { const r = (S.hist || []).find(x => x.id === d.id); if (r) { if (S.lastCx?.id === r.id) try { localStorage.setItem(CXK, r.id); } catch (x) {} orderAgain(r); } return; }
    case 'dper': S.dPer = d.t; S.dmAll = false; if (!S.dm) { S.dmErr = false; render(); await loadMoney(); } break;
    case 'dm-all': S.dmAll = true; break;
    case 'bid-set': {
      const own = d.p === 'own', k = 'bid-' + d.id; S.f[k] = own ? '' : d.p; S.f['bo-' + d.id] = own;
      render(); if (own) document.getElementById(k)?.focus(); return;
    }
    case 'bid': {
      const p = r2(d.p ? +d.p : +val('bid-' + d.id));
      if (!p || p < 1) return toast('اكتب سعرك');
      if (p < minP()) return toast(`أقل سعر ${money(minP())}`);
      const {error} = await sb.from('offers').insert({request_id: d.id, price: p});
      if (error) throw error.code === '42501' ? new Error('مش هتقدر تقدّم على الطلب ده دلوقتي. حدّث الصفحة وشوف لو عليك حاجة') : error;
      delete S.f['bid-' + d.id]; delete S.f['bo-' + d.id]; await loadDriver(); toast('عرضك وصل للعميل'); break;
    }
    case 'rate': {
      if (!S.f.stars) return toast('اختار عدد النجوم');
      const {error} = await sb.rpc('rate_trip', {p_req: d.id, p_stars: S.f.stars, p_comment: val('rcmt') || ''});
      if (error) throw error;
      delete S.f.stars; delete S.f.rcmt; S.toRate = null; await loadMe(); await loadRole(); toast('شكراً على تقييمك'); break;
    }
    case 'rate-later': S.rateSkip = S.rateSkip || {}; S.rateSkip[d.id] = true; S.toRate = null; delete S.f.stars; break;
    case 'backup': await backup(d.how); break;
    case 'pview': S.pSel = d.id; S.pData = null; render(); await loadPerson(d.id); render(); scrollTo(0, 0); return;
    case 'pback': S.pSel = null; S.pData = null; render(); return;
    case 'a-del': {
      if (!confirm('هتحذف الطلب ده نهائي، هو وعروضه ورسايله، ومش هيرجع. متأكد؟')) return;
      const {data, error} = await sb.rpc('admin_delete_request', {p_req: d.id});
      if (error) throw error;
      if (data && data.length) { try { await sb.storage.from('trip').remove(data); } catch (x) { console.error(x); } }
      await loadAdmin(); toast('الطلب اتحذف'); break;
    }
    case 'a-hide': {
      const {error} = await sb.rpc('admin_hide', {p_req: d.id, p_hide: d.h === '1'});
      if (error) throw error; await loadAdmin(); toast(d.h === '1' ? 'اتخفى من القايمة، وبيفضل محسوب في الحسابات' : 'رجع للقايمة'); break;
    }
    case 'a-hidden': { S.showHidden = !S.showHidden; await loadAdmin(); break; }
    case 'a-close': {
      const cxl = d.how.startsWith('cancel'), msg = cxl ? `متأكد إنك عاوز تلغي المشوار ده، والسبب من ${d.how === 'cancel_d' ? 'السواق' : 'العميل'}؟` : `متأكد إن المشوار خلص واتدفع ${d.how === 'vf' ? 'محفظة إلكترونية' : 'كاش'}؟`;
      if (!confirm(msg)) return;
      const {error} = await sb.rpc('admin_close', {p_req: d.id, p_how: d.how});
      if (error) throw error; await loadAdmin(); toast(cxl ? 'المشوار اتلغى' : 'المشوار اتقفل'); break;
    }
    case 'arrived': {
      const {error} = await sb.rpc('driver_arrived', {p_req: S.cur.id});
      if (error) throw error; await loadDriver(); toast('العميل وصله إنك وصلت'); break;
    }
    case 'no-answer': {
      const {error} = await sb.rpc('client_no_answer', {p_req: S.cur.id});
      if (error) throw error; await loadDriver(); toast('رقم العميل ظهرلك، كلّمه'); break;
    }
    case 'nudge': {
      const {error} = await sb.rpc('nudge_driver', {p_req: S.cur.id});
      if (error) throw error; await loadClient(); toast('الإنذار وصل للسواق'); break;
    }
    case 'deliver': case 'receive': {
      if (!S.f.stars) return toast('اختار التقييم الأول');
      const q = S.cur, drv = a === 'deliver';
      const {error} = drv
        ? await sb.rpc('driver_deliver', {p_req: q.id, p_paid: q.dep_amount != null && dueNow(q) <= 0 ? 'vf' : S.f.dpay || q.pay, p_stars: S.f.stars, p_comment: val('rcmt') || ''})
        : await sb.rpc('client_receive', {p_req: q.id, p_paid: q.payer === 'receiver' && !q.return_at ? q.d_pay || 'cash' : q.dep_amount != null && dueNow(q) <= 0 ? 'vf' : S.f.cpayx || q.pay, p_ref: q.payer === 'receiver' && !q.return_at ? 'المستلم دفع' : val('ref2') || q.dep_ref || '', p_stars: S.f.stars, p_comment: val('rcmt') || ''});
      if (error) throw error;
      ['stars', 'rcmt', 'dpay', 'cpayx', 'ref2'].forEach(k => delete S.f[k]);
      await loadMe(); await loadRole();
      const finished = !S.cur || S.cur.id !== q.id || S.cur.status === 'done';
      toast(finished ? 'المشوار خلص ✅ شكراً' : drv ? 'تمام، والطلبات الجديدة اتفتحتلك لحد ما العميل يأكد' : 'تمام، مستنيين السواق يأكد'); break;
    }
    case 'confirm-client': {
      const {error} = await sb.rpc('confirm_client', {p_req: S.cur.id, p_amount: +d.amt});
      if (error) { await loadDriver(); throw error; } await loadDriver(); toast('تمام، العميل عرف إن الفلوس وصلتك. ابدأ الرحلة'); break;
    }
    case 'no-show': {
      const note = val('nsnote').trim();
      if (note.length < 3) return toast('اكتب حصل إيه بالظبط');
      const bt = isBought(S.cur), kept = S.f.nskept === 'yes', ow = bt ? oweOf(S.cur, kept) : 0;
      if (bt && !S.f.nskept) return toast('اختار الأول: الحاجات رجعت للمحل ولا لسه معاك؟');
      if (!confirm(`متأكد؟ المشوار هيتقفل والعميل هياخد إنذار${ow > 0 ? ` ويبقى عليه ليك ${money(ow)}` : ''}`)) return;
      const {error} = await sb.rpc('report_no_show', {p_req: S.cur.id, p_note: note, ...(bt ? {p_kept: kept} : {})});
      if (error) throw error;
      delete S.f.nsnote; delete S.f.nskept; S.nsOpen = false; await loadDriver(); toast('المشوار اتقفل والبلاغ وصل للإدارة'); break;
    }
    case 'stage': {
      const q = S.cur, msg = stageMsg(q);
      const {error} = await sb.rpc('advance_stage', {p_req: q.id, p_msg: msg});
      if (error) throw error;
      if (q.stage >= 2) toast(q.pay === 'cash' ? 'المشوار خلص، استلم ' + money(cTot(q.price, q)) + ' كاش' : 'المشوار خلص، والدفع محفظة إلكترونية');
      await loadDriver(); break;
    }
    case 'approve': case 'reject': {
      if (a === 'reject' && !confirm('ترفض السواق ده؟ هيقدر يبعت بياناته تاني')) return;
      const {error} = await sb.from('profiles').update({driver_status: a === 'approve' ? 'approved' : 'rejected', online: false}).eq('id', d.id);
      if (error) throw error; await loadAdmin(); toast(a === 'approve' ? 'تمت الموافقة' : 'اترفض'); break;
    }
    case 'unblock': case 'block': {
      if (a === 'block' && !confirm('توقف الحساب ده؟ مش هيقدر يطلب أو يشتغل لحد ما تفكّه')) return;
      const {error} = await sb.from('profiles').update(a === 'block' ? {blocked: true} : {blocked: false, strikes: 0}).eq('id', d.id);
      if (error) throw error; await loadAdmin(); toast(a === 'block' ? 'الحساب اتوقف' : 'تمام، اتفك'); break;
    }
    case 'confirm': { const {error} = await sb.rpc('confirm_paid', {p_req: d.id}); if (error) throw error; await loadAdmin(); toast('اتأكد الدفع، والحساب اتحدّث'); break; }
    case 'pay-send': {
      const key = d.drv || 'me', ref = val('pref-' + key);
      if (ref.length < 4) return toast('اكتب رقم العملية من رسالة التحويل');
      const {error} = await sb.rpc('pay_send_all', d.drv ? {p_ref: ref, p_driver: d.drv} : {p_ref: ref});
      if (error) throw error;
      delete S.f['pref-' + key];
      if (me.role === 'admin') { await loadAdmin(); toast('اتبعت، والسواق هيأكد الاستلام'); } else { await loadDriver(); toast('اتبعت لوديها، وهتأكد أول ما تشوف التحويل'); }
      break;
    }
    case 'pay-ok': case 'pay-no': {
      if (a === 'pay-no' && !confirm('متأكد إن الفلوس موصلتش؟ هتأكد من رسايل المحفظة الأول')) return;
      const {error} = await sb.rpc('pay_answer', {p_id: d.id, p_ok: a === 'pay-ok'});
      if (error) throw error;
      if (me.role === 'admin') await loadAdmin(); else await loadDriver();
      toast(a === 'pay-ok' ? 'تمام، اتأكد ✅' : 'اتبلّغ إن التحويل موصلش');
      break;
    }
    case 'settle': {
      const trips = S.dayTrips.filter(t => t.driver_id === d.id), c = calc(trips);
      const {error} = await sb.from('settlements').upsert({driver_id: d.id, day: S.day, trips: c.n, total: c.total, cash: c.cash, vf: c.vf, fee: c.fee, net: c.net}, {onConflict: 'driver_id,day'});
      if (error) throw error; await loadAdmin(); toast('حساب اليوم اتقفل، وهيظهر للسواق'); break;
    }
    case 'add-word': {
      const w = val('bword').trim();
      if (w.length < 2) return toast('اكتب الكلمة');
      const {error} = await sb.from('bad_words').insert({word: w});
      if (error && error.code !== '23505') throw error;
      delete S.f.bword; await loadAdmin(); toast('اتضافت'); break;
    }
    case 'del-word': {
      const {error} = await sb.from('bad_words').delete().eq('word', d.id);
      if (error) throw error; await loadAdmin(); toast('اتشالت'); break;
    }
    case 'fee-open': S.feeOpen = true; break;
    case 'fee-close': S.feeOpen = false; Object.keys(FEE).forEach(k => delete S.f[k]); break;
    case 'fee-save': {
      const upd = {};
      for (const k in FEE) { const t = feeVal(k), n = +t; if (t === '' || !isFinite(n) || n < 0 || n > 50) return toast('اكتب كل نسبة رقم من 0 لـ 50'); upd[FEE[k]] = n; }
      if (!confirm(`النسبة الجديدة:\nموتوسيكل: العميل ${pctTxt(upd.c_moto_pct)}، السواق ${pctTxt(upd.d_moto_pct)}\nعربية: العميل ${pctTxt(upd.c_car_pct)}، السواق ${pctTxt(upd.d_car_pct)}\nهتتطبق على كل الطلبات الجديدة. موافق؟`)) return;
      const {error} = await sb.from('settings').update(upd).eq('id', 1); if (error) throw error;
      S.feeOpen = false; Object.keys(FEE).forEach(k => delete S.f[k]); await loadMe(); toast('النسبة الجديدة اشتغلت ✅'); break;
    }
    case 'save-set': {
      const s = S.settings, nv = (k, cur, def, lo, hi) => { const x = S.f[k] ?? cur ?? def, n = String(x).trim() === '' || !isFinite(+x) ? def : +x; return Math.min(hi, Math.max(lo, n)); };
      const {error} = await sb.from('settings').update({
        vf_number: val('pvf') || s.vf_number, new_client_limit: nv('plim', s.new_client_limit, 150, 0, 1e5), min_settle: nv('pms', s.min_settle, 50, 1, 1e5), settle_days: Math.round(nv('psd', s.settle_days, 7, 1, 30)),
        min_price: nv('pmp', s.min_price, 5, 1, 1e4), vf_fee: nv('pvfee', s.vf_fee, 1, 0, 100), over_pct: nv('pover', s.over_pct, 10, 0, 100), cancel_max: Math.round(nv('pcmax', s.cancel_max, 3, 1, 20))}).eq('id', 1);
      if (error) throw error; ['pvf', 'plim', 'pms', 'psd', 'pmp', 'pvfee', 'pover', 'pcmax'].forEach(k => delete S.f[k]); await loadMe(); toast('اتحفظ'); break;
    }
    case 'copy': try { await navigator.clipboard.writeText(d.t); toast('اتنسخ'); } catch (x) { toast('مقدرتش أنسخ، انسخ يدوي'); } return;
  }
  render();
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.ldemo) { S.demo = d.ldemo; S.demoO = null; return demoDraw(`[data-ldemo="${d.ldemo}"]`); }
  if (d.loffer) { S.demoO = S.demoO === d.loffer ? null : d.loffer; return demoDraw(`[data-loffer="${d.loffer}"]`); }
  if (d.lgo) { document.getElementById(d.lgo)?.scrollIntoView({behavior: RM.matches ? 'auto' : 'smooth'}); return; }
  if (d.start) { S.cView = d.start; if (d.start === 'send' && motoBusy()) S.f.when = 'later'; delete S.f.w; delete S.f.wret; render(); scrollTo(0, 0); return; }
  if (d.fill) { S.f[d.fill] = d.v; render(); return; }
  if (d.wgo) { S.f.w = +d.wgo; S.f.wret = 1; render(); scrollTo(0, 0); return; }
  if (d.gcat) { const on = catsOn(), has = on.some(k => gKey(k) === d.gcat); if (!has && on.length >= 5) return toast('5 أماكن بالكتير في الطلب الواحد'); S.f.cats = has ? on.filter(k => gKey(k) !== d.gcat) : [...on, d.gcat]; delete S.f.wret; render(); return; }
  if (d.shm) { const k = d.shm, on = shopGet(S.cur).m?.[k], x = shopIt(S.cur, k); shopSet(S.cur, v => { delete v.d[k.split('-')[0]]; if (on && !on.no) delete v.m[k]; else v.m[k] = {n: x.n, q: x.q}; }); if (S.nk === k) S.nk = null; render(); if (!(on && !on.no)) document.getElementById('sp-' + k)?.focus(); return; }
  if (d.shno) { const k = d.shno, on = shopGet(S.cur).m?.[k], x = shopIt(S.cur, k); shopSet(S.cur, v => { delete v.d[k.split('-')[0]]; if (on) delete v.m[k]; else v.m[k] = {n: x.n, q: x.q, no: true}; }); S.nk = null; render(); return; }
  if (d.shlump) { const i = d.shlump; shopSet(S.cur, v => { if (v.t[i] != null) delete v.t[i]; else v.t[i] = 0; }); render(); document.getElementById('st-' + i)?.focus(); return; }
  if (d.shn) { S.nk = S.nk === d.shn ? null : d.shn; delete S.f.shn; render(); return; }
  if (d.gadd) { const k = d.gadd, n = gN(k), e = gRead(k).rows.find(x => !x.n), at = e ? e.j : n; if (!e) { S.f['gk-' + k] = n + 1; render(); } document.getElementById(`gn-${k}-${at}`)?.focus(); return; }
  if (d.gdel != null) { const k = d.k, n = gN(k); for (let j = +d.gdel; j < n; j++) for (const p of ['gn-', 'gc-', 'gq-', 'gm-', 'gw-']) { const v = j < n - 1 ? S.f[`${p}${k}-${j + 1}`] : null; if (v == null) delete S.f[`${p}${k}-${j}`]; else S.f[`${p}${k}-${j}`] = v; } S.f['gk-' + k] = Math.max(1, n - 1); render(); return; }
  if (d.gu) { const id = `gq-${d.k}-${d.j}`; const x = gRead(d.k).rows[+d.j], n = x.c ?? (x.u === 'pc' ? x.q : 1), g = x.w ?? (x.u === 'kg' ? x.q : 1); S.f[id] = d.gu === 'cw' ? 'c' : d.gu === 'kg' ? 'k' + (g || 1) : 'p' + (n || 1); if (d.gu === 'cw') { S.f[`gm-${d.k}-${d.j}`] = String(n || 1); S.f[`gw-${d.k}-${d.j}`] = String(g || 1); } render(); return; }
  if (d.gq) { const id = `${d.f}-${d.k}-${d.j}`, v = Math.min(d.f === 'gm' ? 99 : 999, Math.max(1, Math.round(gQ(S.f[id] ?? 1).q) + +d.gq)); S.f[id] = String(v); const el = document.getElementById(id); if (el) el.value = v; gSync(d.k); return; }
  if (d.occ) { S.f.occ = d.occ; render(); return; }
  if (d.payer) { S.f.payer = d.payer; render(); return; }
  if (d.ncar) { S.f.ccount = d.ncar; render(); return; }
  if (d.go) { S.cView = d.go; render(); scrollTo(0, 0); return; }
  if (d.mode) { S.f.mode = d.mode; render(); return; }
  if (d.miss) { S.f.miss = d.miss; render(); return; }
  if (d.cp) { S.f[d.cp] = d.v; render(); return; }
  if (d.nskept) { S.f.nskept = d.nskept; render(); return; }
  if (d.dhalf != null) { S.f.dhalf = d.dhalf; try { localStorage.setItem('wd-dep-' + S.cur.id, d.dhalf); } catch (e) {} render(); scrollTo(0, 0); return; }
  if (d.size) { S.f.size = d.size; render(); return; }
  if (d.frag) { S.f.frag = !S.f.frag; render(); return; }
  if (d.when) { S.f.when = d.when; render(); return; }
  if (d.radd) { const n = rowsN(d.radd); if (n < 5) S.f[d.radd] = n + 1; render(); const p = ROWS[d.radd][0] + n; setTimeout(() => document.getElementById(p)?.focus(), 0); return; }
  if (d.rdel) { const k = d.rdel, n = rowsN(k), at = +d.i; for (const p of ROWS[k]) { for (let j = at; j < n - 1; j++) S.f[p + j] = S.f[p + (j + 1)]; delete S.f[p + (n - 1)]; } S.f[k] = Math.max(1, n - 1); render(); return; }
  if (d.join) { S.f.join = d.join; render(); return; }
  if (d.pick) { S.f.join = d.pick === 'client' ? 'client' : 'driver'; S.f.rtype = d.pick === 'car' ? 'car' : 'moto'; try { localStorage.setItem(PICK, d.pick); } catch (x) {} S.picked = true; render(); return; }
  if (d.gender) { S.f.gender = d.gender; render(); return; }
  if (d.job) { S.f.job = d.job; render(); return; }
  if (d.star) { S.f.stars = +d.star; render(); return; }
  if (d.pf) { S.pFilter = d.pf; render(); return; }
  if (d.fbk) { S.f.fbk = d.fbk; render(); return; }
  if (d.fbf) { S.fbF = d.fbf; render(); return; }
  if (d.vf) { S.vFilter = d.vf; render(); return; }
  if (d.dpay) { S.f.dpay = d.dpay; render(); return; }
  if (d.cpayx) { S.f.cpayx = d.cpayx; render(); return; }
  if (d.tab) { S.rcpt = null; S.aTab = d.tab; S.pSel = null; await loadAdmin(); render(); return; }
  if (d.sel) { S.sel = d.sel; render(); return; }
  if (!d.act || b.disabled) return;
  b.disabled = true;
  try { await act(d.act, d); }
  catch (err) { console.error(err); const m = err.message || String(err); toast(netErr(err) ? '📡 النت فاصل، ماتبعتش. جرّب تاني لما يرجع' : /مسموح بيه في وديها/.test(m) ? '🚫 ' + m : /[\u0600-\u06FF]/.test(m) ? m : 'حصلت مشكلة: ' + m); render(); }
  finally { b.disabled = false; }
});

// ---------- البداية ----------
async function start() {
  S.netWait = false;
  try { await loadMe(); if (S.me) { localStorage.removeItem(SAVED); const tb = new URLSearchParams(location.search).get('tab'); if (S.me.role === 'admin' && ['live', 'fb', 'pending', 'settle', 'settings'].includes(tb)) { S.aTab = tb; history.replaceState(null, '', './'); } await loadRole(); subscribe(); checkPush(false).then(render).catch(console.error); } }
  catch (e) { console.error(e); S.netWait = !S.me && netErr(e); toast('مشكلة في الاتصال، جرب تاني'); }
  render();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.me) refresh(); });
// احتياطي: تحديث كل دقيقة لو فيه حاجة فاتت من التحديث اللايف
setInterval(() => { const a = document.activeElement; if (S.me && !document.hidden && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) refresh(); }, 60000);
// السواق اللي مستني رد: لو الطلب راح لغيره أو اتلغى يتشال من قدامه على طول (سؤال واحد خفيف)
setInterval(async () => {
  if (!drvOn() || document.hidden || !navigator.onLine || drvBusy()) return;
  const ids = (S.open || []).filter(r => S.myOffers?.[r.id]).map(r => r.id); if (!ids.length) return;
  const {data, error} = await sb.from('requests').select('id').in('id', ids).eq('status', 'open');
  if (!error && data.length < ids.length) { toast('طلب من اللي قدّمت عليهم مابقاش متاح'); refresh(); }
}, 15000);
// الدخول باللينك اللي في الإيميل (أو من تابة تانية)
sb.auth.onAuthStateChange(ev => {
  if (ev === 'SIGNED_OUT') { S.me = null; S.picked = false; delete S.dm; delete S.hist; S.dTab = 'jobs'; render(); }
  if (ev === 'SIGNED_IN' && !S.me) setTimeout(start, 0);
});
// ---------- تنزيل وديها كتطبيق على الموبايل ----------
// رسايل من خدمة الإشعارات: تنبيه للأدمن، أو داس على إشعار فنفتحله مكان المشكلة
navigator.serviceWorker?.addEventListener('message', async e => {
  const m = e.data || {}; if (S.me?.role !== 'admin') return;
  if (m.alert) adminAlert(m.alert);
  if (m.tab) { S.aTab = m.tab; S.myPage = S.fbPage = false; delete S.alert; await loadAdmin(); render(); scrollTo(0, 0); }
});
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(console.error));
(() => {
  const box = $('#install'), btn = $('#inst'); if (!box) return;
  const INST = 'wadeeha-installed';
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let ev = null;
  // الزرار اللي فوق: متقفل لو الأبلكيشن متنزّل، وشغال لو لأ
  const setBtn = on => {
    if (!btn) return;
    btn.disabled = !on;
    btn.classList.toggle('done', !on);
    btn.querySelector('.ii').textContent = on ? '📲' : '✓';
    btn.querySelector('.il').textContent = on ? 'نزّل التطبيق' : 'متنزّل';
    btn.setAttribute('aria-label', on ? 'نزّل التطبيق' : 'التطبيق متنزّل عندك');
    btn.title = on ? 'نزّل وديها على موبايلك' : 'وديها متنزّل عندك';
  };
  const installed = () => { try { localStorage.setItem(INST, '1'); } catch (e) {} setBtn(false); box.hidden = true; };
  const notInstalled = () => { try { localStorage.removeItem(INST); } catch (e) {} setBtn(true); };
  if (standalone() || localStorage.getItem(INST) === '1') installed(); else setBtn(true);
  // كروم على أندرويد بيقدر يقول لو الأبلكيشن متنزّل حتى لو فاتح من المتصفح
  navigator.getInstalledRelatedApps?.().then(l => { if (l && l.length) installed(); }).catch(() => {});
  const show = (text, go) => {
    box.innerHTML = `<img src="icon-192.png" alt=""><div class="t"><b>نزّل وديها على موبايلك</b>${text}</div>${go ? '<button data-i="go">نزّل</button>' : ''}<button class="x" data-i="x" aria-label="اقفل">✕</button>`;
    box.hidden = false;
  };
  const howTo = () => ios
    ? 'دوس على زرار المشاركة <b style="display:inline">⬆</b> تحت، وبعدين «إضافة إلى الشاشة الرئيسية»'
    : 'افتح قايمة المتصفح <b style="display:inline">⋮</b> واختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»';
  const ask = async () => {
    if (ev) { ev.prompt(); const r = await ev.userChoice; ev = null; box.hidden = true; if (r.outcome === 'accepted') installed(); return; }
    show(howTo());
  };
  // المتصفح بيبعت الحدث ده بس لو الأبلكيشن مش متنزّل، فلو جه يبقى اتمسح أو لسه متنزّلش
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); ev = e; notInstalled();
    const later = +localStorage.getItem('wadeeha-install-later') || 0;
    if (Date.now() - later > 3 * 864e5) show('أيقونة على الشاشة، وتفتحه بدوسة من غير المتصفح', true);
  });
  addEventListener('appinstalled', () => { installed(); toast('وديها اتنزّل على موبايلك'); });
  btn?.addEventListener('click', () => { if (!btn.disabled) ask(); });
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.i === 'x') { box.hidden = true; localStorage.setItem('wadeeha-install-later', Date.now()); return; }
    ask();
  });
  const later = +localStorage.getItem('wadeeha-install-later') || 0;
  if (ios && !standalone() && Date.now() - later > 3 * 864e5) show(howTo());
})();
// ---------- المساعد: أسئلة جاهزة وردود واضحة، كله جوه الموقع ومفيش كلام بيتبعت لحد ----------
// كل سؤال: [السؤال، كلمات بيتعرف بيها، الرد، الزرار]
const HELP = {
  guest: [
    ['وديها بتعمل إيه؟', 'وديها ايه خدمه بتعمل', () => 'بتطلب حاجة تتجاب أو تتوصل، أو تحجز عربية. السواقين يبعتولك أسعارهم وانت تختار اللي يعجبك.'],
    ['أسجّل إزاي؟', 'اسجل تسجيل حساب ادخل دخول', () => 'دوس «اطلب دلوقتي»، واكتب إيميلك. هيجيلك كود على الإيميل، اكتبه وكمّل بياناتك. بتعمل كده مرة واحدة.'],
    ['الكود موصلنيش', 'كود موصلش رساله ايميل سبام', () => 'استنى دقيقة وبص في «البريد غير المرغوب» أو Spam. ولو الإيميل مكتوب غلط ارجع صلّحه واطلب كود جديد.'],
    ['هدفع كام؟', 'سعر اسعار كام ادفع فلوس', () => 'السعر بيحدده السواق، وانت بتشوف كل الأسعار قبل ما توافق. الدفع كاش أو على المحفظة.'],
    ['عاوز أشتغل سواق', 'سواق اشتغل شغل', () => 'دوس «اشتغل سواق» وسجّل بياناتك وصور البطاقة والرخصة والمركبة. الإدارة بتراجعهم، وبعد الموافقة الطلبات توصلك.']
  ],
  client: [
    ['أطلب إزاي؟', 'اطلب طلب اجيب هات', () => 'دوس «هاتلي حاجة» واختار المكان: هايبر أو خضار أو صيدلية أو غيرهم، وممكن أكتر من مكان. اكتب كل صنف وسعره وعدده، وراجع الطلب وابعته. السواقين هيبعتولك أسعارهم وتختار واحد.', ['ابدأ طلب', 'bring']],
    ['أبعت حاجة لحد إزاي؟', 'ابعت اوصل توصيل شنطه مستلم', () => 'دوس «وصّل حاجة» واكتب هتتاخد منين ورايحة لمين ورقمه. وتقدر تخلي اللي هيستلم هو اللي يدفع التوصيل.', ['وصّل حاجة', 'send']],
    ['أحجز عربية إزاي؟', 'عربيه احجز حجز فرح سفر ميعاد', () => 'دوس «احجز عربية» واختار اليوم والساعة والمكان. أصحاب العربيات هيبعتولك أسعارهم.', ['احجز عربية', 'car']],
    ['السواق اتأخر أعمل إيه؟', 'اتاخر متاخر تاخير فين مجاش', () => 'لو عدّى 10 دقايق من غير أي تحديث منه، هيظهرلك زرار «ابعت إنذار للسواق». لو ماردّش 5 دقايق رقمه هيظهرلك، ولو لسه ماشتراش تقدر تلغي من غير ما يتحسب عليك، والمقدم يرجعلك كامل.', ['افتح مشواري', 'trip']],
    ['الطلب موصلنيش', 'موصلش موصلنيش استلمتش ضاع', () => 'لو السواق قال إنه سلّم وانت مااستلمتش، افتح المشوار ودوس «الطلب موصلنيش» واكتب حصل إيه. المشوار هيقف والإدارة تراجعه. اعمل كده خلال ساعتين، لأنه بعدها بيتقفل لوحده.', ['افتح مشواري', 'trip']],
    ['ليه أحوّل مقدم؟', 'مقدم احول تحويل ليه', () => `لو تمن الحاجات أكتر من ${money(S.settings?.new_client_limit ?? 150)}، السواق محتاج الفلوس قبل ما يشتري. اختار تحوّل نص الفلوس أو كلها، وحوّل على رقم السواق اللي في الشاشة بس، واكتب رقم العملية.`],
    ['المقدم مرجعليش', 'مرجعش مرجعليش فلوسي يرجع استرجاع', () => 'لو المشوار اتلغى، هتلاقي كارت المقدم في الرئيسية وعليه رقم السواق. لو قال إنه رجّعه وموصلكش، دوس إنه موصلش والإدارة هتتدخل.', ['افتح الرئيسية', 'home']],
    ['التمن طلع أغلى', 'اغلى غالي تمن زاد فاتوره', () => 'لو التمن زاد كتير، السواق لازم يسألك قبل ما يشتري. دوس «موافق، اشتري» أو «مش موافق»، أو «غيّر الأوردر» لو حابب حاجة على قدك. وأي زيادة بتظهرلك في سطر لوحدها في الحساب. لو السواق طلب زيادة مش ظاهرة في الحساب، ماتدفعهاش.', ['افتح مشواري', 'trip']],
    ['عاوز ألغي الطلب', 'الغي الغاء كنسل', () => `قبل ما تختار سواق، الإلغاء مجاني. بعد الاتفاق وقبل ما يشتري تقدر تلغي من تحت في صفحة المشوار، بس كل ${+S.settings?.cancel_max || 3} إلغاءات في الشهر بإنذار. ولو السواق كان راح فعلاً، بيبقى عليك التوصيل بس، والمبلغ بيظهرلك قبل ما تأكد. بعد ما يشتري ابعت شكوى للإدارة من صفحة المشوار.`, ['افتح مشواري', 'trip']],
    ['عاوز أغيّر الأوردر', 'اغير تغيير اعدل تعديل اوردر', () => 'قبل ما السواق يشتري، افتح «عاوز تغيّر الأوردر؟» تحت في صفحة المشوار، وغيّر الحاجات وتمنها. السواق يوافق والحساب يتعدّل لوحده.', ['افتح مشواري', 'trip']],
    ['ليا باقي عند السواق', 'باقي الباقي فكه', () => 'لو الحاجات طلعت أرخص من اللي حوّلته بـ 5 ج أو أكتر، هيظهرلك الباقي. اختار يرجعلك كاش أو على المحفظة، أو تسيبه للسواق. ولو قال رجّعه وموصلكش دوس «موصلنيش».', ['افتح الرئيسية', 'home']],
    ['أكلّم السواق إزاي؟', 'اكلم رقم اتصل رساله', () => 'من صفحة المشوار افتح «كلّم السواق» وابعتله رسالة أو صورة. رقمه بيظهرلك لما يستلم الحاجة، أو لو محتاج تحوّله مقدم.', ['افتح مشواري', 'trip']]
  ],
  driver: [
    ['مش بتجيلي طلبات', 'طلبات مفيش مش بتجيلي بيجيلي اوردر', () => 'اتأكد إن الزرار الكبير فوق مكتوب عليه «انت متاح» والإشعارات شغالة. وماينفعش تاخد طلب جديد لو عندك مشوار لسه ماأكدتش تسليمه، أو عليك مبلغ متأخر لوديها، أو مقدم لازم يرجع لعميل.', ['افتح الرئيسية', 'home']],
    ['كتبت سعر غلط', 'سعر غلط اعدل تعديل اسحب', () => 'طول ما العميل ماوافقش، افتح «عدّل سعرك أو اسحبه» تحت الطلب وغيّره.', ['افتح الطلبات', 'home']],
    ['التمن طلع أغلى', 'اغلى غالي تمن زاد فاتوره', () => 'دوس ✓ على الصنف واكتب دفعت فيه كام. لو الإجمالي أعلى من المسموح هيظهرلك «اسأل العميل الأول». ماتشتريش غير لما يوافق. ولو التمن اتغيّر بعد ما اشتريت، دوس «تمن الحاجات اتغيّر؟» واكتب التمن الجديد كله، علشان ينزل في الحساب.', ['افتح مشواري', 'trip']],
    ['العميل لغى بعد ما روحت', 'لغى الغى روحت توصيله عليه', () => 'توصيلتك محفوظة. لو كان دافع مقدم بتخصمها منه، ولو كاش هتلاقي العميل في «عليهم فلوس» في الشريط اللي تحت. لما تاخدهم كاش أو على المحفظة أكّد من هناك، ونسبة وديها بتتحسب بعد التأكيد بس.', ['افتح فلوسي', 'acct']],
    ['حاجة مش موجودة', 'موجوده ناقص مش لاقي بديل', () => 'دوس «ملحوظة للعميل» تحت الصنف واختار الجملة أو اكتبها. رد العميل هيظهرلك على نفس الصنف. لو ماردّش 5 دقايق رقمه هيظهرلك، وتقدر تلغي من غير ما يتحسب عليك.', ['افتح مشواري', 'trip']],
    ['العميل مبيردش', 'مبيردش مردش عميل تحت البيت', () => 'لما توصل دوس «أنا تحت البيت». لو اشتريت الطلب، رقمه يظهرلك على طول فكلّمه. ولو مردّش 10 دقايق، اقفل المشوار من نفس المكان واختار الحاجات رجعت للمحل ولا لسه معاك، واللي ليك هيتسجّل عليه. في باقي المشاوير رقمه يظهر بعد 10 دقايق.', ['افتح مشواري', 'trip']],
    ['المستلم مش موجود', 'مستلم رفض ارجع', () => 'كلّمه من زرار «اتصل بالمستلم». لو مفيش فايدة افتح «المستلم مش موجود أو رفض؟» ورجّع الحاجة للعميل، وأجرتك زي ما هي.', ['افتح مشواري', 'trip']],
    ['ماستلمتش الفلوس', 'فلوس مدفعش استلمتش دفع', () => 'ماتدوسش «سلّمت واستلمت الفلوس». افتح «ماستلمتش الفلوس» واكتب حصل إيه، والإدارة هتراجع.', ['افتح مشواري', 'trip']],
    ['نسبة وديها بتتحسب إزاي؟', 'نسبه عمولة عليك وديها احول حساب', () => `نسبة العميل ونسبتك بيتجمعوا في «عليك لوديها» بعد كل مشوار يخلص. لما يوصلوا ${money(S.settings?.min_settle || 50)} أو ييجي ميعاد التحصيل، حوّلهم من «فلوسي» واكتب رقم العملية.`, ['افتح فلوسي', 'acct']],
    ['المقدم موصلنيش', 'مقدم تحويل موصلش', () => 'راجع رسالة التحويل نفسها. لو الفلوس موصلتش دوس «لأ، موصلنيش»، وماتشتريش حاجة غير لما توصلك.', ['افتح مشواري', 'trip']],
    ['عاوز ألغي المشوار', 'الغي الغاء كنسل عطل عطلت عطلان', () => `قبل ما تستلم الحاجة تقدر تلغي من تحت في صفحة المشوار، بس كل ${+S.settings?.cancel_max || 3} إلغاءات في الشهر بإنذار. لو العميل دفع مقدم لازم ترجّعه. بعد الاستلام ابعت شكوى للإدارة من صفحة المشوار.`, ['افتح مشواري', 'trip']]
  ]
};
const HELP_ALL = [
  ['الإشعارات مش شغالة', 'اشعارات اشعار صوت تنبيه', () => 'افتحها من إعدادات الموبايل ← التطبيقات ← وديها أو Chrome ← الإشعارات. على الآيفون لازم تنزّل وديها على الشاشة الرئيسية الأول.'],
  ['النت قطع، المشوار راح؟', 'نت انترنت قطع فصل شبكه', () => 'لأ، المشوار محفوظ. أول ما النت يرجع هتلاقيه زي ما هو.']
];
const helpWho = () => !S.me ? 'guest' : S.me.role === 'driver' ? 'driver' : 'client';
const helpList = () => [...HELP[helpWho()], ...(S.me ? HELP_ALL : [])];
// توحيد الحروف علشان «إلغاء» و«الغاء» يبقوا واحد
const norm = t => String(t).toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\u0600-\u06FFa-z0-9 ]/g, ' ').trim();
const HSTOP = new Set(['ازاي', 'عاوز', 'عايز', 'اعمل', 'ايه', 'انا', 'علي', 'مش', 'هو', 'في', 'من', 'لو', 'ليه', 'كام']);
function helpFind(q) {
  const w = norm(q).split(/\s+/).filter(x => x.length > 1 && !HSTOP.has(x));
  return helpList().map((h, i) => { const k = [...new Set(norm(h[0] + ' ' + h[1]).split(/\s+/))].filter(x => x.length > 1 && !HSTOP.has(x));
    return [w.reduce((n, x) => n + (k.includes(x) ? 2 : x.length > 3 && k.some(y => y.length > 3 && (y.includes(x) || x.includes(y))) ? 1 : 0), 0), i]; })
    .filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);
}
const helpBox = document.createElement('div'); helpBox.id = 'help';
helpBox.innerHTML = `<button id="help-b" type="button" aria-expanded="false" aria-controls="help-p"><span aria-hidden="true">؟</span>مساعدة</button>
<section id="help-p" role="dialog" aria-label="مساعد وديها" hidden><header><b>مساعد وديها</b><button type="button" data-h="x" aria-label="اقفل المساعد">✕</button></header><div id="help-m" aria-live="polite"></div>
<form id="help-f"><input id="help-q" maxlength="120" autocomplete="off" placeholder="اكتب سؤالك" aria-label="اكتب سؤالك"><button class="btn sm">اسأل</button></form></section>`;
document.body.appendChild(helpBox);
{
  const btn = $('#help-b'), pan = $('#help-p'), box = $('#help-m');
  const say = (h, me) => { const d = document.createElement('div'); d.className = me ? 'hm me' : 'hm'; d.innerHTML = h; box.appendChild(d); box.scrollTop = me ? box.scrollHeight : Math.max(0, d.offsetTop - box.offsetTop - 60); };
  const qs = l => `<div class="hq">${l.map(i => `<button type="button" data-h="q" data-i="${i}">${esc(helpList()[i][0])}</button>`).join('')}</div>`;
  const wa = () => S.me?.name ? '<button type="button" class="btn sm alt" data-h="fb">📝 ابعت شكوى للإدارة</button>' : '';
  const hello = () => { box.innerHTML = ''; say(`<p>${S.me ? `أهلاً يا ${esc((S.me.name || '').split(' ')[0])}. ` : 'أهلاً بيك. '}دوس على سؤالك، أو اكتبه تحت</p>${qs(helpList().map((_, i) => i))}`); };
  const answer = i => { const h = helpList()[i]; if (!h) return; say(esc(h[0]), true);
    const g = h[3], live = (S.trips || []).length > 0, show = g && S.me && (g[1] !== 'trip' || live);
    say(`<p>${esc(h[2]())}</p><div class="hb">${show ? `<button type="button" class="btn sm" data-h="go" data-go2="${g[1]}">${esc(g[0])}</button>` : ''}<button type="button" class="btn sm alt" data-h="all">سؤال تاني</button>${wa()}</div>`); };
  const close = () => { pan.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  const open = () => { pan.hidden = false; hello(); box.scrollTop = 0; btn.setAttribute('aria-expanded', 'true'); $('#help-p [data-h=x]').focus({preventScroll: true}); };
  btn.addEventListener('click', () => pan.hidden ? open() : close());
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pan.hidden) { close(); btn.focus(); } });
  pan.addEventListener('click', e => {
    const b = e.target.closest('[data-h]'); if (!b) return; e.stopPropagation(); const k = b.dataset.h;
    if (k === 'x') { close(); btn.focus(); }
    if (k === 'all') { hello(); box.scrollTop = 0; }
    if (k === 'q') answer(+b.dataset.i);
    if (k === 'fb') { close(); S.myPage = S.editMe = false; S.fbPage = true; S.fbReq = null; S.f.fbk = 'complaint'; render(); scrollTo(0, 0); loadFb().then(render).catch(console.error); }
    if (k === 'go') {
      const g = b.dataset.go2; close(); S.myPage = S.fbPage = S.editMe = false; S.dTab = 'jobs';
      const busy = (S.trips || []).find(r => !r.dispute && !isLater(r)) || (S.trips || [])[0];
      if (g === 'home' && S.me?.role === 'driver') { goTab('jobs').then(render); return; }
      if (g === 'trip') { if (S.me?.role === 'driver') S.dTab = 'trip'; S.sel = S.me?.role === 'driver' ? null : busy?.id || null; S.cView = 'home'; S.cur = pickCur(S.trips || []); refresh(); }
      else if (g === 'acct') { goTab('money').catch(x => { console.error(x); render(); }).then(render); return; }
      else if (g === 'home') { S.cView = 'home'; S.sel = 'home'; S.cur = null; }
      else { S.sel = 'home'; S.cur = null; S.cView = g; delete S.f.w; delete S.f.wret; }
      render(); scrollTo(0, 0);
    }
  });
  $('#help-f').addEventListener('submit', e => {
    e.preventDefault(); e.stopPropagation(); const i = $('#help-q'), q = i.value.trim(); if (q.length < 2) return; i.value = '';
    say(esc(q), true); const l = helpFind(q);
    say(l.length ? `<p>تقصد إيه من دول؟</p>${qs(l)}<div class="hb"><button type="button" class="btn sm alt" data-h="all">كل الأسئلة</button>${wa()}</div>` : `<p>مش لاقي رد على ده. شوف الأسئلة الجاهزة${S.me?.name ? '، أو ابعت شكوى للإدارة وهيكلّموك' : ''}</p><div class="hb"><button type="button" class="btn sm" data-h="all">كل الأسئلة</button>${wa()}</div>`);
  });
}
// الأدمن مش محتاجه، وبيستخبى وانت بتكتب علشان مايغطيش الزراير
const helpShow = () => { const a = document.activeElement, typing = a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.id !== 'help-q'; helpBox.hidden = S.me?.role === 'admin' || !!document.getElementById('splash') || (typing && $('#help-p').hidden); dbar.classList.toggle('off', !!typing); };
['focusin', 'focusout'].forEach(n => addEventListener(n, () => setTimeout(helpShow, 60)));
new MutationObserver(helpShow).observe(document.body, {childList: true}); new MutationObserver(helpShow).observe(app, {childList: true}); helpShow();

start();
})();

/* أيقونة «و» الصغيرة: بتمشي جنب الصفحة مع السكرول، وكل ما تقف قدام سيكشن تشاور عليه زي السهم، مرة من اليمين ومرة من الشمال */
(() => {
  const g = document.createElement('img');
  g.src = 'mark-head.png'; g.alt = ''; g.className = 'guide'; g.setAttribute('aria-hidden', 'true');
  document.body.appendChild(g);
  let raf = 0, last = '';
  const place = () => {
    raf = 0;
    const app = document.getElementById('app');
    const secs = app ? [...app.children].filter(e => !e.classList.contains('hero-wrap') && e.offsetHeight >= 80) : [];
    if (document.getElementById('splash') || !secs.length) { g.classList.remove('on'); return; }
    const vh = innerHeight, mid = vh * 0.4;
    g.classList.toggle('sm', app.classList.contains('land'));
    let best = 0, bd = Infinity;
    secs.forEach((e, i) => { const r = e.getBoundingClientRect(); const d = r.top <= mid && r.bottom >= mid ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid)); if (d < bd) { bd = d; best = i; } });
    const r = secs[best].getBoundingClientRect(), right = best % 2 === 0, s = g.offsetWidth || 30;
    // بتقف عند أول السيكشن (وتفضل جوه الشاشة)، ونصها برة الكارت ونصها عليه
    const hb = document.querySelector('.top')?.getBoundingClientRect().bottom || 0, top0 = Math.max(12, hb + 8);
    // بتقف قدام نص السيكشن، ولو السيكشن أطول من الشاشة بتقف في نص الجزء الظاهر منه
    const vTop = Math.max(r.top, top0), vBot = Math.min(r.bottom, vh - 70);
    let y = Math.max(top0, Math.min(vh - s - 70, (vTop + vBot) / 2 - s / 2));
    // صفحة الزوار بعرض الشاشة كله، فالأيقونة بتقف جنب الكلام نفسه مش عند حافة السيكشن
    const land = app.classList.contains('land'), edge = land ? 1 : 6, vw = document.documentElement.clientWidth;
    const li = land && secs[best].querySelector('.l-in')?.getBoundingClientRect();
    const x = li ? (right ? li.right - 20 : li.left + 20 - s) : right ? r.right - s * 0.55 : r.left - s * 0.45;
    // بتدوّر على أقرب حتة فاضية لنص السيكشن، ولو مفيش أو حد بيكتب بتختفي
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) { g.classList.remove('on'); return; }
    if (vw < 760 && !land) {
      const gx = Math.max(edge, Math.min(vw - s - edge, x)), busy = [], rg = document.createRange(), tw = document.createTreeWalker(secs[best], NodeFilter.SHOW_TEXT);
      const near = q => q.width && q.right > gx - 2 && q.left < gx + s + 2 && q.bottom > top0 && q.top < vh;
      while (tw.nextNode()) { if (!tw.currentNode.data.trim()) continue; rg.selectNodeContents(tw.currentNode); for (const q of rg.getClientRects()) if (near(q)) busy.push(q); }
      secs[best].querySelectorAll('button,.btn,input,textarea,select,img,svg,.av,i').forEach(e => { const q = e.getBoundingClientRect(); if (near(q)) busy.push(q); });
      const free = v => v >= top0 && v <= vh - s - 70 && !busy.some(q => q.bottom > v - 2 && q.top < v + s + 2);
      let ok = null; for (let o = 0; o < vh / 2 && ok === null; o += 8) for (const v of [y + o, y - o]) if (ok === null && v >= vTop - s / 2 && v <= vBot - s / 2 && free(v)) ok = v;
      if (ok === null) { g.classList.remove('on'); return; }
      y = ok;
    }
    const key = best + (right ? 'r' : 'l');
    if (key !== last) { g.classList.remove('hop'); void g.offsetWidth; g.classList.add('hop'); last = key; }
    g.style.setProperty('--x', Math.round(Math.max(edge, Math.min(vw - s - edge, x))) + 'px');
    g.style.setProperty('--y', Math.round(y) + 'px');
    // لون الأيقونة حسب اللي تحتها: فوق الغامق فاتحة، وفوق الفاتح غامقة (ومن غير ما تتقلب)
    const cx = Math.max(edge, Math.min(vw - s - edge, x)) + s / 2, cy = y + s / 2;
    // بنبص على 5 نقط تحت الأيقونة (النص والأطراف) وناخد متوسط إضاءة الخلفية، شاملة الألوان المتدرجة والشفافة
    const rgb = t => (t.match(/[\d.]+/g) || []).map(Number);
    const bgAt = (px, py) => {
      const st = [];
      for (let e = document.elementFromPoint(px, py); e && e.nodeType === 1; e = e.parentElement) {
        const cs = getComputedStyle(e), gi = cs.backgroundImage.match(/rgba?\([^)]+\)/), bc = rgb(cs.backgroundColor);
        if (bc.length >= 3 && (bc[3] ?? 1) > 0) st.push(bc); else if (gi && !/url\(/.test(cs.backgroundImage)) st.push(rgb(gi[0]));
        if (st.length && (st[st.length - 1][3] ?? 1) > 0.9) break;
      }
      let c = rgb(getComputedStyle(document.body).backgroundColor);
      for (let i = st.length - 1; i >= 0; i--) { const k = st[i], al = k[3] ?? 1; c = [0, 1, 2].map(j => k[j] * al + c[j] * (1 - al)); }
      return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
    };
    const q = s * 0.35, pts = [[cx, cy], [cx - q, cy - q], [cx + q, cy - q], [cx - q, cy + q], [cx + q, cy + q]];
    const lum = pts.reduce((t, p) => t + bgAt(Math.max(0, Math.min(innerWidth - 1, p[0])), Math.max(0, Math.min(innerHeight - 1, p[1]))), 0) / pts.length;    const want = lum < 0.5 ? 'mark-head.png' : 'mark-head-dark.png';
    if (!g.src.endsWith(want)) g.src = want;
    g.classList.add('on');
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(place); };
  addEventListener('scroll', go, {passive: true});
  addEventListener('resize', go); addEventListener('focusin', go); addEventListener('focusout', () => setTimeout(go, 50));
  new MutationObserver(go).observe(document.body, {childList: true, subtree: true});
  new MutationObserver(() => setTimeout(go, 50)).observe(document.documentElement, {attributes: true, attributeFilter: ['style']}); // لما الوضع الليلي يتغير
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', go);
  go();
})();