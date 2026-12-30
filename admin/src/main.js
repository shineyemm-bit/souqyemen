import './styles.css';
import {
  collection, getDocs, getDoc, setDoc, addDoc, doc, deleteDoc, updateDoc,
  query, orderBy, serverTimestamp, increment, writeBatch
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { db, auth, SITE } from './fb.js';
import { state } from './state.js';
import { esc, el, toast, friendly, fmtSize, stripId } from './util.js';
import { COLLECTIONS, BY_ID, LABELS, NUMKEYS, SELECTS, STATUS, NAV, hintFor, ICON_KEYS } from './config.js';
import { mediaField, initMedia, bindMedia, compressImage } from './media.js';
import { ddField, ddGroupsFromRows, bindDd } from './dd.js';
bindDd();

bindMedia();

const HKEY = 'sy_admin_hist';
const loadHist = () => { try { return JSON.parse(localStorage.getItem(HKEY) || '[]'); } catch { return []; } };
const saveHist = (h) => { try { localStorage.setItem(HKEY, JSON.stringify(h.slice(0, 15))); } catch {} };
state.hist = loadHist();

const refName = (col, id) => {
  const r = ((state.refs || {})[col] || []).find((x) => x._id === id);
  return r ? (r.name || r.title || r.label || r.q || id) : '';
};
const money = (n) => (n === null || n === undefined || n === '' ? '—' : Number(n).toLocaleString('en-US'));

/* ============================ auth views ============================ */
function loginView(err = '') {
  el('app').innerHTML = `<div class="login">
    <div class="card">
      <div class="lmark">🛍️</div>
      <h1>لوحة إدارة سوقنا اليمني</h1>
      <p class="muted">الدخول مخصص للمشرفين • <a href="${SITE}" target="_blank" rel="noopener">زيارة الموقع ↗</a></p>
      <form id="lf">
        <label>البريد الإلكتروني<input id="email" type="email" required autocomplete="email" dir="ltr" /></label>
        <label>كلمة المرور<input id="pw" type="password" required autocomplete="current-password" dir="ltr" /></label>
        ${err ? `<p class="err">${esc(err)}</p>` : ''}
        <button class="btn primary w100" type="submit">تسجيل الدخول</button>
      </form>
    </div></div>`;
  el('lf').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await signInWithEmailAndPassword(auth, el('email').value.trim(), el('pw').value); }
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

/* ============================ shell ============================ */
function navBadge(id) {
  if (id === 'orders') { const p = (state.counts && state.counts.orders) || 0; return p ? `<i class="nbadge">${p}</i>` : ''; }
  if (id === 'applications') { const p = (state.counts && state.counts.applications) || 0; return p ? `<i class="nbadge">${p}</i>` : ''; }
  if (id === 'walletRequests') { const p = (state.counts && state.counts.walletRequests) || 0; return p ? `<i class="nbadge">${p}</i>` : ''; }
  return '';
}

function shell() {
  const c = BY_ID[state.col] || BY_ID.products;
  const nav = NAV.map((g) => {
    const ids = g.ids || [];
    const items = ids.map((id) => { const x = BY_ID[id]; if (!x) return ''; return `<button class="sitem ${state.col === id ? 'on' : ''}" data-col="${id}"><span>${x.icon}</span>${esc(x.label)}${navBadge(id)}</button>`; }).join('');
    const extra = (g.items || []).map((x) => `<button class="sitem ${state.col === x.id ? 'on' : ''}" data-col="${x.id}"><span>${x.icon}</span>${esc(x.label)}</button>`).join('');
    return `<div class="sgroup"><h4>${esc(g.g)}</h4>${items}${extra}</div>`;
  }).join('');
  el('app').innerHTML = `<header class="bar">
      <div class="brand"><span class="bmark">🛍️</span><span>لوحة إدارة <b>سوقنا اليمني</b></span></div>
      <div class="bar-right">
        ${state.hist.length ? `<button class="btn ghost sm" id="histBtn">↩️ الأخيرة (${state.hist.length})</button>` : ''}
        <a href="${SITE}" target="_blank" rel="noopener" class="btn ghost sm">فتح الموقع ↗</a>
        <span class="who">${esc(state.user?.email || '')}</span>
        <button class="btn ghost sm" id="logout">خروج</button>
      </div>
    </header>
    <div class="layout">
      <aside class="side">${nav}</aside>
      <main class="content" id="content"></main>
    </div>
    <div class="modal" id="histModal" hidden><div class="mbox"><div class="mhead"><b>↩️ آخر العمليات — يمكنك الاستعادة</b><button class="btn ghost sm" id="histClose">إغلاق</button></div><div id="histList"></div></div></div>`;
  el('logout').addEventListener('click', () => signOut(auth));
  document.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => {
    if (!confirmLeave()) return;
    state.col = b.dataset.col; state.edit = null; state.q = '';
    loadCol();
  }));
  const hb = el('histBtn');
  if (hb) hb.addEventListener('click', openHist);
  const hc = el('histClose');
  if (hc) hc.addEventListener('click', () => { el('histModal').hidden = true; });
  renderContent(c);
}

function confirmLeave() {
  if (!state.edit) return true;
  return confirm('لديك تعديل غير محفوظ — هل تريد تجاهله والمتابعة؟');
}

/* ============================ table view ============================ */
function primaryMedia(c) {
  const keys = Object.keys(c.media || {});
  if (keys.includes('image')) return (d) => d.image || '';
  if (keys.includes('logo')) return (d) => d.logo || '';
  if (keys.includes('images')) return (d) => (Array.isArray(d.images) ? d.images[0] : d.image) || '';
  return null;
}

function renderContent(c) {
  const box = el('content'); if (!box) return;
  if (state.col === 'settings') return renderSettings(box);
  if (state.col === 'orders') return renderOrders(box);
  if (state.col === 'applications') return renderApplications(box);
  if (state.col === 'walletRequests') return renderWalletRequests(box);
  if (state.col === 'users') return renderUsers(box);
  if (state.col === 'audit') return renderAudit(box);

  const q = (state.q || '').trim().toLowerCase();
  const docs = q ? state.docs.filter((d) => JSON.stringify(d).toLowerCase().includes(q)) : state.docs;
  const pm = primaryMedia(c);
  const hasMedia = !!pm;
  box.innerHTML = `<div class="chead">
      <div>
        <h2>${c.icon} ${esc(c.label)}</h2>
        <span class="muted">${state.docs.length} عنصر${q ? ` • ${docs.length} نتيجة للبحث «${esc(typeQ(q))}»` : ''}</span>
      </div>
      <div class="chead-acts">
        <div class="csearch"><input id="colSearch" type="search" placeholder="🔎 ابحث داخل هذا القسم…" value="${esc(state.q || '')}"/></div>
        ${c.lockNew ? '' : `<button class="btn primary" id="add">＋ إضافة جديد</button>`}
      </div>
    </div>
    ${c.editNote ? `<div class="enote blocknote">💡 ${esc(c.editNote)}</div>` : ''}
    ${state.edit ? editForm(c) : ''}
    <div class="tablewrap"><table>
      <thead><tr><th>الترتيب</th><th>ID</th>${hasMedia ? '<th>الصورة</th>' : ''}${c.cols.map((k) => `<th>${esc(LABELS[k] || k)}</th>`).join('')}<th>إجراءات</th></tr></thead>
      <tbody>${docs.map((d, i) => `<tr data-row="${esc(d._id)}">
        <td class="ordcell"><button class="mini" data-move="-1" data-id="${esc(d._id)}" title="أعلى">▲</button><span>${esc(d.order ?? '—')}</span><button class="mini" data-move="1" data-id="${esc(d._id)}" title="أسفل">▼</button></td>
        <td class="id" title="${esc(d._id)}">${esc(String(d._id).slice(0, 22))}</td>
        ${hasMedia ? `<td>${renderThumb(pm(d), d.icon)}</td>` : ''}
        ${c.cols.map((k) => `<td>${cell(k, d[k])}</td>`).join('')}
        <td class="acts">
          <button data-edit="${esc(d._id)}">✏️ تعديل</button>
          <button data-dup="${esc(d._id)}" title="نسخة جديدة">⧉</button>
          ${c.lockNew ? '' : `<button data-del="${esc(d._id)}" class="danger" title="حذف">🗑</button>`}
        </td>
      </tr>`).join('') || `<tr><td colspan="${c.cols.length + (hasMedia ? 4 : 3)}" class="muted center">${q ? 'لا نتائج للبحث' : 'لا توجد عناصر — اضغط «إضافة جديد»'}</td></tr>`}</tbody>
    </table></div>`;

  const sr = el('colSearch');
  if (sr) {
    sr.addEventListener('input', () => { state.q = sr.value; const t = sr.selectionStart; renderContent(c); const n = el('colSearch'); if (n) { n.focus(); n.setSelectionRange(t, t); } });
  }
  const add = el('add');
  if (add) add.addEventListener('click', () => { state.edit = { _new: true }; renderContent(c); el('editform')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  box.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => {
    if (!confirmLeave()) return;
    state.edit = state.docs.find((d) => d._id === b.dataset.edit); renderContent(c);
    el('editform')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  box.querySelectorAll('[data-dup]').forEach((b) => b.addEventListener('click', () => {
    if (!confirmLeave()) return;
    const d = state.docs.find((x) => x._id === b.dataset.dup) || {};
    state.edit = { ...stripId(d), _new: true, _dup: d._id, _id: `${d._id}-copy` };
    renderContent(c); el('editform')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => delDoc(c, b.dataset.del)));
  box.querySelectorAll('[data-move]').forEach((b) => b.addEventListener('click', () => moveDoc(b.dataset.id, Number(b.dataset.move))));
  const f = el('editform');
  if (f) {
    f.addEventListener('submit', saveEdit);
    f.addEventListener('input', () => { state.dirty = true; });
    f.addEventListener('change', () => { state.dirty = true; });
    initMedia(f);
  }
}
function typeQ(q) { return q; }
function renderThumb(src, icon) {
  if (src) return `<img class="thumb" src="${esc(src)}" alt="" loading="lazy"/>`;
  return `<span class="thumb empty">${icon ? esc(String(icon).slice(0, 2)) : '—'}</span>`;
}

function cell(k, v) {
  if (k === 'active') return v === false ? '<span class="pill off">مخفي</span>' : '<span class="pill on">ظاهر</span>';
  if (k === 'status') { const s = STATUS.find((x) => x[0] === v); return `<span class="pill st ${esc(v)}">${esc(s ? s[1] : v || '')}</span>`; }
  if (k === 'color') return `<i class="sw" style="background:${esc(v || '#ccc')}"></i><span dir="ltr">${esc(v || '')}</span>`;
  if (k === 'method') return esc({ purchases: 'مشتريات', instant: 'فوري', transfer: 'حوالة' }[v] || v || '');
  if (SELECTS[k] && v) return `${esc(refName(SELECTS[k], v))}<small class="subid">${esc(v)}</small>`;
  if (k === 'storeId' && v) return `${esc(refName('stores', v))}<small class="subid">${esc(v)}</small>`;
  if (k === 'image' || k === 'logo' || k === 'cover') return v ? `<img class="thumb" src="${esc(v)}" alt="" loading="lazy"/>` : '<span class="muted">—</span>';
  if (k === 'price' || k === 'oldPrice') return esc(money(v));
  const t = String(v ?? '');
  return `<span title="${esc(t)}">${esc(t.length > 46 ? t.slice(0, 46) + '…' : t)}</span>`;
}

/* ============================ edit form ============================ */
function fieldHtml(c, d, k) {
  const v = d[k];
  const lab = LABELS[k] || k;
  const hint = hintFor(c.id, k);
  const hb = hint ? `<small class="fhint">💡 ${esc(hint)}</small>` : '';
  if (k === 'active') return `<label class="switch"><input type="checkbox" name="active" ${v === false ? '' : 'checked'} /><span>ظاهر في الموقع</span>${hb}</label>`;
  if (k === 'featured' || k === 'popular' || k === 'flash') return `<label class="switch"><input type="checkbox" name="${k}" ${v ? 'checked' : ''} /><span>${k === 'featured' ? 'بنر مميز' : k === 'popular' ? 'الأكثر مبيعاً' : 'تخفيض حصري'}</span>${hb}</label>`;
  if (k === 'icon') {
    const cur = String(v ?? '');
    const opts = ICON_KEYS.includes(cur) || !cur ? ICON_KEYS : [cur, ...ICON_KEYS];
    return `<label>${esc(lab)}<select name="icon"><option value="">— بدون —</option>${opts.map((o) => `<option value="${esc(o)}" ${cur === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>${hb}</label>`;
  }
  if (k === 'categoryId' || k === 'subCategoryId') {
    const doors = (state.refs || {}).doors || [];
    const cats = (state.refs || {}).categories || [];
    const subs = (state.refs || {}).subCategories || [];
    const rows = subs.map((x) => [x._id, x.name || x._id, x.categoryId || '', x.group || '']);
    if (k === 'categoryId') {
      const groups = [];
      doors.forEach((dr) => { const items = cats.filter((c) => c.doorId === dr._id).map((c) => ({ id: c._id, name: c.name })); if (items.length) groups.push({ label: dr.name || dr._id, items }); });
      const rest = cats.filter((c) => !doors.some((dr) => dr._id === c.doorId)).map((c) => ({ id: c._id, name: c.name }));
      if (rest.length) groups.push({ label: 'أقسام أخرى', items: rest });
      return `<label>${esc(lab)}${ddField({ name: 'categoryId', value: v || '', groups, placeholder: 'اختر القسم الرئيسي', dep: 'subCategoryId', depRows: rows })}${hb}</label>`;
    }
    return `<label>${esc(lab)}${ddField({ name: 'subCategoryId', value: v || '', groups: ddGroupsFromRows(rows, d.categoryId || ''), placeholder: 'اختر القسم الفرعي' })}${hb}</label>`;
  }
  if (SELECTS[k]) {
    const rows = ((state.refs || {})[SELECTS[k]] || []).map((x) => [x._id, x.name || x.title || x._id, x.categoryId || x.categoryIds || '']);
    if (k === 'subCategoryId') {
      return `<label>${esc(lab)}<select name="subCategoryId" data-subsel><option value="">— بدون —</option></select>${hb}</label>`;
    }
    return `<label>${esc(lab)}<select name="${k}" ${k === 'categoryId' ? 'data-catsel' : ''}><option value="">— اختر —</option>${rows.map((r) => `<option value="${esc(r[0])}" ${v === r[0] ? 'selected' : ''}>${esc(r[1])}</option>`).join('')}</select>${hb}</label>`;
  }
  if (k === 'items') return `<label class="wide">${esc(lab)}<textarea name="items" rows="4" placeholder="سطر لكل عنصر">${esc(Array.isArray(v) ? v.join('\n') : (v ?? ''))}</textarea>${hb}</label>`;
  if (k === 'method') return `<label>${esc(lab)}<select name="method">${[['purchases', 'مشتريات'], ['instant', 'فوري'], ['transfer', 'حوالة']].map(([a, b]) => `<option value="${a}" ${(v || 'purchases') === a ? 'selected' : ''}>${b}</option>`).join('')}</select>${hb}</label>`;
  if (k === 'color' || k === 'tint') return `<label>${esc(lab)}<div class="colorwrap"><input type="color" value="${/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(v || '')) ? v : '#F37021'}" data-color-src/><input name="${k}" value="${esc(v ?? '')}" dir="ltr" placeholder="#F37021"/>${hb}</div></label>`;
  const isLong = k === 'desc' || k === 'body' || k === 'a' || k === 'subtitle' || k === 'tagline';
  const isNum = NUMKEYS.includes(k);
  const ph = isNum ? 'أرقام فقط' : '';
  if (isLong) return `<label class="wide">${esc(lab)}<textarea name="${k}" rows="3">${esc(v ?? '')}</textarea>${hb}</label>`;
  return `<label>${esc(lab)}<input name="${k}" value="${esc(v ?? '')}" ${isNum ? 'inputmode="decimal"' : ''} ${/link|path|url/i.test(k) ? 'dir="ltr"' : ''} placeholder="${esc(ph)}"/>${hb}</label>`;
}

function editForm(c) {
  const isNew = !!state.edit._new;
  const d = isNew ? { _id: state.edit._id || '', order: state.docs.length + 1, active: true, ...stripId(state.edit) } : state.edit;
  const mkeys = Object.keys(c.media || {});
  const regular = c.fields.filter((k) => !mkeys.includes(k) && k !== 'images' && !(mkeys.includes('images') && k === 'image'));
  if (isNew) delete d._new;
  const title = isNew ? `إضافة عنصر جديد — ${esc(c.label)}` : `تعديل: ${esc(d.name || d.title || d.label || d.q || d._id)}`;
  return `<form class="editform" id="editform" dir="rtl">
    <div class="ehead">
      <div><b>${title}</b>${isNew ? '' : `<code class="eid">${esc(d._id)}</code>`}${state.edit._dup ? `<code class="eid">مُنسخ من ${esc(state.edit._dup)}</code>` : ''}</div>
      <div class="ehead-acts">
        <button type="button" class="btn ghost sm" id="cancelEdit">إلغاء بدون حفظ</button>
        <button type="submit" class="btn primary sm">💾 حفظ التغييرات</button>
      </div>
    </div>
    ${isNew ? `<div class="fgroup wide"><label>المعرّف (ID) — لا يمكن تغييره بعد الإنشاء<input name="_id" required pattern="[A-Za-z0-9_-]+" placeholder="مثال: my-item" dir="ltr" value="${esc(state.edit._id || (state.edit._id === '' ? '' : ''))}"/><small class="fhint">💡 أحرف إنجليزية صغيرة وأرقام وشرطات فقط. يُستخدم في رابط الصفحة.</small></label></div>` : ''}
    ${mkeys.length ? `<div class="mwrap">${mkeys.map((k) => mediaField(k, d[k] ?? (k === 'images' ? d.images : ''), c.media[k])).join('')}</div>` : ''}
    <div class="fgroup">${regular.map((k) => fieldHtml(c, d, k)).join('')}</div>
    <div class="efoot">
      <button type="submit" class="btn primary">💾 حفظ التغييرات</button>
      <button type="button" class="btn ghost" id="cancelEdit2">إلغاء</button>
      ${isNew ? '' : `<button type="button" class="btn ghost danger" id="delInForm">🗑 حذف العنصر</button>`}
      <small class="fhint">يظهر التعديل في الموقع فور الحفظ — يُحدَّث الموقع تلقائياً للمتواجدين عليه الآن.</small>
    </div>
  </form>`;
}

function wireSubSelect(form, d) {
  const catSel = form.querySelector('select[name="categoryId"]');
  const subSel = form.querySelector('select[name="subCategoryId"]');
  if (!catSel || !subSel) return;
  const rows = (state.refs.subCategories || []).map((x) => [x._id, x.name || x._id, x.categoryId || '', x.group || '']);
  const fill = (cat, cur) => {
    const list = rows.filter((r) => !cat || r[2] === cat).sort((a, b) => a[1].localeCompare(b[1], 'ar'));
    const map = new Map();
    list.forEach((r) => { const g = r[3] || ''; if (!map.has(g)) map.set(g, []); map.get(g).push(r); });
    let html = `<option value="">— بدون —</option>`;
    map.forEach((items, g) => {
      const o = items.map((r) => `<option value="${esc(r[0])}" ${cur === r[0] ? 'selected' : ''}>${esc(r[1])}</option>`).join('');
      html += g ? `<optgroup label="${esc(g)}">${o}</optgroup>` : o;
    });
    subSel.innerHTML = html;
  };
  fill(catSel.value, d && d.subCategoryId ? d.subCategoryId : '');
  catSel.addEventListener('change', () => fill(catSel.value, ''));
}

async function saveEdit(e) {
  e.preventDefault();
  if (state.busy) return;
  const c = BY_ID[state.col];
  const form = e.target;
  const fd = new FormData(form);
  const isNew = !!state.edit._new;
  const id = isNew ? String(fd.get('_id') || '').trim() : state.edit._id;
  if (!id) return toast('اكتب المعرّف (ID) أولاً', 'err');
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return toast('المعرّف يقبل أحرفاً إنجليزية وأرقاماً وشرطات فقط', 'err');

  const out = {};
  for (const k of c.fields) {
    if (c.media && c.media.images && k === 'image') continue;
    if (c.media && c.media[k]) {
      let arr = []; try { arr = JSON.parse(fd.get(k) || '[]'); } catch {}
      arr = (arr || []).filter(Boolean);
      out[k] = c.media[k].multi ? arr : (arr[0] || '');
      if (k === 'images') out.image = arr[0] || '';
      continue;
    }
    if (k === 'active' || k === 'featured' || k === 'popular' || k === 'flash') { out[k] = fd.get(k) === 'on'; continue; }
    if (k === 'items') { out[k] = String(fd.get(k) || '').split('\n').map((x) => x.trim()).filter(Boolean); continue; }
    let v = fd.get(k);
    if (v === null) v = '';
    if (NUMKEYS.includes(k)) { out[k] = String(v).trim() === '' ? null : (isNaN(Number(v)) ? null : Number(v)); continue; }
    if (String(v).trim() === '') { if (k === 'icon') { out[k] = ''; continue; } out[k] = ''; continue; }
    out[k] = String(v);
  }
  if (c.media && c.media.images) out.image = (out.images || [])[0] || '';
  if (c.id === 'products' && !out.categoryId) return toast('اختر القسم الرئيسي للمنتج', 'err');
  if (out.storeId) { const s = (state.refs.stores || []).find((x) => x._id === out.storeId); if (s) out.storeName = s.name || ''; }
  if (out.categoryId === undefined && c.id === 'products') out.categoryId = '';
  out.id = id; out.updatedAt = serverTimestamp();

  state.busy = true; const btn = form.querySelector('button[type="submit"]'); if (btn) btn.disabled = true;
  try {
    const ref = doc(db, state.col, id);
    let before = null;
    try { const cur = await getDoc(ref); if (cur.exists()) before = stripId(cur.data()); } catch {}
    if (isNew && before) throw Object.assign(new Error('يوجد عنصر بنفس المعرف — اختر معرفاً آخر'), { code: 'exists' });
    await setDoc(ref, out, { merge: true });
    // تحقق حقيقي من الكتابة
    const chk = await getDoc(ref);
    const ok = chk.exists() && (chk.data()[Object.keys(out).find((k) => k !== 'updatedAt' && k !== 'id')] !== undefined);
    state.hist.unshift({ col: state.col, id, label: (c.label || ''), title: (out.name || out.title || out.label || out.q || id), before, after: stripId(out), ts: Date.now(), kind: isNew ? 'add' : 'edit' });
    saveHist(state.hist);
    toast(ok ? '✅ تم الحفظ والتحقق — التغيير ظاهر الآن على الموقع' : 'تم الحفظ', 'ok');
    state.edit = null; state.dirty = false;
    await loadCol();
  } catch (x) {
    if (x.code === 'exists') { toast('المعرّف مستخدم مسبقاً', 'err'); state.busy = false; if (btn) btn.disabled = false; return; }
    toast('فشل الحفظ: ' + friendly(x), 'err');
  } finally { state.busy = false; if (btn) btn.disabled = false; }
}

async function delDoc(c, id) {
  const d = state.docs.find((x) => x._id === id);
  if (!confirm(`حذف «${d?.name || d?.title || id}» نهائياً؟ يمكن استعادته من زر «الأخيرة» في الأعلى.`)) return;
  try {
    if (d) { state.hist.unshift({ col: state.col, id, label: c.label, title: (d.name || d.title || d.label || d.q || id), before: stripId(d), after: null, ts: Date.now(), kind: 'delete' }); saveHist(state.hist); }
    await deleteDoc(doc(db, state.col, id));
    const gone = !(await getDoc(doc(db, state.col, id))).exists();
    toast(gone ? '🗑 حُذف العنصر — يمكن استعادته من «الأخيرة»' : 'تم الحذف', gone ? 'ok' : '');
    state.edit = null; await loadCol();
  } catch (x) { toast('فشل الحذف: ' + friendly(x), 'err'); }
}

async function moveDoc(id, dir) {
  const sorted = [...state.docs].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  const i = sorted.findIndex((d) => d._id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= sorted.length) return;
  const a = sorted[i], b = sorted[j];
  const oa = a.order ?? i + 1, ob = b.order ?? j + 1;
  const na = ob === oa ? oa + dir : ob, nb = ob === oa ? ob - dir : oa;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, state.col, a._id), { order: na, updatedAt: serverTimestamp() });
    batch.update(doc(db, state.col, b._id), { order: nb, updatedAt: serverTimestamp() });
    await batch.commit();
    toast('تم تغيير الترتيب ✓ — انعكس على الموقع فوراً', 'ok');
    await loadCol();
  } catch (x) { toast('فشل الترتيب: ' + friendly(x), 'err'); }
}

/* ============================ undo / history ============================ */
async function openHist() {
  const m = el('histModal'); if (!m) return;
  m.hidden = false;
  const list = el('histList');
  if (!state.hist.length) { list.innerHTML = '<p class="muted center">لا توجد عمليات بعد</p>'; return; }
  list.innerHTML = state.hist.map((h, i) => `<div class="hitem">
      <div><b>${h.kind === 'delete' ? '🗑 حذف' : h.kind === 'add' ? '＋ إضافة' : '✏️ تعديل'}</b> — ${esc(h.label || h.col)}: ${esc(h.title || h.id)}
        <small class="muted">${new Date(h.ts).toLocaleString('ar-EG')} • ID: ${esc(h.id)}</small></div>
      <button class="btn ghost sm" data-undo="${i}">↩️ استعادة النسخة السابقة</button>
    </div>`).join('');
  list.querySelectorAll('[data-undo]').forEach((b) => b.addEventListener('click', async () => {
    const h = state.hist[Number(b.dataset.undo)];
    if (!h) return;
    try {
      if (h.kind === 'add' && !h.before) { await deleteDoc(doc(db, h.col, h.id)); toast('أُزيل العنصر المُضاف ✓', 'ok'); }
      else if (h.before) { await setDoc(doc(db, h.col, h.id), { ...h.before, updatedAt: serverTimestamp() }, { merge: true }); toast('تمت استعادة النسخة السابقة ✓', 'ok'); }
      state.hist.splice(Number(b.dataset.undo), 1); saveHist(state.hist);
      m.hidden = true; await loadCol();
    } catch (x) { toast('فشل الاستعادة: ' + friendly(x), 'err'); }
  }));
  m.addEventListener('click', (e) => { if (e.target === m) m.hidden = true; }, { once: true });
}

/* ============================ settings ============================ */
function renderSettings(box) {
  const s = state.docs.find((d) => d._id === 'main') || state.docs[0] || {};
  const groups = [
    ['الهوية', [['siteName', 'اسم الموقع'], ['enName', 'الاسم اللاتيني'], ['tagline', 'الشعار النصي'], ['currency', 'العملة'], ['searchPlaceholder', 'نص مربع البحث']]],
    ['الصفحة الرئيسية', [['heroTitle', 'عنوان الواجهة'], ['heroSubtitle', 'نص الواجهة', 1], ['deliveryNote', 'ملاحظة التوصيل', 1]]],
    ['التواصل والدعم', [['supportEmail', 'بريد الدعم'], ['supportPhone', 'هاتف الدعم'], ['supportHours', 'ساعات العمل']]],
    ['نصوص أخرى', [['about', 'نبذة عن الموقع', 1], ['footerNote', 'ملاحظة التذييل', 1]]],
    ['الدفع', [['payments', 'طرق الدفع (مفصولة بفاصلة)', 1]]]
  ];
  box.innerHTML = `<div class="chead"><div><h2>⚙️ إعدادات الموقع</h2><span class="muted">تظهر فوراً في الواجهة — أي حفظ يُفعّل التحديث الحيّ</span></div></div>
    <form class="editform" id="sf">
      ${groups.map(([g, items]) => `<div class="fgroup wide"><h4 class="fgh">${esc(g)}</h4><div class="fgrid">${items.map(([k, l, long]) => {
        const v = Array.isArray(s[k]) ? s[k].join(', ') : (s[k] ?? '');
        const h = hintFor('settings', k);
        return `<label class="${long ? 'wide' : ''}">${esc(l)}${long ? `<textarea name="${k}" rows="2">${esc(v)}</textarea>` : `<input name="${k}" value="${esc(v)}" ${k === 'supportEmail' ? 'dir="ltr"' : ''}/>`}${h ? `<small class="fhint">💡 ${esc(h)}</small>` : ''}</label>`;
      }).join('')}</div></div>`).join('')}
      <div class="efoot"><button class="btn primary" type="submit">💾 حفظ الإعدادات</button></div>
    </form>`;
  el('sf').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target); const out = { updatedAt: serverTimestamp(), rev: Date.now() };
    for (const [k, v] of fd.entries()) out[k] = k === 'payments' ? String(v).split(',').map((x) => x.trim()).filter(Boolean) : v;
    try { await setDoc(doc(db, 'settings', 'main'), out, { merge: true }); toast('✅ تم حفظ الإعدادات — الموقع يحدّث نفسه الآن', 'ok'); loadCol(); }
    catch (x) { toast('فشل الحفظ: ' + friendly(x), 'err'); }
  });
}

/* ============================ orders ============================ */
function renderOrders(box) {
  box.innerHTML = `<div class="chead"><div><h2>🧾 الطلبات</h2><span class="muted">${state.docs.length} طلب — غيّر الحالة من القائمة ويُرسل إشعار للعميل</span></div></div>
    <div class="tablewrap"><table>
      <thead><tr><th>#</th><th>العميل</th><th>الجوال</th><th>المدينة</th><th>الإجمالي</th><th>الدفع</th><th>حالة الدفع</th><th>الحالة</th><th>عناصر</th></tr></thead>
      <tbody>${state.docs.map((o) => `<tr data-order="${esc(o._id)}">
        <td class="id">${esc(String(o._id).slice(-6).toUpperCase())}</td><td>${esc(o.name || '')}</td><td dir="ltr">${esc(o.phone || '')}</td>
        <td>${esc(o.city || '')}</td><td><b>${esc(money(o.total))}</b></td><td>${esc(o.payment || '')}${o.walletName ? `<small class="subid">${esc(o.walletName)}</small>` : ''}</td>
        <td>${o.paymentStatus ? `<span class="pill ${o.paymentStatus === 'paid' ? 'on' : 'st pending'}">${esc({ paid: 'مدفوع', awaiting_review: 'قيد المراجعة', unpaid: 'غير مدفوع' }[o.paymentStatus] || o.paymentStatus)}</span>` : '<span class="muted">—</span>'}${o.receipt ? ` <a href="${esc(o.receipt)}" target="_blank" rel="noopener"><img class="thumb" src="${esc(o.receipt)}" alt="سند"/></a>` : ''}</td>
        <td><select class="stsel">${STATUS.map((s) => `<option value="${s[0]}" ${o.status === s[0] ? 'selected' : ''}>${s[1]}</option>`).join('')}</select></td>
        <td class="items">${(o.items || []).map((i) => `${esc(i.name)} ×${i.qty}`).join('، ')}</td>
      </tr>`).join('') || `<tr><td colspan="9" class="muted center">لا توجد طلبات</td></tr>`}</tbody>
    </table></div>`;
  box.querySelectorAll('.stsel').forEach((s) => s.addEventListener('change', async () => {
    const tr = s.closest('tr'); const id = tr.dataset.order;
    const o = state.docs.find((x) => x._id === id);
    s.disabled = true;
    try {
      await updateDoc(doc(db, 'orders', id), { status: s.value, updatedAt: serverTimestamp() });
      if (o && o.userId) {
        const nm = STATUS.find((x) => x[0] === s.value);
        await addDoc(collection(db, 'notifications'), { userId: o.userId, title: 'تحديث حالة طلبك #' + String(id).slice(-6).toUpperCase(), body: 'الطلب الآن: ' + (nm ? nm[1] : s.value), link: '/order/' + id, type: 'order', read: false, createdAt: serverTimestamp() });
      }
      toast('✅ تم تحديث حالة الطلب وإشعار العميل', 'ok');
    } catch (x) { toast('فشل التحديث: ' + friendly(x), 'err'); s.disabled = false; }
  }));
}

/* ============================ applications ============================ */
function renderApplications(box) {
  const AP = [['pending', 'قيد المراجعة'], ['approved', 'تمت الموافقة'], ['rejected', 'مرفوض']];
  box.innerHTML = `<div class="chead"><div><h2>📨 طلبات الانضمام</h2><span class="muted">${state.docs.length} طلب — عند الموافقة على «فتح متجر» يُنشأ المتجر تلقائياً ويفتح له التاجر لوحة منتجاته</span></div></div>
    <div class="tablewrap"><table>
      <thead><tr><th>#</th><th>النوع</th><th>الاسم</th><th>المتجر</th><th>الجوال</th><th>المدينة</th><th>الباب</th><th>ملاحظات</th><th>الحالة</th><th>إجراء</th></tr></thead>
      <tbody>${state.docs.map((a) => `<tr data-app="${esc(a._id)}">
        <td class="id">${esc(String(a._id).slice(-6).toUpperCase())}</td>
        <td>${a.type === 'courier' ? 'مندوب توصيل' : 'فتح متجر'}</td>
        <td>${esc(a.name || '')}</td><td>${esc(a.storeName || '—')}</td><td dir="ltr">${esc(a.phone || '')}</td>
        <td>${esc(a.city || '')}</td><td>${esc(a.category || '—')}</td><td>${esc(a.notes || '')}</td>
        <td><span class="pill st ${a.status === 'approved' ? 'delivered' : a.status === 'rejected' ? 'cancelled' : 'pending'}">${esc((AP.find((x) => x[0] === a.status) || ['', a.status])[1])}</span></td>
        <td class="acts">
          ${a.status !== 'approved' ? `<button data-approve="${esc(a._id)}">موافقة</button>` : ''}
          ${a.status !== 'rejected' ? `<button data-reject="${esc(a._id)}" class="danger">رفض</button>` : ''}
        </td>
      </tr>`).join('') || `<tr><td colspan="10" class="muted center">لا توجد طلبات انضمام</td></tr>`}</tbody>
    </table></div>`;
  const notify = (userId, title, body, link) => addDoc(collection(db, 'notifications'), { userId, title, body, link: link || '/notifications', type: 'application', read: false, createdAt: serverTimestamp() });
  const closeDuplicates = async (a) => {
    const dups = state.docs.filter((x) => x._id !== a._id && x.userId === a.userId && x.type === a.type && x.status === 'pending');
    for (const d of dups) { try { await updateDoc(doc(db, 'applications', d._id), { status: 'rejected', note: 'طلب مكرر — أُغلق تلقائياً', decidedAt: serverTimestamp() }); } catch {} }
  };
  const approve = async (a) => {
    if (a.type !== 'courier') {
      let doorId = '';
      try {
        const ds = await getDocs(collection(db, 'doors'));
        const d = ds.docs.map((x) => ({ id: x.id, ...x.data() })).find((x) => x.name === a.category || x.id === a.category);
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
    await loadCol(); toast('✅ تمت الموافقة وإشعار العميل', 'ok');
  };
  const reject = async (a) => {
    await updateDoc(doc(db, 'applications', a._id), { status: 'rejected', decidedAt: serverTimestamp() });
    await notify(a.userId, a.type === 'courier' ? 'رُفض طلب الانضمام كمندوب' : 'رُفض طلب فتح المتجر', 'يمكنك تعديل الطلب ومحاولة التقديم مرة أخرى.', '/join/store');
    toast('تم الرفض');
  };
  box.querySelectorAll('[data-approve]').forEach((b) => b.addEventListener('click', async () => {
    const a = state.docs.find((d) => d._id === b.dataset.approve);
    b.disabled = true;
    try { await approve(a); } catch (x) { b.disabled = false; toast('فشل: ' + friendly(x), 'err'); }
  }));
  box.querySelectorAll('[data-reject]').forEach((b) => b.addEventListener('click', async () => {
    const a = state.docs.find((d) => d._id === b.dataset.reject);
    b.disabled = true;
    try { await reject(a); await loadCol(); } catch (x) { b.disabled = false; toast('فشل: ' + friendly(x), 'err'); }
  }));
}

/* ============================ wallet requests ============================ */
function renderWalletRequests(box) {
  const RS = [['pending', 'قيد المراجعة'], ['approved', 'تمت الموافقة'], ['rejected', 'مرفوض']];
  const ML = { purchases: 'مشتريات', instant: 'فوري', transfer: 'حوالة' };
  box.innerHTML = `<div class="chead"><div><h2>💰 طلبات تغذية المحفظة</h2><span class="muted">${state.docs.length} طلب — الموافقة تضيف المبلغ إلى رصيد محفظة العميل فوراً</span></div></div>
    <div class="tablewrap"><table>
      <thead><tr><th>#</th><th>العميل</th><th>المبلغ</th><th>المحفظة</th><th>الطريقة</th><th>رقم الإيداع</th><th>الكود / الهاتف / الحوالة</th><th>السند</th><th>الحالة</th><th>إجراء</th></tr></thead>
      <tbody>${state.docs.map((r) => `<tr data-wr="${esc(r._id)}">
        <td class="id">${esc(String(r._id).slice(-6).toUpperCase())}</td>
        <td>${esc(r.userName || r.userEmail || r.userId || '')}</td>
        <td><b>${esc(money(r.amount))}</b></td>
        <td>${esc(r.walletName || '')}</td>
        <td>${esc(ML[r.method || 'purchases'] || '')}</td>
        <td dir="ltr">${esc(r.account || '')}</td>
        <td dir="ltr">${esc([r.purchaseCode, r.walletPhone, r.txref].filter(Boolean).join(' • ') || '—')}</td>
        <td>${r.receipt ? `<a href="${esc(r.receipt)}" target="_blank" rel="noopener"><img class="thumb" src="${esc(r.receipt)}" alt="سند"/></a>` : '—'}</td>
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
    b.disabled = true;
    try {
      await setDoc(doc(db, 'users', r.userId), { walletBalance: increment(Number(r.amount) || 0), updatedAt: serverTimestamp() }, { merge: true });
      await updateDoc(doc(db, 'walletRequests', r._id), { status: 'approved', decidedAt: serverTimestamp() });
      await notify(r.userId, 'تم شحن محفظتك ✓', `أُضيف ${r.amount} إلى رصيدك عبر ${r.walletName || ''}.`);
      toast('✅ تمت الموافقة وإضافة الرصيد', 'ok');
      await loadCol();
    } catch (x) { b.disabled = false; toast('فشل: ' + friendly(x), 'err'); }
  }));
  box.querySelectorAll('[data-wno]').forEach((b) => b.addEventListener('click', async () => {
    const r = state.docs.find((x) => x._id === b.dataset.wno);
    try {
      await updateDoc(doc(db, 'walletRequests', b.dataset.wno), { status: 'rejected', decidedAt: serverTimestamp() });
      if (r) await notify(r.userId, 'تم رفض طلب تغذية المحفظة', 'يمكنك إعادة المحاولة بمعلومات صحيحة.');
      toast('تم الرفض'); await loadCol();
    } catch (x) { toast('فشل: ' + friendly(x), 'err'); }
  }));
}

/* ============================ users ============================ */
function renderUsers(box) {
  box.innerHTML = `<div class="chead"><div><h2>👥 المستخدمون</h2><span class="muted">${state.docs.length} مستخدم — يمكنك تعديل رصيد المحفظة أو الترتيب</span></div>
    <div class="csearch"><input id="uSearch" type="search" placeholder="🔎 بحث بالبريد أو الاسم…"/></div></div>
    <div class="tablewrap"><table>
      <thead><tr><th>الاسم</th><th>البريد</th><th>الدور</th><th>المدينة</th><th>رصيد المحفظة</th><th>إجراءات</th></tr></thead>
      <tbody id="uBody">${state.docs.map((u) => `<tr data-uid="${esc(u._id)}">
        <td>${esc(u.name || u.displayName || '—')}</td><td dir="ltr">${esc(u.email || u._id)}</td>
        <td><span class="pill ${u.role === 'merchant' ? 'st confirmed' : 'off'}">${esc(u.role === 'merchant' ? 'تاجر' : (u.role || 'عميل'))}</span></td>
        <td>${esc(u.city || '—')}</td><td><b>${esc(money(u.walletBalance || 0))}</b></td>
        <td class="acts"><button data-wbal="${esc(u._id)}">💰 تعديل الرصيد</button></td>
      </tr>`).join('') || `<tr><td colspan="6" class="muted center">لا يوجد مستخدمون</td></tr>`}</tbody>
    </table></div>`;
  const us = el('uSearch');
  if (us) us.addEventListener('input', () => { const q = us.value.trim().toLowerCase(); el('uBody').querySelectorAll('tr').forEach((tr) => { tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none'; }); });
  box.querySelectorAll('[data-wbal]').forEach((b) => b.addEventListener('click', async () => {
    const u = state.docs.find((x) => x._id === b.dataset.wbal);
    const v = prompt(`رصيد محفظة ${u.name || u.email || u._id} الحالي: ${u.walletBalance || 0}\nاكتب الرصيد الجديد:`, String(u.walletBalance || 0));
    if (v === null) return;
    const n = Number(v); if (isNaN(n) || n < 0) return toast('قيمة غير صالحة', 'err');
    try {
      await setDoc(doc(db, 'users', u._id), { walletBalance: n, updatedAt: serverTimestamp() }, { merge: true });
      toast('✅ تم تحديث الرصيد', 'ok'); await loadCol();
    } catch (x) { toast('فشل: ' + friendly(x), 'err'); }
  }));
}

/* ============================ audit ============================ */
async function renderAudit(box) {
  box.innerHTML = `<div class="chead"><div><h2>🩺 فحص صحة المحتوى</h2><span class="muted">فحص فعلي للبيانات في Firestore: روابط ناقصة، صور مفقودة، ربط خاطئ، إحداثيات غير محددة…</span></div><button class="btn ghost sm" id="reAudit">🔄 إعادة الفحص</button></div><div id="auditBox"><div class="splash small"><div class="spinner"></div></div></div>`;
  el('reAudit').addEventListener('click', () => renderAudit(box));
  const cols = ['products', 'categories', 'subCategories', 'doors', 'stores', 'banners', 'offers', 'navItems', 'homeSections', 'paymentWallets', 'pages', 'faqs'];
  const data = {};
  await Promise.all(cols.map(async (c) => { try { const s = await getDocs(collection(db, c)); data[c] = s.docs.map((d) => ({ ...d.data(), _id: d.id })); } catch { data[c] = []; } }));
  const issues = [];
  const add = (sev, col, id, title, text) => issues.push({ sev, col, id, title, text });
  const catIds = new Set((data.categories || []).map((x) => x._id));
  const subIds = new Set((data.subCategories || []).map((x) => x._id));
  const doorIds = new Set((data.doors || []).map((x) => x._id));
  const storeIds = new Set((data.stores || []).map((x) => x._id));
  (data.products || []).forEach((p) => {
    const nm = p.name || p._id;
    if (p.active === false) return;
    if (!p.categoryId) add('mid', 'products', p._id, nm, 'بدون قسم رئيسي — لن يظهر في «الفئات».');
    else if (!catIds.has(p.categoryId)) add('high', 'products', p._id, nm, `القسم «${p.categoryId}» غير موجود.`);
    if (p.subCategoryId && !subIds.has(p.subCategoryId)) add('high', 'products', p._id, nm, `القسم الفرعي «${p.subCategoryId}» غير موجود.`);
    if (p.storeId && !storeIds.has(p.storeId)) add('high', 'products', p._id, nm, `المتجر «${p.storeId}» غير موجود.`);
    if (!p.storeId) add('low', 'products', p._id, nm, 'بدون متجر — يظهر في الفئات لكن ليس في أي صفحة متجر.');
    if (!(p.image || (p.images || [])[0])) add('mid', 'products', p._id, nm, 'بدون صورة — تظهر بطاقة بأيقونة بدلاً من الصورة.');
    if (p.price === null || p.price === undefined || p.price === '') add('low', 'products', p._id, nm, 'السعر فارغ — يظهر «يُحدد لاحقاً».');
    if (p.doorId && !doorIds.has(p.doorId)) add('mid', 'products', p._id, nm, `الباب «${p.doorId}» غير موجود.`);
  });
  (data.categories || []).forEach((c) => { if (c.doorId && !doorIds.has(c.doorId)) add('mid', 'categories', c._id, c.name || c._id, `الباب «${c.doorId}» غير موجود.`); if (!c.image && !c.icon) add('low', 'categories', c._id, c.name || c._id, 'بدون صورة ولا أيقونة.'); });
  (data.subCategories || []).forEach((s) => { if (!s.categoryId || !catIds.has(s.categoryId)) add('high', 'subCategories', s._id, s.name || s._id, `القسم الرئيسي «${s.categoryId || '—'}» غير موجود — لن يظهر.`); });
  (data.stores || []).forEach((s) => {
    if (!s.lat || !s.lng) add('mid', 'stores', s._id, s.name || s._id, 'بدون إحداثيات — لن يظهر بترتيب المسافة في «المتاجر القريبة». أضف lat/lng.');
    if (!s.logo) add('low', 'stores', s._id, s.name || s._id, 'بدون شعار.');
    if (!s.doorId && !s.category) add('low', 'stores', s._id, s.name || s._id, 'بدون باب/تصنيف.');
  });
  (data.banners || []).forEach((b) => { if (!b.image) add('low', 'banners', b._id, b.title || b._id, 'بدون صورة بانر (يُستخدم أصل التطبيق الافتراضي).'); if (!b.link) add('low', 'banners', b._id, b.title || b._id, 'بدون رابط عند الضغط.'); });
  (data.offers || []).forEach((o) => { if (!o.image) add('low', 'offers', o._id, o.title || o._id, 'بدون صورة للعرض.'); if (o.price != null && (o.oldPrice == null || Number(o.oldPrice) <= Number(o.price))) add('low', 'offers', o._id, o.title || o._id, 'السعر القديم غير صالح لحساب نسبة الخصم.'); });
  (data.paymentWallets || []).forEach((w) => { if (!w.account) add('high', 'paymentWallets', w._id, w.name || w._id, 'بدون رقم إيداع — العميل لا يستطيع التحويل.'); if (!w.method) add('low', 'paymentWallets', w._id, w.name || w._id, 'بدون طريقة (مشتريات/فوري/حوالة).'); });
  const validNav = ['/', '/categories', '/cart', '/trend', '/orders', '/account', '/stores'];
  (data.navItems || []).forEach((n) => { if (!validNav.includes(n.path)) add('mid', 'navItems', n._id, n.label || n._id, `المسار «${n.path || '—'}» غير معروف للواجهة.`); });
  (data.homeSections || []).forEach((h) => { if (!['banners', 'categories', 'offers', 'flash', 'autostrip', 'nearby', 'products', 'stores', 'faq'].includes(h._id)) add('low', 'homeSections', h._id, h.title || h._id, 'معرّف قسم غير معروف للواجهة — لن يظهر.'); });

  const bySev = { high: issues.filter((i) => i.sev === 'high'), mid: issues.filter((i) => i.sev === 'mid'), low: issues.filter((i) => i.sev === 'low') };
  const C = BY_ID;
  const card = (tone, ic, label, arr) => `<div class="acard ${tone}"><h3>${ic} ${label}<b>${arr.length}</b></h3>${arr.length ? `<div class="alist">${arr.slice(0, 40).map((i) => `<button class="aitem" data-acol="${i.col}" data-aid="${i.id}"><b>${esc((C[i.col] || {}).label || i.col)}: ${esc(i.title)}</b><small>${esc(i.text)}</small><span>فتح للتعديل ↗</span></button>`).join('')}</div>` : '<p class="muted">لا ملاحظات ✓</p>'}</div>`;
  const box2 = el('auditBox');
  box2.innerHTML = `<div class="asum">
      <div><b>${issues.length}</b><small>إجمالي الملاحظات</small></div>
      <div class="hi"><b>${bySev.high.length}</b><small>حرجة يجب إصلاحها</small></div>
      <div class="mi"><b>${bySev.mid.length}</b><small>مهمة</small></div>
      <div class="lo"><b>${bySev.low.length}</b><small>تحسينية</small></div>
      <div><b>${(data.products || []).length}</b><small>منتج</small></div>
      <div><b>${(data.stores || []).length}</b><small>متجر</small></div>
    </div>
    ${card('hi', '🚨', 'حرجة', bySev.high)}${card('mi', '⚠️', 'مهمة', bySev.mid)}${card('lo', '💡', 'تحسينية', bySev.low)}`;
  box2.querySelectorAll('[data-acol]').forEach((b) => b.addEventListener('click', () => { state.col = b.dataset.acol; state.edit = null; state.q = ''; loadCol().then(() => { state.edit = state.docs.find((d) => d._id === b.dataset.aid); renderContent(BY_ID[state.col]); el('editform')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); }));
}

/* ============================ data load ============================ */
async function loadRefs() {
  const r = {};
  await Promise.all(['doors', 'categories', 'subCategories', 'stores'].map(async (c) => {
    try { const s = await getDocs(collection(db, c)); r[c] = s.docs.map((x) => ({ _id: x.id, ...x.data() })); }
    catch { r[c] = []; }
  }));
  state.refs = r;
}
async function loadCounts() {
  const out = {};
  await Promise.all(['orders', 'applications', 'walletRequests'].map(async (c) => {
    try { const s = await getDocs(collection(db, c)); out[c] = s.docs.filter((d) => (d.data().status === 'pending')).length; } catch { out[c] = 0; }
  }));
  state.counts = out;
}

async function loadCol() {
  el('content') && (el('content').innerHTML = '<div class="splash small"><div class="spinner"></div></div>');
  if (state.col === 'audit') { shell(); return renderAudit(el('content')); }
  try {
    if (['products', 'categories', 'subCategories', 'stores', 'branches'].includes(state.col)) await loadRefs();
    const s = await getDocs(collection(db, state.col));
    state.docs = s.docs.map((d) => ({ ...d.data(), _id: d.id }));
    if (state.col === 'settings') state.docs.sort((a, b) => (a._id === 'main' ? -1 : 1));
    else if (['orders', 'users', 'applications', 'notifications', 'walletRequests'].includes(state.col)) state.docs.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    else state.docs.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  } catch (x) { state.docs = []; toast('تعذر التحميل: ' + friendly(x), 'err'); }
  try { await loadCounts(); } catch {}
  shell();
  const c = BY_ID[state.col] || BY_ID.products;
  renderContent(c);
}

onAuthStateChanged(auth, async (u) => {
  state.user = u;
  if (!u) { state.isAdmin = false; return loginView(); }
  try {
    const s = await getDoc(doc(db, 'admins', u.uid));
    state.isAdmin = s.exists() || (u.customClaims?.admin === true);
  } catch { state.isAdmin = false; }
  if (!state.isAdmin) return noAccess();
  await loadRefs();
  await loadCounts();
  await loadCol();
});

/* unsaved guard */
window.addEventListener('beforeunload', (e) => { if (state.edit) { e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const m = el('histModal'); if (m && !m.hidden) m.hidden = true; } });

/* color inputs sync */
document.addEventListener('input', (e) => {
  const cs = e.target.closest ? e.target.closest('[data-color-src]') : null;
  if (!cs) return;
  const txt = cs.parentElement.querySelector('input[type="text"], input:not([type])');
  if (txt) txt.value = cs.value.toUpperCase();
});

/* wire category → subcategory, after each edit form render */
const mo = new MutationObserver(() => {
  const f = el('editform');
  if (f && !f.dataset.wired) {
    f.dataset.wired = '1';
    wireSubSelect(f, state.edit && !state.edit._new ? state.edit : null);
    const ce = el('cancelEdit'); if (ce) ce.addEventListener('click', () => { if (confirm('إلغاء التعديل دون حفظ؟')) { state.edit = null; renderContent(BY_ID[state.col] || BY_ID.products); } });
    const ce2 = el('cancelEdit2'); if (ce2) ce2.addEventListener('click', () => { if (confirm('إلغاء التعديل دون حفظ؟')) { state.edit = null; renderContent(BY_ID[state.col] || BY_ID.products); } });
    const di = el('delInForm'); if (di) di.addEventListener('click', () => delDoc(BY_ID[state.col], state.edit._id));
  }
});
mo.observe(document.body, { childList: true, subtree: true });
