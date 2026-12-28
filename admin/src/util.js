export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const el = (id) => document.getElementById(id);

let tt;
export function toast(m, kind) {
  let t = el('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = m;
  t.className = 'show ' + (kind || '');
  clearTimeout(tt); tt = setTimeout(() => { t.className = ''; }, 3400);
}

export const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(2) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');

export function friendly(x) {
  const code = (x && x.code) || '';
  const map = {
    'permission-denied': 'الصلاحيات غير كافية — تأكد أنك مشرف وأن القواعد منشورة',
    'unauthenticated': 'انتهت الجلسة — أعد تسجيل الدخول',
    'resource-exhausted': 'تجاوزت حد الاستخدام حالياً، أعد المحاولة بعد قليل',
    'unavailable': 'تعذّر الاتصال بالإنترنت',
    'not-found': 'العنصر غير موجود (ربما حُذف من جهاز آخر)',
    'invalid-argument': 'بيانات غير صالحة',
    'failed-precondition': 'العملية غير مكتملة — أعد المحاولة'
  };
  return map[code] || (x && x.message) || 'خطأ غير معروف';
}

export const stripId = (d) => { const { _id, ...rest } = d || {}; return rest; };
