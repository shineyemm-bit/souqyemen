import './styles.css';
import { firebaseConfig } from './firebase.js';
import { icon } from './icons.js';
import { initializeApp } from 'firebase/app';
import {
  getFirestore, collection, getDocs, doc, getDoc, addDoc, query, where, serverTimestamp
} from 'firebase/firestore';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, updateProfile
} from 'firebase/auth';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

const PUBLIC = ['settings', 'doors', 'categories', 'stores', 'products', 'banners', 'offers',
  'navItems', 'homeSections', 'faqs', 'features', 'steps', 'values', 'pages'];

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

const state = {
  data: {}, cart: load('sy_cart', []), fav: load('sy_fav', []),
  user: null, admins: null, route: parseRoute(), ready: false, loading: false, order: null
};

function parseRoute() {
  const path = location.pathname.replace(/\/+$/, '') || '/';
  return { path, seg: path.split('/').filter(Boolean), q: new URLSearchParams(location.search).get('q') || '' };
}
function navigate(path, replace = false) {
  history[replace ? 'replaceState' : 'pushState']({}, '', path);
  state.route = parseRoute();
  window.scrollTo({ top: 0 });
  render();
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byOrder = (a) => [...a].sort((x, y) => (x.order ?? 999) - (y.order ?? 999));
const list = (c) => (state.data[c] || []).filter((x) => x.active !== false);
const find = (c, id) => (state.data[c] || []).find((x) => (x.id || x._id) === id) || null;
const settings = () => (state.data.settings || [])[0] || {};
const cur = () => settings().currency || 'ر.ي';
const money = (n) => (n === null || n === undefined || n === '' ? 'يُحدد لاحقاً' : `${Number(n).toLocaleString('ar-EG')} ${cur()}`);

let toastTimer;
function toast(msg) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

/* ---------------- data ---------------- */
async function loadData() {
  const d = {};
  await Promise.all(PUBLIC.map(async (c) => {
    try { const s = await getDocs(collection(db, c)); d[c] = s.docs.map((x) => ({ ...x.data(), _id: x.id })); }
    catch (e) { console.warn('load fail', c, e.message); d[c] = []; }
  }));
  state.data = d;
}

/* ---------------- cart & favorites ---------------- */
function cartCount() { return state.cart.reduce((n, i) => n + i.qty, 0); }
function addToCart(id, qty = 1) {
  const p = find('products', id); if (!p) return;
  const line = state.cart.find((i) => i.id === id);
  if (line) line.qty += qty; else state.cart.push({ id, qty });
  save('sy_cart', state.cart); toast('تمت إضافة المنتج للسلة'); render();
}
function setQty(id, qty) {
  const line = state.cart.find((i) => i.id === id); if (!line) return;
  line.qty = Math.max(0, qty);
  if (line.qty === 0) state.cart = state.cart.filter((i) => i.id !== id);
  save('sy_cart', state.cart); render();
}
function toggleFav(id) {
  state.fav = state.fav.includes(id) ? state.fav.filter((x) => x !== id) : [...state.fav, id];
  save('sy_fav', state.fav); render();
}
function cartTotal() {
  return state.cart.reduce((sum, i) => { const p = find('products', i.id); return sum + (p ? (Number(p.price) || 0) * i.qty : 0); }, 0);
}

/* ---------------- shared UI ---------------- */
function logoSVG() {
  return `<span class="logo"><span class="logo-mark">${icon('store', 22)}</span><span class="logo-txt">${esc(settings().siteName || 'سوقنا اليمني')}<small>${esc(settings().enName || 'SOUQ YEMEN')}</small></span></span>`;
}
function header() {
  const s = settings();
  return `<header class="topbar">
    <button class="hbtn" data-action="drawer" aria-label="القائمة">${icon('grid', 22)}</button>
    <a class="brand" href="/" data-link>${logoSVG()}</a>
    <a class="hbtn cartbtn" href="/cart" data-link aria-label="السلة">${icon('cart', 22)}${cartCount() ? `<i class="badge">${cartCount()}</i>` : ''}</a>
  </header>
  <form class="searchbar" data-form="search" role="search">
    ${icon('search', 20)}
    <input type="search" name="q" value="${esc(state.route.q)}" placeholder="${esc(s.searchPlaceholder || 'ابحث عن منتجك أو متجرك...')}" aria-label="بحث" />
    <button type="submit" class="sbtn">بحث</button>
  </form>`;
}
function bottomNav() {
  const items = byOrder(list('navItems'));
  if (!items.length) return '';
  return `<nav class="bottomnav" aria-label="التنقل">
    ${items.map((n) => {
      const active = n.path === state.route.path || (n.path !== '/' && state.route.path.startsWith(n.path));
      const badge = n.path === '/orders' ? `<i class="nb">${icon('receipt', 18)}</i>` : '';
      return `<a href="${esc(n.path)}" data-link class="navitem ${active ? 'active' : ''}">${icon(n.icon || 'home', 24)}<span>${esc(n.label)}</span></a>`;
    }).join('')}
  </nav>`;
}
function drawer() {
  const doors = byOrder(list('doors')), cats = byOrder(list('categories'));
  return `<div class="drawer-overlay" data-action="close-drawer"></div>
  <aside class="drawer" role="dialog" aria-label="القائمة">
    <div class="drawer-head">${logoSVG()}<button class="hbtn" data-action="close-drawer">${icon('x', 22)}</button></div>
    <h4>أبواب السوق</h4>
    <div class="drawer-list">${doors.map((d) => `<a href="/door/${d.id}" data-link class="drawer-item">${icon(d.icon || 'sparkle', 20)}<span>${esc(d.name)}</span>${icon('arrowL', 16)}</a>`).join('')}</div>
    <h4>التصنيفات</h4>
    <div class="chips">${cats.map((c) => `<a href="/category/${c.id}" data-link class="chip">${icon(c.icon || 'tag', 16)}${esc(c.name)}</a>`).join('')}</div>
    <h4>المزيد</h4>
    <div class="drawer-list">
      <a href="/stores" data-link class="drawer-item">${icon('store', 20)}<span>المتاجر</span></a>
      <a href="/offers" data-link class="drawer-item">${icon('tag', 20)}<span>العروض والخصومات</span></a>
      <a href="/orders" data-link class="drawer-item">${icon('receipt', 20)}<span>طلباتي</span></a>
      <a href="/favorites" data-link class="drawer-item">${icon('heart', 20)}<span>المفضلة</span></a>
      <a href="/p/about" data-link class="drawer-item">${icon('info', 20)}<span>من نحن</span></a>
      <a href="/p/help" data-link class="drawer-item">${icon('phone', 20)}<span>الدعم والمساعدة</span></a>
    </div>
  </aside>`;
}
function footer() {
  const s = settings();
  const pages = byOrder(list('pages')).filter((p) => ['privacy', 'terms', 'help', 'about'].includes(p.id));
  return `<footer class="footer">
    <div class="foot-brand">${logoSVG()}<p>${esc(s.tagline || '')}</p></div>
    <nav class="foot-links">${pages.map((p) => `<a href="/p/${p.id}" data-link>${esc(p.title)}</a>`).join('')}<a href="/stores" data-link>المتاجر</a><a href="/offers" data-link>العروض</a></nav>
    <div class="foot-contact">
      ${s.supportEmail ? `<a href="mailto:${esc(s.supportEmail)}">${icon('mail', 18)}${esc(s.supportEmail)}</a>` : ''}
      ${s.supportHours ? `<span>${icon('clock', 18)}${esc(s.supportHours)}</span>` : ''}
    </div>
    <p class="foot-note">${esc(s.footerNote || '')}</p>
  </footer>`;
}

/* ---------------- cards ---------------- */
function productCard(p) {
  const fav = state.fav.includes(p.id);
  return `<article class="pcard">
    <a href="/product/${p.id}" data-link class="pthumb">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" />` : `<span class="pico">${icon(p.icon || 'box', 40)}</span>`}
      ${p.badge ? `<i class="pbadge">${esc(p.badge)}</i>` : ''}</a>
    <div class="pbody">
      <a href="/product/${p.id}" data-link class="pname">${esc(p.name)}</a>
      <div class="pmeta">${p.rating ? `<span class="rate">★ ${esc(p.rating)}</span>` : ''}<span class="price">${money(p.price)}</span></div>
      <div class="prow">
        <button class="btn primary sm" data-action="add" data-id="${p.id}">${icon('plus', 16)} أضف</button>
        <button class="fav ${fav ? 'on' : ''}" data-action="fav" data-id="${p.id}" aria-label="المفضلة">${icon('heart', 18)}</button>
      </div>
    </div>
  </article>`;
}
function doorCard(d, big = false) {
  return `<a href="/door/${d.id}" data-link class="door ${big ? 'big' : ''}" style="--c:${esc(d.color || '#234386')}">
    <span class="dicon">${icon(d.icon || 'sparkle', big ? 34 : 24)}</span>
    <span class="dbody"><strong>${esc(d.name)}</strong><small>${esc(d.tagline || d.desc || '')}</small></span>
    <span class="dgo">${icon('arrowL', 18)}</span>
  </a>`;
}

/* ---------------- pages ---------------- */
function pageHome() {
  const s = settings();
  const sections = byOrder(list('homeSections'));
  const banners = byOrder(list('banners'));
  const doors = byOrder(list('doors'));
  const cats = byOrder(list('categories'));
  const products = byOrder(list('products'));
  const featured = products.filter((p) => p.badge || p.rating);
  const stores = byOrder(list('stores'));
  const features = byOrder(list('features'));
  const steps = byOrder(list('steps'));
  const faqs = byOrder(list('faqs'));
  const sec = (id, html) => (sections.find((x) => x.id === id) ? html : '');

  return `
  <section class="hero">
    <h1>${esc(s.heroTitle || 'كل ما تبحث عنه في سوق واحد')}</h1>
    <p>${esc(s.heroSubtitle || '')}</p>
    <div class="hero-cta">
      <a href="/doors" data-link class="btn primary">${icon('store', 18)} ابدأ التسوق</a>
      <a href="/offers" data-link class="btn ghost">${icon('tag', 18)} العروض</a>
    </div>
  </section>

  ${sec('banners', banners.length ? `<section class="sec"><div class="slider" id="slider">${banners.map((b, i) => `
    <a href="${esc(b.link || '/offers')}" data-link class="slide ${i === 0 ? 'on' : ''}" style="background:linear-gradient(135deg,${esc((b.gradient || ['#234386', '#0e1b2f'])[0])},${esc((b.gradient || ['#234386', '#0e1b2f'])[1] || '#0e1b2f')})">
      ${b.code ? `<i class="code">${esc(b.code)}</i>` : ''}
      <h3>${esc(b.title)}</h3><p>${esc(b.subtitle || '')}</p>
      ${b.cta ? `<span class="slink">${esc(b.cta)} ${icon('arrowL', 16)}</span>` : ''}
    </a>`).join('')}
    <div class="dots">${banners.map((_, i) => `<i class="${i === 0 ? 'on' : ''}" data-dot="${i}"></i>`).join('')}</div></div></section>` : '')}

  ${sec('doors', `<section class="sec"><div class="sechead"><h2>أبواب السوق</h2><a href="/doors" data-link>الكل</a></div>
    <div class="doors">${doors.map((d) => doorCard(d)).join('')}</div></section>`)}

  ${sec('categories', `<section class="sec"><div class="sechead"><h2>التصنيفات</h2></div>
    <div class="chips scroll">${cats.map((c) => `<a href="/category/${c.id}" data-link class="chip">${icon(c.icon || 'tag', 18)}${esc(c.name)}</a>`).join('')}</div></section>`)}

  ${sec('featured', featured.length ? `<section class="sec"><div class="sechead"><h2>الأكثر طلباً</h2></div>
    <div class="hscroll">${featured.map(productCard).join('')}</div></section>` : '')}

  ${sec('products', `<section class="sec"><div class="sechead"><h2>${esc((sections.find((x) => x.id === 'products') || {}).title || 'منتجات')}</h2><a href="/doors" data-link>تصفّح</a></div>
    <div class="grid">${products.map(productCard).join('') || emptyState('لا توجد منتجات بعد')}</div></section>`)}

  ${sec('stores', stores.length ? `<section class="sec"><div class="sechead"><h2>متاجر موثوقة</h2><a href="/stores" data-link>الكل</a></div>
    <div class="hscroll">${stores.map(storeCard).join('')}</div></section>` : '')}

  ${sec('features', `<section class="sec"><div class="sechead"><h2>${esc((sections.find((x) => x.id === 'features') || {}).title || 'لماذا نحن؟')}</h2></div>
    <div class="grid two">${features.map((f) => `<div class="fcard">${icon(f.icon || 'shield', 26)}<strong>${esc(f.title)}</strong><small>${esc(f.desc)}</small></div>`).join('')}</div></section>`)}

  ${sec('steps', `<section class="sec"><div class="sechead"><h2>${esc((sections.find((x) => x.id === 'steps') || {}).title || 'كيف تعمل المنصة؟')}</h2></div>
    <ol class="steps">${steps.map((st) => `<li><i>${esc(st.num || '')}</i><div><strong>${esc(st.title)}</strong><small>${esc(st.desc)}</small></div></li>`).join('')}</ol></section>`)}

  ${sec('faq', faqs.length ? `<section class="sec"><div class="sechead"><h2>الأسئلة الشائعة</h2></div>
    <div class="faq">${faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div></section>` : '')}

  <section class="sec"><div class="banner-note">${icon('truck', 22)}<p>${esc(s.deliveryNote || '')}</p></div></section>`;
}
function emptyState(t, sub = '') {
  return `<div class="empty">${icon('sparkle', 34)}<p>${esc(t)}</p>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
}
function storeCard(st) {
  return `<a href="/store/${st.id}" data-link class="scard">
    <span class="slogo">${st.logo ? `<img src="${esc(st.logo)}" alt="${esc(st.name)}" />` : icon(st.icon || 'store', 28)}</span>
    <strong>${esc(st.name)}</strong><small>${esc(st.desc || st.category || '')}</small>
  </a>`;
}
function pageDoors() {
  const doors = byOrder(list('doors'));
  return `<section class="sec"><div class="sechead"><h2>أبواب السوق</h2></div>
    <p class="lead">${esc(settings().about || '')}</p>
    <div class="doors">${doors.map((d) => `<div class="doorwrap">${doorCard(d)}<p class="ddesc">${esc(d.desc || '')}</p></div>`).join('')}</div></section>`;
}
function pageDoor(id) {
  const d = find('doors', id);
  if (!d) return emptyState('الباب غير موجود') + backHome();
  const cats = byOrder(list('categories')).filter((c) => c.doorId === id);
  const products = byOrder(list('products')).filter((p) => p.doorId === id || cats.some((c) => c.id === p.categoryId));
  return `<section class="sec">
    <div class="door-hero" style="--c:${esc(d.color || '#234386')}">
      <span class="dicon">${icon(d.icon || 'sparkle', 34)}</span>
      <div><small>${esc(d.title || '')}</small><h1>${esc(d.name)}${d.alias ? ` <em>${esc(d.alias)}</em>` : ''}</h1><p>${esc(d.desc || '')}</p></div>
    </div>
    ${cats.length ? `<div class="chips scroll">${cats.map((c) => `<a href="/category/${c.id}" data-link class="chip">${icon(c.icon || 'tag', 18)}${esc(c.name)}</a>`).join('')}</div>` : ''}
    <div class="grid">${products.map(productCard).join('') || emptyState('لا توجد منتجات في هذا الباب بعد', 'تُدار المنتجات بالكامل من لوحة الإدارة.')}</div>
  </section>`;
}
function pageCategory(id) {
  const c = find('categories', id);
  if (!c) return emptyState('التصنيف غير موجود') + backHome();
  const products = byOrder(list('products')).filter((p) => p.categoryId === id);
  return `<section class="sec"><div class="sechead"><h2>${esc(c.name)}</h2><a href="/door/${esc(c.doorId || 'mall')}" data-link>الباب</a></div>
    <div class="grid">${products.map(productCard).join('') || emptyState('لا توجد منتجات في هذا التصنيف')}</div></section>`;
}
function pageProduct(id) {
  const p = find('products', id);
  if (!p) return emptyState('المنتج غير موجود') + backHome();
  const cat = find('categories', p.categoryId), door = find('doors', p.doorId);
  const related = byOrder(list('products')).filter((x) => x.id !== p.id && x.categoryId === p.categoryId).slice(0, 6);
  return `<section class="sec">
    <div class="pdetail">
      <div class="pimg">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" />` : `<span class="pico big">${icon(p.icon || 'box', 72)}</span>`}</div>
      <div class="pinfo">
        <nav class="crumbs"><a href="/" data-link>الرئيسية</a> / ${door ? `<a href="/door/${door.id}" data-link>${esc(door.name)}</a> / ` : ''}${cat ? `<a href="/category/${cat.id}" data-link>${esc(cat.name)}</a>` : ''}</nav>
        <h1>${esc(p.name)}</h1>
        <div class="pmeta">${p.rating ? `<span class="rate">★ ${esc(p.rating)}</span>` : ''}${p.badge ? `<span class="badge2">${esc(p.badge)}</span>` : ''}</div>
        <div class="price big">${money(p.price)}</div>
        ${p.desc ? `<p class="pdesc">${esc(p.desc)}</p>` : ''}
        <div class="prow">
          <button class="btn primary" data-action="add" data-id="${p.id}">${icon('cart', 18)} أضف إلى السلة</button>
          <button class="btn ghost" data-action="fav" data-id="${p.id}">${icon('heart', 18)} ${state.fav.includes(p.id) ? 'إزالة من المفضلة' : 'أضف للمفضلة'}</button>
        </div>
        <ul class="perks">${(settings().payments || []).map((x) => `<li>${icon('check', 16)}${esc(x)}</li>`).join('')}</ul>
      </div>
    </div>
    ${related.length ? `<div class="sechead"><h2>منتجات ذات صلة</h2></div><div class="grid">${related.map(productCard).join('')}</div>` : ''}
  </section>`;
}
function pageSearch() {
  const q = state.route.q.trim();
  const qs = q.toLowerCase();
  const products = byOrder(list('products')).filter((p) => !qs || (p.name || '').toLowerCase().includes(qs) || (p.desc || '').toLowerCase().includes(qs));
  const stores = byOrder(list('stores')).filter((s) => !qs || (s.name || '').toLowerCase().includes(qs));
  const cats = byOrder(list('categories')).filter((c) => !qs || (c.name || '').toLowerCase().includes(qs));
  return `<section class="sec"><div class="sechead"><h2>${q ? `نتائج البحث عن «${esc(q)}»` : 'كل المنتجات'}</h2></div>
    ${cats.length && q ? `<div class="chips">${cats.map((c) => `<a href="/category/${c.id}" data-link class="chip">${icon(c.icon || 'tag', 16)}${esc(c.name)}</a>`).join('')}</div>` : ''}
    ${stores.length && q ? `<div class="hscroll">${stores.map(storeCard).join('')}</div>` : ''}
    <div class="grid">${products.map(productCard).join('') || emptyState('لا توجد نتائج مطابقة')}</div></section>`;
}
function pageStores() {
  const stores = byOrder(list('stores'));
  return `<section class="sec"><div class="sechead"><h2>المتاجر</h2></div>
    ${stores.length ? `<div class="grid two">${stores.map(storeCard).join('')}</div>` : emptyState('لم تُضف متاجر بعد', 'أضف المتاجر من لوحة الإدارة لتظهر هنا فوراً.')}</section>`;
}
function pageStore(id) {
  const st = find('stores', id);
  if (!st) return emptyState('المتجر غير موجود') + backHome();
  const products = byOrder(list('products')).filter((p) => p.storeId === id);
  return `<section sec class="sec"><div class="door-hero" style="--c:#234386"><span class="dicon">${icon('store', 30)}</span><div><h1>${esc(st.name)}</h1><p>${esc(st.desc || '')}</p></div></div>
    <div class="grid">${products.map(productCard).join('') || emptyState('لا توجد منتجات لهذا المتجر بعد')}</div></section>`;
}
function pageCart() {
  if (!state.cart.length) return `<section class="sec">${emptyState('سلتك فارغة', 'أضف منتجات من المتجر.')}<div class="center"><a href="/" data-link class="btn primary">ابدأ التسوق</a></div></section>`;
  const lines = state.cart.map((l) => ({ ...l, p: find('products', l.id) })).filter((l) => l.p);
  return `<section class="sec"><div class="sechead"><h2>سلة المشتريات</h2><span class="muted">${cartCount()} عنصر</span></div>
    <div class="cartlist">${lines.map((l) => `<div class="cline">
      <span class="cthumb">${l.p.image ? `<img src="${esc(l.p.image)}" alt="${esc(l.p.name)}" />` : icon(l.p.icon || 'box', 30)}</span>
      <div class="cmeta"><a href="/product/${l.p.id}" data-link>${esc(l.p.name)}</a><small>${money(l.p.price)}</small></div>
      <div class="qty"><button data-action="qty" data-id="${l.id}" data-q="${l.qty - 1}">${icon('minus', 16)}</button><b>${l.qty}</b><button data-action="qty" data-id="${l.id}" data-q="${l.qty + 1}">${icon('plus', 16)}</button></div>
      <button class="del" data-action="qty" data-id="${l.id}" data-q="0">${icon('trash', 18)}</button>
    </div>`).join('')}</div>
    <div class="summary"><div><span>الإجمالي</span><b>${money(cartTotal())}</b></div>
      <button class="btn primary" data-action="checkout">${icon('check', 18)} إتمام الطلب</button></div></section>`;
}
function pageCheckout() {
  if (!state.user) return `<section class="sec">${emptyState('يلزم تسجيل الدخول', 'سجّل الدخول لإتمام الطلب.')}<div class="center"><a href="/login" data-link class="btn primary">تسجيل الدخول</a></div></section>`;
  if (!state.cart.length) return emptyState('السلة فارغة') + backHome();
  const s = settings();
  return `<section class="sec"><div class="sechead"><h2>إتمام الطلب</h2></div>
    <form class="form" data-form="order">
      <label>الاسم الكامل<input name="name" required value="${esc(state.user.displayName || '')}" /></label>
      <label>رقم الجوال<input name="phone" inputmode="tel" required placeholder="7xxxxxxxx" /></label>
      <label>المدينة<input name="city" required placeholder="صنعاء" /></label>
      <label>العنوان التفصيلي<textarea name="address" rows="2" required placeholder="الحي، الشارع، أقرب علامة"></textarea></label>
      <label>ملاحظات<textarea name="note" rows="2"></textarea></label>
      <fieldset class="pay"><legend>طريقة الدفع</legend>
        ${(s.payments || ['الدفع عند الاستلام']).map((p, i) => `<label class="radio"><input type="radio" name="payment" value="${esc(p)}" ${i === 0 ? 'checked' : ''} /><span>${esc(p)}</span></label>`).join('')}
      </fieldset>
      <div class="summary"><div><span>الإجمالي</span><b>${money(cartTotal())}</b></div>
        <button class="btn primary" type="submit">${icon('check', 18)} تأكيد الطلب</button></div>
    </form></section>`;
}
function pageOrders() {
  if (!state.user) return `<section class="sec">${emptyState('سجّل الدخول لعرض طلباتك')}<div class="center"><a href="/login" data-link class="btn primary">تسجيل الدخول</a></div></section>`;
  const orders = state.orders || [];
  return `<section class="sec"><div class="sechead"><h2>طلباتي</h2></div>
    ${orders.length ? `<div class="orders">${orders.map((o) => `<a href="/order/${o._id}" data-link class="oline">
      <div><strong>طلب #${esc((o._id || '').slice(-6).toUpperCase())}</strong><small>${o.items?.length || 0} عنصر</small></div>
      <div class="oright"><span class="status ${esc(o.status)}">${statusLabel(o.status)}</span><b>${money(o.total)}</b></div>
    </a>`).join('')}</div>` : emptyState('لا توجد طلبات بعد')}</section>`;
}
function statusLabel(s) {
  return ({ pending: 'قيد المراجعة', confirmed: 'تم التأكيد', preparing: 'قيد التجهيز', delivering: 'في الطريق', delivered: 'تم التوصيل', cancelled: 'ملغي' }[s] || s || '');
}
function pageOrder(id) {
  const o = (state.orders || []).find((x) => x._id === id);
  if (!o) return emptyState('الطلب غير موجود') + backHome();
  return `<section class="sec"><div class="sechead"><h2>طلب #${esc(id.slice(-6).toUpperCase())}</h2><span class="status ${esc(o.status)}">${statusLabel(o.status)}</span></div>
    <div class="orderbox">
      ${(o.items || []).map((i) => `<div class="cline"><div class="cmeta"><span>${esc(i.name)}</span><small>${i.qty} × ${money(i.price)}</small></div><b>${money((Number(i.price) || 0) * i.qty)}</b></div>`).join('')}
      <div class="summary"><div><span>الإجمالي</span><b>${money(o.total)}</b></div></div>
      <p class="muted">${icon('phone', 16)} ${esc(o.phone || '')} • ${esc(o.city || '')} ${esc(o.address || '')}</p>
      <p class="muted">طريقة الدفع: ${esc(o.payment || '')}${o.note ? ` • ملاحظات: ${esc(o.note)}` : ''}</p>
    </div>
    ${o.status === 'pending' ? `<div class="center"><button class="btn ghost" data-action="cancel-order" data-id="${esc(o._id)}">${icon('x', 16)} إلغاء الطلب</button></div>` : ''}
  </section>`;
}
function pageFavorites() {
  const products = byOrder(list('products')).filter((p) => state.fav.includes(p.id));
  return `<section class="sec"><div class="sechead"><h2>المفضلة</h2></div>
    <div class="grid">${products.map(productCard).join('') || emptyState('لا توجد عناصر في المفضلة')}</div></section>`;
}
function pageOffers() {
  const offers = byOrder(list('offers'));
  return `<section class="sec"><div class="sechead"><h2>العروض والخصومات</h2></div>
    <div class="grid two">${offers.map((o) => `<div class="fcard off">${icon('tag', 26)}<strong>${esc(o.title)}</strong><small>${o.percent ? `خصم ${esc(o.percent)}%` : ''}${o.minTotal ? ` • الحد الأدنى ${money(o.minTotal)}` : ''}</small>${o.code ? `<code>${esc(o.code)}</code>` : ''}</div>`).join('') || emptyState('لا توجد عروض حالياً')}</div></section>`;
}
function pageAccount() {
  if (!state.user) return `<section class="sec">${emptyState('لم تسجّل الدخول بعد', 'سجّل الدخول للوصول إلى حسابك وطلباتك.')}
    <div class="center"><a href="/login" data-link class="btn primary">تسجيل الدخول</a><a href="/signup" data-link class="btn ghost">إنشاء حساب</a></div></section>`;
  const u = state.user;
  return `<section class="sec"><div class="profile"><span class="avatar">${icon('user', 30)}</span>
      <div><strong>${esc(u.displayName || 'مستخدم')}</strong><small>${esc(u.email || '')}</small></div></div>
    <div class="menu">
      <a href="/orders" data-link class="menu-item">${icon('receipt', 20)}<span>طلباتي</span>${icon('arrowL', 16)}</a>
      <a href="/favorites" data-link class="menu-item">${icon('heart', 20)}<span>المفضلة</span>${icon('arrowL', 16)}</a>
      ${state.isAdmin ? `<a href="https://souqyemen-admin.web.app" class="menu-item">${icon('settings', 20)}<span>لوحة الإدارة</span>${icon('arrowL', 16)}</a>` : ''}
      <a href="/p/privacy" data-link class="menu-item">${icon('doc', 20)}<span>سياسة الخصوصية</span>${icon('arrowL', 16)}</a>
      <button class="menu-item" data-action="logout">${icon('logout', 20)}<span>تسجيل الخروج</span></button>
    </div></section>`;
}
function authPage(mode) {
  return `<section class="sec narrow">
    <h1 class="h1">${mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}</h1>
    <form class="form" data-form="${mode}">
      ${mode === 'signup' ? `<label>الاسم الكامل<input name="name" required /></label>` : ''}
      <label>البريد الإلكتروني<input name="email" type="email" required autocomplete="email" /></label>
      <label>كلمة المرور<input name="password" type="password" required minlength="6" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" /></label>
      <button class="btn primary w100" type="submit">${mode === 'login' ? 'دخول' : 'إنشاء الحساب'}</button>
      <p class="muted center">${mode === 'login' ? 'ليس لديك حساب؟ <a href="/signup" data-link>سجّل الآن</a>' : 'لديك حساب؟ <a href="/login" data-link>تسجيل الدخول</a>'}</p>
    </form></section>`;
}
function pageContent(id) {
  const p = find('pages', id);
  if (!p) return emptyState('الصفحة غير موجودة') + backHome();
  return `<section class="sec narrow"><h1 class="h1">${esc(p.title)}</h1>
    ${(p.body || '').split('\n').map((l) => l.trim() ? `<p>${esc(l)}</p>` : '').join('')}</section>`;
}
function backHome() { return `<div class="center"><a href="/" data-link class="btn primary">العودة للرئيسية</a></div>`; }

/* ---------------- render ---------------- */
function currentPage() {
  const { seg } = state.route;
  if (!seg.length) return pageHome();
  switch (seg[0]) {
    case 'doors': return pageDoors();
    case 'door': return pageDoor(seg[1]);
    case 'category': return pageCategory(seg[1]);
    case 'product': return pageProduct(seg[1]);
    case 'search': return pageSearch();
    case 'stores': return pageStores();
    case 'store': return pageStore(seg[1]);
    case 'cart': return pageCart();
    case 'checkout': return pageCheckout();
    case 'orders': return pageOrders();
    case 'order': return pageOrder(seg[1]);
    case 'favorites': return pageFavorites();
    case 'offers': return pageOffers();
    case 'account': return pageAccount();
    case 'login': return authPage('login');
    case 'signup': return authPage('signup');
    case 'p': return pageContent(seg[1]);
    default: return emptyState('الصفحة غير موجودة') + backHome();
  }
}
let drawerOpen = false;
function render() {
  const root = document.getElementById('app');
  if (!state.ready) { root.innerHTML = `<div class="splash"><div class="spinner"></div><p>جاري التحميل…</p></div>`; return; }
  root.innerHTML = `${header()}<main class="main">${currentPage()}</main>${footer()}${bottomNav()}${drawerOpen ? drawer() : ''}`;
  initSlider();
  document.title = `${settings().siteName || 'سوقنا اليمني'} — ${settings().tagline || ''}`;
}
function initSlider() {
  const sl = document.getElementById('slider'); if (!sl) return;
  const slides = [...sl.querySelectorAll('.slide')], dots = [...sl.querySelectorAll('[data-dot]')];
  if (slides.length < 2) return;
  let i = 0, timer = setInterval(next, 5000);
  function next() { i = (i + 1) % slides.length; show(); }
  function show() { slides.forEach((s, k) => s.classList.toggle('on', k === i)); dots.forEach((d, k) => d.classList.toggle('on', k === i)); }
  dots.forEach((d) => d.addEventListener('click', () => { i = Number(d.dataset.dot); show(); clearInterval(timer); timer = setInterval(next, 5000); }));
}

/* ---------------- actions ---------------- */
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-link]');
  if (link) { e.preventDefault(); navigate(link.getAttribute('href')); return; }
  const t = e.target.closest('[data-action]'); if (!t) return;
  const a = t.dataset.action;
  if (a === 'add') addToCart(t.dataset.id);
  else if (a === 'fav') toggleFav(t.dataset.id);
  else if (a === 'qty') setQty(t.dataset.id, Number(t.dataset.q));
  else if (a === 'drawer') { drawerOpen = true; render(); }
  else if (a === 'close-drawer') { drawerOpen = false; render(); }
  else if (a === 'checkout') navigate(state.user ? '/checkout' : '/login');
  else if (a === 'logout') signOut(auth).then(() => toast('تم تسجيل الخروج'));
  else if (a === 'cancel-order') cancelOrder(t.dataset.id);
});
document.addEventListener('submit', async (e) => {
  const f = e.target.closest('[data-form]'); if (!f) return;
  e.preventDefault();
  const kind = f.dataset.form;
  const fd = new FormData(f);
  if (kind === 'search') { const q = (fd.get('q') || '').toString().trim(); navigate(`/search?q=${encodeURIComponent(q)}`); }
  else if (kind === 'login' || kind === 'signup') {
    try {
      if (kind === 'login') await signInWithEmailAndPassword(auth, fd.get('email'), fd.get('password'));
      else {
        const cred = await createUserWithEmailAndPassword(auth, fd.get('email'), fd.get('password'));
        await updateProfile(cred.user, { displayName: fd.get('name') || '' });
        toast('تم إنشاء الحساب بنجاح');
      }
      navigate(state.route.q || '/account');
    } catch (err) { toast(authError(err)); }
  } else if (kind === 'order') { submitOrder(fd); }
});
function authError(err) {
  const m = { 'auth/invalid-credential': 'بيانات الدخول غير صحيحة', 'auth/email-already-in-use': 'البريد مستخدم مسبقاً', 'auth/weak-password': 'كلمة المرور ضعيفة', 'auth/network-request-failed': 'تعذر الاتصال بالشبكة' };
  return m[err.code] || err.message;
}
let submitting = false;
async function submitOrder(fd) {
  if (submitting) return; submitting = true;
  try {
    const items = state.cart.map((l) => { const p = find('products', l.id); return { id: l.id, name: p?.name || '', price: Number(p?.price) || 0, qty: l.qty }; });
    const total = cartTotal();
    const ref = await addDoc(collection(db, 'orders'), {
      userId: state.user.uid, userName: state.user.displayName || '', userEmail: state.user.email || '',
      name: fd.get('name'), phone: fd.get('phone'), city: fd.get('city'), address: fd.get('address'),
      note: fd.get('note') || '', payment: fd.get('payment') || '', items, total, currency: cur(),
      status: 'pending', createdAt: serverTimestamp()
    });
    state.cart = []; save('sy_cart', state.cart);
    await loadOrders();
    toast('تم إرسال طلبك بنجاح');
    navigate(`/order/${ref.id}`);
  } catch (err) { toast('تعذر إرسال الطلب: ' + err.message); }
  submitting = false;
}
async function cancelOrder(id) {
  try {
    const { updateDoc, doc: d } = await import('firebase/firestore');
    await updateDoc(d(db, 'orders', id), { status: 'cancelled' });
    toast('تم إلغاء الطلب'); await loadOrders(); render();
  } catch (err) { toast('تعذر الإلغاء: ' + err.message); }
}
async function loadOrders() {
  if (!state.user) { state.orders = []; return; }
  try {
    const s = await getDocs(query(collection(db, 'orders'), where('userId', '==', state.user.uid)));
    state.orders = s.docs.map((x) => ({ ...x.data(), _id: x.id })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (e) { state.orders = []; }
}
async function checkAdmin(user) {
  if (!user) { state.isAdmin = false; return; }
  try { const s = await getDoc(doc(db, 'admins', user.uid)); state.isAdmin = s.exists(); } catch { state.isAdmin = false; }
}

/* ---------------- boot ---------------- */
window.addEventListener('popstate', () => { state.route = parseRoute(); render(); });
(async function boot() {
  render();
  onAuthStateChanged(auth, async (u) => {
    state.user = u; await checkAdmin(u); await loadOrders(); if (state.ready) render();
  });
  // Never leave the user on the splash: render even if Firestore is slow or blocked.
  const slow = setTimeout(() => {
    if (!state.ready) { state.ready = true; render(); toast('تعذّر تحميل البيانات — أعد المحاولة'); }
  }, 6000);
  try { await loadData(); } catch (e) { console.warn('loadData', e); }
  clearTimeout(slow);
  state.ready = true;
  render();
})();
