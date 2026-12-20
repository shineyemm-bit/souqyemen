import { icon } from './icons.js';
import { state, list, find, settings, esc, money } from './core.js';
import {
  homeHeader, locRow, searchBar, doorChips, productCard, categoryTile, offerCard, storeCard,
  emptyState, apkImg, apkSvg
} from './ui.js';

/* بانر «التوصيل مجاني لفترة محدودة» بأصول التطبيق */
function heroBanner() {
  const banners = list('banners');
  const b = banners.find((x) => x.featured) || banners[0];
  if (!b) return '';
  return `<a class="promo" href="${esc(b.link || '/offers')}" data-link>
    <span class="promo-art">${apkImg('free_delivery', 92)}</span>
    <span class="promo-txt"><b>${esc(b.title || 'التوصيل مجاني لفترة محدودة')}</b>
      ${b.subtitle ? `<small>${esc(b.subtitle)}</small>` : ''}</span>
    <span class="promo-hour">${apkImg('distanc', 0)}</span>
  </a>`;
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
    <div class="pgrid">${deals.slice(0, 4).map(productCard).join('')}</div>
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
  return `<section class="block">
    <div class="bhead"><h2>${apkImg('store_location_icon', 18)} المتاجر القريبة</h2><a href="/stores" data-link>عرض الكل</a></div>
    <a class="nearby" href="/stores" data-link>
      <img src="/apk/image/nearby_stores_full_bg.png" alt="" loading="lazy"/>
      <span class="nearby-t">اكتشف المتاجر القريبة منك</span>
      <span class="nearby-b">تسوّق من أقرب المتاجر خلال دقائق ${icon('arrowR', 14)}</span>
    </a>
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
    nearby: nearbyStrip,
    products: productsGrid,
    stores: storesRow,
    faq: faqBlock
  };
  const order = list('homeSections').map((s) => s.id).filter((id) => blocks[id]);
  const seen = new Set();
  const html = order.filter((id) => !seen.has(id) && seen.add(id)).map((id) => blocks[id]()).join('');
  return `${homeHeader()}
  <div class="pad pad-top0">${locRow()}${doorChips()}${searchBar()}</div>
  ${html || productsGrid()}`;
}
