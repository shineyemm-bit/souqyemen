import re,io,json
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)

# ---------- site/src/core.js : add branches ----------
c=rd('site/src/core.js')
if "'branches'" not in c:
    c=c.replace("'stores', 'products',", "'stores', 'branches', 'products',",1)
    wr('site/src/core.js',c); print('core branches ok')

# ---------- firestore.rules ----------
r=rd('firestore.rules')
if "'branches'" not in r:
    i=r.find('publicReadable')
    seg=r[i:i+600]
    seg2=seg.replace("'stores'","'stores', 'branches'",1)
    r=r[:i]+seg2+r[i+600:]
    wr('firestore.rules',r); print('rules ok')

# ---------- site/src/ui.js : offerCard rewrite ----------
u=rd('site/src/ui.js')
m=re.search(r"export function offerCard\(o\) \{.*?\n\}\n", u, re.S)
new_offer = '''export function offerCard(o) {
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
'''
if m: u=u[:m.start()]+new_offer+u[m.end():]; wr('site/src/ui.js',u); print('offerCard ok')
else: print('OFFER CARD NOT FOUND')

# ---------- site/src/pages.js : branches in store page ----------
p=rd('site/src/pages.js')
if "list('branches')" not in p:
    p=p.replace("  const following = (state.follows || []).includes(st.id);\n  const followers = state.storeFollowers?.[id];",
                "  const branches = list('branches').filter((b) => b.storeId === id && b.active !== false);\n  const following = (state.follows || []).includes(st.id);\n  const followers = state.storeFollowers?.[id];",1)
    p=p.replace("const tabs = [['all', 'جميع المنتجات'], ['top', 'الأكثر طلباً'], ['offers', 'العروض'], ['about', 'عن المتجر']];",
                "const tabs = [['all', 'جميع المنتجات'], ['top', 'الأكثر طلباً'], ['offers', 'العروض'], ...(branches.length ? [['branches', 'الفروع']] : []), ['about', 'عن المتجر']];",1)
    br_block = '''  ${tab === 'branches' ? `<div class="pdsection"><h3>فروع ${esc(st.name)}</h3>
      <div class="brlist">${branches.map((b) => `<div class="britem">
        <span class="brico">${icon(b.icon || 'pin', 18)}</span>
        <div class="brinfo"><b>${esc(b.name || '')}</b>
          <small>${esc([b.city, b.area].filter(Boolean).join(' — '))}</small>
          ${b.address ? `<small class="braddr">${esc(b.address)}</small>` : ''}
          <em>${b.hours ? `${esc(b.hours)}` : ''}${b.phone ? ` • ${esc(b.phone)}` : ''}</em></div>
      </div>`).join('')}</div></div>` : (tab === 'about' ? '''
    p=p.replace("  ${tab === 'about' ? `<div class=\"pdsection\"><h3>عن المتجر</h3>", br_block + "`<div class=\"pdsection\"><h3>عن المتجر</h3>",1)
    # close the extra paren: find the end of about block "      </div></div>` : `"
    p=p.replace("      </div></div>` : `\n  <div class=\"catchips stchips\">", "      </div></div>` : '')}` : `\n  <div class=\"catchips stchips\">",1)
    wr('site/src/pages.js',p); print('pages branches ok')
else: print('pages branches exists')

# ---------- site/src/merchant.js : dependent selects ----------
mn=rd('site/src/merchant.js')
old_cat = '''    <label>التصنيف<select name="categoryId" required>${cats.map((c) => `<option value="${c.id}" ${d.categoryId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <label>القسم الفرعي<select name="subCategoryId"><option value="">— بدون —</option>${subs.map((s) => `<option value="${s.id}" ${d.subCategoryId === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>'''
if old_cat in mn:
    new_cat = '''    <label>القسم الرئيسي<select name="categoryId" required data-dep="subCategoryId" data-dep-rows="${esc(JSON.stringify(subs.map((s) => [s.id, s.name, s.categoryId || ''])))}">${cats.map((c) => `<option value="${c.id}" ${d.categoryId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <label>القسم الفرعي<select name="subCategoryId"><option value="">— بدون —</option>${subs.filter((s) => s.categoryId === d.categoryId).map((s) => `<option value="${s.id}" ${d.subCategoryId === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>'''
    mn=mn.replace(old_cat,new_cat,1)
    wr('site/src/merchant.js',mn); print('merchant dep ok')
else: print('MERCHANT SELECT NOT FOUND')

# merchant store: add city field
mn=rd('site/src/merchant.js')
if 'name="city"' not in mn:
    mn=mn.replace('<label>رقم التواصل<input name="phone" inputmode="tel" value="${esc(st.phone || \'\')}"/></label>',
                  '<label>المدينة<input name="city" value="${esc(st.city || \'صنعاء\')}"/></label>\n    <label>رقم التواصل<input name="phone" inputmode="tel" value="${esc(st.phone || \'\')}"/></label>',1)
    wr('site/src/merchant.js',mn); print('merchant city ok')

# ---------- site/src/main.js : dep change handler + store city save ----------
mjs=rd('site/src/main.js')
if 'data-dep' not in mjs:
    mjs=mjs.replace("const auth = () => window.__auth;", '''/* تغيير القسم الرئيسي يرشّح الأقسام الفرعية المرتبطة به */
document.addEventListener('change', (e) => {
  const sel = e.target.closest ? e.target.closest('select[data-dep]') : null; if (!sel) return;
  const form = sel.closest('form'); if (!form) return;
  const target = form.querySelector(`select[name="${sel.dataset.dep}"]`); if (!target) return;
  let rows = []; try { rows = JSON.parse(sel.dataset.depRows || '[]'); } catch {}
  const opts = rows.filter((r) => !sel.value || r[2] === sel.value);
  target.innerHTML = `<option value="">— بدون —</option>` + opts.map((r) => `<option value="${esc(r[0])}">${esc(r[1])}</option>`).join('');
});

const auth = () => window.__auth;''',1)
    wr('site/src/main.js',mjs); print('main dep ok')
if "city: String(fd.get('city')" not in mjs:
    mjs=rd('site/src/main.js')
    mjs=mjs.replace("        phone: String(fd.get('phone') || ''), deliveryTime: String(fd.get('deliveryTime') || '30-60 دقيقة'),",
                    "        phone: String(fd.get('phone') || ''), city: String(fd.get('city') || ''), deliveryTime: String(fd.get('deliveryTime') || '30-60 دقيقة'),",1)
    wr('site/src/main.js',mjs); print('main city ok')
