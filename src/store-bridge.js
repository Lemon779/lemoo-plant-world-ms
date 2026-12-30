// GENERATED from src/app/billing.ts by scripts/build.mjs - do not edit.
/**
 * Sandbox billing + AdMob test mode — Plant World.
 * Google official TEST ad units only until a real AdMob account is
 * approved; initializeForTesting stays true in sandbox. Restore goes
 * through the entitlement Worker; forged/local flags stay locked.
 */
import { parseServerEntitlement, resolveAccess, DEFAULT_ENTITLEMENT_API_URL,
         BILLING_APP_SLUG } from "./billing.js";
import { msIapEnabled, openDigitalGoodsService, fetchStorePrices,
  purchaseMsProduct, restoreMsPurchases } from "./digital-goods.js";
                                                             

export const ADMOB_TEST_APP_ID = "ca-app-pub-3940256099942544~3347511713";
export const ADMOB_TEST_REWARDED_UNIT = "ca-app-pub-3940256099942544/5224354917";
export const ADMOB_TEST_INTERSTITIAL_UNIT = "ca-app-pub-3940256099942544/1033173712";
export const ADMOB_CONFIG = {
  initializeForTesting: true,
  rewardedUnitId: ADMOB_TEST_REWARDED_UNIT,
  interstitialUnitId: ADMOB_TEST_INTERSTITIAL_UNIT,
  adsEnabled: false,
};

                                 
                                                                        
                                                 
 
export function sandboxPurchase(planId        , productId        ,
                                trialDays        , now = new Date())                 {
  return { planId, productId, sandbox: true, purchasedAt: now.toISOString(),
    trialEndsAt: trialDays > 0
      ? new Date(now.getTime() + trialDays * 86400000).toISOString() : null,
    cancelled: false };
}
export function sandboxCancel(receipt                )                 {
  return { ...receipt, cancelled: true };
}
/** Restore: server entitlement only; local/sandbox flags never unlock. */
export async function restorePurchases(appUserId        ,
    fetchFn               = fetch)                             {
  try {
    const url = DEFAULT_ENTITLEMENT_API_URL + "/entitlement?app=" +
      BILLING_APP_SLUG + "&app_user_id=" + encodeURIComponent(appUserId);
    const r = await fetchFn(url);
    if (!r.ok) return resolveAccess(true, parseServerEntitlement(null));
    return resolveAccess(true, parseServerEntitlement(await r.json()));
  } catch {
    return resolveAccess(true, parseServerEntitlement(null));
  }
}

/** Microsoft Digital Goods: MS_IAP_ENABLED=false (add-on chua In
 * Store) thi moi duong mua/restore/gia deu unavailable, khong mo
 * quyen. Code san: receipt lemoo-entitlement POST /microsoft/receipt
 * + bao grant POST /microsoft/grant (chi hash), receipt loi khong
 * chan cap xu (26/12). */
                                                                               
                                      
                              
                                        
                                          
                                                                                     
 
export function billingAppUserId(storage                                       
                                                )         {
  const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
  try {
    const raw = store && store.getItem("plantworld-billingAppUserId");
    const saved = raw ? JSON.parse(raw) : null;
    if (typeof saved === "string" && /^pw_[0-9a-f]{12,24}$/.test(saved)) return saved;
  } catch { /* doc loi thi tao moi */ }
  let id        ;
  try {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    id = "pw_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  } catch { id = "pw_" + Math.random().toString(16).slice(2, 14).padEnd(12, "0"); }
  try { if (store) store.setItem("plantworld-billingAppUserId", JSON.stringify(id)); } catch { /* giu id phien nay */ }
  return id;
}
export async function sendMsReceipt(env                   , productId        ,
    purchaseToken        ,
    deps                                                              = {})                   {
  const base = ((env && env.VITE_ENTITLEMENT_API_URL) || DEFAULT_ENTITLEMENT_API_URL).replace(/\/+$/, "");
  const doFetch = deps.fetch || (typeof fetch !== "undefined" ? fetch : null);
  if (!doFetch || !productId || !purchaseToken) return false;
  try {
    const res = await doFetch(`${base}/microsoft/receipt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ app: BILLING_APP_SLUG,
        app_user_id: deps.appUserId || billingAppUserId(deps.storage),
        productId, purchaseToken }),
    });
    return Boolean(res && res.ok);
  } catch { return false; }
}
export async function reportMsGrant(env                   , productId        ,
    purchaseTokenHash        , coins        ,
    deps                                                                               = {})                   {
  try {
    const base = (deps.apiUrl || env?.VITE_ENTITLEMENT_API_URL || DEFAULT_ENTITLEMENT_API_URL).replace(/\/$/, "");
    const doFetch = deps.fetch || (typeof fetch !== "undefined" ? fetch : null);
    if (!doFetch || !purchaseTokenHash) return false;
    const res = await doFetch(`${base}/microsoft/grant`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ app: BILLING_APP_SLUG,
        app_user_id: deps.appUserId || billingAppUserId(deps.storage),
        productId, purchaseTokenHash, coins: coins || 0 }),
    });
    return Boolean(res && res.ok);
  } catch { return false; }
}
function wrapGrant(env                   , productId               ,
    onGrant                         ) {
  return async (coins        , hash        , pid        ) => {
    await onGrant?.(coins, hash, pid);
    reportMsGrant(env, pid || productId || "", hash, coins);
  };
}
export async function loadMsStorePrices(env        ) {
  if (!msIapEnabled(env)) return new Map();
  return fetchStorePrices(await openDigitalGoodsService());
}
export async function purchaseMs(env                   , productId        ,
    sendReceipt                                                  ,
    opts              = {}) {
  if (!msIapEnabled(env)) return { status: "unavailable"          };
  const receipt = typeof sendReceipt === "function" ? sendReceipt
    : (pid        , token        ) => sendMsReceipt(env, pid, token);
  return purchaseMsProduct(await openDigitalGoodsService(), productId,
    { sendReceipt: receipt, onGrant: wrapGrant(env, productId, opts.onGrant) });
}
export async function restoreMs(env        , opts              = {}) {
  if (!msIapEnabled(env)) return null;
  return restoreMsPurchases(await openDigitalGoodsService(), {
    sendReceipt: (pid        , token        ) => sendMsReceipt(env, pid, token),
    isClaimed: opts.isClaimed, claimedCount: opts.claimedCount,
    onGrant: wrapGrant(env, null, opts.onGrant) });
}
