import './styles.css';
import { firebaseConfig } from './firebase.js';
import { initializeApp } from 'firebase/app';
import {
  getFirestore, collection, getDocs, doc, getDoc, addDoc, updateDoc, setDoc,
  query, where, serverTimestamp, deleteDoc, getCountFromServer, onSnapshot
} from 'firebase/firestore';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, updateProfile
} from 'firebase/auth';

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

export const COLLECTIONS = ['settings', 'doors', 'categories', 'subCategories', 'stores', 'branches', 'paymentWallets', 'products',
  'banners', 'offers', 'navItems', 'homeSections', 'faqs', 'features', 'steps', 'values', 'pages'];

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
export const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export function parseRoute() {
  const p = location.pathname.replace(/\/+$/, '') || '/';
  return { path: p, seg: p.split('/').filter(Boolean), q: new URLSearchParams(location.search).get('q') || '' };
}

export const state = {
  data: {}, cart: load('sy_cart', []), fav: load('sy_fav', []),
  user: null, isAdmin: false, orders: [], notifs: [], apps: [], follows: [], storeTab: 'all', submitting: false,
  address: null, city: load('sy_city', '') || '', zone: load('sy_zone', ''),
  route: parseRoute(), ready: false, drawer: false, doorId: load('sy_door', ''), tab: 'products',
  wallet: 0, wreqs: [], wtab: 'purchases', receipt: '',
  geo: load('sy_geo', null), geoStatus: load('sy_geo_status', 'idle'), geoOpen: false
};

export function navigate(p) {
  history.pushState({}, '', p);
  state.route = parseRoute();
  window.scrollTo({ top: 0 });
  rerender();
}
export function rerender() { window.dispatchEvent(new Event('app:render')); }

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const all = (c) => state.data[c] || [];
export const list = (c) => [...all(c)].filter((x) => x.active !== false).sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
export const find = (c, id) => all(c).find((x) => (x.id || x._id) === id) || null;
export const settings = () => all('settings')[0] || {};
export const currency = () => settings().currency || 'ر.ي';
export const money = (n) => (n === null || n === undefined || n === '')
  ? 'يُحدد لاحقاً'
  : `${Number(n).toLocaleString('en-US')} ${currency()}`;
export function discount(p) {
  const o = Number(p.oldPrice) || 0, c = Number(p.price) || 0;
  if (!o || !c || o <= c) return 0;
  return Math.round((1 - c / o) * 100);
}

let toastTimer;
export function toast(msg) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ---------- cart & favourites ---------- */
export const cartCount = () => state.cart.reduce((n, i) => n + i.qty, 0);
export const cartTotal = () => state.cart.reduce((s, i) => {
  const p = find('products', i.id); return s + (p ? (Number(p.price) || 0) * i.qty : 0);
}, 0);
export function addToCart(id, qty = 1) {
  if (!find('products', id)) return;
  const line = state.cart.find((i) => i.id === id);
  if (line) line.qty += qty; else state.cart.push({ id, qty });
  save('sy_cart', state.cart); toast('أُضيف إلى السلة'); rerender();
}
export function setQty(id, qty) {
  const line = state.cart.find((i) => i.id === id); if (!line) return;
  line.qty = Math.max(0, qty);
  if (!line.qty) state.cart = state.cart.filter((i) => i.id !== id);
  save('sy_cart', state.cart); rerender();
}
export async function toggleFav(id) {
  const was = state.fav.includes(id);
  state.fav = was ? state.fav.filter((x) => x !== id) : [...state.fav, id];
  save('sy_fav', state.fav);
  toast(was ? 'أُزيل من المفضلة' : 'أُضيف إلى المفضلة ♥');
  // مزامنة المفضلة مع حساب المستخدم في Firestore
  if (state.user) {
    try { await setDoc(doc(db, 'users', state.user.uid), { favorites: state.fav, updatedAt: serverTimestamp() }, { merge: true }); }
    catch (e) { console.warn('fav sync', e.message); }
  }
  rerender();
}

/* ---------- data ---------- */
export async function loadData() {
  const d = {};
  await Promise.all(COLLECTIONS.map(async (c) => {
    try {
      const s = await getDocs(collection(db, c));
      d[c] = s.docs.map((x) => ({ ...x.data(), _id: x.id }));
    } catch (e) { console.warn('load', c, e.message); d[c] = []; }
  }));
  state.data = d;
  try { if (Object.keys(d).some((k) => d[k] && d[k].length)) localStorage.setItem('sy_snapshot', JSON.stringify(d)); } catch {}
}
/* ---------- تحديث حيّ من Firestore: أي تعديل من لوحة الإدارة ينعكس فوراً بلا إعادة تحميل ---------- */
let _subs = [];
let _snapTimer = null, _snapPending = false;
function _scheduleRender() {
  clearTimeout(_snapTimer);
  _snapTimer = setTimeout(() => {
    const a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { _snapPending = true; return; }
    rerender();
  }, 220);
}
if (typeof document !== 'undefined') {
  document.addEventListener('focusout', () => { if (_snapPending) { _snapPending = false; _scheduleRender(); } });
}
export function subscribeData() {
  if (_subs.length) return;
  COLLECTIONS.forEach((c) => {
    try {
      const un = onSnapshot(collection(db, c), (snap) => {
        const first = !state.data[c] || !state.data[c].length;
        state.data = { ...state.data, [c]: snap.docs.map((x) => ({ ...x.data(), _id: x.id })) };
        if (first) return;                       // أول تحميل لا يحتاج إعادة رسم
        try { localStorage.setItem('sy_snapshot', JSON.stringify(state.data)); } catch {}
        _scheduleRender();
      }, (e) => console.warn('live', c, e.message));
      _subs.push(un);
    } catch (e) { console.warn('subscribe', c, e.message); }
  });
}
export async function loadStatic() {
  try {
    const r = await fetch('/data/catalog.json', { cache: 'force-cache' });
    if (!r.ok) return false;
    const j = await r.json();
    if (j && Object.keys(j).length) { state.data = j; return true; }
  } catch {}
  return false;
}
export function hydrate() {
  try { const s = JSON.parse(localStorage.getItem('sy_snapshot') || 'null');
    if (s && Object.keys(s).length) { state.data = s; return true; } } catch {}
  return false;
}
export async function loadOrders() {
  if (!state.user) { state.orders = []; return; }
  try {
    const s = await getDocs(query(collection(db, 'orders'), where('userId', '==', state.user.uid)));
    state.orders = s.docs.map((x) => ({ ...x.data(), _id: x.id }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch { state.orders = []; }
}
export async function checkAdmin(u) {
  if (!u) { state.isAdmin = false; return; }
  try { const s = await getDoc(doc(db, 'admins', u.uid)); state.isAdmin = s.exists(); }
  catch { state.isAdmin = false; }
}
export async function loadProfile() {
  if (!state.user) { state.address = null; return; }
  try {
    const s = await getDoc(doc(db, 'users', state.user.uid));
    if (s.exists()) {
      const d = s.data();
      state.address = d.address ? d : null;
      if (Array.isArray(d.favorites) && d.favorites.length) {
        state.fav = [...new Set([...state.fav, ...d.favorites])];
        save('sy_fav', state.fav);
      }
      if (d.city) state.city = d.city;
    }
  } catch (e) { console.warn('profile', e.message); }
}

/* ---------- notifications ---------- */
export async function loadNotifs() {
  if (!state.user) { state.notifs = []; return; }
  try {
    const s = await getDocs(query(collection(db, 'notifications'), where('userId', 'in', [state.user.uid, 'all'])));
    state.notifs = s.docs.map((x) => ({ ...x.data(), _id: x.id }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (e) { console.warn('notifs', e.message); state.notifs = []; }
}
export const unreadCount = () => (state.notifs || []).filter((n) => !n.read).length;
export async function addNotif(data) {
  try { await addDoc(collection(db, 'notifications'), { ...data, read: false, createdAt: serverTimestamp() }); }
  catch (e) { console.warn('notif add', e.message); }
}
export async function markRead(id) {
  const n = state.notifs.find((x) => x._id === id);
  if (n) n.read = true;
  if (n && n.userId !== 'all') {
    try { await updateDoc(doc(db, 'notifications', id), { read: true }); } catch {}
  }
  rerender();
}
export async function markAllRead() {
  const mine = (state.notifs || []).filter((n) => !n.read);
  mine.forEach((n) => { n.read = true; });
  await Promise.all(mine.filter((n) => n.userId !== 'all').map((n) =>
    updateDoc(doc(db, 'notifications', n._id), { read: true }).catch(() => {})));
  rerender();
}

/* ---------- orders ---------- */
export async function submitOrder(form) {
  const fd = new FormData(form);
  const items = state.cart.map((l) => {
    const p = find('products', l.id) || {};
    return { id: l.id, name: p.name || '', price: Number(p.price) || 0, qty: l.qty, unit: p.unit || '' };
  });
  const total = cartTotal();
  const pay = String(fd.get('payment') || '');
  const useBal = pay === 'محفظة إلكترونية' && String(fd.get('walletPay') || '') === 'balance';
  const wId = String(fd.get('walletId') || '');
  const w = wId ? find('paymentWallets', wId) : null;
  if (useBal && Number(state.wallet || 0) < total) throw Object.assign(new Error('رصيد المحفظة غير كافٍ'), { code: 'wallet/insufficient' });
  if (pay === 'محفظة إلكترونية' && !useBal && !w) throw Object.assign(new Error('اختر محفظة أولاً'), { code: 'wallet/choose' });
  const payload = {
    userId: state.user.uid, userName: state.user.displayName || '', userEmail: state.user.email || '',
    name: fd.get('name') || '', phone: fd.get('phone') || '', city: fd.get('city') || '',
    address: fd.get('address') || '', note: fd.get('note') || '', payment: pay,
    items, total, currency: currency(), status: 'pending', createdAt: serverTimestamp()
  };
  if (useBal) Object.assign(payload, { paidByWallet: true, walletPay: 'balance', paymentStatus: 'paid', walletName: 'رصيد المحفظة' });
  if (w && !useBal) Object.assign(payload, {
    walletId: w.id, walletName: w.name, walletAccount: w.account || '', walletMethod: w.method || 'purchases',
    purchaseCode: String(fd.get('purchaseCode') || ''), walletPhone: String(fd.get('walletPhone') || ''),
    txref: String(fd.get('txref') || ''), receipt: state.receipt || '', paymentStatus: 'awaiting_review'
  });
  const ref = await addDoc(collection(db, 'orders'), payload);
  if (useBal) {
    const left = Number(state.wallet || 0) - total;
    await setDoc(doc(db, 'users', state.user.uid), { walletBalance: left, updatedAt: serverTimestamp() }, { merge: true });
    state.wallet = left;
  }
  state.cart = []; state.receipt = ''; save('sy_cart', state.cart);
  await loadOrders();
  return ref.id;
}
export async function cancelOrder(id) {
  await updateDoc(doc(db, 'orders', id), { status: 'cancelled' });
  await loadOrders();
}
export async function saveAddress(uid, data) {
  await setDoc(doc(db, 'users', uid), { ...data, address: data, updatedAt: serverTimestamp() }, { merge: true });
  state.address = data;
}

/* ---------- applications: فتح متجر / مندوب توصيل ---------- */
export async function submitApplication(type, form) {
  // منع تكرار الطلب: إن كان للمستخدم طلب قائم (قيد المراجعة/مقبول) لا ننشئ غيره
  const kind = type === 'courier' ? 'courier' : 'store';
  const s0 = await getDocs(query(collection(db, 'applications'), where('userId', '==', state.user.uid)));
  const existing = s0.docs.map((x) => ({ ...x.data(), _id: x.id }))
    .find((a) => (a.type === 'courier' ? 'courier' : 'store') === kind && a.status !== 'rejected');
  if (existing) { state.apps = s0.docs.map((x) => ({ ...x.data(), _id: x.id })); return existing._id; }
  const fd = new FormData(form);
  const data = Object.fromEntries(fd.entries());
  delete data.type;
  const ref = await addDoc(collection(db, 'applications'), {
    ...data, type: kind, status: 'pending',
    userId: state.user.uid, userEmail: state.user.email || '', userName: state.user.displayName || '',
    createdAt: serverTimestamp()
  });
  const isStore = kind === 'store';
  await addNotif({
    userId: state.user.uid, type: 'application',
    title: isStore ? 'تم استلام طلب فتح المتجر' : 'تم استلام طلب الانضمام كمندوب',
    body: 'فريقنا سيراجع الطلب ويتواصل معك على رقم التواصل قريباً.',
    link: isStore ? '/join/store' : '/join/courier'
  });
  await addNotif({
    userId: 'admin', type: 'application',
    title: isStore ? 'طلب فتح متجر جديد' : 'طلب انضمام مندوب جديد',
    body: `${data.name || ''} — ${data.storeName || data.phone || ''}`,
    link: 'applications'
  });
  return ref.id;
}

/* ---------- متابعة المتاجر ---------- */
export async function toggleFollow(storeId) {
  if (!state.user) { toast('سجّل الدخول لمتابعة المتجر'); return; }
  const id = `${state.user.uid}_${storeId}`;
  const on = state.follows.includes(storeId);
  try {
    if (on) {
      await deleteDoc(doc(db, 'follows', id));
      state.follows = state.follows.filter((x) => x !== storeId);
      toast('تم إلغاء متابعة المتجر');
    } else {
      await setDoc(doc(db, 'follows', id), { userId: state.user.uid, storeId, createdAt: serverTimestamp() });
      state.follows = [...state.follows, storeId];
      toast('تتابع المتجر الآن ✓');
    }
  } catch (e) { toast('تعذّر: ' + (e.code || e.message)); }
  rerender();
}
export async function loadFollows() {
  if (!state.user) { state.follows = []; return; }
  try {
    const s = await getDocs(query(collection(db, 'follows'), where('userId', '==', state.user.uid)));
    state.follows = s.docs.map((x) => x.data().storeId);
  } catch { state.follows = []; }
}
export async function storeFollowers(storeId) {
  try {
    const c = await getCountFromServer(query(collection(db, 'follows'), where('storeId', '==', storeId)));
    return c.data().count;
  } catch { return 0; }
}

export async function loadApplications() {
  if (!state.user) { state.apps = []; return; }
  try {
    const s = await getDocs(query(collection(db, 'applications'), where('userId', '==', state.user.uid)));
    state.apps = s.docs.map((x) => ({ ...x.data(), _id: x.id }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch { state.apps = []; }
}

export async function saveProduct(storeId, id, data) {
  const payload = { ...data, storeId, updatedAt: serverTimestamp() };
  if (id) { await updateDoc(doc(db, 'products', id), payload); return id; }
  payload.createdAt = serverTimestamp();
  const ref = await addDoc(collection(db, 'products'), payload);
  try { await setDoc(ref, { id: ref.id }, { merge: true }); } catch {}
  return ref.id;
}
export async function deleteProduct(id) { await deleteDoc(doc(db, 'products', id)); }
export async function saveStore(id, data) { await updateDoc(doc(db, 'stores', id), { ...data, updatedAt: serverTimestamp() }); }

export { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile };

/* ================= المحفظة الإلكترونية ================= */
export const walletBalance = () => Number(state.wallet || 0);
export async function loadWallet() {
  if (!state.user) { state.wallet = 0; state.wreqs = []; return; }
  try {
    const u = await getDoc(doc(db, 'users', state.user.uid));
    if (u.exists()) {
      const d = u.data();
      state.wallet = Number(d.walletBalance || 0);
      if (d.address && !state.address) state.address = d.address;
    }
  } catch (e) { console.warn('wallet', e.message); }
  try {
    const sd = await getDocs(query(collection(db, 'walletRequests'), where('userId', '==', state.user.uid)));
    state.wreqs = sd.docs.map((x) => ({ ...x.data(), _id: x.id }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (e) { state.wreqs = []; }
}
export async function submitWalletRequest(form) {
  const fd = new FormData(form);
  const amount = Number(fd.get('amount'));
  if (!amount || amount <= 0) throw Object.assign(new Error('مبلغ غير صالح'), { code: 'wallet/amount' });
  const wId = String(fd.get('walletId') || '');
  const w = wId ? find('paymentWallets', wId) : null;
  if (!w) throw Object.assign(new Error('اختر المحفظة'), { code: 'wallet/choose' });
  const data = {
    userId: state.user.uid, userName: state.user.displayName || '', userEmail: state.user.email || '',
    amount, walletId: w.id, walletName: w.name, account: w.account || '', method: w.method || 'purchases',
    purchaseCode: String(fd.get('purchaseCode') || ''), walletPhone: String(fd.get('walletPhone') || ''),
    txref: String(fd.get('txref') || ''), receipt: state.receipt || '', note: String(fd.get('note') || ''),
    status: 'pending', createdAt: serverTimestamp()
  };
  await addDoc(collection(db, 'walletRequests'), data);
  try {
    await addDoc(collection(db, 'notifications'), {
      userId: 'admin', title: 'طلب تغذية محفظة',
      body: `${state.user.displayName || state.user.email} طلب شحن ${amount} ${currency()} عبر ${w.name}`,
      link: 'walletRequests', type: 'wallet', read: false, createdAt: serverTimestamp()
    });
  } catch {}
  await loadWallet();
}
