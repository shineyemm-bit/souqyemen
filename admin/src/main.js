import './styles.css';
import { initializeApp } from 'firebase/app';
import {
  getFirestore, collection, getDocs, addDoc, setDoc, doc, deleteDoc, updateDoc,
  query, orderBy, where, serverTimestamp, getDoc, increment
} from 'firebase/firestore';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyC8DEN85lUjBEYAVoWR0EtO9ZnXYQqIQNE',
  authDomain: 'souqyemen.firebaseapp.com',
  projectId: 'souqyemen',
  storageBucket: 'souqyemen.firebasestorage.app',
  messagingSenderId: '322184007472',
  appId: '1:322184007472:web:17cec5a1203057b47482f5'
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const SITE = 'https://souqyemen.web.app';

/* collections exposed in the admin */
const COLLECTIONS = [
  { id: 'products', label: 'المنتجات', icon: '📦', fields: ['name', 'price', 'oldPrice', 'unit', 'deliveryTime', 'storeName', 'storeId', 'doorId', 'categoryId', 'subCategoryId', 'badge', 'rating', 'image', 'icon', 'desc', 'popular', 'flash', 'order', 'active'], cols: ['name', 'price', 'oldPrice', 'unit', 'categoryId', 'order', 'active'] },
  { id: 'categories', label: 'التصنيفات', icon: '🏷️', fields: ['name', 'icon', 'image', 'doorId', 'tint', 'order', 'active'], cols: ['name', 'doorId', 'image', 'order', 'active'] },
  { id: 'subCategories', label: 'الأقسام الفرعية', icon: '🧱', fields: ['name', 'icon', 'image', 'categoryId', 'order', 'active'], cols: ['name', 'categoryId', 'icon', 'order', 'active'] },
  { id: 'doors', label: 'أبواب السوق', icon: '🚪', fields: ['name', 'alias', 'title', 'tagline', 'desc', 'cta', 'icon', 'color', 'order', 'active'], cols: ['name', 'alias', 'icon', 'color', 'order', 'active'] },
  { id: 'stores', label: 'المتاجر والمطاعم', icon: '🏪', fields: ['name', 'desc', 'category', 'icon', 'logo', 'phone', 'doorId', 'rating', 'deliveryTime', 'order', 'active'], cols: ['name', 'category', 'doorId', 'ownerId', 'order', 'active'] },
  { id: 'branches', label: 'الفروع', icon: '📍', fields: ['name', 'storeId', 'city', 'area', 'address', 'phone', 'hours', 'icon', 'order', 'active'], cols: ['name', 'storeId', 'city', 'area', 'order', 'active'] },
  { id: 'banners', label: 'البنرات والسلايدر', icon: '🖼️', fields: ['title', 'subtitle', 'cta', 'link', 'code', 'image', 'icon', 'featured', 'order', 'active'], cols: ['title', 'code', 'link', 'order', 'active'] },
  { id: 'offers', label: 'العروض والخصومات', icon: '🎁', fields: ['title', 'subtitle', 'code', 'badge', 'percent', 'priceLabel', 'items', 'image', 'price', 'oldPrice', 'link', 'order', 'active'], cols: ['title', 'badge', 'percent', 'active'] },
  { id: 'navItems', label: 'شريط التنقل السفلي', icon: '📱', fields: ['label', 'icon', 'path', 'order', 'active'], cols: ['label', 'path', 'icon', 'order', 'active'] },
  { id: 'homeSections', label: 'أقسام الصفحة الرئيسية', icon: '🧩', fields: ['title', 'order', 'active'], cols: ['title', 'order', 'active'] },
  { id: 'features', label: 'المزايا', icon: '⭐', fields: ['num', 'title', 'desc', 'icon', 'order', 'active'], cols: ['title', 'icon', 'order', 'active'] },
  { id: 'steps', label: 'خطوات الاستخدام', icon: '👣', fields: ['num', 'title', 'desc', 'order', 'active'], cols: ['num', 'title', 'order', 'active'] },
  { id: 'values', label: 'قيمنا', icon: '💛', fields: ['num', 'title', 'desc', 'order', 'active'], cols: ['num', 'title', 'order', 'active'] },
  { id: 'faqs', label: 'الأسئلة الشائعة', icon: '❓', fields: ['q', 'a', 'order', 'active'], cols: ['q', 'order', 'active'] },
  { id: 'pages', label: 'الصفحات', icon: '📄', fields: ['title', 'body', 'order', 'active'], cols: ['title', 'order', 'active'] },
  { id: 'walletRequests', label: 'طلبات تغذية المحفظة', icon: '💰', fields: null, cols: ['userId', 'amount', 'walletName', 'method', 'status'] },
  { id: 'paymentWallets', label: 'المحافظ الإلكترونية', icon: '📲', fields: ['name', 'account', 'note', 'color', 'logo', 'method', 'order', 'active'], cols: ['name', 'account', 'method', 'order', 'active'] },
  { id: 'orders', label: 'الطلبات', icon: '🧾', fields: null, cols: ['name', 'phone', 'city', 'total', 'status'] },
  { id: 'users', label: 'المستخدمون', icon: '👥', fields: null, cols: ['name', 'email', 'role'] },
  { id: 'applications', label: 'طلبات الانضمام', icon: '📨', fields: null, cols: ['type', 'name', 'phone', 'storeName', 'status'] },
  { id: 'notifications', label: 'الإشعارات', icon: '🔔', fields: ['title', 'body', 'type', 'userId', 'link', 'read', 'active'], cols: ['title', 'body', 'userId', 'type'] }
];
const STATUS = [
  ['pending', 'قيد المراجعة'], ['confirmed', 'تم التأكيد'], ['preparing', 'قيد التجهيز'],
  ['delivering', 'في الطريق'], ['delivered', 'تم التوصيل'], ['cancelled', 'ملغي']
];

const state = { user: null, isAdmin: false, col: 'products', docs: [], edit: null, busy: false, refs: {} };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const el = (id) => document.getElementById(id);

let toastTimer;
function toast(m) {
  let t = el('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = m; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}


/* ---------------- تسميات عربية وقوائم منسدلة مترابطة ---------------- */
const LABELS = { name: 'الاسم', title: 'العنوان', desc: 'الوصف', body: 'المحتوى', a: 'الجواب', q: 'السؤال', subtitle: 'العنوان الفرعي', price: 'السعر', oldPrice: 'السعر قبل الخصم', unit: 'الوحدة', deliveryTime: 'مدة التوصيل', storeName: 'اسم المتجر', storeId: 'المتجر', doorId: 'الباب', categoryId: 'القسم الرئيسي', subCategoryId: 'القسم الفرعي', badge: 'الشارة', rating: 'التقييم', image: 'رابط الصورة', icon: 'الأيقونة', order: 'الترتيب', tint: 'لون الخلفية', logo: 'الشعار', cover: 'صورة الغلاف', phone: 'رقم التواصل', city: 'المدينة', area: 'الحي / الشارع', address: 'العنوان التفصيلي', hours: 'ساعات العمل', alias: 'الاسم اللاتيني', tagline: 'الشعار النصي', color: 'اللون', cta: 'نص الزر', link: 'الرابط', code: 'الكود', percent: 'نسبة الخصم', priceLabel: 'نص السعر', items: 'عناصر العرض — سطر لكل عنصر', label: 'التسمية', path: 'المسار', num: 'الرقم', type: 'النوع', userId: 'المستخدم', read: 'مقروء', featured: 'مميز', q2: '', stock: 'المخزون' };
const SELECTS = { doorId: 'doors', categoryId: 'categories', subCategoryId: 'subCategories', storeId: 'stores' };
async function loadRefs() {
  const r = {};
  for (const c of ['doors', 'categories', 'subCategories', 'stores']) {
    try { const s = await getDocs(collection(db, c)); r[c] = s.docs.map((x) => ({ _id: x.id, ...x.data() })); }
    catch { r[c] = []; }
  }
  state.refs = r;
}

/* ---------------- auth ---------------- */
function loginView(err = '') {
  el('app').innerHTML = `<div class="login">
    <div class="card">
      <h1>لوحة إدارة سوقنا اليمني</h1>
      <p class="muted">الدخول مخصص للمشرفين • <a href="${SITE}" target="_blank" rel="noopener">زيارة الموقع</a></p>
      <form id="lf">
        <label>البريد الإلكتروني<input id="email" type="email" required autocomplete="email" /></label>
        <label>كلمة المرور<input id="pw" type="password" required autocomplete="current-password" /></label>
        ${err ? `<p class="err">${esc(err)}</p>` : ''}
        <button class="btn primary w100" type="submit">تسجيل الدخول</button>
      </form>
    </div></div>`;
  el('lf').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await signInWithEmailAndPassword(auth, el('email').value, el('pw').value); }
    catch (x) {
      const map = { 'auth/invalid-credential': 'بيانات غير صحيحة', 'auth/user-not-found': 'المستخدم غير موجود', 'auth/wrong-password': 'كلمة المرور خاطئة', 'auth/too-many-requests': 'محاولات كثيرة، حاول لاحقاً' };
      loginView(map[x.code] || x.message);
    }
  });
}
function noAccess() {
  el('app').innerHTML = `<div class="login"><div class="card">
    <h1>لا تملك صلاحية المشرف</h1>
    <p class="muted">الحساب <b>${esc(state.user?.email || '')}</b> مسجّل لكنه غير موجود في مجموعة admins.</p>
    <button class="btn ghost w100" id="out">تسجيل الخروج</button></div></div>`;
  el('out').addEventListener('click', () => signOut(auth));
}


/* ترشيح القسم الفرعي عند تغيير القسم الرئيسي */
document.addEventListener('change', (e) => {
  const sel = e.target.closest ? e.target.closest('select[name="categoryId"]') : null; if (!sel) return;
  const form = sel.closest('form'); if (!form) return;
  const sub = form.querySelector('select[name="subCategoryId"]'); if (!sub) return;
  let rows = []; try { rows = JSON.parse(sub.dataset.opts || '[]'); } catch {}
  const f = rows.filter((r) => !sel.value || r[2] === sel.value);
  sub.innerHTML = '<option value="">— بدون —</option>' + f.map((r) => `<option value="${esc(r[0])}">${esc(r[1])}</option>`).join('');
});

/* ---------------- shell ---------------- */
function shell() {
  const c = COLLECTIONS.find((x) => x.id === state.col) || COLLECTIONS[0];
  el('app').innerHTML = `<header class="bar">
      <div class="brand">لوحة إدارة <b>سوقنا اليمني</b></div>
      <div class="bar-right"><a href="${SITE}" target="_blank" rel="noopener" class="btn ghost sm">فتح الموقع ↗</a>
        <span class="who">${esc(state.user?.email || '')}</span>
        <button class="btn ghost sm" id="logout">خروج</button></div>
    </header>
    <div class="layout">
      <aside class="side">
        ${COLLECTIONS.map((x) => `<button class="sitem ${x.id === state.col ? 'on' : ''}" data-col="${x.id}"><span>${x.icon}</span>${esc(x.label)}<i>${x.count ?? ''}</i></button>`).join('')}
        <button class="sitem" data-settings="1"><span>⚙️</span>إعدادات الموقع</button>
      </aside>
      <main class="content" id="content"></main>
    </div>`;
  el('logout').addEventListener('click', () => signOut(auth));
  document.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => { state.col = b.dataset.col; state.edit = null; loadCol(); }));
  document.querySelector('[data-settings]').addEventListener('click', () => { state.col = 'settings'; state.edit = null; loadCol(); });
  renderContent(c);
}

function renderContent(c) {
  const box = el('content');
  if (state.col === 'settings') return renderSettings(box);
  if (state.col === 'orders') return renderOrders(box);
  if (state.col === 'applications') return renderApplications(box);
  if (state.col === 'walletRequests') return renderWalletRequests(box);
  const rows = state.docs.filter((d) => (typeof d.order === 'number' && typeof state.edit?.order === 'number' ? true : true));
  box.innerHTML = `<div class="chead">
      <div><h2>${c.icon} ${esc(c.label)}</h2><span class="muted">${state.docs.length} عنصر</span></div>
      <button class="btn primary" id="add">＋ إضافة جديد</button>
    </div>
    ${state.edit ? editForm(c) : ''}
    <div class="tablewrap"><table>
      <thead><tr><th>ID</th>${c.cols.map((k) => `<th>${esc(k)}</th>`).join('')}<th>إجراءات</th></tr></thead>
      <tbody>${state.docs.map((d) => `<tr>
        <td class="id">${esc(d._id)}</td>
        ${c.cols.map((k) => `<td>${cell(k, d[k])}</td>`).join('')}
        <td class="acts"><button data-edit="${esc(d._id)}">تعديل</button><button data-del="${esc(d._id)}" class="danger">حذف</button></td>
      </tr>`).join('') || `<tr><td colspan="${c.cols.length + 2}" class="muted center">لا توجد عناصر</td></tr>`}</tbody>
    </table></div>`;
  el('add').addEventListener('click', () => { state.edit = { _new: true }; renderContent(c); });
  box.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => {
    state.edit = state.docs.find((d) => d._id === b.dataset.edit); renderContent(c);
  }));
  box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm(`حذف ${b.dataset.del} نهائياً؟`)) return;
    try { await deleteDoc(doc(db, state.col, b.dataset.del)); toast('تم الحذف'); await loadCol(); }
    catch (x) { toast('فشل الحذف: ' + x.message); }
  }));
  const f = el('editform');
  if (f) f.addEventListener('submit', saveEdit);
}
function cell(k, v) {
  if (k === 'active') return v === false ? '<span class="pill off">مخفي</span>' : '<span class="pill on">ظاهر</span>';
  if (k === 'status') { const s = STATUS.find((x) => x[0] === v); return `<span class="pill st ${esc(v)}">${esc(s ? s[1] : v || '')}</span>`; }
  if (k === 'color') return `<i class="sw" style="background:${esc(v || '#ccc')}"></i>${esc(v || '')}`;
  const t = String(v ?? '');
  return esc(t.length > 46 ? t.slice(0, 46) + '…' : t);
}
function editForm(c) {
  const d = state.edit._new ? { _id: '', order: state.docs.length + 1, active: true } : state.edit;
  return `<form class="editform" id="editform">
    <div class="ehead"><b>${d._new ? 'عنصر جديد' : `تعديل: ${esc(d._id)}`}</b>
      <button type="button" class="btn ghost sm" id="cancelEdit">إلغاء</button></div>
    ${d._new ? `<label>المعرّف (ID)<input name="_id" required pattern="[A-Za-z0-9_-]+" placeholder="my-item" /></label>` : ''}
    ${c.fields.map((k) => {
      const v = d[k];
      const lab = LABELS[k] || k;
      if (k === 'active') return `<label class="row"><input type="checkbox" name="active" ${v === false ? '' : 'checked'} /><span>ظاهر في الموقع</span></label>`;
      if (k === 'featured' || k === 'popular' || k === 'flash') return `<label class="row"><input type="checkbox" name="${k}" ${v ? 'checked' : ''} /><span>${k === 'featured' ? 'بنر مميز' : k === 'popular' ? 'الأكثر مبيعاً' : 'تخفيض حصري'}</span></label>`;
      if (SELECTS[k]) {
        let rows = ((state.refs || {})[SELECTS[k]] || []).map((x) => [x._id, x.name || x.title || x._id, x.categoryId || '']);
        if (k === 'subCategoryId') {
          const cur = d.categoryId || '';
          const opts = rows.filter((r) => !cur || r[2] === cur);
          return `<label>${esc(lab)}<select name="subCategoryId" data-opts="${esc(JSON.stringify(rows))}"><option value="">— بدون —</option>${opts.map((r) => `<option value="${esc(r[0])}" ${v === r[0] ? 'selected' : ''}>${esc(r[1])}</option>`).join('')}</select></label>`;
        }
        return `<label>${esc(lab)}<select name="${k}"><option value="">— اختر —</option>${rows.map((r) => `<option value="${esc(r[0])}" ${v === r[0] ? 'selected' : ''}>${esc(r[1])}</option>`).join('')}</select></label>`;
      }
      if (k === 'items') return `<label>${esc(lab)}<textarea name="items" rows="4" placeholder="سطر لكل عنصر">${esc(Array.isArray(v) ? v.join('\n') : (v ?? ''))}</textarea></label>`;
      const isLong = k === 'desc' || k === 'body' || k === 'a' || k === 'subtitle';
      return `<label>${esc(lab)}${isLong ? `<textarea name="${k}" rows="3">${esc(v ?? '')}</textarea>` : `<input name="${k}" value="${esc(v ?? '')}" />`}</label>`;
    }).join('')}
    <button class="btn primary" type="submit">حفظ التغييرات</button>
  </form>`;
}
async function saveEdit(e) {
  e.preventDefault();
  const c = COLLECTIONS.find((x) => x.id === state.col);
  const fd = new FormData(e.target);
  const id = state.edit._new ? String(fd.get('_id')).trim() : state.edit._id;
  const out = {};
  for (const k of c.fields) {
    if (k === 'active' || k === 'featured' || k === 'popular' || k === 'flash') { out[k] = fd.get(k) === 'on'; continue; }
    if (k === 'items') { out[k] = String(fd.get(k) || '').split('\n').map((x) => x.trim()).filter(Boolean); continue; }
    let v = fd.get(k);
    if (v === null || v === '') continue;
    if (['order', 'price', 'rating', 'percent', 'minTotal', 'num', 'stock', 'oldPrice', 'freeDeliveryThreshold', 'deliveryFee'].includes(k) && !isNaN(Number(v))) v = Number(v);
    out[k] = v;
  }
  out.id = id; out.updatedAt = serverTimestamp();
  try {
    await setDoc(doc(db, state.col, id), out, { merge: true });
    toast('تم الحفظ'); state.edit = null; await loadCol();
  } catch (x) { toast('فشل الحفظ: ' + x.message); }
}

/* ---------------- settings ---------------- */
function renderSettings(box) {
  const s = state.docs[0] || {};
  box.innerHTML = `<div class="chead"><div><h2>⚙️ إعدادات الموقع</h2><span class="muted">تظهر فوراً في الواجهة</span></div></div>
    <form class="editform" id="sf">
      ${[['siteName', 'اسم الموقع'], ['enName', 'الاسم اللاتيني'], ['tagline', 'الشعار النصي'], ['heroTitle', 'عنوان الواجهة'], ['heroSubtitle', 'نص الواجهة'], ['searchPlaceholder', 'نص مربع البحث'], ['currency', 'العملة'], ['supportEmail', 'بريد الدعم'], ['supportPhone', 'هاتف الدعم'], ['supportHours', 'ساعات العمل'], ['deliveryNote', 'ملاحظة التوصيل'], ['about', 'نبذة'], ['footerNote', 'ملاحظة التذييل'], ['payments', 'طرق الدفع (مفصولة بفاصلة)']]
        .map(([k, l]) => {
          const v = Array.isArray(s[k]) ? s[k].join(', ') : (s[k] ?? '');
          const long = ['heroSubtitle', 'about', 'footerNote', 'deliveryNote'].includes(k);
          return `<label>${l}${long ? `<textarea name="${k}" rows="3">${esc(v)}</textarea>` : `<input name="${k}" value="${esc(v)}" />`}</label>`;
        }).join('')}
      <button class="btn primary" type="submit">حفظ الإعدادات</button>
    </form>`;
  el('sf').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target); const out = { updatedAt: serverTimestamp() };
    for (const [k, v] of fd.entries()) out[k] = k === 'payments' ? String(v).split(',').map((x) => x.trim()).filter(Boolean) : v;
    try { await setDoc(doc(db, 'settings', 'main'), out, { merge: true }); toast('تم حفظ الإعدادات'); loadCol(); }
    catch (x) { toast('فشل: ' + x.message); }
  });
}

/* ---------------- orders ---------------- */
function renderOrders(box) {
  box.innerHTML = `<div class="chead"><div><h2>🧾 الطلبات</h2><span class="muted">${state.docs.length} طلب</span></div></div>
    <div class="tablewrap"><table>
      <thead><tr><th>#</th><th>العميل</th><th>الجوال</th><th>المدينة</th><th>الإجمالي</th><th>الدفع</th><th>الحالة</th><th>عناصر</th></tr></thead>
      <tbody>${state.docs.map((o) => `<tr data-order="${esc(o._id)}">
        <td class="id">${esc(o._id.slice(-6).toUpperCase())}</td><td>${esc(o.name || '')}</td><td>${esc(o.phone || '')}</td>
        <td>${esc(o.city || '')}</td><td>${esc(o.total ?? '')}</td><td>${esc(o.payment || '')}</td>
        <td><select class="stsel">${STATUS.map((s) => `<option value="${s[0]}" ${o.status === s[0] ? 'selected' : ''}>${s[1]}</option>`).join('')}</select></td>
        <td class="items">${(o.items || []).map((i) => `${esc(i.name)} ×${i.qty}`).join('، ')}</td>
      </tr>`).join('') || `<tr><td colspan="8" class="muted center">لا توجد طلبات</td></tr>`}</tbody>
    </table></div>`;
  box.querySelectorAll('.stsel').forEach((s) => s.addEventListener('change', async () => {
    const id = s.closest('tr').dataset.order;
    try { await updateDoc(doc(db, 'orders', id), { status: s.value, updatedAt: serverTimestamp() }); toast('تم تحديث حالة الطلب'); }
    catch (x) { toast('فشل التحديث: ' + x.message); }
  }));
}

/* ---------------- applications ---------------- */
function renderApplications(box) {
  const AP = [['pending', 'قيد المراجعة'], ['approved', 'تمت الموافقة'], ['rejected', 'مرفوض']];
  box.innerHTML = `<div class="chead"><div><h2>📨 طلبات الانضمام</h2><span class="muted">${state.docs.length} طلب — عند الموافقة على «فتح متجر» يُنشأ المتجر تلقائياً ويفتح له التاجر لوحة منتجاته</span></div></div>
    <div class="tablewrap"><table>
      <thead><tr><th>#</th><th>النوع</th><th>الاسم</th><th>المتجر</th><th>الجوال</th><th>المدينة</th><th>الباب</th><th>ملاحظات</th><th>الحالة</th><th>إجراء</th></tr></thead>
      <tbody>${state.docs.map((a) => `<tr data-app="${esc(a._id)}">
        <td class="id">${esc(a._id.slice(-6).toUpperCase())}</td>
        <td>${a.type === 'courier' ? 'مندوب توصيل' : 'فتح متجر'}</td>
        <td>${esc(a.name || '')}</td><td>${esc(a.storeName || '—')}</td><td>${esc(a.phone || '')}</td>
        <td>${esc(a.city || '')}</td><td>${esc(a.category || '—')}</td><td>${esc(a.notes || '')}</td>
        <td><span class="pill st ${a.status === 'approved' ? 'delivered' : a.status === 'rejected' ? 'cancelled' : 'pending'}">${esc((AP.find((x) => x[0] === a.status) || ['', a.status])[1])}</span></td>
        <td class="acts">
          ${a.status !== 'approved' ? `<button data-approve="${esc(a._id)}">موافقة</button>` : ''}
          ${a.status !== 'rejected' ? `<button data-reject="${esc(a._id)}" class="danger">رفض</button>` : ''}
        </td>
      </tr>`).join('') || `<tr><td colspan="10" class="muted center">لا توجد طلبات انضمام</td></tr>`}</tbody>
    </table></div>`;
  const notify = (userId, title, body, link) => addDoc(collection(db, 'notifications'), { userId, title, body, link: link || '/notifications', type: 'application', read: false, createdAt: serverTimestamp() });
  // إغلاق الطلبات المكررة لنفس المستخدم تلقائياً عند وجود طلب مقبول
  const closeDuplicates = async (a) => {
    const dups = state.docs.filter((x) => x._id !== a._id && x.userId === a.userId && x.type === a.type && x.status === 'pending');
    for (const d of dups) { try { await updateDoc(doc(db, 'applications', d._id), { status: 'rejected', note: 'طلب مكرر — أُغلق تلقائياً', decidedAt: serverTimestamp() }); } catch {} }
  };

  const approve = async (a) => {
    const sid = a.storeOwnerId || '';
    if (a.type !== 'courier') {
      // إنشاء المتجر فعلياً بحساب التاجر
      let doorId = '';
      try {
        const ds = await getDocs(collection(db, 'doors'));
        const d = ds.docs.map((x) => ({ id: x.id, ...x.data() })).find((x) => x.name === a.category);
        if (d) doorId = d.id;
      } catch {}
      const storeId = 'store-' + a.userId.slice(0, 8);
      await setDoc(doc(db, 'stores', storeId), {
        id: storeId, name: a.storeName || a.name || 'متجر جديد', desc: a.notes || '', category: a.category || '',
        doorId, categoryIds: [], icon: 'store', rating: 5, deliveryTime: '30-60 دقيقة',
        phone: a.phone || '', city: a.city || '', address: a.address || '',
        ownerId: a.userId, ownerEmail: a.userEmail || '', status: 'active', order: 50, active: true, createdAt: serverTimestamp()
      }, { merge: true });
      await updateDoc(doc(db, 'applications', a._id), { status: 'approved', storeId, storeOwnerId: a.userId, decidedAt: serverTimestamp() });
      await notify(a.userId, 'تمت الموافقة على طلبك ✓', `متجر «${a.storeName || ''}» جاهز — افتح لوحة التاجر لإضافة منتجاتك.`, '/merchant');
      await notify('admin', 'تم قبول متجر: ' + (a.storeName || ''), 'أُنشئ المتجر وأصبح بإمكان التاجر إضافة المنتجات.', 'applications');
    } else {
      await updateDoc(doc(db, 'applications', a._id), { status: 'approved', decidedAt: serverTimestamp() });
      await notify(a.userId, 'تم قبول انضمامك كمندوب ✓', 'سنتواصل معك لتفعيل حساب المندوب.', '/account');
      await notify('admin', 'تم قبول مندوب: ' + (a.name || ''), '', 'applications');
    }
    await closeDuplicates(a);
    await loadCol(); toast('تمت الموافقة');
  };
  const reject = async (a) => {
    await updateDoc(doc(db, 'applications', a._id), { status: 'rejected', decidedAt: serverTimestamp() });
    await notify(a.userId, a.type === 'courier' ? 'رُفض طلب الانضمام كمندوب' : 'رُفض طلب فتح المتجر', 'يمكنك تعديل الطلب ومحاولة التقديم مرة أخرى.', '/join/store');
    toast('تم الرفض');
  };
  box.querySelectorAll('[data-approve]').forEach((b) => b.addEventListener('click', async () => {
    const a = state.docs.find((d) => d._id === b.dataset.approve);
    b.disabled = true;
    try { await approve(a); } catch (x) { b.disabled = false; toast('فشل: ' + x.message); }
  }));
  box.querySelectorAll('[data-reject]').forEach((b) => b.addEventListener('click', async () => {
    const a = state.docs.find((d) => d._id === b.dataset.reject);
    b.disabled = true;
    try { await reject(a); await loadCol(); } catch (x) { b.disabled = false; toast('فشل: ' + x.message); }
  }));
}

/* ---------------- data ---------------- */
async function loadCol() {
  const c = COLLECTIONS.find((x) => x.id === state.col);
  el('content') && (el('content').innerHTML = '<div class="splash small"><div class="spinner"></div></div>');
  try {
    const s = await getDocs(collection(db, state.col));
    state.docs = s.docs.map((d) => ({ ...d.data(), _id: d.id }));
    if (state.col === 'settings') state.docs.sort((a, b) => (a._id === 'main' ? -1 : 1));
    else if (!['orders', 'users', 'applications', 'notifications', 'walletRequests'].includes(state.col)) state.docs.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
    else if (['orders', 'applications', 'notifications', 'walletRequests'].includes(state.col)) state.docs.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (x) { state.docs = []; toast('تعذر التحميل: ' + x.message); }
  shell();
  if (state.col === 'settings') renderSettings(el('content'));
  else if (state.col === 'orders') renderOrders(el('content'));
  else if (state.col === 'applications') renderApplications(el('content'));
  else if (state.col === 'walletRequests') renderWalletRequests(el('content'));
  else renderContent(COLLECTIONS.find((x) => x.id === state.col));
}

onAuthStateChanged(auth, async (u) => {
  state.user = u;
  if (!u) { state.isAdmin = false; return loginView(); }
  try {
    const s = await getDoc(doc(db, 'admins', u.uid));
    state.isAdmin = s.exists() || (u.customClaims?.admin === true);
  } catch { state.isAdmin = false; }
  if (!state.isAdmin) return noAccess();
  state.col = 'products';
  await loadRefs();
  await loadCol();
});

/* ---------------- طلبات تغذية المحفظة ---------------- */
function renderWalletRequests(box) {
  const RS = [['pending', 'قيد المراجعة'], ['approved', 'تمت الموافقة'], ['rejected', 'مرفوض']];
  const ML = { purchases: 'مشتريات', instant: 'فوري', transfer: 'حوالة' };
  box.innerHTML = `<div class="chead"><div><h2>💰 طلبات تغذية المحفظة</h2><span class="muted">${state.docs.length} طلب — الموافقة تضيف المبلغ إلى رصيد محفظة العميل فوراً</span></div></div>
    <div class="tablewrap"><table>
      <thead><tr><th>#</th><th>العميل</th><th>المبلغ</th><th>المحفظة</th><th>الطريقة</th><th>رقم الإيداع</th><th>الكود / الهاتف / الحوالة</th><th>السند</th><th>الحالة</th><th>إجراء</th></tr></thead>
      <tbody>${state.docs.map((r) => `<tr data-wr="${esc(r._id)}">
        <td class="id">${esc(r._id.slice(-6).toUpperCase())}</td>
        <td>${esc(r.userName || r.userEmail || r.userId || '')}</td>
        <td><b>${esc(r.amount ?? '')}</b></td>
        <td>${esc(r.walletName || '')}</td>
        <td>${esc(ML[r.method || 'purchases'] || '')}</td>
        <td>${esc(r.account || '')}</td>
        <td>${esc([r.purchaseCode, r.walletPhone, r.txref].filter(Boolean).join(' • ') || '—')}</td>
        <td>${r.receipt ? `<a href="${esc(r.receipt)}" target="_blank" rel="noopener"><img src="${esc(r.receipt)}" alt="سند" style="height:42px;border-radius:8px"/></a>` : '—'}</td>
        <td><span class="pill st ${r.status === 'approved' ? 'delivered' : r.status === 'rejected' ? 'cancelled' : 'pending'}">${esc((RS.find((x) => x[0] === r.status) || ['', r.status])[1])}</span></td>
        <td class="acts">
          ${r.status !== 'approved' ? `<button data-wok="${esc(r._id)}">موافقة</button>` : ''}
          ${r.status !== 'rejected' ? `<button data-wno="${esc(r._id)}" class="danger">رفض</button>` : ''}
        </td>
      </tr>`).join('') || `<tr><td colspan="10" class="muted center">لا توجد طلبات تغذية</td></tr>`}</tbody>
    </table></div>`;
  const notify = (userId, title, body) => addDoc(collection(db, 'notifications'), { userId, title, body, link: '/wallet', type: 'wallet', read: false, createdAt: serverTimestamp() });
  box.querySelectorAll('[data-wok]').forEach((b) => b.addEventListener('click', async () => {
    const r = state.docs.find((x) => x._id === b.dataset.wok); if (!r) return;
    try {
      await setDoc(doc(db, 'users', r.userId), { walletBalance: increment(Number(r.amount) || 0), updatedAt: serverTimestamp() }, { merge: true });
      await updateDoc(doc(db, 'walletRequests', r._id), { status: 'approved', decidedAt: serverTimestamp() });
      await notify(r.userId, 'تم شحن محفظتك ✓', `أُضيف ${r.amount} إلى رصيدك عبر ${r.walletName || ''}.`);
      toast('تمت الموافقة وإضافة الرصيد');
      await loadCol();
    } catch (x) { toast('فشل: ' + x.message); }
  }));
  box.querySelectorAll('[data-wno]').forEach((b) => b.addEventListener('click', async () => {
    const r = state.docs.find((x) => x._id === b.dataset.wno);
    try {
      await updateDoc(doc(db, 'walletRequests', b.dataset.wno), { status: 'rejected', decidedAt: serverTimestamp() });
      if (r) await notify(r.userId, 'تم رفض طلب تغذية المحفظة', 'يمكنك إعادة المحاولة بمعلومات صحيحة.');
      toast('تم الرفض'); await loadCol();
    } catch (x) { toast('فشل: ' + x.message); }
  }));
}
