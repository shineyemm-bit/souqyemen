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
  const active = mine.find((a) => a.status !== 'rejected');
  const u = state.user;
  if (active) {
    const ok = active.status === 'approved';
    return `${pageHeader(title)}
    <div class="joinhero" style="margin-top:12px">
      <img src="${APK}/image/${isStore ? 'store_icon' : 'delivery_icon'}.png" alt="" width="56" height="56"/>
      <div><b>${ok ? 'تمت الموافقة ✓' : 'طلبك قيد المراجعة'}</b>
        <small>${ok ? (isStore ? 'متجرك جاهز — افتح لوحة التاجر لإضافة المنتجات.' : 'تم قبول انضمامك كمندوب.') : `اسم الطلب: ${esc(active.storeName || active.name || '')} — سيصلك إشعار فور قبول الطلب.`}</small></div>
    </div>
    <div class="center">${ok && isStore ? `<a class="btn primary" href="/merchant" data-link>${icon('store', 18)} فتح لوحة التاجر</a>` : `<a class="btn ghost" href="/notifications" data-link>${icon('bell', 18)} الإشعارات</a>`}</div>
    <p class="muted center">لا يمكن إرسال طلب ثانٍ أثناء وجود طلب قائم — يمنع النظام التكرار تلقائياً.</p>`;
  }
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
    <button class="btn primary w100" type="submit" data-submit-btn>${icon('check', 18)} إرسال الطلب</button>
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

/* ================= المحفظة الإلكترونية — تغذية المحفظة ================= */
import { icon as wIcon } from './icons.js';
import {
  state as wState, list as wList, esc as wEsc, money as wMoney, toast as wToast,
  submitWalletRequest as wSubmitWallet, loadWallet as wLoadWallet, rerender as wRerender
} from './core.js';
import { pageHeader as wHeader, emptyState as wEmpty } from './ui.js';

export function pageWallet() {
  if (!wState.user) return `${wHeader('المحفظة')}${wEmpty('سجّل الدخول لعرض محفظتك')}<div class="center"><a class="btn primary" href="/login" data-link>تسجيل الدخول</a></div>`;
  const wallets = wList('paymentWallets');
  const bal = Number(wState.wallet || 0);
  const byM = (m) => wallets.filter((w) => (w.method || 'purchases') === m);
  const RS = { pending: 'قيد المراجعة', approved: 'تمت الموافقة', rejected: 'مرفوض' };
  const ML = { purchases: 'مشتريات', instant: 'فوري', transfer: 'حوالة' };
  const wcard = (w) => `<label class="wcard">
      <input type="radio" name="walletId" value="${wEsc(w.id)}"/>
      <span class="wlogo" style="background:${wEsc(w.color || '#F37021')}">${wEsc(String(w.name || 'م').trim().charAt(0))}</span>
      <span class="wmeta"><b>${wEsc(w.name || '')}</b><small>${wEsc(w.note || '')}</small></span>
      <button type="button" class="wacc" data-action="copyacc" data-acc="${wEsc(w.account || '')}">${wIcon('receipt', 14)}<span>${wEsc(w.account || '')}</span></button>
    </label>`;
  const pane = (m, body) => `<div class="wpane ${wState.wtab === m ? 'on' : ''}" data-wpane="${m}">${body}</div>`;
  const reqs = (wState.wreqs || []).map((r) => `<div class="mitem">
      <span class="mico orange">${wIcon('wallet', 18)}</span>
      <span class="mt"><b>${wMoney(r.amount)} — ${wEsc(r.walletName || '')}</b>
        <small>${wEsc(ML[r.method || 'purchases'] || '')} • ${wEsc(RS[r.status] || r.status || '')}</small></span>
    </div>`).join('');
  return `${wHeader('المحفظة')}
  <div class="wallethead">
    <div class="wwrap">
      <small>رصيد المحفظة</small>
      <b>${wMoney(bal)}</b>
      <button type="button" class="wtop" data-action="wopen">${wIcon('plus', 16)} تغذية المحفظة</button>
    </div>
  </div>
  <form class="form walletform" data-form="wallet" id="wform" hidden>
    <div class="wftop"><b>تغذية المحفظة</b><small>إضافة رصيد إلى محفظتك عبر بوابات الدفع الإلكترونية المتاحة</small></div>
    <label>المبلغ المطلوب<input name="amount" type="number" min="1" step="1" required placeholder="مثال: 5000"/></label>
    <div class="wtabs">
      <button type="button" class="wtab ${wState.wtab === 'purchases' ? 'on' : ''}" data-wtab="purchases">${wIcon('cart', 15)} مشتريات</button>
      <button type="button" class="wtab ${wState.wtab === 'instant' ? 'on' : ''}" data-wtab="instant">${wIcon('bolt', 15)} فوري</button>
      <button type="button" class="wtab ${wState.wtab === 'transfer' ? 'on' : ''}" data-wtab="transfer">${wIcon('receipt', 15)} حوالة</button>
    </div>
    ${pane('purchases', `<div class="winfo">${wIcon('info', 17)}<div><b>دفع محافظ إلكترونية (مشتريات)</b><small>ادفع من تطبيق محفظتك عبر «مشتريات» إلى رقم النقطة الظاهر أمامك، ثم ارفع الإشعار بعد تأكيد العملية.</small></div></div>` + (byM('purchases').map(wcard).join('') || wEmpty('لا توجد محافظ بعد')) + `<label>رقم العملية / رقم إشعار الدفع<input name="txref" placeholder="رقم العملية من تطبيق المحفظة"/></label><label class="upl">إرفاق صورة الإشعار<input type="file" accept="image/*" data-receipt/></label><div class="rcprev" id="rcprev"></div>`)}
    ${pane('instant', `<div class="winfo">${wIcon('bolt', 17)}<div><b>دفع إلكتروني فوري</b><small>اختر المحفظة ثم أدخل كود الشراء الفوري أو رقم هاتف المحفظة لطلب رمز التحقق.</small></div></div>` + (byM('instant').map(wcard).join('') || wEmpty('لا توجد محافظ فورية بعد')) + `<label>رقم هاتف المحفظة<input name="walletPhone" inputmode="tel" placeholder="7xxxxxxxx"/></label><label>كود الشراء الفوري<input name="purchaseCode" inputmode="numeric" placeholder="أدخل كود الشراء (أرقام فقط)"/></label>`)}
    ${pane('transfer', `<div class="winfo">${wIcon('receipt', 17)}<div><b>حوالة مالية</b><small>حوّل المبلغ إلى الحساب ثم أرفق سند الحوالة ورقم العملية لتأكيد الشحن.</small></div></div>` + (byM('transfer').map(wcard).join('') || wEmpty('لا توجد حسابات حوالة بعد')) + `<label>رقم العملية أو الحوالة / السند<input name="txref" placeholder="أدخل رقم العملية أو الحوالة"/></label><label class="upl">إرفاق سند الحوالة<input type="file" accept="image/*" data-receipt/></label><div class="rcprev" id="rcprev"></div>`)}
    <label>ملاحظات<input name="note" placeholder="أي تفاصيل إضافية"/></label>
    <button class="btn primary w100" type="submit">${wIcon('check', 18)} تأكيد الدفع</button>
    <p class="muteline small">تُضاف الأرصدة إلى محفظتك فور اعتماد الإدارة للعملية، وتصلك إشعارات بذلك.</p>
  </form>
  <div class="bhead"><h2>سجل المحفظة</h2></div>
  <div class="mlist">${reqs || `<p class="muted center" style="padding:14px">لا توجد عمليات بعد</p>`}</div>`;
}
