/* إدارة الصور: معاينة، رفع من الاستوديو/الملفات، رابط خارجي، حذف، استبدال، تحقق من الأبعاد */
import { esc, toast, fmtSize } from './util.js';

const IMG_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/svg+xml'];

export function compressImage(file, maxSide = 1000, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('لم يتم اختيار ملف'));
    if (file.size > 15 * 1024 * 1024) return reject(new Error('حجم الملف أكبر من 15 ميجابايت'));
    const type = file.type || '';
    const isSvg = type.includes('svg') || /\.svg$/i.test(file.name || '');
    if (type && !IMG_TYPES.includes(type)) return reject(new Error('صيغة غير مدعومة — استخدم PNG أو JPG أو WebP أو SVG'));
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('تعذّر قراءة الملف'));
    fr.onload = () => {
      const dataUrl = String(fr.result || '');
      if (isSvg) {
        if (dataUrl.length > 300000) return reject(new Error('ملف SVG كبير جداً — بسّط الرسم'));
        return resolve({ url: dataUrl, w: 0, h: 0, bytes: Math.round(dataUrl.length * 0.75) });
      }
      if (type === 'image/gif' && file.size <= 450000) return resolve({ url: dataUrl, w: 0, h: 0, bytes: file.size });
      const img = new Image();
      img.onerror = () => reject(new Error('ملف الصورة غير صالح'));
      img.onload = () => {
        const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        if (!w || !h) return reject(new Error('تعذّر قراءة أبعاد الصورة'));
        const scale = Math.min(1, maxSide / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
        const c = document.createElement('canvas'); c.width = cw; c.height = ch;
        const g = c.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, 0, 0, cw, ch);
        let out = c.toDataURL('image/webp', quality);
        if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', quality);
        let bytes = Math.round((out.length - out.indexOf(',') - 1) * 0.75);
        if (bytes > 700 * 1024) { out = c.toDataURL('image/jpeg', 0.62); bytes = Math.round((out.length - out.indexOf(',') - 1) * 0.75); }
        resolve({ url: out, w, h, cw, ch, bytes, compressed: scale < 1 });
      };
      img.src = dataUrl;
    };
    fr.readAsDataURL(file);
  });
}

function loadImg(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('bad')); i.src = src; });
}

/* ---------- بناء واجهة حقل الصورة ---------- */
export function mediaField(key, value, cfg = {}) {
  const multi = !!cfg.multi;
  const arr = multi ? (Array.isArray(value) ? value : (value ? [value] : [])) : (value ? [value] : []);
  return `<div class="mfield" data-mkey="${esc(key)}" data-multi="${multi ? 1 : 0}" data-max="${cfg.max || 1000}" data-maxcount="${cfg.maxCount || 6}">
    <div class="mhead"><b>🖼 ${esc(cfg.label || key)}</b>
      <button type="button" class="btn ghost xs" data-mact="hint">؟ إرشادات الصورة</button></div>
    <div class="mhint" hidden>${esc(cfg.rec || '')}</div>
    <div class="mbody">
      <div class="mprev" data-mprev><div class="mempty">لا توجد صورة</div></div>
      <div class="mctrl">
        <div class="mbtns">
          <button type="button" class="btn primary sm" data-mact="upload" data-cap="1">📷 استوديو الهاتف</button>
          <button type="button" class="btn ghost sm" data-mact="upload">🗂️ من الملفات</button>
          <button type="button" class="btn ghost sm danger" data-mact="clear">🗑 حذف الصورة الحالية</button>
        </div>
        <div class="murlrow">
          <input class="murl" type="url" inputmode="url" dir="ltr" placeholder="أو الصق رابط صورة خارجي https://..."/>
          <button type="button" class="btn ghost sm" data-mact="url">معاينة رابط</button>
        </div>
        <div class="minfo" data-minfo></div>
      </div>
    </div>
    <input type="hidden" name="${esc(key)}" data-mval value="${esc(JSON.stringify(arr))}"/>
  </div>`;
}

const arrOf = (wrap) => { try { const v = JSON.parse(wrap.querySelector('[data-mval]').value || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const setArr = (wrap, arr) => { wrap.querySelector('[data-mval]').value = JSON.stringify(arr); paint(wrap); };

function paint(wrap) {
  const multi = wrap.dataset.multi === '1';
  const prev = wrap.querySelector('[data-mprev]');
  const info = wrap.querySelector('[data-minfo]');
  const arr = arrOf(wrap);
  if (!prev) return;
  if (!arr.length) { prev.innerHTML = '<div class="mempty">لا توجد صورة — ارفع صورة من جهازك أو الصق رابطاً خارجياً</div>'; if (info) info.textContent = ''; return; }
  prev.innerHTML = arr.map((src, i) => `<figure class="mthumb">
      <img src="${esc(src)}" alt="" data-mi="${i}" loading="lazy"/>
      ${multi && i === 0 ? '<i class="mmain">الرئيسية</i>' : ''}
      <div class="mthumbacts">
        ${multi && i > 0 ? `<button type="button" data-mact="main" data-i="${i}" title="اجعلها الصورة الرئيسية">★</button>` : ''}
        <button type="button" data-mact="del" data-i="${i}" title="إزالة الصورة">×</button>
      </div></figure>`).join('') + (multi ? `<div class="mcount">${arr.length} / ${wrap.dataset.maxcount || 6} صور</div>` : '');
  const im = prev.querySelector('img');
  const show = () => {
    const w = im.naturalWidth, h = im.naturalHeight;
    const isData = arr[0].startsWith('data:');
    const bytes = isData ? Math.round(((arr[0].split(',')[1] || '').length) * 0.75) : 0;
    info.textContent = `📏 الأبعاد: ${w ? w + '×' + h + ' بكسل' : 'غير معروفة'} • الحجم: ${bytes ? fmtSize(bytes) : 'رابط خارجي'} • النوع: ${isData ? (arr[0].slice(5, arr[0].indexOf(';'))) : 'URL'} — اضغط «حفظ التغييرات» لتثبيت هذا التعديل.`;
  };
  if (im.complete && im.naturalWidth) show();
  else { im.addEventListener('load', show, { once: true }); im.addEventListener('error', () => { if (info) info.textContent = '⚠️ هذه الصورة لا تُحمَّل — جرّب صورة أخرى أو تحقق من الرابط.'; }, { once: true }); }
}

export function initMedia(root = document) { root.querySelectorAll('.mfield').forEach(paint); }

let bound = false;
export function bindMedia() {
  if (bound) return; bound = true;
  document.addEventListener('click', onMediaClick);
}

function pickFile(wrap, capture) {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml';
  if (capture) inp.setAttribute('capture', 'environment');
  inp.style.display = 'none';
  document.body.appendChild(inp);
  inp.addEventListener('change', async () => {
    const files = [...(inp.files || [])];
    inp.remove();
    if (!files.length) return;
    const arr = arrOf(wrap);
    const maxCount = Number(wrap.dataset.maxcount || 6);
    const multi = wrap.dataset.multi === '1';
    for (const f of files) {
      if (multi && arr.length >= maxCount) { toast(`الحد الأقصى ${maxCount} صور في الحقل الواحد`, 'err'); break; }
      toast('جارٍ ضغط الصورة…');
      try {
        const r = await compressImage(f, Number(wrap.dataset.max || 1000));
        if (!multi) arr.length = 0;
        arr.push(r.url);
        toast(`تمت إضافة «${f.name || 'الصورة'}» ${r.w ? `(${r.w}×${r.h})` : ''} • ${fmtSize(r.bytes)} ✓`, 'ok');
      } catch (err) { toast(`تعذّر رفع «${f.name || 'صورة'}»: ${err.message}`, 'err'); }
    }
    setArr(wrap, arr);
  });
  inp.click();
}

async function onMediaClick(e) {
  const btn = e.target.closest ? e.target.closest('[data-mact]') : null;
  if (!btn) return;
  const wrap = btn.closest('.mfield');
  if (!wrap) return;
  const act = btn.dataset.mact;
  if (act === 'hint') { e.preventDefault(); const h = wrap.querySelector('.mhint'); if (h) h.hidden = !h.hidden; return; }
  if (act === 'upload') { e.preventDefault(); pickFile(wrap, btn.dataset.cap === '1'); return; }
  if (act === 'clear') {
    e.preventDefault();
    if (!arrOf(wrap).length) return toast('لا توجد صورة لحذفها');
    setArr(wrap, []);
    toast('حُذفت الصورة من النموذج — اضغط «حفظ التغييرات» لتثبيت الحذف');
    return;
  }
  if (act === 'del') { e.preventDefault(); const arr = arrOf(wrap); arr.splice(Number(btn.dataset.i), 1); setArr(wrap, arr); toast('أُزيلت الصورة من القائمة'); return; }
  if (act === 'main') { e.preventDefault(); const arr = arrOf(wrap); const i = Number(btn.dataset.i); arr.unshift(arr.splice(i, 1)[0]); setArr(wrap, arr); toast('أصبحت الصورة الرئيسية'); return; }
  if (act === 'url') {
    e.preventDefault();
    const inp = wrap.querySelector('.murl');
    const v = (inp.value || '').trim();
    if (!v) return toast('الصق رابط الصورة أولاً', 'err');
    if (!/^(https?:\/\/|data:image\/|\/)/.test(v)) return toast('رابط غير صالح — يجب أن يبدأ بـ https://', 'err');
    try { await loadImg(v); } catch { return toast('الرابط لا يعرض صورة صالحة', 'err'); }
    const arr = arrOf(wrap);
    const multi = wrap.dataset.multi === '1';
    if (!multi) arr.length = 0;
    if (arr.length >= Number(wrap.dataset.maxcount || 6)) return toast('بلغت الحد الأقصى للصور', 'err');
    arr.push(v);
    setArr(wrap, arr);
    inp.value = '';
    toast('تمت المعاينة — اضغط «حفظ التغييرات» لتثبيت الصورة ✓', 'ok');
  }
}
