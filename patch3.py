def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)

# ---- 1) fix pages.js ternary ----
p=rd('site/src/pages.js')
p=p.replace("` : (tab === 'about' ? `<div class=\"pdsection\"><h3>عن المتجر</h3>", "` : tab === 'about' ? `<div class=\"pdsection\"><h3>عن المتجر</h3>",1)
p=p.replace("      </div></div>` : '')}` : `\n  <div class=\"catchips stchips\">", "      </div></div>` : `\n  <div class=\"catchips stchips\">",1)
wr('site/src/pages.js',p)

# ---- 2) append CSS to site ----
css=rd('site/src/styles.css')
add='''
/* ================= إصلاح نهائي: صورة بطاقة المنتج بمقاس ثابت 1:1 ================= */
.pmedia{position:relative;width:100%;aspect-ratio:1/1;height:auto!important;flex:none;overflow:hidden}
.pcover{position:absolute;inset:0;display:block}
.pcover img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pbody{min-height:0}
/* ================= بطاقات العروض: ارتفاع موحّد بلا فراغات ================= */
.oscroll{align-items:stretch;height:336px;padding-bottom:6px}
.ocard{height:100%;min-height:0}
.obody{display:flex;flex-direction:column;gap:4px;padding:9px 11px 11px;flex:1;min-height:0}
.olist{flex:1;min-height:0;max-height:none;overflow:hidden}
.oprice{margin-top:auto!important;flex:none}
/* ================= الفروع ================= */
.brlist{display:flex;flex-direction:column;gap:10px;margin-top:8px}
.britem{display:flex;gap:11px;align-items:flex-start;background:#FFF9F4;border:1px solid #FFE6D3;border-radius:16px;padding:11px 12px}
.brico{width:38px;height:38px;border-radius:12px;background:#FFF0E2;color:var(--accent);display:grid;place-items:center;flex:none}
.brinfo{display:flex;flex-direction:column;gap:2px;min-width:0}
.brinfo b{font-size:13.5px;font-weight:800}
.brinfo small{font-size:11.5px;color:var(--muted)}
.brinfo em{font-style:normal;font-size:11.5px;color:#B4520D;font-weight:700}
'''
if 'إصلاح نهائي: صورة بطاقة المنتج' not in css:
    wr('site/src/styles.css', css+add); print('site css ok')

# ---- 3) admin: branches + selects + labels + items ----
a=rd('admin/src/main.js')
if "id: 'branches'" not in a:
    a=a.replace("  { id: 'banners',", "  { id: 'branches', label: 'الفروع', icon: '📍', fields: ['name', 'storeId', 'city', 'area', 'address', 'phone', 'hours', 'icon', 'order', 'active'], cols: ['name', 'storeId', 'city', 'area', 'order', 'active'] },\n  { id: 'banners',",1)

labels = '''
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
'''
if 'const LABELS =' not in a:
    a=a.replace("/* ---------------- auth ---------------- */", labels + "\n/* ---------------- auth ---------------- */",1)

# replace editForm body field loop
old = "    ${c.fields.map((k) => {\n      const v = d[k];\n      if (k === 'active') return `<label class=\"row\"><input type=\"checkbox\" name=\"active\" ${v === false ? '' : 'checked'} /><span>ظاهر في الموقع</span></label>`;\n      if (k === 'featured' || k === 'popular' || k === 'flash') return `<label class=\"row\"><input type=\"checkbox\" name=\"${k}\" ${v ? 'checked' : ''} /><span>${k === 'featured' ? 'بنر مميز' : k === 'popular' ? 'الأكثر مبيعاً' : 'تخفيض حصري'}</span></label>`;\n      const isLong = k === 'desc' || k === 'body' || k === 'a' || k === 'subtitle';\n      return `<label>${esc(k)}${isLong ? `<textarea name=\"${k}\" rows=\"3\">${esc(v ?? '')}</textarea>` : `<input name=\"${k}\" value=\"${esc(v ?? '')}\" />`}</label>`;\n    }).join('')}"
new = """    ${c.fields.map((k) => {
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
      if (k === 'items') return `<label>${esc(lab)}<textarea name="items" rows="4" placeholder="سطر لكل عنصر">${esc(Array.isArray(v) ? v.join('\\n') : (v ?? ''))}</textarea></label>`;
      const isLong = k === 'desc' || k === 'body' || k === 'a' || k === 'subtitle';
      return `<label>${esc(lab)}${isLong ? `<textarea name="${k}" rows="3">${esc(v ?? '')}</textarea>` : `<input name="${k}" value="${esc(v ?? '')}" />`}</label>`;
    }).join('')}"""
if old in a:
    a=a.replace(old,new,1); print('admin editForm ok')
else:
    print('ADMIN EDITFORM NOT FOUND')

# saveEdit: items array + skip empty select for refs
a=a.replace("    let v = fd.get(k);\n    if (v === null || v === '') continue;",
            "    if (k === 'items') { out[k] = String(fd.get(k) || '').split('\\n').map((x) => x.trim()).filter(Boolean); continue; }\n    let v = fd.get(k);\n    if (v === null || v === '') continue;",1)

# load refs on login
a=a.replace("  state.col = 'products';\n  await loadCol();", "  state.col = 'products';\n  await loadRefs();\n  await loadCol();",1)

# state.refs init
a=a.replace("const state = { user: null, isAdmin: false, col: 'products', docs: [], edit: null, busy: false };",
            "const state = { user: null, isAdmin: false, col: 'products', docs: [], edit: null, busy: false, refs: {} };",1)

# cascading change handler
casc = """
/* ترشيح القسم الفرعي عند تغيير القسم الرئيسي */
document.addEventListener('change', (e) => {
  const sel = e.target.closest ? e.target.closest('select[name="categoryId"]') : null; if (!sel) return;
  const form = sel.closest('form'); if (!form) return;
  const sub = form.querySelector('select[name="subCategoryId"]'); if (!sub) return;
  let rows = []; try { rows = JSON.parse(sub.dataset.opts || '[]'); } catch {}
  const f = rows.filter((r) => !sel.value || r[2] === sel.value);
  sub.innerHTML = '<option value="">— بدون —</option>' + f.map((r) => `<option value="${esc(r[0])}">${esc(r[1])}</option>`).join('');
});

/* ---------------- shell ---------------- */"""
if 'ترشيح القسم الفرعي' not in a:
    a=a.replace("/* ---------------- shell ---------------- */", casc,1)
wr('admin/src/main.js',a)

# ---- 4) admin css: selects ----
ac=rd('admin/src/styles.css')
acadd='''
.editform select,.editform input,.editform textarea{width:100%;padding:10px 12px;border:1px solid #E4D9CE;border-radius:12px;background:#fff;font-family:inherit;font-size:14px;color:#1B2434}
.editform select:focus,.editform input:focus,.editform textarea:focus{outline:0;border-color:#F37021;box-shadow:0 0 0 3px rgba(243,112,33,.14)}
'''
if '.editform select' not in ac:
    wr('admin/src/styles.css', ac+acadd); print('admin css ok')
