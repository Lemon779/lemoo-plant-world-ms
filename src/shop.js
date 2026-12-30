import { track } from './analytics.js';
// Shop Microsoft (Digital Goods): moi goi MS_PRODUCTS co nut mua +
// restore nhin thay duoc. Khi MS_IAP_ENABLED=false (add-on chua In
// Store) ban MS van hien nut nhung bam chi bao trung thuc chua mo
// ban/Plus-Pro da gom mien phi, khong goi purchase, khong track
// checkout, khong tru tien. Khi flag bat: gia tu getDetails neu co
// (fallback catalog), receipt/grant qua bridge, receipt loi van cap
// xu, restore claim consumable hash dedupe, consume sau cap.
import { loadMsStorePrices, purchaseMs, restoreMs } from './store-bridge.js';
import { MS_PRODUCTS, msIapEnabled, msProduct } from './digital-goods.js';

const MS_NAMES = {
  starter: { vi: 'Gói khởi đầu', en: 'Starter Pack' },
  coins_small: { vi: 'Gói xu nhỏ', en: 'Small Coins Pack' },
  coins_medium: { vi: 'Gói xu vừa', en: 'Medium Coins Pack' },
  coins_large: { vi: 'Gói xu lớn', en: 'Large Coins Pack' },
  remove_ads: { vi: 'Pro Pack', en: 'Pro Pack' },
  remove_ads_pro: { vi: 'Pro Pack', en: 'Pro Pack' },
  premium_pass: { vi: 'Premium Pass', en: 'Premium Pass' },
  premium_monthly: { vi: 'Premium theo tháng', en: 'Premium Monthly' },
  premium_yearly: { vi: 'Premium theo năm', en: 'Premium Yearly' },
};
const normLang = lang => (String(lang ?? '').toLowerCase().split(/[-_]/)[0] === 'en' ? 'en' : 'vi');
const localeOf = lang => (normLang(lang) === 'en' ? 'en-US' : 'vi-VN');
const fmtNum = (lang, n) => new Intl.NumberFormat(localeOf(lang)).format(Number(n) || 0);
// Hop thoai phan hoi mua/restore: moi lan bam nut goi phai thay doi
// trang thai nhin thay ngay (loading/ket qua/loi), ke ca khi IAP tat.
// Dialog nam dau body de nut Dong cua no dong dialog, khong dong sheet
// shop phia sau; dong xong shop van mo, nut goi giu nguyen vi tri.
export function showShopFeedback(message, lang = 'vi') {
  if (typeof document === 'undefined') return null;
  let dlg = document.querySelector('[data-shop-feedback]');
  if (!dlg) {
    dlg = document.createElement('div');
    dlg.dataset.shopFeedback = '1';
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    dlg.style.cssText = 'position:fixed;inset:0;z-index:200;display:flex;'
      + 'align-items:center;justify-content:center;padding:20px;'
      + 'box-sizing:border-box;background:rgba(10,16,26,.52)';
    dlg.innerHTML = '<div style="background:#fff;color:#17301f;border-radius:20px;'
      + 'padding:20px;max-width:420px;width:100%;box-shadow:0 18px 50px rgba(0,0,0,.4);text-align:center">'
      + '<p data-shop-feedback-msg role="status" style="margin:0 0 16px;font-size:17px;line-height:1.45"></p>'
      + '<button data-shop-feedback-close style="min-width:140px;min-height:48px;border-radius:14px;'
      + 'border:0;background:#2e7d32;color:#fff;font-size:16px;font-weight:700;cursor:pointer"></button></div>';
    dlg.querySelector('[data-shop-feedback-close]').onclick = () => { dlg.style.display = 'none'; };
    dlg.onclick = e => { if (e.target === dlg) dlg.style.display = 'none'; };
    document.body.insertBefore(dlg, document.body.firstChild);
  }
  dlg.querySelector('[data-shop-feedback-msg]').textContent = message;
  dlg.querySelector('[data-shop-feedback-close]').textContent =
    normLang(lang) === 'en' ? 'Close' : 'Đóng';
  dlg.style.display = 'flex';
  return dlg;
}
function msDesc(p, vi, lang) {
  if (p.id === 'remove_ads' || p.id === 'remove_ads_pro')
    return vi ? 'Pro: x2 xu thu thập, tắt quảng cáo, mua một lần' : 'Pro: 2x collect coins, no ads, one-time';
  if (p.grantsPlus)
    return vi ? 'Plus + Pro: x2 xu thu thập, tắt quảng cáo' : 'Plus + Pro: 2x collect coins, no ads';
  return vi ? `+${fmtNum(lang, p.coins)} xu` : `+${fmtNum(lang, p.coins)} coins`;
}
export function msShopItems(storePrices, lang = 'vi') {
  lang = normLang(lang); const vi = lang === 'vi';
  return MS_PRODUCTS.map(p => {
    const d = storePrices?.get?.(p.id);
    // Gia store hong (29/12, mau Block r3): value NaN hien $NaN, currency
    // sai throw RangeError giet render shop — validate, hong thi catalog.
    const storeValue = Number(d?.price?.value);
    const storeCurrency = String(d?.price?.currency ?? '');
    const storeOk = d && Number.isFinite(storeValue) && storeValue > 0
      && /^[A-Za-z]{3}$/.test(storeCurrency);
    const priceLabel = storeOk
      ? new Intl.NumberFormat(localeOf(lang),
          { style: 'currency', currency: storeCurrency }).format(storeValue)
      : new Intl.NumberFormat(localeOf(lang),
          { style: 'currency', currency: 'USD' }).format(p.referencePriceUsd);
    return { id: p.id, kind: p.kind, coins: p.coins || 0,
      name: (MS_NAMES[p.id] || { vi: p.id, en: p.id })[vi ? 'vi' : 'en'],
      desc: msDesc(p, vi, lang),
      period: p.id === 'premium_monthly' ? 'month' : p.id === 'premium_yearly' ? 'year' : null,
      priceLabel, priceSource: storeOk ? 'store' : 'catalog' };
  });
}
// Cap quyen sau mua: onGrant da cap xu + ghi hash truoc consume thi
// khong cap lai; durable/subscription mo pro/adsRemoved theo goi.
export function applyMsGrant(state, productId, result, grantCoins) {
  if (!state || result?.status !== 'purchased') return { coins: 0 };
  // Xu/quyen suy tu catalog (29/12, mau Block r4): result gia
  // coins=999999 + plus/pro tren goi la tung cap thang; goi la = 0.
  const p = msProduct(productId);
  if (!p) return { coins: 0 };
  // remove_ads_pro la Pro Pack: mua phai bat pro x2 collect ngay nhu
  // restore (ent.pro=removeAds), ban MS khong ads nen chi tat ads la rong.
  if (p.grantsPlus || p.grantsRemoveAds || p.grantsPro) state.pro = true;
  if (p.grantsRemoveAds || p.grantsPlus) state.adsRemoved = true;
  const coins = p.coins || 0;
  if (result.grantedAlready) return { coins };
  if (coins > 0) grantCoins?.(coins);
  return { coins };
}
export function applyMsRestore(state, ent) {
  if (!state || !ent) return { coins: 0 };
  // Co ownedIds thi quyen suy tu catalog, ent gia plus/pro=true +
  // ownedIds=[] khong mo quyen; thieu ownedIds moi tin co cu (=== true).
  if (Array.isArray(ent.ownedIds)) {
    const owned = ent.ownedIds.filter(id => msProduct(id));
    state.pro = owned.some(id => { const p = msProduct(id);
      return p.grantsPlus || p.grantsRemoveAds || p.grantsPro; });
    state.adsRemoved = owned.some(id => { const p = msProduct(id);
      return p.grantsRemoveAds || p.grantsPlus; });
  } else {
    state.pro = ent.plus === true || ent.pro === true;
    state.adsRemoved = ent.removeAds === true || ent.pro === true;
  }
  return { coins: 0 };
}
// Mutex in-flight (28/12): auto-restore khi mo shop + nut Restore tay
// + startup dung chung 1 promise theo profile; 2 restore song song doc
// claimedCount cung luc se cap xu trung du hash dedupe (consume dung
// 1 lan/token). Sau khi xong xoa slot de lan restore sau chay lai.
const restoreInFlight = new WeakMap();
let restoreInFlightNoProfile = null;
export function restoreMsEntitlement(args = {}) {
  const key = args.profile && typeof args.profile === 'object' ? args.profile : null;
  const current = key ? restoreInFlight.get(key) : restoreInFlightNoProfile;
  if (current) return current;
  const p = restoreMsEntitlementOnce(args).finally(() => {
    if (key) { if (restoreInFlight.get(key) === p) restoreInFlight.delete(key); }
    else if (restoreInFlightNoProfile === p) restoreInFlightNoProfile = null;
  });
  if (key) restoreInFlight.set(key, p); else restoreInFlightNoProfile = p;
  return p;
}
async function restoreMsEntitlementOnce({ profile, state, save, grantCoins, storeEnv, restore } = {}) {
  const claimed = () => Array.isArray(profile?.msClaimedTokenHashes)
    ? profile.msClaimedTokenHashes : (profile.msClaimedTokenHashes = []);
  // Multiset (27/12): cap that (coins>0) ghi them 1 lan hash ke ca
  // trung token; ghi hash TRUOC cap xu de crash khong cap trung.
  const maxCoins = Math.max(...MS_PRODUCTS.map(p => p.coins || 0));
  const opts = { isClaimed: h => claimed().includes(h),
    claimedCount: h => claimed().filter(x => x === h).length,
    onGrant: (coins, hash, productId) => {
      // Kep xu theo catalog goi + hash hex/tran 200 (29/12, mau Block).
      const cap = msProduct(productId)?.coins ?? maxCoins;
      const c = typeof coins === 'number' && Number.isFinite(coins) && coins > 0
        ? Math.min(cap, Math.trunc(coins)) : 0;
      if ((c > 0 || !claimed().includes(hash))
        && typeof hash === 'string' && /^[0-9a-f]{8,128}$/.test(hash)) {
        claimed().push(hash);
        if (claimed().length > 200) claimed().splice(0, claimed().length - 200);
      }
      if (c > 0) grantCoins?.(c);
      save?.(); } };
  const ent = await (restore ? restore(opts) : restoreMs(storeEnv, opts));
  if (!ent) return null;
  if (profile) profile.msEntitlement = { pro: Boolean(ent.plus || ent.pro),
    removeAds: Boolean(ent.removeAds || ent.pro), plus: Boolean(ent.plus),
    ownedIds: Array.isArray(ent.ownedIds) ? ent.ownedIds : [],
    verifiedAt: new Date().toISOString() };
  applyMsRestore(state, ent);
  save?.();
  return { ...ent, coins: ent.claimedCoins || 0 };
}

let msPricesCache = null;
export function renderMicrosoftShop(el, { lang = 'vi', profile, state, save, grantCoins, storeEnv, ms, unavailable = false } = {}) {
  if (!el || (!unavailable && !msIapEnabled(storeEnv))) return null;
  lang = normLang(lang); const vi = lang === 'vi';
  // renderPanels goi lai nhieu lan: giu shop da render (tranh mat
  // trang thai mua/restore giua chung), chi render lai khi doi ngon ngu.
  const existing = el.querySelector('.microsoft-shop');
  if (existing && existing.dataset.lang === lang
      && existing.dataset.unavailable === String(unavailable)) return existing;
  el.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'billing-shop microsoft-shop';
  wrap.dataset.lang = lang;
  wrap.dataset.unavailable = String(unavailable);
  const items = msShopItems(null, lang);
  const periodLabel = p => p.period === 'month' ? (vi ? '/tháng' : '/month')
    : p.period === 'year' ? (vi ? '/năm' : '/year') : '';
  wrap.innerHTML = `
    <h3>${vi ? 'Cửa hàng Microsoft' : 'Microsoft Store shop'}</h3>
    <ul style="list-style:none;padding:0;margin:8px 0;display:grid;gap:6px">
      ${items.map(p => `<li style="display:flex;justify-content:space-between;gap:10px;align-items:center;background:rgba(255,255,255,.65);border-radius:14px;padding:6px 10px">
        <span><b>${p.name}</b><br><small>${p.desc} · <span data-price="${p.id}">${p.priceLabel}${periodLabel(p)}</span></small></span>
        <button data-ms-buy="${p.id}">${vi ? 'Mua' : 'Buy'}</button></li>`).join('')}
    </ul>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button data-ms-restore>${vi ? 'Khôi phục giao dịch' : 'Restore purchases'}</button>
    </div>
    <p data-msg role="status" style="min-height:1.4em;margin:8px 0 0"><small>${unavailable
      ? (vi ? 'Bản Microsoft này miễn phí: Plus/Pro đã gồm sẵn, các gói dưới đây chưa mở bán và không trừ tiền.' : 'This Microsoft version is free: Plus/Pro are included, the packs below are not on sale yet and nothing is charged.')
      : (vi ? 'Thanh toán qua Microsoft Store. Bản này không có quảng cáo.' : 'Payment via Microsoft Store. This version has no ads.')}</small></p>`;
  el.appendChild(wrap);
  const msg = wrap.querySelector('[data-msg]');
  const buyBtns = [...wrap.querySelectorAll('[data-ms-buy]')];
  const markOwned = ownedIds => {
    for (const b of buyBtns) {
      const p = msProduct(b.dataset.msBuy);
      if (p && p.kind !== 'consumable' && ownedIds?.includes(p.id)) {
        b.disabled = true; b.textContent = vi ? 'Đã có' : 'Owned';
      }
    }
  };
  if (!unavailable) (ms?.loadPrices ? ms.loadPrices()
    : (msPricesCache ??= loadMsStorePrices(storeEnv).catch(() => new Map())))
    .then(prices => {
      for (const p of msShopItems(prices, lang)) {
        const span = wrap.querySelector(`[data-price="${p.id}"]`);
        if (span) span.textContent = p.priceLabel + periodLabel(p);
      }
    }).catch(() => {});
  if (!unavailable) restoreMsEntitlement({ profile, state, save, grantCoins, storeEnv, restore: ms?.restore })
    .then(ent => { if (ent) markOwned(ent.ownedIds); }).catch(() => {});
  for (const btn of buyBtns) btn.onclick = async () => {
    const id = btn.dataset.msBuy;
    const item = items.find(p => p.id === id);
    if (unavailable) {
      const text = vi
        ? `Gói ${item?.name || id} chưa mở bán trong bản Microsoft này. Plus/Pro đã gồm miễn phí, bạn không bị trừ tiền.`
        : `${item?.name || id} is not on sale in this Microsoft version yet. Plus/Pro are included free and nothing is charged.`;
      msg.textContent = text; showShopFeedback(text, lang); return;
    }
    btn.disabled = true;
    msg.textContent = vi ? 'Đang mở Microsoft Store…' : 'Opening Microsoft Store…';
    showShopFeedback(msg.textContent, lang);
    track('package_click'); track('checkout_start');
    const claimed = () => Array.isArray(profile?.msClaimedTokenHashes)
      ? profile.msClaimedTokenHashes : (profile.msClaimedTokenHashes = []);
    const grantOpts = { onGrant: (coins, hash) => {
      const cap = msProduct(id)?.coins || 0;
      const c = typeof coins === 'number' && Number.isFinite(coins) && coins > 0
        ? Math.min(cap, Math.trunc(coins)) : 0;
      if ((c > 0 || !claimed().includes(hash))
        && typeof hash === 'string' && /^[0-9a-f]{8,128}$/.test(hash)) {
        claimed().push(hash);
        if (claimed().length > 200) claimed().splice(0, claimed().length - 200);
      }
      if (c > 0) grantCoins?.(c);
      save?.(); } };
    const r = await (ms?.purchase ? ms.purchase(id, grantOpts)
      : purchaseMs(storeEnv, id, undefined, grantOpts)).catch(() => ({ status: 'error' }));
    if (r.status === 'purchased') { track('purchase');
      const { coins } = applyMsGrant(state, id, r, grantCoins);
      if (profile) { const prev = profile.msEntitlement || {};
        profile.msEntitlement = { pro: Boolean(prev.pro || state.pro),
          removeAds: Boolean(prev.removeAds || state.adsRemoved),
          plus: Boolean(prev.plus || r.plus),
          ownedIds: [...new Set([...(prev.ownedIds || []), id])],
          verifiedAt: new Date().toISOString() }; }
      save?.(); markOwned([id]);
      msg.textContent = coins > 0
        ? (vi ? `Đã mua: +${fmtNum(lang, coins)} xu.` : `Purchased: +${fmtNum(lang, coins)} coins.`)
        : (vi ? 'Đã mua, quyền lợi đã mở.' : 'Purchased, perks unlocked.');
      showShopFeedback(msg.textContent, lang);
    } else {
      btn.disabled = false;
      msg.textContent = r.status === 'cancelled'
        ? (vi ? 'Đã hủy mua, không trừ tiền.' : 'Purchase cancelled, nothing charged.')
        : r.status === 'unavailable'
          ? (vi ? 'Chưa mua được trong bản này (Digital Goods chưa sẵn sàng), không trừ tiền.' : 'Purchases are not available in this version yet (Digital Goods not ready), nothing charged.')
          : (vi ? 'Mua chưa thành công, thử lại sau.' : 'Purchase failed, please retry.');
      showShopFeedback(msg.textContent, lang);
    }
  };
  wrap.querySelector('[data-ms-restore]').onclick = async () => {
    if (unavailable) {
      const text = vi
        ? 'Chưa có giao dịch Microsoft Store để khôi phục trong bản này. Plus/Pro đã gồm miễn phí.'
        : 'There is no Microsoft Store purchase to restore in this version. Plus/Pro are included free.';
      msg.textContent = text; showShopFeedback(text, lang); return;
    }
    msg.textContent = vi ? 'Đang kiểm tra Microsoft Store…' : 'Checking Microsoft Store…';
    showShopFeedback(msg.textContent, lang);
    const ent = await restoreMsEntitlement(
      { profile, state, save, grantCoins, storeEnv, restore: ms?.restore }).catch(() => null);
    if (!ent) {
      msg.textContent = vi ? 'Chưa khôi phục được trong bản này (Digital Goods chưa sẵn sàng).' : 'Restore is not available in this version yet (Digital Goods not ready).';
      showShopFeedback(msg.textContent, lang);
      return;
    }
    markOwned(ent.ownedIds);
    msg.textContent = ent.plus || ent.removeAds || ent.coins > 0
      ? (vi ? 'Đã khôi phục quyền lợi.' : 'Purchases restored.')
      : (vi ? 'Chưa thấy giao dịch nào cho tài khoản này.' : 'No previous purchase found.');
    showShopFeedback(msg.textContent, lang);
  };
  return wrap;
}
