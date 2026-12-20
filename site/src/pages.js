import { icon } from './icons.js';
import {
  state, list, find, settings, esc, money, discount, cartCount, cartTotal,
  navigate, rerender, addToCart, setQty, toggleFav, toast, submitOrder, cancelOrder,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, updateProfile,
  saveAddress, loadOrders
} from './core.js';
import {
  pageHeader, searchBar, doorChips, productCard, categoryTile, subTile, storeCard,
  emptyState, offerCard, logo
} from './ui.js';

const STATUS = {
  pending: 'قيد المراجعة', confirmed: 'تم التأكيد', preparing: 'قيد التجهيز',
  delivering: 'في الطريق', delivered: 'تم التوصيل', cancelled: 'ملغي'
};

/* ================= categories (الفئات) ================= */
export function pageCategories() {
  const cats = list('categories');
  const activeCat = state.catId || (cats[0] && cats[0].id) || '';
  const cat = find('categories', activeCat);
  const subs = list('subCategories').filter((s) => s.categoryId === activeCat);
  const products = list('products').filter((p) => p.categoryId === activeCat || subs.some((s) => s.id === p.subCategoryId));
  const stores = list('stores').filter((s) => (s.categoryIds || []).includes(activeCat) || s.categoryId === activeCat);
  return `${pageHeader('الفئات', false)}
  <div class="pad">${searchBar('البحث عن منتج ..')}</div>
  <div class="catchips">${cats.map((c) => `<button class="catchip ${c.id === activeCat ? 'on' : ''}" data-action="cat" data-id="${c.id}">
      ${c.image ? `<img src="${esc(c.image)}" alt=""/>` : `<i>${icon(c.icon || 'tag', 18)}</i>`}<span>${esc(c.name)}</span></button>`).join('')}</div>
  ${subs.length ? `<div class="subtiles">${subs.map(subTile).join('')}</div>` : ''}
  <div class="segbar">
    <button class="seg ${state.tab === 'products' ? 'on' : ''}" data-action="tab" data-tab="products">${icon('mall', 17)} المنتجات (${products.length})</button>
    <button class="seg ${state.tab === 'stores' ? 'on' : ''}" data-action="tab" data-tab="stores">${icon('store', 17)} المتاجر (${stores.length})</button>
  </div>
  ${state.tab === 'stores'
    ? `<div class="scards">${stores.map(storeCard).join('') || emptyState('لا توجد متاجر في هذا القسم بعد')}</div>`
    : `<div class="pgrid">${products.map(productCard).join('') || emptyState('لا توجد منتجات في هذا القسم بعد', cat ? `القسم: ${cat.name}` : '')}</div>`}
  <div class="padtop">${emptyStateIf(cat)}</div>`;
}
function emptyStateIf() { return ''; }

/* ================= sub category ================= */
export function pageSub(id) {
  const sc = find('subCategories', id);
  if (!sc) return emptyState('القسم الفرعي غير موجود') + backHome();
  const products = list('products').filter((p) => p.subCategoryId === id);
  return `${pageHeader(sc.name)}<div class="pgrid padtop">${products.map(productCard).join('') || emptyState('لا توجد منتجات هنا بعد')}</div>`;
}

/* ================= door / category ================= */
export function pageDoor(id) {
  const d = find('doors', id);
  if (!d) return emptyState('الباب غير موجود') + backHome();
  const cats = list('categories').filter((c) => c.doorId === id);
  const products = list('products').filter((p) => p.doorId === id || cats.some((c) => c.id === p.categoryId));
  return `${pageHeader(d.name)}
  <div class="doorhero" style="--c:${esc(d.color || '#F2631C')}">
    <span class="dh-ico">${icon(d.icon || 'cart', 30)}</span>
    <div><small>${esc(d.title || '')}</small><h2>${esc(d.name)}${d.alias ? ` <em>${esc(d.alias)}</em>` : ''}</h2><p>${esc(d.desc || '')}</p></div>
  </div>
  ${cats.length ? `<div class="catchips">${cats.map((c) => `<a class="catchip" href="/category/${c.id}" data-link>${c.image ? `<img src="${esc(c.image)}" alt=""/>` : `<i>${icon(c.icon || 'tag', 18)}</i>`}<span>${esc(c.name)}</span></a>`).join('')}</div>` : ''}
  <div class="pgrid padtop">${products.map(productCard).join('') || emptyState('لا توجد منتجات في هذا الباب بعد')}</div>`;
}

export function pageCategory(id) {
  const c = find('categories', id);
  if (!c) return emptyState('التصنيف غير موجود') + backHome();
  state.catId = id;
  const subs = list('subCategories').filter((s) => s.categoryId === id);
  const products = list('products').filter((p) => p.categoryId === id);
  return `${pageHeader(c.name)}
  ${subs.length ? `<div class="subtiles">${subs.map(subTile).join('')}</div>` : ''}
  <div class="pgrid padtop">${products.map(productCard).join('') || emptyState('لا توجد منتجات في هذا التصنيف')}</div>`;
}

/* ================= product ================= */
export function pageProduct(id) {
  const p = find('products', id);
  if (!p) return emptyState('المنتج غير موجود') + backHome();
  const cat = find('categories', p.categoryId), door = find('doors', p.doorId);
  const d = discount(p);
  const related = list('products').filter((x) => x.id !== p.id && (x.categoryId === p.categoryId || x.doorId === p.doorId)).slice(0, 8);
  const st = p.storeName || (p.storeId ? (find('stores', p.storeId) || {}).name : '');
  return `${pageHeader('تفاصيل المنتج')}
  <div class="pdwrap">
    <div class="pdmedia">
      ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}"/>` : `<span class="pico">${icon(p.icon || 'box', 84)}</span>`}
      ${d ? `<span class="pct">${d}%<b>${icon('percent', 11)}</b></span>` : ''}
      <button class="heart ${state.fav.includes(p.id) ? 'on' : ''}" data-action="fav" data-id="${p.id}">${icon('heart', 19)}</button>
    </div>
    <div class="pdinfo">
      <h1>${esc(p.name)}</h1>
      <div class="pdmeta">
        ${st ? `<span>${icon('store', 14)}${esc(st)}</span>` : ''}
        <span>${icon('truck', 14)}${esc(p.deliveryTime || '30-60 دقيقة')}</span>
        <span>${esc(p.unit || 'حبة')}</span>
        ${p.rating ? `<span>${icon('star', 14)}${esc(p.rating)}</span>` : ''}
      </div>
      <div class="pdprice">${p.price != null ? `<b>${money(p.price)}</b>` : `<b class="tbd">يُحدد لاحقاً</b>`}${p.oldPrice ? `<s>${money(p.oldPrice)}</s>` : ''}${d ? `<i>وفّر ${d}%</i>` : ''}</div>
      ${p.desc ? `<p class="pddesc">${esc(p.desc)}</p>` : ''}
      <button class="btn primary w100" data-action="add" data-id="${p.id}">${icon('cart', 19)} أضف إلى السلة</button>
      <ul class="perks">${(settings().payments || []).map((x) => `<li>${icon('check', 15)}${esc(x)}</li>`).join('')}</ul>
    </div>
  </div>
  ${related.length ? `<div class="bhead padtop"><h2>منتجات مشابهة</h2></div><div class="pgrid">${related.map(productCard).join('')}</div>` : ''}`;
}

/* ================= search ================= */
export function pageSearch() {
  const q = (state.route.q || '').trim().toLowerCase();
  const products = list('products').filter((p) => !q || (p.name || '').toLowerCase().includes(q) || (p.desc || '').toLowerCase().includes(q));
  const stores = list('stores').filter((s) => q && (s.name || '').toLowerCase().includes(q));
  return `${pageHeader('البحث')}
  <div class="pad">${searchBar('ابحث عن منتج أو متجر ...')}</div>
  ${stores.length ? `<div class="bhead"><h2>المتاجر</h2></div><div class="scards">${stores.map(storeCard).join('')}</div>` : ''}
  <div class="bhead"><h2>${q ? `نتائج «${esc(state.route.q)}»` : 'كل المنتجات'}</h2><span class="muted">${products.length} منتج</span></div>
  <div class="pgrid">${products.map(productCard).join('') || emptyState('لا توجد نتائج مطابقة')}</div>`;
}

/* ================= stores ================= */
export function pageStores() {
  const stores = list('stores');
  return `${pageHeader('المتاجر')}
  ${stores.length ? `<div class="scards padtop">${stores.map(storeCard).join('')}</div>`
    : `<div class="padtop">${emptyState('لم تُضف متاجر بعد', 'أضف المتاجر من لوحة الإدارة لتظهر هنا.')}</div>`}`;
}
export function pageStore(id) {
  const st = find('stores', id);
  if (!st) return emptyState('المتجر غير موجود') + backHome();
  const products = list('products').filter((p) => p.storeId === id);
  return `${pageHeader(st.name)}
  <div class="doorhero" style="--c:#F2631C"><span class="dh-ico">${icon('store', 28)}</span>
    <div><h2>${esc(st.name)}</h2><p>${esc(st.desc || '')}</p></div></div>
  <div class="pgrid padtop">${products.map(productCard).join('') || emptyState('لا توجد منتجات لهذا المتجر بعد')}</div>`;
}

/* ================= cart ================= */
export function pageCart() {
  if (!state.cart.length) return `${pageHeader('السلة')}<div class="padtop">${emptyState('سلتك فارغة', 'ابدأ بإضافة منتجات من الأقسام.')}</div><div class="center"><a class="btn primary" href="/" data-link>تسوّق الآن</a></div>`;
  const lines = state.cart.map((l) => ({ ...l, p: find('products', l.id) })).filter((l) => l.p);
  return `${pageHeader('السلة')}
  <div class="cartlist padtop">${lines.map((l) => `<div class="cline">
      <a class="cthumb" href="/product/${l.p.id}" data-link>${l.p.image ? `<img src="${esc(l.p.image)}" alt=""/>` : icon(l.p.icon || 'box', 28)}</a>
      <div class="cmeta"><b>${esc(l.p.name)}</b><small>${money(l.p.price)} • ${esc(l.p.unit || 'حبة')}</small>
        <div class="qty"><button data-action="qty" data-id="${l.id}" data-q="${l.qty - 1}">${icon('minus', 15)}</button><b>${l.qty}</b><button data-action="qty" data-id="${l.id}" data-q="${l.qty + 1}">${icon('plus', 15)}</button></div>
      </div>
      <div class="cright"><b>${money((Number(l.p.price) || 0) * l.qty)}</b><button class="del" data-action="qty" data-id="${l.id}" data-q="0">${icon('trash', 17)}</button></div>
    </div>`).join('')}</div>
  <div class="summary"><div><span>الإجمالي</span><b>${money(cartTotal())}</b></div>
    <button class="btn primary" data-action="checkout">${icon('check', 18)} إتمام الطلب</button></div>`;
}

/* ================= checkout ================= */
export function pageCheckout() {
  if (!state.user) return `${pageHeader('إتمام الطلب')}${emptyState('سجّل الدخول لإتمام الطلب')}<div class="center"><a class="btn primary" href="/login" data-link>تسجيل الدخول</a></div>`;
  if (!state.cart.length) return `${pageHeader('إتمام الطلب')}${emptyState('السلة فارغة')}`;
  const s = settings() || {};
  const addr = state.address || {};
  return `${pageHeader('إتمام الطلب')}
  <form class="form padtop" data-form="order">
    <label>الاسم الكامل<input name="name" required value="${esc(addr.name || state.user.displayName || '')}"/></label>
    <label>رقم الجوال<input name="phone" inputmode="tel" required value="${esc(addr.phone || '')}" placeholder="7xxxxxxxx"/></label>
    <label>المدينة<input name="city" required value="${esc(addr.city || 'صنعاء')}"/></label>
    <label>العنوان التفصيلي<textarea name="address" rows="2" required>${esc(addr.address || '')}</textarea></label>
    <label>ملاحظات الطلب<textarea name="note" rows="2" placeholder="أي تفاصيل إضافية"></textarea></label>
    <fieldset class="pay"><legend>طريقة الدفع</legend>
      ${(s.payments || ['الدفع عند الاستلام']).map((p, i) => `<label class="radio"><input type="radio" name="payment" value="${esc(p)}" ${i === 0 ? 'checked' : ''}/><span>${esc(p)}</span></label>`).join('')}
    </fieldset>
    <div class="summary flat"><div><span>الإجمالي (${cartCount()} عنصر)</span><b>${money(cartTotal())}</b></div>
      <button class="btn primary" type="submit">${icon('check', 18)} تأكيد الطلب</button></div>
  </form>`;
}

/* ================= orders ================= */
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
  return `${pageHeader('تفاصيل الطلب')}
  <div class="orderbox padtop">
    <div class="ohead"><b>طلب #${esc(id.slice(-6).toUpperCase())}</b><span class="status ${esc(o.status)}">${esc(STATUS[o.status] || o.status)}</span></div>
    ${(o.items || []).map((i) => `<div class="oline plain"><div><b>${esc(i.name)}</b><small>${i.qty} × ${money(i.price)}</small></div><b>${money((Number(i.price) || 0) * i.qty)}</b></div>`).join('')}
    <div class="summary flat"><div><span>الإجمالي</span><b>${money(o.total)}</b></div></div>
    <p class="muteline">${icon('pin', 15)} ${esc(o.city || '')} — ${esc(o.address || '')}</p>
    <p class="muteline">${icon('phone', 15)} ${esc(o.phone || '')}</p>
    <p class="muteline">${icon('wallet', 15)} ${esc(o.payment || '')}${o.note ? ` • ${esc(o.note)}` : ''}</p>
    ${o.status === 'pending' ? `<button class="btn ghost w100" data-action="cancel-order" data-id="${esc(o._id)}">${icon('x', 16)} إلغاء الطلب</button>` : ''}
  </div>`;
}

/* ================= favourites / offers / trend ================= */
export function pageFavorites() {
  const products = list('products').filter((p) => state.fav.includes(p.id));
  return `${pageHeader('المفضلة')}<div class="pgrid padtop">${products.map(productCard).join('') || emptyState('لا توجد عناصر في المفضلة')}</div>`;
}
export function pageOffers() {
  const offers = list('offers');
  const discounted = list('products').filter((p) => discount(p) > 0);
  return `${pageHeader('العروض والخصومات')}
  ${offers.length ? `<div class="oscroll padtop">${offers.map(offerCard).join('')}</div>` : ''}
  <div class="bhead"><h2>تخفيضات</h2><span class="muted">${discounted.length} منتج</span></div>
  <div class="pgrid">${discounted.map(productCard).join('') || emptyState('لا توجد تخفيضات حالياً')}</div>`;
}
export function pageTrend() {
  const products = list('products').sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0)).slice(0, 12);
  return `${pageHeader('ترند')}
  <div class="bhead padtop"><h2>الأكثر رواجاً الآن</h2></div>
  <div class="pgrid">${products.map(productCard).join('') || emptyState('لا توجد منتجات')}</div>`;
}

/* ================= account ================= */
export function pageAccount() {
  const u = state.user;
  const rows = (items) => `<div class="mlist">${items.map((r) => `<a class="mitem" href="${r.href}" data-link>${icon(r.icon, 21)}<span>${r.t}</span><i>${icon('arrowR', 16)}</i></a>`).join('')}</div>`;
  return `<div class="accttop">
      <h1>حسابي</h1>
      <div class="acctcard">
        <div class="avwrap">${u && u.photoURL ? `<img src="${esc(u.photoURL)}" alt=""/>` : `<span class="av">${icon('user', 34)}</span>`}</div>
        <div class="accttxt"><b>${u ? esc(u.displayName || 'مستخدم') : 'زائر'}</b>
          <small>${u ? esc(u.email || '') : 'قم بتسجيل الدخول لتجربة أكثر تخصيصًا وسلاسة.'}</small></div>
        ${u ? `<button class="loginbtn" data-action="logout" aria-label="خروج">${icon('logout', 21)}</button>`
          : `<a class="loginbtn" href="/login" data-link aria-label="دخول">${icon('login', 21)}</a>`}
      </div>
    </div>
    <div class="acctbody">
      ${rows([{ href: '/cart', icon: 'cart', t: 'سلاتي' }, { href: '/orders', icon: 'receipt', t: 'طلباتي' }, { href: '/p/help', icon: 'chat', t: 'المنتدى' }])}
      <h4>المعلومات الأساسية</h4>
      ${rows([{ href: '/address', icon: 'pin', t: 'عنواني' }, { href: '/settings', icon: 'settings', t: 'إعدادات' }])}
      <h4>الأرباح</h4>
      ${rows([{ href: '/p/help', icon: 'users', t: 'انضم كمندوب توصيل' }, { href: '/p/help', icon: 'store', t: 'فتح متجر' }])}
      <h4>المزيد</h4>
      ${rows([{ href: '/favorites', icon: 'heart', t: 'المفضلة' }, { href: '/offers', icon: 'tag', t: 'العروض' }, { href: '/p/about', icon: 'info', t: 'من نحن' }, { href: '/p/privacy', icon: 'doc', t: 'سياسة الخصوصية' }])}
      ${state.isAdmin ? `<a class="adminlink" href="https://souqyemen-admin.web.app" target="_blank" rel="noopener">${icon('settings', 18)} لوحة الإدارة</a>` : ''}
    </div>`;
}

/* ================= address / settings ================= */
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
      <a class="mitem" href="/p/about" data-link>${icon('info', 21)}<span>عن ${esc(s.siteName || 'سوقنا اليمني')}</span><i>${icon('arrowR', 16)}</i></a>
      <a class="mitem" href="/p/terms" data-link>${icon('doc', 21)}<span>الشروط والأحكام</span><i>${icon('arrowR', 16)}</i></a>
      <a class="mitem" href="/p/privacy" data-link>${icon('shield', 21)}<span>سياسة الخصوصية</span><i>${icon('arrowR', 16)}</i></a>
      <a class="mitem" href="/p/help" data-link>${icon('phone', 21)}<span>الدعم والمساعدة</span><i>${icon('arrowR', 16)}</i></a>
    </div>
    <p class="muted center">${esc(s.supportHours || '')}</p>
  </div>`;
}

/* ================= auth ================= */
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

/* ================= content pages ================= */
export function pageContent(id) {
  const p = find('pages', id);
  if (!p) return emptyState('الصفحة غير موجودة') + backHome();
  return `${pageHeader(p.title)}<div class="content padtop">${(p.body || '').split('\n').map((l) => l.trim() ? `<p>${esc(l)}</p>` : '').join('')}</div>`;
}
export function backHome() { return `<div class="center"><a class="btn primary" href="/" data-link>العودة للرئيسية</a></div>`; }
