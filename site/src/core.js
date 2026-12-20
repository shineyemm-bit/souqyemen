import './styles.css';
import { firebaseConfig } from './firebase.js';
import { initializeApp } from 'firebase/app';
import {
  getFirestore, collection, getDocs, doc, getDoc, addDoc, updateDoc, setDoc,
  query, where, serverTimestamp
} from 'firebase/firestore';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, updateProfile
} from 'firebase/auth';

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

export const COLLECTIONS = ['settings', 'doors', 'categories', 'subCategories', 'stores', 'products',
  'banners', 'offers', 'navItems', 'homeSections', 'faqs', 'features', 'steps', 'values', 'pages'];

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
export const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export function parseRoute() {
  const p = location.pathname.replace(/\/+$/, '') || '/';
  return { path: p, seg: p.split('/').filter(Boolean), q: new URLSearchParams(location.search).get('q') || '' };
}

export const state = {
  data: {}, cart: load('sy_cart', []), fav: load('sy_fav', []),
  user: null, isAdmin: false, orders: [], route: parseRoute(), ready: false,
  drawer: false, doorId: load('sy_door', ''), tab: 'products'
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
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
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
export function toggleFav(id) {
  state.fav = state.fav.includes(id) ? state.fav.filter((x) => x !== id) : [...state.fav, id];
  save('sy_fav', state.fav); rerender();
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
export async function submitOrder(form) {
  const fd = new FormData(form);
  const items = state.cart.map((l) => {
    const p = find('products', l.id) || {};
    return { id: l.id, name: p.name || '', price: Number(p.price) || 0, qty: l.qty, unit: p.unit || '' };
  });
  const ref = await addDoc(collection(db, 'orders'), {
    userId: state.user.uid, userName: state.user.displayName || '', userEmail: state.user.email || '',
    name: fd.get('name') || '', phone: fd.get('phone') || '', city: fd.get('city') || '',
    address: fd.get('address') || '', note: fd.get('note') || '', payment: fd.get('payment') || '',
    items, total: cartTotal(), currency: currency(), status: 'pending', createdAt: serverTimestamp()
  });
  state.cart = []; save('sy_cart', state.cart);
  await loadOrders();
  return ref.id;
}
export async function cancelOrder(id) {
  await updateDoc(doc(db, 'orders', id), { status: 'cancelled' });
  await loadOrders();
}
export async function saveAddress(uid, data) {
  await setDoc(doc(db, 'users', uid), { ...data, updatedAt: serverTimestamp() }, { merge: true });
}
export { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile };
