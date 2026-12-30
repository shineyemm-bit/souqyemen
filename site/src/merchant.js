import { icon } from './icons.js';
import { state, esc, list, find, money, toast } from './core.js';
import { pageHeader, emptyState } from './ui.js';
import { ddField, ddGroupsFromRows } from './dd.js';

/* ================= ضغط الصور في المتصفح قبل الحفظ (بدون أي خدمة خارجية) ================= */
export function compressImage(file, maxSide = 900, quality = 0.7) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('تعذّر قراءة الملف'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('صيغة الصورة غير مدعومة'));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

function groupedOptions(list, cur) {
  const map = new Map();
  [...list].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).forEach((x) => { const g = x.group || ''; if (!map.has(g)) map.set(g, []); map.get(g).push(x); });
  let out = '';
  map.forEach((items, g) => {
    const opts = items.map((s) => `<option value="${esc(s.id)}" ${cur === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
    out += g ? `<optgroup label="${esc(g)}">${opts}</optgroup>` : opts;
  });
  return out;
}

export const myStore = () => (state.data.stores || []).find((s) => s.ownerId === state.user?.uid) || null;
export const myProducts = (storeId) => list('products').filter((p) => p.storeId === storeId);

export function imagePicker(fieldName, current = []) {
  const imgs = Array.isArray(current) ? current : [];
  return `<div class="imgpick" data-picker="${fieldName}">
    <div class="ipgrid" data-ipgrid>
      ${imgs.map((src) => imgThumb(src)).join('')}
      <label class="ipadd">${icon('camera', 22)}<span>أضف صورة</span>
        <input type="file" accept="image/*" multiple data-ipinput="${fieldName}"/></label>
    </div>
    <input type="hidden" name="${fieldName}" value="${esc(JSON.stringify(imgs))}"/>
    <small class="muted">من الاستوديو أو الكاميرا — JPG / PNG / WEBP / GIF مع ضغط تلقائي.</small>
  </div>`;
}
function imgThumb(src) {
  return `<span class="ipitem"><img src="${esc(src)}" alt=""/><button type="button" data-ipdel aria-label="حذف الصورة">${icon('x', 13)}</button></span>`;
}

/* ================= لوحة التاجر ================= */
export function pageMerchant() {
  const u = state.user;
  if (!u) return `${pageHeader('متجري')}${emptyState('سجّل الدخول لعرض متجرك')}<div class="center"><a class="btn primary" href="/login" data-link>تسجيل الدخول</a></div>`;
  const st = myStore();
  const apps = (state.apps || []).filter((a) => a.type === 'store');
  if (!st) {
    const pending = apps.find((a) => a.status === 'pending');
    return `${pageHeader('متجري')}
    <div class="joinhero" style="margin-top:12px">
      <img src="/apk/image/store_icon.png" alt="" width="56" height="56"/>
      <div><b>${pending ? 'طلب متجرك قيد المراجعة' : 'لا يوجد متجر بعد'}</b>
        <small>${pending ? `اسم المتجر: ${esc(pending.storeName || '')} — ستصل الموافقة في الإشعارات.` : 'قدّم طلب فتح متجر لتبيع منتجاتك على المنصة.'}</small></div>
    </div>
    <div class="center"><a class="btn primary" href="/join/store" data-link>${icon('store', 18)} ${pending ? 'متابعة الطلب' : 'فتح متجر'}</a></div>`;
  }
  const prods = list('products').filter((p) => p.storeId === st.id).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  const active = prods.filter((p) => p.active !== false).length;
  return `${pageHeader('متجري')}
  <div class="mstorebox">
    <span class="slogo">${st.logo ? `<img src="${esc(st.logo)}" alt=""/>` : icon('store', 26)}</span>
    <div class="sinfo"><b>${esc(st.name)}</b><small>${esc(st.desc || '')}</small>
      <em>${st.rating ? `★ ${esc(st.rating)} • ` : ''}${esc(st.deliveryTime || '30-60 دقيقة')}</em></div>
    <a class="btn ghost sm" href="/store/${st.id}" data-link>معاينة</a>
  </div>
  <div class="statrow">
    <div><b>${prods.length}</b><small>منتج</small></div>
    <div><b>${active}</b><small>ظاهر</small></div>
    <div><b>${prods.length - active}</b><small>مخفي</small></div>
  </div>
  <div class="thbar">
    <a class="btn primary" href="/merchant/new" data-link>${icon('plus', 17)} إضافة منتج</a>
    <a class="btn ghost" href="/merchant/store" data-link>${icon('settings', 17)} بيانات المتجر</a>
  </div>
  <div class="mlist padtop" style="margin:0 16px">
    ${prods.map((p) => `<div class="mitem">
      ${p.image ? `<img class="thumb" src="${esc(p.image)}" alt=""/>` : `<span class="thumb" style="display:grid;place-items:center;color:#C3CBD9">${icon('box', 20)}</span>`}
      <span class="mt"><b>${esc(p.name)}</b><small>${money(p.price)} • ${p.active === false ? 'مخفي' : 'ظاهر'}</small></span>
      <a class="btn ghost sm" href="/merchant/edit/${p.id}" data-link>تعديل</a>
      <button class="btn ghost sm danger" data-action="mp-del" data-id="${p.id}">${icon('trash', 15)}</button>
    </div>`).join('') || `<p class="muted center" style="padding:18px">لا توجد منتجات بعد — أضف أول منتج.</p>`}
  </div>`;
}

/* ================= نموذج منتج (إضافة / تعديل) ================= */
export function pageMerchantProduct(id) {
  if (!state.user) return `${pageHeader('منتج')}${emptyState('سجّل الدخول')}`;
  const st = myStore();
  if (!st) return `${pageHeader('منتج')}${emptyState('لا يوجد متجر لهذا الحساب')}`;
  const p = id ? find('products', id) : null;
  if (id && (!p || p.storeId !== st.id)) return `${pageHeader('تعديل منتج')}${emptyState('المنتج غير موجود في متجرك')}`;
  const doors = list('doors');
  const allCats = list('categories');
  const catRows = [];
  const knownDoor = new Set();
  doors.forEach((d) => {
    const list = allCats.filter((c) => c.doorId === d.id);
    if (list.length) { knownDoor.add(d.id); catRows.push({ door: d.name, items: list }); }
  });
  const rest = allCats.filter((c) => !c.doorId || !knownDoor.has(c.doorId));
  if (rest.length) catRows.push({ door: 'أقسام أخرى', items: rest });
  const cats = allCats;
  const subs = list('subCategories');
  const subRows = subs.map((s2) => [s2.id, s2.name, s2.categoryId || '', s2.group || '']);
  const catGroups = catRows.map((g) => ({ label: g.door, items: g.items.map((c) => ({ id: c.id, name: c.name })) }));
  const d = p || { name: '', price: '', oldPrice: '', unit: 'حبة', desc: '', stock: '', deliveryTime: st.deliveryTime || '30-60 دقيقة', categoryId: '', subCategoryId: '', images: [], active: true };
  return `${pageHeader(p ? 'تعديل منتج' : 'إضافة منتج')}
  <form class="form padtop" data-form="product" data-store="${esc(st.id)}" data-id="${esc(id || '')}">
    ${imagePicker('images', d.images || (d.image ? [d.image] : []))}
    <label>اسم المنتج<input name="name" required value="${esc(d.name)}" placeholder="مثال: زبيب بلدي رقم 3"/></label>
    <div class="frow">
      <label>السعر (${esc(state.data.settings?.[0]?.currency || 'ر.ي')})<input name="price" type="number" min="0" step="1" required value="${esc(d.price ?? '')}"/></label>
      <label>السعر قبل الخصم<input name="oldPrice" type="number" min="0" step="1" value="${esc(d.oldPrice ?? '')}"/></label>
    </div>
    <div class="frow">
      <label>الوحدة<select name="unit">${['حبة', 'كيلو جرام', 'كرتون', 'لتر', 'علبة', 'حزمة'].map((u) => `<option ${d.unit === u ? 'selected' : ''}>${u}</option>`).join('')}</select></label>
      <label>المخزون<input name="stock" type="number" min="0" step="1" value="${esc(d.stock ?? '')}" placeholder="غير محدود"/></label>
    </div>
    <div class="fld"><span class="fld-l">القسم الرئيسي</span>
      ${ddField({ name: 'categoryId', value: d.categoryId || '', placeholder: 'اختر القسم الرئيسي', groups: catGroups, dep: 'subCategoryId', depRows: subRows })}
    </div>
    <div class="fld"><span class="fld-l">القسم الفرعي</span>
      ${ddField({ name: 'subCategoryId', value: d.subCategoryId || '', placeholder: 'اختر القسم الفرعي', groups: ddGroupsFromRows(subRows, d.categoryId || '') })}
    </div>
    <label>مدة التوصيل<input name="deliveryTime" value="${esc(d.deliveryTime || '')}" placeholder="30-60 دقيقة"/></label>
    <label>الوصف<textarea name="desc" rows="3" placeholder="تفاصيل المنتج">${esc(d.desc || '')}</textarea></label>
    <label class="checkline"><input type="checkbox" name="active" ${d.active === false ? '' : 'checked'}/> <span>إظهار المنتج في الموقع</span></label>
    <button class="btn primary w100" type="submit">${icon('check', 18)} ${p ? 'حفظ التعديلات' : 'نشر المنتج'}</button>
  </form>`;
}

/* ================= تعديل بيانات المتجر ================= */
export function pageMerchantStore() {
  if (!state.user) return `${pageHeader('متجري')}${emptyState('سجّل الدخول')}`;
  const st = myStore();
  if (!st) return `${pageHeader('متجري')}${emptyState('لا يوجد متجر')}`;
  const doors = list('doors');
  return `${pageHeader('بيانات المتجر')}
  <form class="form padtop" data-form="store" data-store="${esc(st.id)}">
    ${imagePicker('logo', st.logo ? [st.logo] : [])}
    <label>اسم المتجر<input name="name" required value="${esc(st.name)}"/></label>
    <label>الوصف<input name="desc" value="${esc(st.desc || '')}"/></label>
    <label>الباب<select name="doorId">${doors.map((d) => `<option value="${d.id}" ${st.doorId === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>
    <label>المدينة<input name="city" value="${esc(st.city || 'صنعاء')}"/></label>
    <label>رقم التواصل<input name="phone" inputmode="tel" value="${esc(st.phone || '')}"/></label>
    <label>مدة التوصيل<input name="deliveryTime" value="${esc(st.deliveryTime || '30-60 دقيقة')}"/></label>
    <button class="btn primary w100" type="submit">${icon('check', 18)} حفظ بيانات المتجر</button>
  </form>`;
}
