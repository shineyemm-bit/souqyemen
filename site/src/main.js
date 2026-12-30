import {
  state, parseRoute, navigate, rerender, loadData, loadOrders, checkAdmin, toast,
  addToCart, setQty, toggleFav, submitOrder, cancelOrder,
  saveAddress, submitApplication, loadNotifs, loadProfile, loadApplications, markRead, toggleFollow, loadFollows,
  markAllRead, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, updateProfile, settings, esc, save, deleteProduct, saveProduct, saveStore, all, loadWallet, submitWalletRequest, subscribeData
} from './core.js';
import { requestGeo, clearGeo } from './geo.js';
import { bottomNav, drawer, fabs, emptyState } from './ui.js';
import { bindDd } from './dd.js';
bindDd();
import { pageHome } from './home.js';
import {
  pageCategories, pageSub, pageDoor, pageCategory, pageProduct, pageSearch, pageStores, pageStore,
  pageCart, pageCheckout, pageOrders, pageOrder, pageFavorites, pageOffers, pageTrend, pageAccount,
  pageAddress, pageSettings, pageAuth, pageContent, backHome
} from './pages.js';
import { pageJoin, pageNotifications, pageWallet } from './extras.js';
import { pageMerchant, pageMerchantProduct, pageMerchantStore, compressImage } from './merchant.js';

/* ---------- routing ---------- */
function body() {
  const { seg } = state.route;
  if (!seg.length) return pageHome();
  switch (seg[0]) {
    case 'categories': return pageCategories();
    case 'category': return pageCategory(seg[1]);
    case 'sub': return pageSub(seg[1]);
    case 'door': return pageDoor(seg[1]);
    case 'product': return pageProduct(seg[1]);
    case 'search': return pageSearch();
    case 'stores': return pageStores();
    case 'store': return pageStore(seg[1]);
    case 'cart': return pageCart();
    case 'checkout': return pageCheckout();
    case 'orders': return pageOrders();
    case 'order': return pageOrder(seg[1]);
    case 'favorites': return pageFavorites();
    case 'offers': return pageOffers();
    case 'trend': return pageTrend();
    case 'account': return pageAccount();
    case 'address': return pageAddress();
    case 'settings': return pageSettings();
    case 'login': return pageAuth('login');
    case 'signup': return pageAuth('signup');
    case 'join': return pageJoin(seg[1]);
    case 'notifications': return pageNotifications();
    case 'merchant':
      if (seg[1] === 'new') return pageMerchantProduct('');
      if (seg[1] === 'edit') return pageMerchantProduct(seg[2]);
      if (seg[1] === 'store') return pageMerchantStore();
      return pageMerchant();
    case 'wallet': return pageWallet();
    case 'p': return pageContent(seg[1]);
    default: return emptyState('الصفحة غير موجودة') + backHome();
  }
}

function accentForRoute() {
  const d = (state.data.doors || []).find((x) => x.id === (state.doorId || ''));
  document.documentElement.style.setProperty('--accent', (d && d.color) || '#F37021');
  document.documentElement.style.setProperty('--accent-2', (d && d.color) || '#FF9138');
}

/* ---------- render ---------- */
function render() {
  const root = document.getElementById('app');
  if (!state.ready) return;
  accentForRoute();
  root.innerHTML = `<div class="phone" data-door="${esc(state.doorId || '')}">${body()}${bottomNav()}${fabs()}${state.drawer ? drawer() : ''}</div>`;
  initSlider(); initMarquee(); initGallery();
  const s = settings();
  document.title = `${s.siteName || 'سوقنا اليمني'} — ${s.tagline || 'سوقك اليمني'}`;
  document.body.classList.toggle('no-scroll', state.drawer);
}

function initSlider() {
  const sl = document.getElementById('slider'); if (!sl) return;
  const slides = [...sl.querySelectorAll('.slide')], dots = [...sl.querySelectorAll('[data-dot]')];
  if (slides.length < 2) return;
  let i = 0, timer = null;
  const show = () => { slides.forEach((s, k) => s.classList.toggle('on', k === i)); dots.forEach((d, k) => d.classList.toggle('on', k === i)); };
  const next = () => { i = (i + 1) % slides.length; show(); };
  const start = () => { clearInterval(timer); timer = setInterval(next, 4500); };
  dots.forEach((d) => d.addEventListener('click', () => { i = Number(d.dataset.dot); show(); start(); }));
  start();
}

/* شريط المنتجات المتحرك تلقائياً — rAF انسيابي بلا نهاية (يتوقف عند اللمس) */
function initMarquee() {
  document.querySelectorAll('[data-marq]').forEach((el) => {
    if (el.dataset.ready === '1') return;
    el.dataset.ready = '1';
    const cards = [...el.children];
    if (!cards.length) return;
    const track = document.createElement('div');
    track.className = 'marq-track';
    cards.forEach((c) => track.appendChild(c));
    // نسخة ثانية لحركة لا نهائية
    cards.forEach((c) => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); track.appendChild(k); });
    el.appendChild(track);
    let paused = false;
    el.addEventListener('pointerenter', () => { paused = true; });
    el.addEventListener('pointerleave', () => { paused = false; });
    el.addEventListener('touchstart', () => { paused = true; }, { passive: true });
    el.addEventListener('touchend', () => { setTimeout(() => { paused = false; }, 1800); }, { passive: true });
    let x = 0, last = performance.now(), half = 0;
    const measure = () => { half = track.scrollWidth / 2; };
    measure();
    setTimeout(measure, 400);
    const step = (now) => {
      if (!document.body.contains(el)) return;
      const dt = Math.min(48, now - last); last = now;
      if (!paused && half > 0) {
        x += dt * 0.032;                  // ≈32px/ثانية — حركة هادئة
        if (x >= half) x -= half;
        track.style.transform = `translate3d(${x}px,0,0)`;   // RTL: الموجب يحرّك لليسار
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

function initGallery() {
  const tr = document.getElementById('pdtrack'); if (!tr) return;
  const dots = [...document.querySelectorAll('#pddots i')];
  tr.addEventListener('scroll', () => {
    const k = Math.round(Math.abs(tr.scrollLeft) / Math.max(1, tr.clientWidth));
    dots.forEach((d, i) => d.classList.toggle('on', i === k));
  }, { passive: true });
}

/* ---------- events ---------- */
async function handleAction(a, act, e) {
  switch (a) {
    case 'add': addToCart(act.dataset.id); break;
    case 'fav': toggleFav(act.dataset.id); break;
    case 'qty': setQty(act.dataset.id, Number(act.dataset.q)); break;
    case 'door': state.doorId = act.dataset.id; save('sy_door', state.doorId);
      if (state.route.path !== '/') navigate('/'); else rerender(); break;
    case 'cat': state.catId = act.dataset.id; state.tab = 'products'; rerender(); break;
    case 'tab': state.tab = act.dataset.tab; rerender(); break;
    case 'stab': state.storeTab = act.dataset.tab; rerender(); break;
    case 'scat': { e.preventDefault(); const v = act.dataset.id || '';
      state.storeCat = v || '';
      if (v === '_offers') { state.storeTab = 'offers'; state.storeCat = ''; }
      else if (v === '_top') { state.storeTab = 'top'; state.storeCat = ''; }
      else if (state.storeTab !== 'about') state.storeTab = state.storeTab === 'offers' || state.storeTab === 'top' ? 'all' : state.storeTab;
      rerender(); break; }
    case 'follow': await toggleFollow(act.dataset.id); break;
    case 'share': {
      const url = location.origin + '/store/' + act.dataset.id;
      try { if (navigator.share) await navigator.share({ title: act.dataset.name || '', url }); else { await navigator.clipboard.writeText(url); toast('تم نسخ رابط المتجر ✓'); } }
      catch { toast('رابط المتجر: ' + url); }
      break; }
    case 'sort': state.sort = act.dataset.sort; rerender(); break;
    case 'drawer': state.drawer = true; render(); break;
    case 'close-drawer': state.drawer = false; render(); break;
    case 'back': history.back(); break;
    case 'checkout': navigate(state.user ? '/checkout' : '/login'); break;
    case 'logout': await signOut(window.__auth); toast('تم تسجيل الخروج'); navigate('/'); break;
    case 'cancel-order': try { await cancelOrder(act.dataset.id); toast('تم إلغاء الطلب'); rerender(); } catch { toast('تعذّر الإلغاء'); } break;
    case 'mark-all-read': await markAllRead(); toast('تم تحديد الكل كمقروء'); break;
    case 'offers': navigate('/offers'); break;
    case 'ipdel': {
      const wrap = act.closest('[data-picker]'); const hidden = wrap.querySelector('input[type=hidden]');
      let imgs = []; try { imgs = JSON.parse(hidden.value || '[]'); } catch {}
      imgs.splice(Number(act.dataset.ipdel), 1);
      hidden.value = JSON.stringify(imgs);
      act.closest('.ipitem').remove(); break;
    }
    case 'mp-del': {
      if (!confirm('حذف هذا المنتج نهائياً؟')) return;
      try { await deleteProduct(act.dataset.id); toast('تم حذف المنتج'); await loadData(); rerender(); }
      catch (x) { toast('تعذّر الحذف: ' + (x.code || x.message)); }
      break;
    }
    case 'citypick': {
      const v = act.dataset.id;
      if (v) { state.city = v; save('sy_city', v); } else { state.city = ''; state.zone = ''; save('sy_zone', ''); }
      state.cityOpen = false; state.zoneOpen = false; rerender(); break;
    }
    case 'zonepick': {
      state.zone = state.zone === act.dataset.id ? '' : act.dataset.id;
      save('sy_zone', state.zone); state.zoneOpen = false; rerender(); break;
    }
    case 'copyacc': { e.preventDefault(); const acc = act.dataset.acc || ''; try { await navigator.clipboard.writeText(acc); toast('تم نسخ رقم المحفظة: ' + acc); } catch { toast('رقم المحفظة: ' + acc); } break; }
    case 'wopen': { e.preventDefault(); const wf = document.getElementById('wform'); if (wf) { wf.hidden = !wf.hidden; if (!wf.hidden) wf.scrollIntoView({ behavior: 'smooth', block: 'start' }); } break; }
    case 'loc': state.cityOpen = !state.cityOpen; state.zoneOpen = false; rerender(); break;
    case 'zone': state.zoneOpen = !state.zoneOpen; state.cityOpen = false; rerender(); break;
    case 'geo': await requestGeo(); break;
    case 'geoclear': clearGeo(); break;
  }
}

document.addEventListener('click', async (e) => {
  const link = e.target.closest('a[data-link]');
  const act = e.target.closest('[data-action]');
  if (link) {
    e.preventDefault();
    if (act && act.dataset.action === 'read-notif' && act.dataset.id) markRead(act.dataset.id);
    state.drawer = false; navigate(link.getAttribute('href')); return;
  }
  if (!act) return;
  await handleAction(act.dataset.action, act, e);
});

document.addEventListener('change', async (e) => {
  const inp = e.target.closest('[data-ipinput]'); if (!inp) return;
  const wrap = inp.closest('[data-picker]');
  const grid = wrap.querySelector('[data-ipgrid]'), hidden = wrap.querySelector('input[type=hidden]');
  const add = grid.querySelector('.ipadd');
  let imgs = []; try { imgs = JSON.parse(hidden.value || '[]'); } catch {}
  for (const f of inp.files) {
    try { imgs.push(await compressImage(f, 900, 0.72)); toast('تم ضبط الصورة ✓'); }
    catch (err) { toast('تعذّر معالجة الملف: ' + f.name); }
  }
  hidden.value = JSON.stringify(imgs);
  grid.querySelectorAll('.ipitem').forEach((n) => n.remove());
  imgs.forEach((src, i) => {
    const sp = document.createElement('span'); sp.className = 'ipitem';
    sp.innerHTML = `<img src="${src}" alt=""/><button type="button" data-action="ipdel" data-ipdel="${i}" aria-label="حذف">×</button>`;
    grid.insertBefore(sp, add);
  });
  inp.value = '';
});

/* تغيير القسم الرئيسي يرشّح الأقسام الفرعية المرتبطة به */
document.addEventListener('change', (e) => {
  const sel = e.target.closest ? e.target.closest('select[data-dep]') : null; if (!sel) return;
  const form = sel.closest('form'); if (!form) return;
  const target = form.querySelector(`select[name="${sel.dataset.dep}"]`); if (!target) return;
  let rows = []; try { rows = JSON.parse(sel.dataset.depRows || '[]'); } catch {}
  const opts = rows.filter((r) => !sel.value || r[2] === sel.value);
  const map = new Map();
  opts.forEach((r) => { const g = r[3] || ''; if (!map.has(g)) map.set(g, []); map.get(g).push(r); });
  let html = `<option value="">— بدون —</option>`;
  map.forEach((items, g) => {
    const o = items.map((r) => `<option value="${esc(r[0])}">${esc(r[1])}</option>`).join('');
    html += g ? `<optgroup label="${esc(g)}">${o}</optgroup>` : o;
  });
  target.innerHTML = html;
});

/* تبويبات المحافظ (مشتريات / فوري / حوالة) بدون إعادة رسم */
document.addEventListener('click', (e) => {
  const t = e.target.closest ? e.target.closest('[data-wtab]') : null; if (!t) return;
  const box = t.closest('form') || t.closest('.walletpanel'); if (!box) return;
  const k = t.dataset.wtab;
  t.parentElement.querySelectorAll('[data-wtab]').forEach((b) => b.classList.toggle('on', b === t));
  box.querySelectorAll('[data-wpane]').forEach((p) => p.classList.toggle('on', p.dataset.wpane === k));
});

/* إظهار لوحة المحافظ عند اختيار «محفظة إلكترونية» + إرفاق سند الحوالة */
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t && t.name === 'payment') {
    const f = t.closest('form'); const pnl = f && f.querySelector('.walletpanel');
    if (pnl) pnl.hidden = t.value !== 'محفظة إلكترونية';
  }
  if (t && t.matches && t.matches('[data-receipt]')) {
    const file = t.files && t.files[0]; if (!file) return;
    compressImage(file, 900, 0.7).then((src) => {
      state.receipt = src;
      const pv = document.getElementById('rcprev');
      if (pv) pv.innerHTML = `<img src="${src}" alt="سند الحوالة"/>`;
      toast('تم إرفاق السند ✓');
    }).catch(() => toast('تعذّر معالجة الصورة'));
  }
});

const auth = () => window.__auth;

document.addEventListener('submit', async (e) => {
  const f = e.target.closest('[data-form]'); if (!f) return;
  e.preventDefault();
  const kind = f.dataset.form;
  const fd = new FormData(f);
  try {
    if (kind === 'search') {
      const q = String(fd.get('q') || '').trim();
      if (q) {
        state.recent = [q, ...(state.recent || []).filter((x) => x !== q)].slice(0, 8);
        try { localStorage.setItem('sy_recent', JSON.stringify(state.recent)); } catch {}
      }
      navigate(`/search?q=${encodeURIComponent(q)}`);
    } else if (kind === 'login' || kind === 'signup') {
      if (kind === 'login') await signInWithEmailAndPassword(auth(), String(fd.get('email')), String(fd.get('password')));
      else {
        const cred = await createUserWithEmailAndPassword(auth(), String(fd.get('email')), String(fd.get('password')));
        await updateProfile(cred.user, { displayName: String(fd.get('name') || '') });
        toast('تم إنشاء الحساب');
      }
      navigate('/account');
    } else if (kind === 'order') {
      if (!state.user) return navigate('/login');
      const id = await submitOrder(f);
      toast('تم إرسال طلبك بنجاح ✓');
      navigate(`/order/${id}`);
    } else if (kind === 'address') {
      if (!state.user) return navigate('/login');
      await saveAddress(state.user.uid, Object.fromEntries(fd.entries()));
      toast('تم حفظ العنوان ✓');
    } else if (kind === 'storesearch') {
      state.storeQuery = String(fd.get('q') || ''); rerender();
    } else if (kind === 'join') {
      if (!state.user) return navigate('/login');
      const wasNew = await submitApplication(String(fd.get('type') || 'store'), f);
      await Promise.all([loadNotifs(), loadApplications()]);
      toast('تم إرسال الطلب إلى الإدارة ✓');
      rerender();
    } else if (kind === 'wallet') {
      if (!state.user) return navigate('/login');
      try { await submitWalletRequest(f); } catch (x2) { return toast(x2.code === 'wallet/amount' ? 'أدخل مبلغاً صحيحاً' : x2.code === 'wallet/choose' ? 'اختر المحفظة أولاً' : ('تعذّر الإرسال: ' + x2.message)); }
      toast('تم إرسال طلب تغذية المحفظة — بانتظار اعتماد الإدارة ✓');
      state.receipt = ''; state.wtab = 'purchases';
      await loadWallet();
      rerender();
    } else if (kind === 'product') {
      if (!state.user) return navigate('/login');
      let images = []; try { images = JSON.parse(fd.get('images') || '[]'); } catch {}
      const data = {
        name: String(fd.get('name') || '').trim(),
        price: fd.get('price') === '' ? null : Number(fd.get('price')),
        oldPrice: fd.get('oldPrice') === '' ? null : Number(fd.get('oldPrice')),
        unit: String(fd.get('unit') || 'حبة'),
        stock: fd.get('stock') === '' ? null : Number(fd.get('stock')),
        categoryId: String(fd.get('categoryId') || ''),
        subCategoryId: String(fd.get('subCategoryId') || ''),
        doorId: ((state.data.categories || []).find((c) => c.id === String(fd.get('categoryId') || '')) || {}).doorId || '',
        deliveryTime: String(fd.get('deliveryTime') || '30-60 دقيقة'),
        desc: String(fd.get('desc') || ''),
        active: fd.get('active') === 'on',
        images, image: images[0] || '',
        storeId: f.dataset.store,
        storeName: (state.data.stores || []).find((s) => s.id === f.dataset.store)?.name || ''
      };
      if (!data.name || data.price === null) return toast('الاسم والسعر مطلوبان');
      if (!data.categoryId) return toast('اختر القسم الرئيسي للمنتج');
      await saveProduct(f.dataset.store, f.dataset.id || '', data);
      toast(f.dataset.id ? 'تم حفظ التعديلات ✓' : 'تم نشر المنتج ✓');
      await loadData();
      navigate('/merchant');
    } else if (kind === 'store') {
      if (!state.user) return navigate('/login');
      let logo = []; try { logo = JSON.parse(fd.get('logo') || '[]'); } catch {}
      await saveStore(f.dataset.store, {
        name: String(fd.get('name') || '').trim(),
        desc: String(fd.get('desc') || ''), doorId: String(fd.get('doorId') || ''),
        phone: String(fd.get('phone') || ''), city: String(fd.get('city') || ''), deliveryTime: String(fd.get('deliveryTime') || '30-60 دقيقة'),
        logo: logo[0] || ''
      });
      toast('تم حفظ بيانات المتجر ✓');
      await loadData(); navigate('/merchant');
    }
  } catch (err) {
    const map = {
      'auth/invalid-credential': 'بيانات الدخول غير صحيحة', 'auth/user-not-found': 'المستخدم غير موجود',
      'auth/wrong-password': 'كلمة المرور خاطئة', 'auth/email-already-in-use': 'البريد مستخدم مسبقاً',
      'auth/weak-password': 'كلمة المرور يجب أن تكون 6 أحرف على الأقل',
      'auth/network-request-failed': 'تعذر الاتصال بالشبكة', 'auth/invalid-email': 'بريد إلكتروني غير صالح',
      'permission-denied': 'تعذّر الحفظ: الصلاحيات غير كافية'
    };
    toast(map[err.code] || ('تعذّر الإتمام: ' + err.message));
  }
});

window.addEventListener('popstate', () => { state.route = parseRoute(); render(); });
window.addEventListener('app:render', render);

/* ---------- boot ---------- */
window.addEventListener('error', (e) => {
  const r = document.getElementById('app');
  if (r && r.querySelector('.splash')) r.innerHTML = `<div class="splash"><p style="color:#B42318;font-weight:700">تعذّر تشغيل الواجهة</p><small style="font-size:11px;max-width:80%;text-align:center;direction:ltr">${esc(String(e.message || '').slice(0, 160))}</small></div>`;
});

(async function boot() {
  const core = await import('./core.js');
  window.__auth = core.auth;
  let early = core.hydrate();
  if (!early) { try { early = await core.loadStatic(); } catch {} }
  if (early) { state.ready = true; state.route = parseRoute(); try { render(); } catch (e) { console.warn(e); } }
  onAuthStateChanged(core.auth, async (u) => {
    state.user = u;
    await checkAdmin(u);
    await Promise.all([loadOrders(), loadNotifs(), loadProfile(), loadApplications(), loadFollows(), loadWallet()]);
    try { await loadData(); } catch (e) {}
    if (state.ready) render();
  });
  checkAdmin(core.auth.currentUser || null);
  try { await loadData(); } catch (e) { console.warn(e); }
  try { if (core.auth.currentUser) await loadWallet(); } catch (e) {}
  state.ready = true;
  state.route = parseRoute();
  render();
  try { subscribeData(); } catch (e) { console.warn('live', e); }
})();
