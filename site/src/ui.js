import { icon } from './icons.js';
import { APK_ICONS } from './apkicons.js';
import { state, list, all, find, settings, esc, money, discount, cartCount, unreadCount } from './core.js';
import { fmtDist } from './geo.js';

const APK = '/apk';

/* ---------- أصول التطبيق الأصلي (مستخرجة من APK) ---------- */
export function apkImg(name, size = 24, cls = '') {
  return `<img class="apki ${cls}" src="${APK}/image/${name}.png" width="${size}" height="${size}" alt="" loading="lazy" decoding="async"/>`;
}
export function mask(name, size = 24, cls = '') {
  const u = `${APK}/image/${name}.png`;
  return `<i class="mk ${cls}" style="width:${size}px;height:${size}px;-webkit-mask-image:url('${u}');mask-image:url('${u}')"></i>`;
}
export function apkSvg(name, size = 22, cls = '') {
  const raw = APK_ICONS[name] || APK_ICONS[name.replace(/-/g, '_')];
  if (!raw) return icon('sparkle', size);
  return raw.replace('<svg', `<svg class="ic ${cls}" width="${size}" height="${size}"`);
}

/* أيقونة الشريط السفلي: صور التطبيق الأصلي كقناع يتلوّن بلون الحالة */
const NAV_MASK = { home: 'home_icon', cart: 'shopping_cart', trend: 'fire', orders: 'orders', account: 'profile', stores: 'store_icon', nearby: 'store_icon' };
const NAV_FALLBACK = { home: 'home', categories: 'grid', cart: 'cart', trend: 'bolt', orders: 'receipt', account: 'user', stores: 'store', nearby: 'store' };
export function navIcon(it, size = 24) {
  const m = NAV_MASK[it.icon] || NAV_MASK[it.id];
  if (m) return mask(m, size);
  return icon(NAV_FALLBACK[it.icon] || NAV_FALLBACK[it.id] || it.icon || 'grid', size);
}

export function greeting() {
  const h = new Date().getHours();
  const d = new Date().getDay();
  if (d === 5) return 'جمعة مباركة';
  return h < 12 ? 'صباح الخير' : 'مساء الخير';
}

export function logo(size = 40) {
  return `<span class="brandlogo" aria-label="${esc(settings().siteName || 'سوقنا اليمني')}">
    <img src="${APK}/icons/suliman.png" width="${size}" height="${size}" alt="" class="blogo"/>
    <span class="btxt">${esc(settings().siteName || 'سوقنا اليمني')}</span></span>`;
}

export function homeHeader() {
  return `<header class="hhead">
    <div class="hh-side">
      <span class="hi">${greeting()}</span>
      <small class="hcity">${esc(state.city || 'صنعاء')}</small>
    </div>
    <a class="hlogo" href="/" data-link>${logo(44)}</a>
    <a class="iconbtn" href="/notifications" data-link aria-label="الإشعارات">${icon('bell', 22)}${unreadCount() ? `<i class="nb">${unreadCount()}</i>` : ''}</a>
  </header>`;
}

const CITIES = ['صنعاء', 'عدن', 'تعز', 'الحديدة', 'إب', 'المكلا', 'مأرب', 'ذمار', 'صعدة', 'حجة'];
const ZONES = ['الكل', 'حي الأصبحي', 'شارع حدة', 'حي السنينة', 'شفق', 'معين', 'التحرير', 'الروضة'];

export function locRow() {
  return `<div class="locrow">
    <button class="pillloc" data-action="loc">${icon('pin', 16)}<b>${esc(state.city || 'اختر المدينة')}</b>${icon('chev', 14)}</button>
    <button class="pillloc sm" data-action="zone"><b>${esc(state.zone || 'الكل')}</b>${icon('chev', 14)}</button>
  </div>
  ${state.cityOpen ? `<div class="pickbar">${CITIES.map((c) => `<button class="chip ${state.city === c ? 'on' : ''}" data-action="citypick" data-id="${esc(c)}">${esc(c)}</button>`).join('')}
    <button class="chip" data-action="citypick" data-id="">كل المدن</button></div>` : ''}
  ${state.zoneOpen ? `<div class="pickbar">${ZONES.map((z) => `<button class="chip ${state.zone === z ? 'on' : ''}" data-action="zonepick" data-id="${esc(z)}">${esc(z)}</button>`).join('')}</div>` : ''}`;
}

export function pageHeader(title, back = true) {
  return `<header class="phead">
    <button class="iconbtn" data-action="${back ? 'back' : 'drawer'}" aria-label="${back ? 'رجوع' : 'القائمة'}">${icon(back ? 'arrowR' : 'menu', 22)}</button>
    <h1>${esc(title)}</h1>
    <a class="iconbtn" href="/cart" data-link aria-label="السلة">${icon('cart', 22)}${cartCount() ? `<i class="nb">${cartCount()}</i>` : ''}</a>
  </header>`;
}

export function searchBar(ph) {
  const s = settings();
  return `<form class="searchbox" data-form="search" role="search">
    <button class="sgo" type="submit" aria-label="بحث">${apkSvg('search', 20)}</button>
    <input name="q" type="search" value="${esc(state.route.q)}" placeholder="${esc(ph || s.searchPlaceholder || 'ابحث عن : ملابس')}" aria-label="بحث" autocomplete="off"/>
    <button class="cam" type="button" data-action="cam" aria-label="ابحث بالصورة">${apkSvg('camera', 20)}</button>
  </form>`;
}

/* شرائح الأبواب كما في التطبيق: هايبر، مول، مذاق، عالمي، رياح */
export function doorChips(includeAll = true) {
  const doors = list('doors');
  const items = includeAll ? [{ id: '', name: 'الكل', icon: 'grid', color: '#94A3B8' }, ...doors] : doors;
  return `<div class="doorchips">${items.map((d) => {
    const on = (state.doorId || '') === (d.id || '');
    return `<button class="doorchip ${on ? 'on' : ''}" data-action="door" data-id="${esc(d.id || '')}" style="--c:${esc(d.color || '#F37021')}">
      <span class="dcico">${d.image ? `<img src="${esc(d.image)}" alt="" width="22" height="22"/>` : icon(d.icon || 'cart', 19)}</span><span>${esc(d.name)}</span></button>`;
  }).join('')}</div>`;
}

/* بطاقة منتج مطابقة لشاشة التطبيق — ارتفاع موحّد ونصوص مضبوطة */
export function productCard(p) {
  const d = discount(p), fav = state.fav.includes(p.id);
  const st = p.storeName || (p.storeId ? (find('stores', p.storeId) || {}).name : '');
  return `<article class="pcard">
    <div class="pmedia">
      <a class="pcover" href="/product/${p.id}" data-link aria-label="${esc(p.name)}">
        ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" decoding="async"/>` : `<span class="pico">${icon(p.icon || 'box', 46)}</span>`}
      </a>
      <button class="heart ${fav ? 'on' : ''}" data-action="fav" data-id="${p.id}" aria-label="المفضلة">${icon('heart', 17)}</button>
      ${d ? `<span class="pct"><b>${d}%</b></span>` : ''}
    </div>
    <div class="pbody">
      <div class="pdeliv">${icon('truck', 13)}<span>${esc(p.deliveryTime || '30-60 دقيقة')}</span></div>
      <div class="prow1">
        ${p.unit ? `<span class="unit">${esc(p.unit)}</span>` : ''}
        ${st ? `<span class="pstore">${mask('store_icon', 13)}<span>${esc(st)}</span></span>` : ''}
      </div>
      <a class="pname" href="/product/${p.id}" data-link>${esc(p.name)}</a>
      <div class="prow">
        <div class="prices">${p.price != null ? `<b>${money(p.price)}</b>` : `<b class="tbd">يُحدد لاحقاً</b>`}${p.oldPrice ? `<s>${money(p.oldPrice)}</s>` : ''}</div>
        <button class="addbtn" data-action="add" data-id="${p.id}" aria-label="أضف للسلة">${icon('cart', 18)}</button>
      </div>
    </div>
  </article>`;
}

export function categoryTile(c) {
  return `<a class="ctile" href="/category/${c.id}" data-link style="--tint:${esc(c.tint || '#FFF3EA')}">
    <span class="cimg">${c.image ? `<img src="${esc(c.image)}" alt="${esc(c.name)}" loading="lazy" decoding="async"/>` : icon(c.icon || 'tag', 42)}</span>
    <b>${esc(c.name)}</b>
  </a>`;
}

/* تجميع الأقسام الفرعية حسب مجموعة (group) لعرض احترافي */
export function subGroups(subs) {
  const map = new Map();
  [...subs].forEach((x) => { const g = x.group || ''; if (!map.has(g)) map.set(g, []); map.get(g).push(x); });
  return [...map.entries()].map(([group, items]) => ({ group, items: items.sort((a, b) => (a.order ?? 999) - (b.order ?? 999)) }));
}

export function subsBlock(subs) {
  if (!subs || !subs.length) return '';
  return subGroups(subs).map(({ group, items }) => `<div class="subgrp">
    ${group ? `<div class="subhead"><b>${esc(group)}</b><small>${items.length} قسم</small></div>` : ''}
    <div class="subtiles">${items.map(subTile).join('')}</div>
  </div>`).join('');
}

export function subTile(sc) {
  const n = list('products').filter((p) => p.subCategoryId === sc.id).length;
  return `<a class="stile" href="/sub/${sc.id}" data-link>
    <span class="sico">${sc.image ? `<img src="${esc(sc.image)}" alt="" loading="lazy"/>` : icon(sc.icon || 'tag', 26)}</span>
    <b>${esc(sc.name)}</b>${n ? `<small>${n} منتج</small>` : ''}
  </a>`;
}

export function offerCard(o) {
  const d = discount(o);
  const items = Array.isArray(o.items) ? o.items : [];
  const priceRow = o.price != null
    ? `<div class="oprice">${esc(o.priceLabel || money(o.price))}${o.oldPrice ? ` <s>${money(o.oldPrice)}</s>` : ''}</div>`
    : `<div class="oprice">${o.code ? `كود: ${esc(o.code)}` : '购进 الآن'}</div>`;
  return `<a class="ocard" href="${esc(o.link || '/offers')}" data-link>
    <div class="oimg">${o.image ? `<img src="${esc(o.image)}" alt="${esc(o.title || '')}" loading="lazy"/>` : icon('bolt', 40)}
      ${o.badge ? `<i class="obadge">${esc(o.badge)}</i>` : ''}${d ? `<i class="opct">${d}%</i>` : ''}</div>
    <div class="obody">
      <div class="otitle">${esc(o.title || '')}</div>
      <div class="osub">${esc(o.subtitle || '')}</div>
      <div class="olist">${items.slice(0, 4).map((x) => `<i>${esc(x)}</i>`).join('')}</div>
      ${priceRow}
    </div>
  </a>`;
}

/* بطاقة متجر مع زر متابعة اختياري + المسافة عند تحديد الموقع */
export function storeCard(st, dist) {
  const following = (state.follows || []).includes(st.id);
  const d = dist != null && isFinite(dist) ? `<i class="sdist">${icon('pin', 11)} ${esc(fmtDist(dist))}</i>` : '';
  return `<div class="scard">
    <a class="scard-main" href="/store/${st.id}" data-link>
      <span class="slogo">${st.logo ? `<img src="${esc(st.logo)}" alt="${esc(st.name)}"/>` : icon(st.icon || 'store', 26)}</span>
      <span class="sinfo"><b>${esc(st.name)}</b><small>${esc(st.desc || st.category || '')}</small>
        <em>★ ${esc(st.rating || '0.0')} • ${esc(st.deliveryTime || '30-60 دقيقة')}${d}</em></span>
    </a>
    <button class="followbtn ${following ? 'on' : ''}" data-action="follow" data-id="${st.id}" aria-label="متابعة ${esc(st.name)}">${following ? 'متابَع ✓' : '+ متابعة'}</button>
  </div>`;
}

export function emptyState(t, sub = '') {
  return `<div class="empty">${apkImg('empty_box', 96)}<p>${esc(t)}</p>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
}

/* الشريط السفلي: 6 عناصر — وفي باب «هايبر» يتحول «السلة» إلى «اقرب المتاجر» كما في التطبيق */
export function bottomNav() {
  let items = list('navItems');
  if (state.doorId === 'haibr') {
    items = items.map((it) => it.id === 'cart'
      ? { ...it, label: 'اقرب المتاجر', path: '/stores', icon: 'stores' } : it);
  }
  return `<nav class="bnav" aria-label="التنقل">${items.map((it) => {
    const on = it.path === '/' ? state.route.path === '/' : state.route.path.startsWith(it.path);
    return `<a class="bni ${on ? 'on' : ''}" href="${esc(it.path)}" data-link>${navIcon(it, 24)}<span>${esc(it.label)}</span></a>`;
  }).join('')}</nav>`;
}

export function drawer() {
  const s = settings();
  return `<div class="doverlay" data-action="close-drawer"></div>
  <aside class="drawer">
    <div class="dhead">${logo(46)}<button class="iconbtn" data-action="close-drawer">${icon('x', 20)}</button></div>
    <div class="dlist">
      <a class="ditem" href="/" data-link>${icon('home', 20)} الرئيسية</a>
      <a class="ditem" href="/categories" data-link>${icon('grid', 20)} الفئات</a>
      <a class="ditem" href="/offers" data-link>${icon('tag', 20)} العروض</a>
      <a class="ditem" href="/orders" data-link>${icon('receipt', 20)} طلباتي</a>
      <a class="ditem" href="/favorites" data-link>${icon('heart', 20)} المفضلة</a>
      <a class="ditem" href="/account" data-link>${icon('user', 20)} حسابي</a>
      ${list('pages').map((p) => `<a class="ditem" href="/p/${p.id}" data-link>${icon('doc', 20)} ${esc(p.title)}</a>`).join('')}
    </div>
    <p class="dnote">${esc(s.supportHours || '')}</p>
  </aside>`;
}

export function fabs() {
  return `<div class="fabs">
    <button class="fab bolt" data-action="offers" aria-label="العروض">${icon('bolt', 22)}</button>
    <a class="fab chat" href="/p/help" data-link aria-label="الدعم">
      <img src="${APK}/image/chat_support.png" width="52" height="52" alt="" loading="lazy"/>
    </a>
  </div>`;
}
