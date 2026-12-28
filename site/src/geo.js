/* الموقع الجغرافي — المتاجر القريبة الحقيقية */
import { state, save, toast, rerender } from './core.js';

export const GEO_KEY = 'sy_geo';

/* المسافة بالكيلومترات بين نقطتين */
export function haversine(a, b) {
  if (!a || !b) return null;
  const R = 6371, toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat), dLon = toRad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

export const fmtDist = (km) => {
  if (km == null) return '';
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} م`;
  return `${km.toFixed(1)} كم`;
};

export function geoAvailable() { return typeof navigator !== 'undefined' && !!navigator.geolocation; }

/* طلب الإذن والموقع الحقيقي من الجهاز */
export function requestGeo() {
  if (!geoAvailable()) { state.geoStatus = 'unsupported'; rerender(); return Promise.resolve(null); }
  return new Promise((resolve) => {
    state.geoStatus = 'asking'; rerender();
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const g = { lat: +pos.coords.latitude.toFixed(5), lng: +pos.coords.longitude.toFixed(5), ts: Date.now() };
        state.geo = g; state.geoStatus = 'granted'; save(GEO_KEY, g);
        toast('تم تحديد موقعك — نرتّب المتاجر حسب المسافة ✓');
        rerender(); resolve(g);
      },
      (err) => {
        state.geoStatus = err && err.code === 1 ? 'denied' : 'error';
        save('sy_geo_status', state.geoStatus);
        toast(err && err.code === 1
          ? 'لم تُمنح صلاحية الموقع — يمكنك اختيار مدينتك يدوياً'
          : 'تعذّر تحديد الموقع — اختر مدينتك يدوياً');
        rerender(); resolve(null);
      },
      { enableHighAccuracy: false, timeout: 9000, maximumAge: 300000 }
    );
  });
}

export function clearGeo() { state.geo = null; state.geoStatus = 'idle'; save(GEO_KEY, null); rerender(); }

/* هل المتجر يملك إحداثيات؟ */
export function hasCoords(st) { return st && Number.isFinite(Number(st.lat)) && Number.isFinite(Number(st.lng)) && Number(st.lat) !== 0 && !!Number(st.lat) && !!Number(st.lng); }

/* ترتيب المتاجر: حسب المسافة عند توفر الموقع، وإلا حسب المدينة ثم الترتيب */
export function rankedStores(stores) {
  const out = stores.map((s) => {
    const d = state.geo && hasCoords(s) ? haversine(state.geo, { lat: Number(s.lat), lng: Number(s.lng) }) : null;
    return { s, dist: d };
  });
  if (state.geo) {
    out.sort((a, b) => {
      if (a.dist == null && b.dist == null) return (a.s.order ?? 999) - (b.s.order ?? 999);
      if (a.dist == null) return 1;
      if (b.dist == null) return -1;
      return a.dist - b.dist;
    });
  } else if (state.city) {
    out.sort((a, b) => {
      const am = (a.s.city || '') === state.city ? 0 : 1, bm = (b.s.city || '') === state.city ? 0 : 1;
      return am - bm || (a.s.order ?? 999) - (b.s.order ?? 999);
    });
  } else {
    out.sort((a, b) => (a.s.order ?? 999) - (b.s.order ?? 999));
  }
  return out;
}
