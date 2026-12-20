import { icon } from './icons.js';
import { state, list, all, find, settings, esc, money, discount, cartCount } from './core.js';

export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'صباح الخير' : 'مساء الخير';
}

export function logo(size = 38) {
  return `<span class="brandlogo" aria-label="سوقنا اليمني">
    <svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">
      <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#FFA84D"/><stop offset="1" stop-color="#F2631C"/></linearGradient></defs>
      <path d="M34 13.4c-2.7-2.7-6.9-3.3-10.1-1.4-2.7 1.6-3.7 4.6-2.2 6.9 1.6 2.4 5.7 2.5 9 3.8 4.1 1.6 5.9 4.8 4.3 8.1-2 4.1-7.8 5.7-12.5 3.8-2.8-1.2-4.9-3.4-6-6"
        fill="none" stroke="url(#lg)" stroke-width="6.4" stroke-linecap="round"/><circle cx="38" cy="9.5" r="3.6" fill="#F2631C"/></svg>
    <span class="btxt">${esc(settings().siteName || 'سوقنا اليمني')}</span></span>`;
}

export function homeHeader() {
  return `<header class="hhead">
    <div class="hhr"><span class="hi">${greeting()}</span><b>${esc(settings().siteName || 'سوقنا اليمني')}</b></div>
    <a class="hlogo" href="/" data-link>${logo(42)}</a>
    <button class="iconbtn" data-action="notif" aria-label="الإشعارات">${icon('bell', 23)}<i class="dot"></i></button>
  </header>`;
}

export function locRow() {
  return `<div class="locrow">
    <button class="pillloc" data-action="loc">${icon('pin', 18)}<b>أخرى</b>${icon('chev', 15)}</button>
    <button class="pillloc sm" data-action="filter"><b>الكل</b>${icon('chev', 15)}</button>
  </div>`;
}

export function pageHeader(title, back = true) {
  return `<header class="phead">
    <button class="iconbtn" data-action="${back ? 'back' : 'drawer'}" aria-label="${back ? 'رجوع' : 'القائمة'}">${icon(back ? 'arrowL' : 'menu', 22)}</button>
    <h1>${esc(title)}</h1>
    <a class="iconbtn" href="/cart" data-link aria-label="السلة">${icon('cart', 22)}${cartCount() ? `<i class="nb">${cartCount()}</i>` : ''}</a>
  </header>`;
}

export function searchBar(ph) {
  const s = settings();
  return `<form class="searchbox" data-form="search" role="search">
    <button class="sgo" type="submit" aria-label="بحث">${icon('search', 21)}</button>
    <input name="q" type="search" value="${esc(state.route.q)}" placeholder="${esc(ph || s.searchPlaceholder || 'ابحث عن منتج ...')}" aria-label="بحث" autocomplete="off"/>
    <button class="cam" type="button" data-action="cam" aria-label="ابحث بالصورة">${icon('camera', 20)}</button>
  </form>`;
}

export function doorChips(includeAll = true) {
  const doors = list('doors');
  const items = includeAll ? [{ id: '', name: 'الكل', icon: 'grid', color: '#94A3B8' }, ...doors] : doors;
  return `<div class="doorchips">${items.map((d) => {
    const on = (state.doorId || '') === d.id;
    return `<button class="doorchip ${on ? 'on' : ''}" data-action="door" data-id="${esc(d.id || '')}" style="--c:${esc(d.color || '#F2631C')}">
      <span class="dcico">${icon(d.icon || 'cart', 20)}</span><span>${esc(d.name)}</span></button>`;
  }).join('')}</div>`;
}

export function productCard(p) {
  const d = discount(p), fav = state.fav.includes(p.id);
  const st = p.storeName || (p.storeId ? (find('stores', p.storeId) || {}).name : '');
  return `<article class="pcard">
    <div class="pmedia">
      <a class="pcover" href="/product/${p.id}" data-link aria-label="${esc(p.name)}">
        ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"/>` : `<span class="pico">${icon(p.icon || 'box', 48)}</span>`}
      </a>
      <button class="heart ${fav ? 'on' : ''}" data-action="fav" data-id="${p.id}" aria-label="المفضلة">${icon('heart', 18)}</button>
      ${d ? `<span class="pct">${d}%<b>${icon('percent', 11)}</b></span>` : ''}
    </div>
    <div class="pdeliv">${icon('truck', 15)}<span>${esc(p.deliveryTime || '30-60 دقيقة')}</span></div>
    <div class="pbody">
      ${st ? `<div class="pstore">${icon('store', 13)}<span>${esc(st)}</span></div>` : ''}
      <a class="pname" href="/product/${p.id}" data-link>${esc(p.name)}</a>
      <div class="prow">
        <div class="prices">${p.price != null ? `<b>${money(p.price)}</b>` : `<b class="tbd">يُحدد</b>`}${p.oldPrice ? `<s>${money(p.oldPrice)}</s>` : ''}</div>
        <span class="unit">${esc(p.unit || 'حبة')}</span>
        <button class="addbtn" data-action="add" data-id="${p.id}" aria-label="أضف للسلة">${icon('cart', 19)}</button>
      </div>
    </div>
  </article>`;
}

export function categoryTile(c) {
  return `<a class="ctile" href="/category/${c.id}" data-link>
    <span class="cimg">${c.image ? `<img src="${esc(c.image)}" alt="${esc(c.name)}" loading="lazy"/>` : icon(c.icon || 'tag', 42)}</span>
    <b>${esc(c.name)}</b>
  </a>`;
}

export function subTile(sc) {
  return `<a class="stile" href="/sub/${sc.id}" data-link>
    <span class="sico">${sc.image ? `<img src="${esc(sc.image)}" alt="${esc(sc.name)}" loading="lazy"/>` : icon(sc.icon || 'tag', 26)}</span>
    <b>${esc(sc.name)}</b>
  </a>`;
}

export function offerCard(o) {
  const d = discount(o);
  return `<a class="ocard" href="${esc(o.link || '/offers')}" data-link>
    <span class="oimg">${o.image ? `<img src="${esc(o.image)}" alt="${esc(o.title)}" loading="lazy"/>` : icon('bolt', 40)}
      ${o.badge ? `<i class="obadge">${esc(o.badge)}</i>` : ''}${d ? `<i class="opct">${d}%</i>` : ''}</span>
    <b>${esc(o.title)}</b>
    ${o.subtitle ? `<small>${esc(o.subtitle)}</small>` : ''}
    ${o.price != null ? `<span class="oprice">${money(o.price)}${o.oldPrice ? ` <s>${money(o.oldPrice)}</s>` : ''}</span>` : ''}
  </a>`;
}

export function storeCard(st) {
  return `<a class="scard" href="/store/${st.id}" data-link>
    <span class="slogo">${st.logo ? `<img src="${esc(st.logo)}" alt="${esc(st.name)}"/>` : icon(st.icon || 'store', 28)}</span>
    <b>${esc(st.name)}</b><small>${esc(st.desc || st.category || '')}</small>
  </a>`;
}

export function emptyState(t, sub = '') {
  return `<div class="empty">${icon('sparkle', 32)}<p>${esc(t)}</p>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
}

export function bottomNav() {
  const items = list('navItems');
  if (!items.length) return '';
  return `<nav class="bnav" aria-label="التنقل">${items.map((n) => {
    const active = n.path === '/' ? state.route.path === '/' : state.route.path.startsWith(n.path);
    const badge = n.path === '/cart' && cartCount() ? `<i class="cnt">${cartCount()}</i>` : '';
    return `<a class="bitem ${active ? 'on' : ''}" href="${esc(n.path)}" data-link>${icon(n.icon || 'home', 23)}<span>${esc(n.label)}</span>${badge}</a>`;
  }).join('')}</nav>`;
}

export function drawer() {
  const doors = list('doors'), cats = list('categories');
  const pages = list('pages');
  return `<div class="doverlay" data-action="close-drawer"></div>
  <aside class="drawer" role="dialog" aria-label="القائمة">
    <div class="dhead">${logo(36)}<button class="iconbtn" data-action="close-drawer" aria-label="إغلاق">${icon('x', 22)}</button></div>
    <h4>أبواب السوق</h4>
    <div class="dlist">${doors.map((d) => `<a class="ditem" href="/door/${d.id}" data-link><span class="di" style="--c:${esc(d.color || '#F2631C')}">${icon(d.icon || 'cart', 18)}</span><span>${esc(d.name)}</span>${icon('arrowR', 15)}</a>`).join('')}</div>
    <h4>التصنيفات</h4>
    <div class="chips">${cats.map((c) => `<a class="chip" href="/category/${c.id}" data-link>${icon(c.icon || 'tag', 16)}${esc(c.name)}</a>`).join('')}</div>
    <h4>المزيد</h4>
    <div class="dlist">
      <a class="ditem" href="/offers" data-link><span class="di">${icon('tag', 18)}</span><span>العروض والخصومات</span>${icon('arrowR', 15)}</a>
      <a class="ditem" href="/favorites" data-link><span class="di">${icon('heart', 18)}</span><span>المفضلة</span>${icon('arrowR', 15)}</a>
      <a class="ditem" href="/orders" data-link><span class="di">${icon('receipt', 18)}</span><span>طلباتي</span>${icon('arrowR', 15)}</a>
      ${pages.slice(0, 5).map((p) => `<a class="ditem" href="/p/${p.id}" data-link><span class="di">${icon('doc', 18)}</span><span>${esc(p.title)}</span>${icon('arrowR', 15)}</a>`).join('')}
    </div>
  </aside>`;
}

export function fabs() {
  return `<div class="fabs">
    <a class="fab orange" href="/offers" data-link aria-label="عروض">${icon('bolt', 26)}</a>
    <a class="fab blue" href="/p/help" data-link aria-label="الدعم">${icon('chat', 24)}</a>
  </div>`;
}
