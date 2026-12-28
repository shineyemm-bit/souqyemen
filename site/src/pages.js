import { icon } from './icons.js';
import {
  state, list, find, settings, esc, money, discount, cartCount, cartTotal,
  rerender, addToCart, setQty, toggleFav, toast
} from './core.js';
import {
  pageHeader, searchBar, doorChips, productCard, categoryTile, subTile, storeCard,
  emptyState, offerCard, logo, apkImg, mask, apkSvg
} from './ui.js';
import { rankedStores, fmtDist } from './geo.js';

const STATUS = {
  pending: 'قيد المراجعة', confirmed: 'تم التأكيد', preparing: 'قيد التجهيز',
  delivering: 'في الطريق', delivered: 'تم التوصيل', cancelled: 'ملغي'
};
const PAYSTAT = { paid: 'مدفوع', awaiting_review: 'بانتظار مراجعة الدفع', unpaid: 'غير مدفوع' };
const STATUS_ICON = {
  pending: 'pending', confirmed: 'confirmed', preparing: 'preparing', delivering: 'on_the_way', delivered: 'check', cancelled: 'cancel'
};

/* ================= الفئات (مطابقة لشاشة التطبيق) ================= */
export function pageCategories() {
  const cats = list('categories');
  const activeCat = state.catId || (cats[0] && cats[0].id) || '';
  const cat = find('categories', activeCat);
  const subs = list('subCategories').filter((s) => s.categoryId === activeCat);
  const products = list('products').filter((p) => p.categoryId === activeCat || subs.some((s) => s.id === p.subCategoryId));
  const stores = list('stores').filter((s) => (s.categoryIds || []).includes(activeCat) || s.categoryId === activeCat);
  const tab = state.tab === 'stores' ? 'stores' : 'products';
  return `${pageHeader('الفئات', false)}
  <div class="pad">${searchBar('البحث عن منتج ..')}</div>
  <div class="catchips">${cats.map((c) => `<button class="catchip ${c.id === activeCat ? 'on' : ''}" data-action="cat" data-id="${c.id}">
      ${c.image ? `<img src="${esc(c.image)}" alt="" loading="lazy"/>` : `<i>${icon(c.icon || 'tag', 18)}</i>`}<span>${esc(c.name)}</span></button>`).join('')}</div>
  ${subs.length ? `<div class="subhead"><b>${esc(cat ? cat.name : '')}</b><small>${subs.length} قسم فرعي</small></div>
    <div class="subtiles">${subs.map(subTile).join('')}</div>` : ''}
  <div class="segbar">
    <button class="seg ${tab === 'products' ? 'on' : ''}" data-action="tab" data-tab="products">${icon('mall', 16)} المنتجات (${products.length})</button>
    <button class="seg ${tab === 'stores' ? 'on' : ''}" data-action="tab" data-tab="stores">${icon('store', 16)} المتاجر (${stores.length})</button>
  </div>
  ${tab === 'stores'
    ? `<div class="scards">${stores.map(storeCard).join('') || emptyState('لا توجد متاجر في هذا القسم بعد')}</div>`
    : `<div class="pgrid">${products.map(productCard).join('') || emptyState('لا توجد منتجات في هذا القسم بعد', cat ? `القسم: ${cat.name}` : '')}</div>`}`;
}

/* ================= القسم الفرعي ================= */
export function pageSub(id) {
  const sc = find('subCategories', id);
  if (!sc) return emptyState('القسم الفرعي غير موجود') + backHome();
  const cat = find('categories', sc.categoryId);
  const products = list('products').filter((p) => p.subCategoryId === id);
  const others = list('subCategories').filter((s) => s.categoryId === sc.categoryId);
  return `${pageHeader(sc.name)}
  <div class="pad">${searchBar('ابحث عن منتج ..')}</div>
  ${cat ? `<div class="catchips"><button class="catchip on"><span>${esc(cat.name)}</span></button>${others.map((s) => `<a class="catchip" href="/sub/${s.id}" data-link><span>${esc(s.name)}</span></a>`).join('')}</div>` : ''}
  <div class="pgrid padtop">${products.map(productCard).join('') || emptyState('لا توجد منتجات هنا بعد')}</div>`;
}

/* ================= باب / تصنيف ================= */
export function pageDoor(id) {
  const d = find('doors', id);
  if (!d) return emptyState('الباب غير موجود') + backHome();
  const cats = list('categories').filter((c) => c.doorId === id);
  const products = list('products').filter((p) => p.doorId === id || cats.some((c) => c.id === p.categoryId));
  return `${pageHeader(d.name)}
  <div class="doorhero" style="--c:${esc(d.color || '#F37021')}">
    <span class="dh-ico">${icon(d.icon || 'cart', 28)}</span>
    <div><small>${esc(d.title || '')}</small><h2>${esc(d.name)}${d.alias ? ` <em>${esc(d.alias)}</em>` : ''}</h2><p>${esc(d.desc || '')}</p></div>
  </div>
  ${cats.length ? `<div class="ctiles two">${cats.map(categoryTile).join('')}</div>` : ''}
  <div class="pgrid padtop">${products.map(productCard).join('') || emptyState('لا توجد منتجات في هذا الباب بعد')}</div>`;
}

export function pageCategory(id) {
  const c = find('categories', id);
  if (!c) return emptyState('التصنيف غير موجود') + backHome();
  state.catId = id;
  const subs = list('subCategories').filter((s) => s.categoryId === id);
  const products = list('products').filter((p) => p.categoryId === id || subs.some((s) => s.id === p.subCategoryId));
  return `${pageHeader(c.name)}
  <div class="pad">${searchBar('ابحث عن منتج ..')}</div>
  ${subs.length ? `<div class="subtiles">${subs.map(subTile).join('')}</div>` : ''}
  <div class="pgrid padtop">${products.map(productCard).join('') || emptyState('لا توجد منتجات في هذا التصنيف')}</div>`;
}

/* ================= المنتج ================= */
export function pageProduct(id) {
  const p = find('products', id);
  if (!p) return emptyState('المنتج غير موجود') + backHome();
  const door = find('doors', p.doorId);
  const d = discount(p);
  const cat = find('categories', p.categoryId);
  const sub = find('subCategories', p.subCategoryId);
  const st = p.storeId ? find('stores', p.storeId) : null;
  const storeName = st ? st.name : (p.storeName || '');
  const related = list('products').filter((x) => x.id !== p.id && (x.categoryId === p.categoryId || x.doorId === p.doorId)).slice(0, 8);
  const imgs = (Array.isArray(p.images) && p.images.length ? p.images : (p.image ? [p.image] : []));
  return `${pageHeader('تفاصيل المنتج')}
  <div class="pdwrap">
    <div class="pdgallery">
      ${imgs.length ? `<div class="pdtrack" id="pdtrack">${imgs.map((src) => `<img src="${esc(src)}" alt="${esc(p.name)}" loading="lazy"/>`).join('')}</div>
        ${imgs.length > 1 ? `<div class="pddots" id="pddots">${imgs.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>` : ''}`
        : `<div class="pdtrack" style="place-items:center;display:grid"><span class="pico">${icon(p.icon || 'box', 84)}</span></div>`}
      <div class="pdtools">
        <button class="heart ${state.fav.includes(p.id) ? 'on' : ''}" data-action="fav" data-id="${p.id}" aria-label="المفضلة">${icon('heart', 18)}</button>
      </div>
      ${d ? `<span class="pct big" style="position:absolute;top:10px;right:10px"><b>${d}%</b></span>` : ''}
    </div>
    <div class="pdinfo">
      <div class="prow1">
        ${p.unit ? `<span class="unit">${esc(p.unit)}</span>` : ''}
        ${storeName ? `<a class="pstore" href="${st ? `/store/${st.id}` : '/stores'}" data-link>${mask('store_icon', 13)}<span>${esc(storeName)}</span></a>` : ''}
        ${door ? `<span class="pdood" style="--c:${esc(door.color || '#F37021')}">${esc(door.name)}</span>` : ''}
      </div>
      <h1>${esc(p.name)}</h1>
      <div class="pdmeta">
        ${p.rating ? `<span>${icon('star', 14)} ${esc(p.rating)}</span>` : ''}
        <span>${icon('truck', 14)} ${esc(p.deliveryTime || '30-60 دقيقة')}</span>
        ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}
        ${p.stock != null ? `<span class="badge" style="background:#EAF7F0;color:#15803D">متوفر: ${esc(p.stock)}</span>` : ''}
      </div>
      <div class="pdprice">${p.price != null ? `<b>${money(p.price)}</b>` : `<b class="tbd">يُحدد لاحقاً</b>`}${p.oldPrice ? `<s>${money(p.oldPrice)}</s>` : ''}${d ? `<i>وفّر ${d}%</i>` : ''}</div>
    </div>
  </div>
  ${p.desc ? `<section class="pdsection"><h3>وصف المنتج</h3><p class="pddesc">${esc(p.desc)}</p></section>` : ''}
  <section class="pdsection"><h3>المواصفات</h3>
    <div class="pdspecs">
      <div>الوحدة<b>${esc(p.unit || 'حبة')}</b></div>
      <div>مدة التوصيل<b>${esc(p.deliveryTime || '30-60 دقيقة')}</b></div>
      <div>القسم<b>${esc(sub ? sub.name : (cat ? cat.name : '—'))}</b></div>
      <div>الباب<b>${esc(door ? door.name : '—')}</b></div>
      <div>المتجر<b>${esc(storeName || '—')}</b></div>
      <div>الحالة<b>${p.active === false ? 'غير متوفر' : 'متوفر'}</b></div>
    </div>
  </section>
  <section class="pdsection"><h3>طرق الدفع</h3><ul class="perks">${(settings().payments || []).map((x) => `<li>${icon('check', 15)}${esc(x)}</li>`).join('')}</ul></section>
  <div class="pdbar">
    <div class="pdprice">${p.price != null ? `<b>${money(p.price)}</b>` : `<b class="tbd">يُحدد لاحقاً</b>`}${p.oldPrice ? `<s>${money(p.oldPrice)}</s>` : ''}</div>
    <button class="btn primary" data-action="add" data-id="${p.id}">${icon('cart', 19)} أضف إلى السلة</button>
  </div>
  ${related.length ? `<div class="bhead padtop" style="margin-top:14px"><h2>منتجات مشابهة</h2></div><div class="marq" data-marq>${related.map(productCard).join('')}</div>` : ''}`;
}

/* ================= البحث مع الفرز ================= */
const SORTS = [['', 'الأفضل'], ['price-asc', 'الأرخص'], ['price-desc', 'الأغلى'], ['rating', 'الأعلى تقييماً'], ['discount', 'أعلى خصم']];
export function pageSearch() {
  const q = (state.route.q || '').trim().toLowerCase();
  let products = list('products').filter((p) => !q
    || (p.name || '').toLowerCase().includes(q) || (p.desc || '').toLowerCase().includes(q)
    || (p.storeName || '').toLowerCase().includes(q)
    || (find('categories', p.categoryId)?.name || '').includes(q));
  const stores = list('stores').filter((s) => q && ((s.name || '').toLowerCase().includes(q) || (s.desc || '').toLowerCase().includes(q)));
  const sort = state.sort || '';
  if (sort === 'price-asc') products = [...products].sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
  if (sort === 'price-desc') products = [...products].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
  if (sort === 'rating') products = [...products].sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
  if (sort === 'discount') products = [...products].sort((a, b) => discount(b) - discount(a));
  const recent = (state.recent || []).slice(0, 6);
  return `${pageHeader('البحث')}
  <div class="pad">${searchBar('ابحث عن منتج أو متجر ...')}</div>
  ${!q && recent.length ? `<div class="bhead"><h2>عمليات البحث الأخيرة</h2></div><div class="chips">${recent.map((r) => `<a class="chip" href="/search?q=${encodeURIComponent(r)}" data-link>${esc(r)}</a>`).join('')}</div>` : ''}
  ${!q ? `<div class="bhead padtop"><h2>تسوّق بالأقسام</h2></div>
    <div class="catchips">${list('categories').map((c) => `<a class="catchip" href="/category/${c.id}" data-link>${c.image ? `<img src="${esc(c.image)}" alt="" loading="lazy"/>` : `<i>${icon(c.icon || 'tag', 18)}</i>`}<span>${esc(c.name)}</span></a>`).join('')}</div>` : ''}
  ${stores.length ? `<div class="bhead"><h2>المتاجر</h2></div><div class="scards">${stores.map(storeCard).join('')}</div>` : ''}
  <div class="bhead"><h2>${q ? `نتائج «${esc(state.route.q)}»` : 'كل المنتجات'}</h2><span class="muted">${products.length} منتج</span></div>
  <div class="catchips" style="padding-top:0">${SORTS.map(([k, l]) => `<button class="catchip ${sort === k ? 'on' : ''}" data-action="sort" data-sort="${k}"><span>${l}</span></button>`).join('')}</div>
  <div class="pgrid">${products.map(productCard).join('') || emptyState(q ? 'لا توجد نتائج مطابقة' : 'لا توجد منتجات بعد')}</div>`;
}

/* ================= المتاجر ================= */
export function pageStores() {
  const stores = list('stores');
  const ranked = rankedStores(stores);
  const granted = !!state.geo;
  const denied = state.geoStatus === 'denied' || state.geoStatus === 'error' || state.geoStatus === 'unsupported';
  const cities = [...new Set(stores.map((s) => s.city).filter(Boolean))];
  const withDist = ranked.filter((r) => r.dist != null);
  return `${pageHeader('المتاجر القريبة')}
  <div class="geopanel ${granted ? 'on' : ''}">
    ${granted
      ? `<div class="gp-t">${icon('pin', 20)}<div><b>موقعك مُحدَّد — المتاجر مرتّبة بالأقرب إليك</b><small>${withDist.length} متجر بإحداثيات • ${cities.length} مدينة</small></div></div>
         <div class="gp-acts"><button class="btn ghost sm" data-action="geo">تحديث الموقع</button><button class="btn ghost sm" data-action="geoclear">إيقاف الموقع</button></div>`
      : `<div class="gp-t">${icon('pin', 20)}<div><b>${denied ? 'لم نتمكن من الوصول لموقعك' : 'اعرض المتاجر الأقرب إليك'}</b>
           <small>${denied ? 'اسمح بالموقع من إعدادات المتصفح، أو اختر مدينتك بالأسفل وسنرتّب المتاجر حسب مدينتك.' : 'سيطلب المتصفح إذن الموقع مرة واحدة، ويُستخدم فقط لترتيب المتاجر حسب المسافة.'}</small></div></div>
         <div class="gp-acts"><button class="btn primary sm" data-action="geo">${icon('pin', 16)} استخدم موقعي</button></div>`}
  </div>
  ${cities.length ? `<div class="pickbar geo-cities">${cities.map((c) => `<button class="chip ${state.city === c ? 'on' : ''}" data-action="citypick" data-id="${esc(c)}">${icon('pin', 12)} ${esc(c)}</button>`).join('')}${state.city ? `<button class="chip" data-action="citypick" data-id="">كل المدن</button>` : ''}</div>` : ''}
  ${stores.length ? `<div class="scards padtop">${ranked.map((r) => storeCard(r.s, r.dist)).join('')}</div>`
    : `<div class="padtop">${emptyState('لم تُضف متاجر بعد', 'أضف المتاجر من لوحة الإدارة لتظهر هنا.')}</div>`}`;
}
export function pageStore(id) {
  const st = find('stores', id);
  if (!st) return emptyState('المتجر غير موجود') + backHome();
  const all = list('products').filter((p) => p.storeId === id || p.storeName === st.name);
  const tab = state.storeTab || 'all';
  const cats = [...new Set(all.map((p) => p.categoryId).filter(Boolean))].map((cid) => find('categories', cid)).filter(Boolean);
  const activeCat = state.storeCat || '';
  let items = all;
  if (tab === 'offers') items = all.filter((x) => discount(x) > 0);
  if (tab === 'top') items = all.filter((x) => x.popular);
  if (activeCat) items = items.filter((x) => x.categoryId === activeCat);
  const q = (state.storeQuery || '').trim().toLowerCase();
  if (q) items = items.filter((x) => (x.name || '').toLowerCase().includes(q));
  const branches = list('branches').filter((b) => b.storeId === id && b.active !== false);
  const following = (state.follows || []).includes(st.id);
  const followers = state.storeFollowers?.[id];
  const tabs = [['all', 'جميع المنتجات'], ['top', 'الأكثر طلباً'], ['offers', 'العروض'], ...(branches.length ? [['branches', 'الفروع']] : []), ['about', 'عن المتجر']];
  return `<div class="storecover" style="${st.cover ? `background-image:url('${esc(st.cover)}')` : ''}">
    <div class="sc-nav">
      <button class="sc-btn" data-action="back" aria-label="رجوع">${icon('arrowR', 20)}</button>
      <span class="sc-grow"></span>
      <a class="sc-btn" href="/cart" data-link aria-label="السلة">${icon('cart', 20)}${cartCount() ? `<i class="nb">${cartCount()}</i>` : ''}</a>
      <button class="sc-btn" data-action="share" data-id="${st.id}" data-name="${esc(st.name)}" aria-label="مشاركة">${icon('sparkle', 18)}</button>
    </div>
    <div class="sc-badges">
      <span class="sc-open">مفتوح</span>
      <span class="sc-min">${icon('bolt', 13)} ${esc(st.deliveryTime || '30-60 دقيقة')}</span>
    </div>
  </div>
  <div class="storecard2">
    <span class="slogo big">${st.logo ? `<img src="${esc(st.logo)}" alt="${esc(st.name)}"/>` : icon(st.icon || 'store', 34)}</span>
    <div class="sinfo"><b>${esc(st.name)}</b><small>${esc(st.desc || st.category || '')}</small></div>
    <button class="followbtn lg ${following ? 'on' : ''}" data-action="follow" data-id="${st.id}">${following ? 'متابَع ✓' : '+ متابعة'}</button>
  </div>
  <div class="storestats">
    <div><b>★ ${esc(st.rating || '0.0')}</b><small>التقييم (0)</small></div>
    <div><b>${all.length}</b><small>منتج</small></div>
    <div><b>${esc((st.deliveryTime || '30-60').replace(' دقيقة', ' min'))}</b><small>التوصيل</small></div>
  </div>
  <a class="storen ote" href="/p/help" data-link>${icon('chat', 18)} ملاحظة على المتجر</a>
  <div class="stabs">${tabs.map(([k, l]) => `<button class="stab ${tab === k ? 'on' : ''}" data-action="stab" data-tab="${k}">${l}</button>`).join('')}</div>
  ${tab === 'branches' ? `<div class="pdsection"><h3>فروع ${esc(st.name)}</h3>
      <div class="brlist">${branches.map((b) => `<div class="britem">
        <span class="brico">${icon(b.icon || 'pin', 18)}</span>
        <div class="brinfo"><b>${esc(b.name || '')}</b>
          <small>${esc([b.city, b.area].filter(Boolean).join(' — '))}</small>
          ${b.address ? `<small class="braddr">${esc(b.address)}</small>` : ''}
          <em>${b.hours ? `${esc(b.hours)}` : ''}${b.phone ? ` • ${esc(b.phone)}` : ''}</em></div>
      </div>`).join('')}</div></div>` : tab === 'about' ? `<div class="pdsection"><h3>عن المتجر</h3>
      <p class="pddesc">${esc(st.desc || 'لم يضف المتجر وصفاً بعد.')}</p>
      <div class="pdspecs" style="margin-top:10px">
        <div>الباب<b>${esc((find('doors', st.doorId) || {}).name || st.category || '—')}</b></div>
        <div>مدة التوصيل<b>${esc(st.deliveryTime || '30-60 دقيقة')}</b></div>
        <div>التواصل<b>${esc(st.phone || '—')}</b></div>
        <div>المدينة<b>${esc(st.city || 'صنعاء')}</b></div>
      </div></div>` : `
  <div class="catchips stchips">
    <button class="catchip ${!activeCat ? 'on' : ''}" data-action="scat" data-id="">${icon('grid', 16)}<span>الكل</span></button>
    <button class="catchip ${activeCat === '_offers' ? 'on' : ''}" data-action="scat" data-id="_offers">${icon('percent', 16)}<span>العروض</span></button>
    <button class="catchip ${activeCat === '_top' ? 'on' : ''}" data-action="scat" data-id="_top">${icon('bolt', 16)}<span>الأكثر طلباً</span></button>
    ${cats.map((c) => `<a class="catchip ${activeCat === c.id ? 'on' : ''}" href="#" data-action="scat" data-id="${c.id}">${c.image ? `<img src="${esc(c.image)}" alt="" loading="lazy"/>` : ''}<span>${esc(c.name)}</span></a>`).join('')}
  </div>
  <div class="storerow"><span class="cntbadge">${items.length} منتج</span></div>
  <form class="searchbox instore" data-form="storesearch" role="search">
    <button class="sgo" type="submit">${apkSvg('search', 20)}</button>
    <input name="q" type="search" value="${esc(state.storeQuery || '')}" placeholder="بحث عن السلعة في المتجر..." aria-label="بحث في المتجر"/>
  </form>
  <div class="pgrid padtop">${items.map(productCard).join('') || emptyState(q ? 'لا نتائج لهذا البحث' : 'لا توجد منتجات في هذا المتجر بعد')}</div>`}`;
}

/* ================= السلة ================= */
export function pageCart() {
  if (!state.cart.length) {
    return `${pageHeader('السلة')}<div class="padtop">${emptyState('سلتك فارغة', 'ابدأ بإضافة منتجات من الأقسام.')}</div>
    <div class="center"><a class="btn primary" href="/" data-link>تسوّق الآن</a></div>`;
  }
  const lines = state.cart.map((l) => ({ ...l, p: find('products', l.id) })).filter((l) => l.p);
  return `${pageHeader('السلة')}
  <div class="cartlist padtop">${lines.map((l) => `<div class="cline">
      <a class="cthumb" href="/product/${l.p.id}" data-link>${l.p.image ? `<img src="${esc(l.p.image)}" alt="" loading="lazy"/>` : icon(l.p.icon || 'box', 28)}</a>
      <div class="cmeta"><b>${esc(l.p.name)}</b><small>${money(l.p.price)} • ${esc(l.p.unit || 'حبة')}</small>
        <div class="qty"><button data-action="qty" data-id="${l.id}" data-q="${l.qty - 1}" aria-label="تقليل">${icon('minus', 14)}</button><b>${l.qty}</b><button data-action="qty" data-id="${l.id}" data-q="${l.qty + 1}" aria-label="زيادة">${icon('plus', 14)}</button></div>
      </div>
      <div class="cright"><b>${money((Number(l.p.price) || 0) * l.qty)}</b><button class="del" data-action="qty" data-id="${l.id}" data-q="0" aria-label="حذف">${icon('trash', 17)}</button></div>
    </div>`).join('')}</div>
  <div class="summary"><div><span>الإجمالي (${cartCount()} عنصر)</span><b>${money(cartTotal())}</b></div>
    <button class="btn primary" data-action="checkout">${icon('check', 18)} إتمام الطلب</button></div>`;
}

/* ================= إتمام الطلب ================= */
export function pageCheckout() {
  if (!state.user) return `${pageHeader('إتمام الطلب')}${emptyState('سجّل الدخول لإتمام الطلب')}<div class="center"><a class="btn primary" href="/login" data-link>تسجيل الدخول</a></div>`;
  if (!state.cart.length) return `${pageHeader('إتمام الطلب')}${emptyState('السلة فارغة')}`;
  const s = settings() || {};
  const addr = state.address || {};
  const pays = s.payments || ['الدفع عند الاستلام'];
  const wallets = list('paymentWallets');
  const bal = Number(state.wallet || 0), tot = cartTotal();
  const byM = (m) => wallets.filter((w) => (w.method || 'purchases') === m);
  const PICO = { 'الدفع عند الاستلام': 'truck', 'محفظة إلكترونية': 'wallet', 'فيزا': 'wallet', 'ماستركارد': 'wallet', 'أبل باي': 'phone' };
  const wcard = (w) => `<label class="wcard">
      <input type="radio" name="walletId" value="${esc(w.id)}"/>
      <span class="wlogo" style="background:${esc(w.color || '#F37021')}">${esc(String(w.name || 'م').trim().charAt(0))}</span>
      <span class="wmeta"><b>${esc(w.name || '')}</b><small>${esc(w.note || '')}</small></span>
      <button type="button" class="wacc" data-action="copyacc" data-acc="${esc(w.account || '')}">${icon('receipt', 14)}<span>${esc(w.account || '')}</span></button>
    </label>`;
  const pane = (m, body) => `<div class="wpane ${state.wtab === m ? 'on' : ''}" data-wpane="${m}">${body}</div>`;
  return `${pageHeader('إتمام الطلب')}
  <form class="form padtop" data-form="order">
    <label>الاسم الكامل<input name="name" required value="${esc(addr.name || (state.user.displayName || ''))}"/></label>
    <label>رقم الجوال<input name="phone" inputmode="tel" required value="${esc(addr.phone || '')}" placeholder="7xxxxxxxx"/></label>
    <label>المدينة<input name="city" required value="${esc(addr.city || 'صنعاء')}"/></label>
    <label>العنوان التفصيلي<textarea name="address" rows="2" required>${esc(addr.address || '')}</textarea></label>
    <label>ملاحظات الطلب<textarea name="note" rows="2" placeholder="أي تفاصيل إضافية"></textarea></label>
    <fieldset class="pay"><legend>طريقة الدفع</legend>
      ${pays.map((p, i) => `<label class="radio payrow"><input type="radio" name="payment" value="${esc(p)}" ${i === 0 ? 'checked' : ''}/>
        <span class="pico">${icon(PICO[p] || 'wallet', 18)}</span><span>${esc(p)}</span></label>`).join('')}
    </fieldset>
    <div class="walletpanel" hidden>
      <div class="wbalrow"><span>${icon('wallet', 16)} رصيد المحفظة</span><b>${money(bal)}</b></div>
      ${bal >= tot && tot > 0 ? `<label class="wuse"><input type="radio" name="walletPay" value="balance"/><span>الدفع من رصيدي (${money(bal)})</span></label>` : `<a class="wuse" href="/wallet" data-link>${icon('plus', 15)} رصيدك غير كافٍ — تغذية المحفظة</a>`}
      <div class="winfo">${icon('info', 17)}<div><b>دفع محافظ إلكترونية (مشتريات)</b><small>ادفع من تطبيق محفظتك عبر «مشتريات» إلى رقم النقطة الظاهر أمامك ثم ارفع الإشعار بعد تأكيد الطلب، أو اختر «فوري» وأدخل كود الشراء.</small></div></div>
      <div class="wtabs">
        <button type="button" class="wtab ${state.wtab === 'purchases' ? 'on' : ''}" data-wtab="purchases">${icon('cart', 15)} مشتريات</button>
        <button type="button" class="wtab ${state.wtab === 'instant' ? 'on' : ''}" data-wtab="instant">${icon('bolt', 15)} فوري</button>
        <button type="button" class="wtab ${state.wtab === 'transfer' ? 'on' : ''}" data-wtab="transfer">${icon('receipt', 15)} حوالة</button>
      </div>
      ${pane('purchases', byM('purchases').map(wcard).join('') || emptyState('لا توجد محافظ مشتريات بعد'))}
      ${pane('instant', (byM('instant').map(wcard).join('') || emptyState('لا توجد محافظ فورية بعد')) + `<label>رقم هاتف المحفظة<input name="walletPhone" inputmode="tel" placeholder="7xxxxxxxx"/></label><label>كود الشراء الفوري<input name="purchaseCode" inputmode="numeric" placeholder="أدخل كود الشراء (أرقام فقط)"/></label>`)}
      ${pane('transfer', (byM('transfer').map(wcard).join('') || emptyState('لا توجد حسابات حوالة بعد')) + `<label>رقم العملية / الحوالة<input name="txref" placeholder="رقم الحوالة أو السند"/></label><label class="upl">إرفاق سند الحوالة<input type="file" accept="image/*" data-receipt/></label><div class="rcprev" id="rcprev"></div>`)}
    </div>
    <div class="summary flat"><div><span>الإجمالي (${cartCount()} عنصر)</span><b>${money(tot)}</b></div>
      <button class="btn primary" type="submit">${icon('check', 18)} تأكيد الطلب</button></div>
  </form>`;
}

/* ================= الطلبات ================= */
export function pageOrders() {
  if (!state.user) return `${pageHeader('طلباتي')}${emptyState('سجّل الدخول لعرض طلباتك')}<div class="center"><a class="btn primary" href="/login" data-link>تسجيل الدخول</a></div>`;
  const orders = state.orders || [];
  return `${pageHeader('طلباتي')}
  ${orders.length ? `<div class="orders padtop">${orders.map((o) => `<a class="oline" href="/order/${o._id}" data-link>
      <div><b>طلب #${esc(o._id.slice(-6).toUpperCase())}</b><small>${(o.items || []).length} عنصر • ${esc(o.city || '')}</small></div>
      <div class="oright"><span class="status ${esc(o.status)}">${esc(STATUS[o.status] || o.status)}</span><b>${money(o.total)}</b></div>
    </a>`).join('')}</div>` : `<div class="padtop">${emptyState('لا توجد طلبات بعد')}</div>`}`;
}
export function pageOrder(id) {
  const o = (state.orders || []).find((x) => x._id === id);
  if (!o) return `${pageHeader('تفاصيل الطلب')}${emptyState('الطلب غير موجود')}`;
  const steps = ['pending', 'confirmed', 'preparing', 'delivering', 'delivered'];
  const idx = steps.indexOf(o.status);
  return `${pageHeader('تفاصيل الطلب')}
  <div class="orderbox padtop">
    <div class="ohead"><b>طلب #${esc(id.slice(-6).toUpperCase())}</b><span class="status ${esc(o.status)}">${esc(STATUS[o.status] || o.status)}</span></div>
    ${idx >= 0 ? `<div class="track">${steps.map((s, i) => `<span class="tstep ${i <= idx ? 'on' : ''}"><i>${icon(i <= idx ? 'check' : 'dot', 14)}</i><small>${esc(STATUS[s])}</small></span>`).join('')}</div>` : ''}
    ${(o.items || []).map((i) => `<div class="oline plain"><div><b>${esc(i.name)}</b><small>${i.qty} × ${money(i.price)}</small></div><b>${money((Number(i.price) || 0) * i.qty)}</b></div>`).join('')}
    <div class="summary flat"><div><span>الإجمالي</span><b>${money(o.total)}</b></div></div>
    <p class="muteline">${icon('pin', 15)} ${esc(o.city || '')} — ${esc(o.address || '')}</p>
    <p class="muteline">${icon('phone', 15)} ${esc(o.phone || '')}</p>
    <p class="muteline">${icon('wallet', 15)} ${esc(o.payment || '')}${o.note ? ` • ${esc(o.note)}` : ''}</p>
    ${(o.walletName || o.paymentStatus) ? `<div class="wdetails">
      ${o.walletName ? `<div><span>المحفظة</span><b>${esc(o.walletName)}</b></div>` : ''}
      ${o.walletAccount ? `<div><span>رقم الإيداع</span><b>${esc(o.walletAccount)}</b></div>` : ''}
      ${o.purchaseCode ? `<div><span>كود الشراء</span><b>${esc(o.purchaseCode)}</b></div>` : ''}
      ${o.walletPhone ? `<div><span>هاتف المحفظة</span><b>${esc(o.walletPhone)}</b></div>` : ''}
      ${o.txref ? `<div><span>رقم الحوالة</span><b>${esc(o.txref)}</b></div>` : ''}
      ${o.receipt ? `<div><span>سند الحوالة</span><img class="rcimg" src="${esc(o.receipt)}" alt="سند"/></div>` : ''}
      ${o.paymentStatus ? `<div><span>حالة الدفع</span><b>${esc(PAYSTAT[o.paymentStatus] || o.paymentStatus)}</b></div>` : ''}
    </div>` : ''}
    ${o.status === 'pending' ? `<button class="btn ghost w100" data-action="cancel-order" data-id="${esc(o._id)}">${icon('x', 16)} إلغاء الطلب</button>` : ''}
  </div>`;
}

/* ================= المفضلة / العروض / ترند ================= */
export function pageFavorites() {
  const products = list('products').filter((p) => state.fav.includes(p.id));
  return `${pageHeader('المفضلة')}<div class="pgrid padtop">${products.map(productCard).join('') || emptyState('لا توجد عناصر في المفضلة')}</div>`;
}
export function pageOffers() {
  const offers = list('offers');
  const discounted = list('products').filter((p) => discount(p) > 0);
  return `${pageHeader('العروض والخصومات')}
  ${offers.length ? `<div class="oscroll padtop">${offers.map(offerCard).join('')}</div>` : ''}
  <div class="bhead"><h2>${apkImg('fire', 18)} تخفيضات</h2><span class="muted">${discounted.length} منتج</span></div>
  <div class="pgrid">${discounted.map(productCard).join('') || emptyState('لا توجد تخفيضات حالياً')}</div>`;
}
export function pageTrend() {
  const products = list('products').sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0)).slice(0, 12);
  return `${pageHeader('ترند')}
  <div class="bhead padtop"><h2>${apkImg('fire', 20)} الأكثر رواجاً الآن</h2></div>
  <div class="pgrid">${products.map(productCard).join('') || emptyState('لا توجد منتجات')}</div>`;
}

/* ================= حسابي (مطابق لشاشة التطبيق) ================= */
export function pageAccount() {
  const u = state.user;
  const rows = (items) => `<div class="mlist">${items.map((r) => `<a class="mitem" href="${r.href}" data-link>
      <span class="mico ${r.tone || ''}">${icon(r.icon, 20)}</span><span class="mt">${r.t}</span><i class="arrow">${icon('arrowL', 16)}</i></a>`).join('')}</div>`;
  return `<div class="accttop">
      <h1>حسابي</h1>
      <div class="acctcard">
        <div class="avwrap">${u && u.photoURL ? `<img src="${esc(u.photoURL)}" alt=""/>` : `<span class="av">${icon('user', 30)}</span>`}</div>
        <div class="accttxt"><b>${u ? esc(u.displayName || 'مستخدم') : 'زائر'}</b>
          <small>${u ? esc(u.email || '') : 'قم بتسجيل الدخول لتجربة أكثر تخصيصًا وسلاسة.'}</small></div>
        ${u ? `<button class="loginbtn" data-action="logout" aria-label="خروج">${icon('logout', 20)}</button>`
          : `<a class="loginbtn" href="/login" data-link aria-label="دخول">${icon('login', 20)}</a>`}
      </div>
    </div>
    <div class="acctbody">
      ${rows([{ href: '/cart', icon: 'cart', t: 'سلاتي', tone: 'pink' }, { href: '/orders', icon: 'receipt', t: 'طلباتي', tone: 'orange' }, { href: '/wallet', icon: 'wallet', t: `المحفظة — ${money(state.wallet || 0)}`, tone: 'green' }, { href: '/notifications', icon: 'bell', t: 'الإشعارات', tone: 'blue' }])}
      <h4>المعلومات الأساسية</h4>
      ${rows([{ href: '/address', icon: 'pin', t: 'عنواني', tone: 'orange' }, { href: '/settings', icon: 'settings', t: 'إعدادات', tone: 'violet' }])}
      <h4>الأرباح</h4>
      ${rows([{ href: '/merchant', icon: 'store', t: 'متجري (لوحة التاجر)', tone: 'amber' }])}
      ${rows([{ href: '/join/courier', icon: 'users', t: 'انضم كمندوب توصيل', tone: 'green' }, { href: '/join/store', icon: 'store', t: 'فتح متجر', tone: 'amber' }])}
      <h4>المزيد</h4>
      ${rows([{ href: '/favorites', icon: 'heart', t: 'المفضلة', tone: 'pink' }, { href: '/offers', icon: 'tag', t: 'العروض', tone: 'orange' }, { href: '/p/about', icon: 'info', t: 'من نحن', tone: 'blue' }, { href: '/p/privacy', icon: 'shield', t: 'سياسة الخصوصية', tone: 'green' }])}
      ${state.isAdmin ? `<a class="adminlink" href="https://souqyemen-admin.web.app" target="_blank" rel="noopener">${icon('settings', 18)} لوحة الإدارة</a>` : ''}
      <p class="ver">سوقنا اليمني • الإصدار 1.0.4</p>
    </div>`;
}

/* ================= عنواني / الإعدادات ================= */
export function pageAddress() {
  if (!state.user) return `${pageHeader('عنواني')}${emptyState('سجّل الدخول لإدارة عناوينك')}<div class="center"><a class="btn primary" href="/login" data-link>تسجيل الدخول</a></div>`;
  const a = state.address || {};
  return `${pageHeader('عنواني')}
  <form class="form padtop" data-form="address">
    <label>الاسم<input name="name" value="${esc(a.name || state.user.displayName || '')}" required/></label>
    <label>رقم الجوال<input name="phone" inputmode="tel" value="${esc(a.phone || '')}" required placeholder="7xxxxxxxx"/></label>
    <label>المدينة<input name="city" value="${esc(a.city || 'صنعاء')}" required/></label>
    <label>العنوان<textarea name="address" rows="2">${esc(a.address || '')}</textarea></label>
    <button class="btn primary w100" type="submit">${icon('check', 18)} حفظ العنوان</button>
  </form>`;
}
export function pageSettings() {
  const s = settings() || {};
  return `${pageHeader('إعدادات')}
  <div class="acctbody padtop">
    <div class="mlist">
      <a class="mitem" href="/p/about" data-link><span class="mico blue">${icon('info', 20)}</span><span class="mt">عن ${esc(s.siteName || 'سوقنا اليمني')}</span><i class="arrow">${icon('arrowL', 16)}</i></a>
      <a class="mitem" href="/p/terms" data-link><span class="mico orange">${icon('doc', 20)}</span><span class="mt">الشروط والأحكام</span><i class="arrow">${icon('arrowL', 16)}</i></a>
      <a class="mitem" href="/p/privacy" data-link><span class="mico green">${icon('shield', 20)}</span><span class="mt">سياسة الخصوصية</span><i class="arrow">${icon('arrowL', 16)}</i></a>
      <a class="mitem" href="/p/help" data-link><span class="mico violet">${icon('phone', 20)}</span><span class="mt">الدعم والمساعدة</span><i class="arrow">${icon('arrowL', 16)}</i></a>
    </div>
    <p class="muted center">${esc(s.supportHours || '')}</p>
  </div>`;
}

/* ================= المصادقة ================= */
export function pageAuth(mode) {
  return `${pageHeader(mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب')}
  <form class="form authform" data-form="${mode}">
    ${mode === 'signup' ? `<label>الاسم الكامل<input name="name" required autocomplete="name"/></label>` : ''}
    <label>البريد الإلكتروني<input name="email" type="email" required autocomplete="email"/></label>
    <label>كلمة المرور<input name="password" type="password" required minlength="6" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}"/></label>
    <button class="btn primary w100" type="submit">${mode === 'login' ? 'دخول' : 'إنشاء الحساب'}</button>
    <p class="muted center">${mode === 'login' ? 'ليس لديك حساب؟ <a href="/signup" data-link>سجّل الآن</a>' : 'لديك حساب؟ <a href="/login" data-link>تسجيل الدخول</a>'}</p>
  </form>`;
}

/* ================= الصفحات النصية ================= */
export function pageContent(id) {
  const p = find('pages', id);
  if (!p) return emptyState('الصفحة غير موجودة') + backHome();
  return `${pageHeader(p.title)}<div class="content padtop">${(p.body || '').split('\n').map((l) => l.trim() ? `<p>${esc(l)}</p>` : '').join('')}</div>`;
}
export function backHome() { return `<div class="center"><a class="btn primary" href="/" data-link>العودة للرئيسية</a></div>`; }
