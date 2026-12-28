import { icon } from './icons.js';
import { state, list, find, settings, esc, money, discount } from './core.js';
import { rankedStores, fmtDist } from './geo.js';
import {
  homeHeader, locRow, searchBar, doorChips, productCard, categoryTile, offerCard, storeCard,
  emptyState, apkImg, apkSvg
} from './ui.js';

const GR = ['linear-gradient(120deg,#FF8A2B,#F2671B 60%,#E8560F)', 'linear-gradient(120deg,#2AA7E0,#1E7FC6)', 'linear-gradient(120deg,#7C5CFF,#5B3FD0)', 'linear-gradient(120deg,#16A34A,#0F7C39)'];

/* سلايدر البنرات المتحرك تلقائياً */
function heroBanner() {
  const banners = list('banners');
  if (!banners.length) return '';
  return `<div class="hslider" id="slider">
    ${banners.map((b, i) => `<a class="slide ${i === 0 ? 'on' : ''}" href="${esc(b.link || '/offers')}" data-link style="background:${b.color || GR[i % GR.length]}">
      <span class="promo-txt"><b>${esc(b.title || '')}</b>${b.subtitle ? `<small>${esc(b.subtitle)}</small>` : ''}${b.cta ? `<span class="cta">${esc(b.cta)}</span>` : ''}</span>
      <span class="sart">${b.image ? `<img src="${esc(b.image)}" alt="" width="86" height="86" style="border-radius:18px;object-fit:cover"/>` : apkImg('free_delivery', 92)}</span>
    </a>`).join('')}
    <div class="dots">${banners.map((_, i) => `<button data-dot="${i}" class="${i === 0 ? 'on' : ''}" aria-label="شريحة ${i + 1}"></button>`).join('')}</div>
  </div>`;
}

function categoryGrid() {
  const cats = list('categories').filter((c) => !state.doorId || c.doorId === state.doorId);
  if (!cats.length) return '';
  return `<section class="block">
    <div class="bhead"><h2>الأقسام</h2><a href="/categories" data-link>عرض الكل</a></div>
    <div class="ctiles">${cats.slice(0, 8).map(categoryTile).join('')}</div>
  </section>`;
}

function offersRow() {
  const offers = list('offers');
  if (!offers.length) return '';
  return `<section class="block">
    <div class="bhead"><h2>عروض التوفير</h2><a href="/offers" data-link>عرض الكل</a></div>
    <div class="oscroll">${offers.map(offerCard).join('')}</div>
  </section>`;
}

function flashRow() {
  const deals = list('products').filter((p) => p.flash || p.badge === 'تخفيضات حصرية');
  if (!deals.length) return '';
  return `<section class="block">
    <div class="bhead"><h2>${apkImg('fire', 20)} تخفيضات حصرية</h2><a href="/offers" data-link>عرض الكل</a></div>
    <div class="marq" data-marq>${deals.slice(0, 8).map(productCard).join('')}</div>
  </section>`;
}

/* شريط أفقي يتحرك تلقائياً بأسلوب انسيابي (يقترح المنتجات الجديدة أو الأعلى خصماً) */
function autoStrip() {
  const items = list('products').filter((p) => p.image && p.active !== false).slice(0, 10);
  if (items.length < 4) return '';
  const newest = [...items].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  const byDiscount = [...items].sort((a, b) => discount(b) - discount(a));
  const best = byDiscount[0] && discount(byDiscount[0]) > 0 ? byDiscount : newest;
  return `<section class="block autostrip">
    <div class="bhead"><h2>${icon('sparkle', 18)} جديد الأسبوع</h2><a href="/trend" data-link>عرض الكل</a></div>
    <div class="marq" data-marq>${best.map(productCard).join('')}</div>
  </section>`;
}

function productsGrid() {
  let products = list('products');
  if (state.doorId) {
    const catIds = list('categories').filter((c) => c.doorId === state.doorId).map((c) => c.id);
    products = products.filter((p) => p.doorId === state.doorId || catIds.includes(p.categoryId));
  }
  const door = state.doorId ? find('doors', state.doorId) : null;
  const top = products.filter((p) => p.popular).concat(products.filter((p) => !p.popular));
  return `<section class="block">
    <div class="bhead"><h2>${door ? `الأكثر مبيعاً في ${esc(door.name)}` : 'الأكثر مبيعاً'}</h2>
      <a href="${door ? `/door/${door.id}` : '/categories'}" data-link>عرض الكل</a></div>
    ${top.length ? `<div class="pgrid">${top.slice(0, 12).map(productCard).join('')}</div>`
      : emptyState('لا توجد منتجات بعد', 'أضف المنتجات من لوحة الإدارة لتظهر هنا فوراً.')}
  </section>`;
}

function storesRow() {
  const stores = list('stores');
  if (!stores.length) return '';
  return `<section class="block">
    <div class="bhead"><h2>أفضل المتاجر القريبة</h2><a href="/stores" data-link>عرض الكل</a></div>
    <div class="scards">${stores.slice(0, 6).map(storeCard).join('')}</div>
  </section>`;
}

function nearbyStrip() {
  const allStores = list('stores');
  if (!allStores.length) return '';
  const ranked = rankedStores(allStores).slice(0, 5);
  const hasGeo = !!state.geo;
  return `<section class="block">
    <div class="bhead"><h2>${apkImg('store_location_icon', 18)} المتاجر القريبة</h2><a href="/stores" data-link>عرض الكل</a></div>
    ${!hasGeo ? `<button class="geoask" data-action="geo">${icon('pin', 18)}
      <span><b>حدّد موقعك لعرض الأقرب إليك</b><small>${state.geoStatus === 'denied' ? 'تم رفض الإذن — اختر مدينتك من زر الموقع بالأعلى' : 'نستخدم موقعك فقط لترتيب المتاجر حسب المسافة'}</small></span>
      ${icon('arrowL', 16)}</button>` : `<div class="geoline">${icon('pin', 14)} مرتبة حسب مسافتك الفعلية ${icon('check', 13)}</div>`}
    <div class="scards">${ranked.map((r) => storeCard(r.s, r.dist)).join('')}</div>
  </section>`;
}

function faqBlock() {
  const faqs = list('faqs').slice(0, 6);
  if (!faqs.length) return '';
  return `<section class="block">
    <div class="bhead"><h2>الأسئلة الشائعة</h2></div>
    <div class="faq">${faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
  </section>`;
}

export function pageHome() {
  const blocks = {
    banners: () => `<div class="pad">${heroBanner()}</div>`,
    categories: categoryGrid,
    offers: offersRow,
    flash: flashRow,
    autostrip: autoStrip,
    nearby: nearbyStrip,
    products: productsGrid,
    stores: storesRow,
    faq: faqBlock
  };
  let order = list('homeSections').map((s) => s.id).filter((id) => blocks[id]);
  if (!order.length || !order.includes('autostrip')) {
    const i = order.indexOf('flash');
    order = [...order.slice(0, i >= 0 ? i + 1 : 2), 'autostrip', ...order.slice(i >= 0 ? i + 1 : 2)];
  }
  const seen = new Set();
  const html = order.filter((id) => !seen.has(id) && seen.add(id)).map((id) => blocks[id]()).join('');
  return `${homeHeader()}
  <div class="pad pad-top0">${locRow()}${doorChips()}${searchBar()}</div>
  ${html || productsGrid()}`;
}
