import { icon } from './icons.js';
import { state, list, find, settings, esc, money } from './core.js';
import {
  homeHeader, locRow, searchBar, doorChips, productCard, categoryTile, offerCard, storeCard, emptyState
} from './ui.js';

function bannerSlider() {
  const banners = list('banners');
  if (!banners.length) return '';
  return `<section class="slider" id="slider">${banners.map((b, i) => {
    const g = b.gradient || ['#F2631C', '#FF9138'];
    return `<a class="slide ${i === 0 ? 'on' : ''}" href="${esc(b.link || '/offers')}" data-link style="background:linear-gradient(120deg,${esc(g[0])},${esc(g[1] || g[0])})">
      ${b.image ? `<img class="sbg" src="${esc(b.image)}" alt="${esc(b.title)}" loading="lazy"/>` : ''}
      <div class="stxt">
        ${b.code ? `<i class="scode">${esc(b.code)}</i>` : ''}
        <h3>${esc(b.title)}</h3>${b.subtitle ? `<p>${esc(b.subtitle)}</p>` : ''}
        ${b.cta ? `<span class="scta">${esc(b.cta)} ${icon('arrowR', 15)}</span>` : ''}
      </div>
      ${!b.image ? `<span class="sart">${icon(b.icon || 'truck', 92)}</span>` : ''}
    </a>`;
  }).join('')}
    <div class="sdots">${banners.map((_, i) => `<i class="${i === 0 ? 'on' : ''}" data-dot="${i}"></i>`).join('')}</div>
  </section>`;
}

function categoryRow() {
  const cats = list('categories').filter((c) => !state.doorId || c.doorId === state.doorId);
  if (!cats.length) return '';
  return `<section class="block"><div class="bhead"><h2>الأقسام</h2></div>
    <div class="ctiles">${cats.map(categoryTile).join('')}</div></section>`;
}

function offersRow() {
  const offers = list('offers');
  if (!offers.length) return '';
  return `<section class="block"><div class="bhead"><h2>عروض التوفير</h2><a href="/offers" data-link>عرض الكل</a></div>
    <div class="oscroll">${offers.map(offerCard).join('')}</div></section>`;
}

function productsGrid() {
  let products = list('products');
  if (state.doorId) {
    const catIds = list('categories').filter((c) => c.doorId === state.doorId).map((c) => c.id);
    products = products.filter((p) => p.doorId === state.doorId || catIds.includes(p.categoryId));
  }
  const door = state.doorId ? find('doors', state.doorId) : null;
  return `<section class="block"><div class="bhead"><h2>${door ? `من ${esc(door.name)}` : 'الأكثر طلباً'}</h2>
      <a href="${door ? `/door/${door.id}` : '/categories'}" data-link>عرض الكل</a></div>
    ${products.length ? `<div class="pgrid">${products.slice(0, 12).map(productCard).join('')}</div>`
      : emptyState('لا توجد منتجات بعد', 'أضف المنتجات من لوحة الإدارة لتظهر هنا فوراً.')}
  </section>`;
}

function storesRow() {
  const stores = list('stores');
  if (!stores.length) return '';
  return `<section class="block"><div class="bhead"><h2>متاجر قريبة منك</h2><a href="/stores" data-link>عرض الكل</a></div>
    <div class="oscroll">${stores.map(storeCard).join('')}</div></section>`;
}

function faqBlock() {
  const faqs = list('faqs').slice(0, 6);
  if (!faqs.length) return '';
  return `<section class="block"><div class="bhead"><h2>الأسئلة الشائعة</h2></div>
    <div class="faq">${faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div></section>`;
}

export function pageHome() {
  const blocks = {
    banners: () => `<div class="pad">${bannerSlider()}</div>`,
    categories: categoryRow,
    offers: offersRow,
    products: productsGrid,
    stores: storesRow,
    faq: faqBlock
  };
  const order = list('homeSections').map((s) => s.id).filter((id) => blocks[id]);
  const seen = new Set();
  const html = order.filter((id) => !seen.has(id) && seen.add(id)).map((id) => blocks[id]()).join('');
  return `${homeHeader()}${locRow()}
    <div class="pad">${doorChips()}${searchBar()}</div>
    ${html || productsGrid()}`;
}
