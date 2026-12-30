// Microsoft Store PWA target: the packaged build is served only from this
// hostname. It is Free with no ads and no in-app purchases; Plus perks are
// included, so commerce UI must never be reachable there. The regular web
// hostname keeps the existing shop behaviour unchanged.
export const MICROSOFT_HOST = 'lemoo-plant-world-ms.ptptptptc.workers.dev';

export function isMicrosoftBuild(hostname = globalThis.location?.hostname || '') {
  return String(hostname).toLowerCase() === MICROSOFT_HOST;
}

export function applyMicrosoftFreeAccess(state) {
  if (state && typeof state === 'object') {
    state.pro = true;
    state.adsRemoved = true;
  }
  return state;
}

// Billing env suy tu hostname: chi ban *-ms moi co env Microsoft.
// msIapEnabled(env) van false khi MS_IAP_ENABLED=false (add-on chua
// In Store) -> shop IAP khong render, ban MS giu Free + Plus/Pro gom
// san. Khi add-on In Store + bat flag, env nay mo shop/restore that
// va main khong cap free-access nua.
export function microsoftStoreEnv(hostname = globalThis.location?.hostname || '') {
  return isMicrosoftBuild(hostname)
    ? { VITE_STORE_TARGET: 'microsoft', VITE_MS_IAP_ENABLED: 'true' }
    : {};
}
