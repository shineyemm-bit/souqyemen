import { icon } from './icons.js';
import { state, esc, list, unreadCount, money } from './core.js';
import { pageHeader, emptyState, apkImg } from './ui.js';

const APK = '/apk';
const stLabel = { pending: 'قيد المراجعة', approved: 'تمت الموافقة', rejected: 'مرفوض' };

/* ================= الانضمام: فتح متجر / مندوب توصيل ================= */
export function pageJoin(type) {
  const isStore = type !== 'courier';
  const title = isStore ? 'فتح متجر' : 'انضم كمندوب توصيل';
  if (!state.user) {
    return `${pageHeader(title)}${emptyState('سجّل الدخول لتقديم الطلب')}
      <div class="center"><a class="btn primary" href="/login" data-link>${icon('login', 18)} تسجيل الدخول</a></div>`;
  }
  const doors = list('doors').map((d) => `<option value="${esc(d.name)}">${esc(d.name)}</option>`).join('');
  const mine = (state.apps || []).filter((a) => (type === 'courier' ? a.type === 'courier' : a.type !== 'courier'));
  const u = state.user;
  return `${pageHeader(title)}
  <div class="joinhero">
    <img src="${APK}/image/${isStore ? 'store_icon' : 'delivery_icon'}.png" alt="" width="56" height="56"/>
    <div><b>${isStore ? 'اعرض منتجاتك على سوقنا اليمني' : 'وصّل الطلبات واربح معنا'}</b>
      <small>${isStore ? 'أضف متجرك أو مطعمك وتابع طلباتك من لوحة واحدة.' : 'اربح لكل توصيل، واختر أوقات عملك بنفسك.'}</small></div>
  </div>
  ${mine.length ? `<div class="mlist padtop">${mine.map((a) => `<div class="mitem">
      <span class="mico ${a.status === 'approved' ? 'green' : a.status === 'rejected' ? 'pink' : 'orange'}">${icon('doc', 20)}</span>
      <span class="mt"><b>${esc(a.storeName || a.name || title)}</b><small>${esc(stLabel[a.status] || a.status || '')}</small></span>
    </div>`).join('')}</div>` : ''}
  <form class="form" data-form="join">
    <input type="hidden" name="type" value="${isStore ? 'store' : 'courier'}"/>
    <label>الاسم الكامل<input name="name" required value="${esc(u.displayName || '')}" autocomplete="name"/></label>
    ${isStore ? `<label>اسم المتجر / المطعم<input name="storeName" required placeholder="مثال: سليمان ماركت"/></label>
      <label>باب السوق<select name="category" required>${doors}</select></label>` : ''}
    <label>رقم الجوال<input name="phone" inputmode="tel" required placeholder="7xxxxxxxx" autocomplete="tel"/></label>
    <label>المدينة<input name="city" required value="${esc(state.city || 'صنعاء')}"/></label>
    ${isStore
      ? `<label>العنوان / الموقع<textarea name="address" rows="2" placeholder="الحي، الشارع، أقرب معلم"></textarea></label>`
      : `<label>وسيلة النقل<select name="vehicle"><option>دراجة نارية</option><option>سيارة</option><option>مشي</option></select></label>`}
    <label>ملاحظات<input name="notes" placeholder="أي تفاصيل إضافية"/></label>
    <button class="btn primary w100" type="submit">${icon('check', 18)} إرسال الطلب</button>
    <p class="muted center">سيصل طلبك إلى الإدارة ويظهر في لوحة التحكم فوراً.</p>
  </form>`;
}

/* ================= الإشعارات ================= */
const NIC = { order: 'receipt', application: 'doc', offer: 'tag', system: 'bell' };
export function pageNotifications() {
  if (!state.user) {
    return `${pageHeader('الإشعارات')}${emptyState('سجّل الدخول لعرض إشعاراتك')}
      <div class="center"><a class="btn primary" href="/login" data-link>تسجيل الدخول</a></div>`;
  }
  const ns = state.notifs || [];
  return `${pageHeader('الإشعارات')}
  ${ns.length ? `<div class="bhead padtop"><h2>لديك ${ns.length} إشعار${unreadCount() ? ` · ${unreadCount()} غير مقروء` : ''}</h2>
    ${unreadCount() ? `<button class="linkbtn" data-action="mark-all-read">تحديد الكل كمقروء</button>` : ''}</div>
    <div class="mlist nlist">${ns.map((n) => `<a class="mitem nitem ${n.read ? '' : 'unread'}" href="${esc(n.link || '/notifications')}" data-link data-action="read-notif" data-id="${esc(n._id)}">
      <span class="mico ${n.type === 'order' ? 'green' : n.type === 'application' ? 'violet' : 'orange'}">${icon(NIC[n.type] || 'bell', 20)}</span>
      <span class="mt"><b>${esc(n.title || '')}</b><small>${esc(n.body || '')}</small></span>
      ${n.read ? '' : '<i class="ndot"></i>'}</a>`).join('')}</div>`
    : emptyState('لا توجد إشعارات بعد', 'ستصلك هنا تحديثات طلباتكة وطلبات الانضمام.')}`;
}
