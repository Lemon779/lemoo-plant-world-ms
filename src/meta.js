// Meta Simulation: profile khách/email trên máy, tiến độ không tụt,
// nhiệm vụ ngày + streak, ví, paywall trung thực, kill switch, hàng đợi
// đồng bộ offline, báo lỗi. Logic thuần, storage tiêm vào.
export const DEFAULT_CONFIG = {
  killSwitch: { ads: false, paywall: false, leaderboard: true, daily: true, skills: true },
  adsEnabled: false, paywallEnabled: false, minVersion: '0.2.0', message: '',
};
export function applyRemoteConfig(local, remote) {
  if (!remote || typeof remote !== 'object') return { ...DEFAULT_CONFIG, ...local };
  return { ...DEFAULT_CONFIG, ...local, ...remote,
    killSwitch: { ...DEFAULT_CONFIG.killSwitch, ...(local?.killSwitch ?? {}), ...(remote.killSwitch ?? {}) } };
}
export const featureOn = (config, name) => config?.killSwitch?.[name] !== false;
export function newProfile(now = Date.now()) {
  return { id: 'guest-' + Math.random().toString(36).slice(2, 10), kind: 'guest',
    email: null, displayName: 'Hoa', createdAt: now, lang: 'vi', version: 2,
    progress: { level: 1, habitatLevel: 1, bestScore: 0, totalFed: 0, totalCollected: 0, visits: 0 },
    wallet: { coins: 200, gems: 5 },
    daily: { lastClaimDate: null, streak: 0, missionsDate: null, missions: [] },
    settings: { music: true, sfx: true, vibrate: true },
    syncQueue: [], bugReports: [], rewarded: { watchedToday: 0, credits: 0 },
    sandboxReceipts: [] };
}
export function linkEmail(profile, email) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? '')) return { ok: false, reason: 'invalid-email' };
  profile.kind = 'email'; profile.email = email;
  profile.syncQueue.push({ type: 'link-email', email, at: Date.now() });
  return { ok: true };
}
export function mergeProgress(a, b) {
  const out = {};
  for (const k of ['level', 'habitatLevel', 'bestScore', 'totalFed', 'totalCollected', 'visits'])
    out[k] = Math.max(a?.[k] ?? 0, b?.[k] ?? 0);
  return out;
}
// Day-key theo lich LOCAL (khong UTC): reset nua dem gio nguoi choi,
 // toISOString() lam nhiem vu/claim reset 07:00 sang o VN (UTC+7).
export function localDayKey(d = new Date()) {
  const p2 = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}
export function prevDayKey(today) {
  const [y, m, dd] = today.split('-').map(Number);
  return localDayKey(new Date(y, m - 1, dd - 1));
}
const dayKey = localDayKey;
export function dailyMissions(profile, today = dayKey()) {
  if (profile.daily.missionsDate === today && profile.daily.missions.length) return profile.daily.missions;
  profile.daily.missionsDate = today;
  profile.daily.missions = [
    { id: 'feed', target: 3, progress: 0, reward: 30, done: false },
    { id: 'collect', target: 1, progress: 0, reward: 40, done: false },
    { id: 'visit', target: 1, progress: 0, reward: 1, rewardKind: 'gems', done: false },
  ];
  return profile.daily.missions;
}
export function progressMission(profile, id, amount = 1) {
  const m = dailyMissions(profile).find(x => x.id === id);
  if (!m || m.done) return null;
  m.progress = Math.min(m.target, m.progress + (Number.isFinite(Number(amount)) ? Math.max(0, Number(amount)) : 0));
  if (m.progress >= m.target) { m.done = true; return m; }
  return null;
}
export function claimDaily(profile, today = dayKey()) {
  const d = profile.daily;
  if (d.lastClaimDate === today) return { ok: false, reason: 'already-claimed' };
  const yesterday = prevDayKey(today);
  d.streak = d.lastClaimDate === yesterday ? d.streak + 1 : 1;
  d.lastClaimDate = today;
  return { ok: true, streak: d.streak, reward: 30 + Math.min(6, d.streak - 1) * 10 };
}
export function paywallState(config) {
  return config?.paywallEnabled && featureOn(config, 'paywall')
    ? { available: true, products: [{ id: 'pro_monthly' }, { id: 'remove_ads' }] }
    : { available: false, reason: 'store-not-connected', products: [] };
}
export function queueBugReport(profile, text, context = {}) {
  const report = { id: 'bug-' + Date.now().toString(36), text: String(text).slice(0, 1000),
    context, at: Date.now(), sent: false };
  profile.bugReports.push(report);
  profile.syncQueue.push({ type: 'bug-report', id: report.id, at: report.at });
  return report;
}
// Local profile is untrusted input (forged/corrupt save): whitelist +
// clamp every field, never spread raw saved data (arrays/strings in
// syncQueue/bugReports/missions used to crash push/find on load).
const pnum = (x, lo, hi, d) => { const n = Number(x);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.floor(n))) : d; };
const pstr = (x, max, d) => typeof x === 'string' && x.trim() ? x.slice(0, max) : d;
const parr = (x, max) => Array.isArray(x) ? x.slice(0, max) : [];
export function loadProfile(storage, key) {
  try {
    const raw = storage?.getItem(key);
    if (raw) {
      const saved = JSON.parse(raw), base = newProfile();
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return base;
      const email = typeof saved.email === 'string' &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(saved.email) ? saved.email.slice(0, 254) : null;
      const missions = parr(saved.daily?.missions, 10)
        .filter(m => m && typeof m === 'object' && ['feed','collect','visit'].includes(m.id))
        .map(m => ({ id: m.id, target: pnum(m.target, 1, 999, 1),
          progress: pnum(m.progress, 0, 999, 0), reward: pnum(m.reward, 0, 9999, 0),
          ...(m.rewardKind === 'gems' ? { rewardKind: 'gems' } : {}),
          done: m.done === true }));
      return { ...base,
        id: pstr(saved.id, 64, base.id),
        kind: email ? 'email' : 'guest', email,
        displayName: pstr(saved.displayName, 40, base.displayName),
        createdAt: pnum(saved.createdAt, 0, Date.now(), base.createdAt),
        lang: ['vi','en'].includes(saved.lang) ? saved.lang : base.lang,
        progress: { level: pnum(saved.progress?.level, 1, 999, 1),
          habitatLevel: pnum(saved.progress?.habitatLevel, 1, 99, 1),
          bestScore: pnum(saved.progress?.bestScore, 0, 99999999, 0),
          totalFed: pnum(saved.progress?.totalFed, 0, 9999999, 0),
          totalCollected: pnum(saved.progress?.totalCollected, 0, 9999999, 0),
          visits: pnum(saved.progress?.visits, 0, 9999999, 0) },
        wallet: { coins: pnum(saved.wallet?.coins, 0, 999999, base.wallet.coins),
          gems: pnum(saved.wallet?.gems, 0, 99999, base.wallet.gems) },
        daily: { lastClaimDate: /^\d{4}-\d{2}-\d{2}$/.test(saved.daily?.lastClaimDate ?? '')
            ? saved.daily.lastClaimDate : null,
          streak: pnum(saved.daily?.streak, 0, 9999, 0),
          missionsDate: /^\d{4}-\d{2}-\d{2}$/.test(saved.daily?.missionsDate ?? '')
            ? saved.daily.missionsDate : null,
          missions },
        settings: { music: saved.settings?.music !== false,
          sfx: saved.settings?.sfx !== false, vibrate: saved.settings?.vibrate !== false },
        syncQueue: parr(saved.syncQueue, 100).filter(x => x && typeof x === 'object'),
        bugReports: parr(saved.bugReports, 50).filter(x => x && typeof x === 'object'),
        rewarded: { watchedToday: pnum(saved.rewarded?.watchedToday, 0, 999, 0),
          credits: pnum(saved.rewarded?.credits, 0, 99999, 0),
          ...(typeof saved.rewarded?.date === 'string' ? { date: saved.rewarded.date.slice(0, 10) } : {}) },
        sandboxReceipts: parr(saved.sandboxReceipts, 50).filter(x => x && typeof x === 'object'),
        // Hash token consumable da claim (restore dedupe); pro/adsRemoved
        // khong luu tu client, chi tu store/server/free-access.
        ...(saved.msEntitlement&&typeof saved.msEntitlement==='object' ? {
          msEntitlement: { pro: saved.msEntitlement.pro===true,
            removeAds: saved.msEntitlement.removeAds===true,
            plus: saved.msEntitlement.plus===true,
            ownedIds: (Array.isArray(saved.msEntitlement.ownedIds)
              ? saved.msEntitlement.ownedIds.filter(x=>typeof x==='string').slice(0,20) : []),
            verifiedAt: typeof saved.msEntitlement.verifiedAt==='string'
              ? saved.msEntitlement.verifiedAt.slice(0,40) : null },
        } : {}),
        ...(Array.isArray(saved.msClaimedTokenHashes) ? {
          msClaimedTokenHashes: [...new Set(saved.msClaimedTokenHashes
            .filter(h => typeof h === 'string' && /^[0-9a-f]{8,128}$/.test(h)))].slice(-200),
        } : {}) };
    }
  } catch { /* save hỏng -> profile khách mới */ }
  return newProfile();
}
export function saveProfile(storage, profile, key) {
  try { storage?.setItem(key, JSON.stringify(profile)); return true; } catch { return false; }
}
