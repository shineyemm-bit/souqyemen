/* قائمة منسدلة مضمّنة داخل النموذج (تنسدل للأسفل — بدون نافذة منبثقة) */
import { esc } from './util.js';

const CHEV = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9.5 6 6 6-6"/></svg>';

export function ddOptions(groups, value) {
  if (!groups || !groups.length) return '<div class="dd-empty">لا توجد خيارات</div>';
  return groups.map((g) => `<div class="dd-grp">
      ${g.label ? `<div class="dd-gh"><span>${esc(g.label)}</span><small>${g.items.length}</small></div>` : ''}
      ${g.items.map((it) => `<button type="button" role="option" aria-selected="${it.id === value ? 'true' : 'false'}" class="dd-opt${it.id === value ? ' on' : ''}" data-dd-opt data-val="${esc(it.id)}">${esc(it.name)}</button>`).join('')}
    </div>`).join('');
}

export function ddGroupsFromRows(rows, cat) {
  const map = new Map();
  (rows || []).filter((r) => !cat || r[2] === cat).forEach((r) => {
    const key = r[3] || '';
    if (!map.has(key)) map.set(key, []);
    map.get(key).push({ id: r[0], name: r[1] });
  });
  return [...map.entries()].map(([label, items]) => ({ label, items }));
}

export function ddField(o) {
  const { name, value = '', groups = [], placeholder = 'اختر…', dep = '', depRows = null } = o;
  const flat = (groups || []).flatMap((g) => g.items);
  const cur = flat.find((x) => x.id === value);
  const many = flat.length > 7;
  return `<div class="dd" data-dd="${esc(name)}" data-placeholder="${esc(placeholder)}"${dep ? ` data-dep="${esc(dep)}"` : ''}${depRows ? ` data-dep-rows="${esc(JSON.stringify(depRows))}"` : ''}>
    <button type="button" class="dd-btn" data-dd-toggle aria-expanded="false">
      <span class="dd-cur${cur ? '' : ' ph'}" data-dd-label>${cur ? esc(cur.name) : esc(placeholder)}</span>
      <i class="dd-chev">${CHEV}</i>
    </button>
    <div class="dd-panel" data-dd-panel hidden>
      ${many ? `<div class="dd-search"><input type="search" data-dd-q placeholder="ابحث في الخيارات…" autocomplete="off"/></div>` : ''}
      <div class="dd-list">${ddOptions(groups, value)}</div>
      <button type="button" class="dd-clear" data-dd-clear>إلغاء الاختيار</button>
    </div>
    <input type="hidden" name="${esc(name)}" value="${esc(value)}" data-dd-input/>
  </div>`;
}

function closeAll(except) {
  document.querySelectorAll('.dd.open').forEach((d) => {
    if (d === except) return;
    d.classList.remove('open');
    const p = d.querySelector('[data-dd-panel]'); if (p) p.hidden = true;
    const b = d.querySelector('[data-dd-toggle]'); if (b) b.setAttribute('aria-expanded', 'false');
  });
}
function ddRebuild(dd, groups, value) {
  const list = dd.querySelector('.dd-list'); if (!list) return;
  list.innerHTML = ddOptions(groups, value || '');
  const inp = dd.querySelector('[data-dd-input]'); if (inp) inp.value = value || '';
  const lab = dd.querySelector('[data-dd-label]');
  const flat = (groups || []).flatMap((g) => g.items);
  const cur = flat.find((x) => x.id === value);
  if (lab) { lab.textContent = cur ? cur.name : (dd.dataset.placeholder || 'اختر…'); lab.classList.toggle('ph', !cur); }
}

let _ddBound = false;
export function bindDd() {
  if (_ddBound) return; _ddBound = true;
  document.addEventListener('click', (e) => {
    const t = e.target.closest ? e.target.closest('.dd') : null;
    if (!t) { closeAll(null); return; }
    if (e.target.closest('[data-dd-toggle]')) {
      const panel = t.querySelector('[data-dd-panel]'); if (!panel) return;
      const willOpen = panel.hidden;
      closeAll(t);
      panel.hidden = !willOpen;
      t.classList.toggle('open', willOpen);
      const bt = t.querySelector('[data-dd-toggle]'); if (bt) bt.setAttribute('aria-expanded', String(willOpen));
      if (willOpen) { const q = t.querySelector('[data-dd-q]'); if (q) setTimeout(() => q.focus(), 30); }
      return;
    }
    const opt = e.target.closest('[data-dd-opt]');
    if (opt) {
      const val = opt.dataset.val || '';
      const inp = t.querySelector('[data-dd-input]'); if (inp) inp.value = val;
      const lab = t.querySelector('[data-dd-label]'); if (lab) { lab.textContent = opt.textContent.trim(); lab.classList.remove('ph'); }
      t.querySelectorAll('.dd-opt').forEach((o) => { const on = o === opt; o.classList.toggle('on', on); o.setAttribute('aria-selected', String(on)); });
      const panel = t.querySelector('[data-dd-panel]'); if (panel) panel.hidden = true;
      t.classList.remove('open');
      const bt = t.querySelector('[data-dd-toggle]'); if (bt) bt.setAttribute('aria-expanded', 'false');
      if (t.dataset.dep) {
        const form = t.closest('form') || document;
        const dep = form.querySelector(`[data-dd="${t.dataset.dep}"]`);
        if (dep) { let rows = []; try { rows = JSON.parse(t.dataset.depRows || '[]'); } catch {} ddRebuild(dep, ddGroupsFromRows(rows, val), ''); }
      }
      return;
    }
    if (e.target.closest('[data-dd-clear]')) {
      const inp = t.querySelector('[data-dd-input]'); if (inp) inp.value = '';
      const lab = t.querySelector('[data-dd-label]'); if (lab) { lab.textContent = t.dataset.placeholder || 'اختر…'; lab.classList.add('ph'); }
      t.querySelectorAll('.dd-opt').forEach((o) => { o.classList.remove('on'); o.setAttribute('aria-selected', 'false'); });
      const panel = t.querySelector('[data-dd-panel]'); if (panel) panel.hidden = true;
      t.classList.remove('open');
      if (t.dataset.dep) {
        const form = t.closest('form') || document;
        const dep = form.querySelector(`[data-dd="${t.dataset.dep}"]`);
        if (dep) ddRebuild(dep, [], '');
      }
    }
  });
  document.addEventListener('input', (e) => {
    const q = e.target.closest ? e.target.closest('[data-dd-q]') : null; if (!q) return;
    const dd = q.closest('.dd'); const term = q.value.trim();
    dd.querySelectorAll('.dd-grp').forEach((g) => {
      let any = false;
      g.querySelectorAll('.dd-opt').forEach((o) => { const m = !term || o.textContent.includes(term); o.hidden = !m; if (m) any = true; });
      g.hidden = !any;
    });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(null); });
}
