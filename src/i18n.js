// Song ngữ VI/EN cho Simulation World.
export const STRINGS = {
  vi: { level: 'Cấp', chapter: 'Theme', score: 'Điểm', claim: 'Nhận quà', claimed: 'Đã nhận hôm nay',
    streak: 'Chuỗi {n} ngày', shop: 'Cửa hàng', album: 'Album', daily: 'Hằng ngày',
    missions: 'Nhiệm vụ', music: 'Nhạc', sfx: 'Hiệu ứng', guest: 'Khách', linked: 'Đã liên kết email',
    invalidEmail: 'Email chưa đúng', bugQueued: 'Đã xếp hàng báo lỗi (gửi khi có mạng)',
    paywallUnavailable: 'Thanh toán thật chưa bật — mua ở đây là sandbox thử nghiệm, không trừ tiền.',
    offline: 'Ngoại tuyến — đã lưu trên máy', hint: 'Gợi ý: giữ no/vui/khỏe trên 50, thu thập khi trưởng thành ≥30',
    synced: '☁ Đã đồng bộ', missionDone: '✅ Nhiệm vụ xong +{n}',
    bestValue: 'TIẾT KIỆM NHẤT', trialBadge: 'DÙNG THỬ {n} NGÀY', buySandbox: 'Mua sandbox',
    confirmSandbox: 'Xác nhận sandbox {price}? (không trừ tiền)',
    sandboxDone: 'Sandbox: {name} (không trừ tiền thật)',
    entBanner: '⭐ Đang có quyền sandbox: {what} · {n} biên lai sandbox', 'entBanner.one': '⭐ Đang có quyền sandbox: {what} · {n} biên lai sandbox', 'entBanner.other': '⭐ Đang có quyền sandbox: {what} · {n} biên lai sandbox', noAds: 'Tắt quảng cáo',
    rewardedTitle: '📺 Quảng cáo thưởng TEST', rewardedNote: '{n}/{cap} lượt hôm nay · +100🪙 +5 thức ăn/lượt',
    watchRewarded: 'Xem quảng cáo TEST', restoreTitle: '↩ Khôi phục mua',
    restoreNote: 'Chỉ tin quyền từ máy chủ; biên lai sandbox không mở quyền thật.',
    restoreBtn: 'Khôi phục từ máy chủ', adCap: 'Đã hết lượt quảng cáo thưởng hôm nay',
    adTest: 'Quảng cáo TEST ({id}): +100🪙 +5 thức ăn',
    restored: 'Đã khôi phục quyền từ máy chủ',
    noEntitlement: 'Chưa có quyền mua trên máy chủ (sandbox không mở quyền)',
    coins: '{n} xu', 'coins.one': '{n} xu', 'coins.other': '{n} xu', starterSpecies: 'Loài khởi đầu', adopt: 'Đón về', owned: 'Đã có', decorate: 'Trang trí',
    albumHint: 'Mở khóa tranh khi nâng cấp nơi ở / thu thập', visit: 'Ghé thăm',
    visitDone: 'Ghé thăm {name}: +10 xu giao lưu', refreshed: 'Đã làm mới trạng thái',
    weakest: 'Yếu nhất: {stat} {value}/100 — hãy chăm sóc ngay · Thu thập {pct}%',
    allGood: 'Mọi chỉ số đều tốt {value}/100 · Thu thập {pct}%',
    stat_hunger: 'no', stat_happy: 'vui', stat_health: 'khỏe',
    collection3d: '🧊 Bộ sưu tập 3D', you: '(bạn)', collection: 'Bộ sưu tập vườn',
    msFreeNote: '⭐ Bản Microsoft: Plus đã gồm miễn phí, không quảng cáo. Các gói dưới chưa mở bán.',
    act_feed: 'Bón phân', act_mist: 'Tưới nước', act_bask: 'Tắm nắng', act_clean: 'Tỉa lá',
    collectBtn: 'Thu hoạch hoa/quả', rainBtn: '🎯 Hứng mưa', buyFoodBtn: 'Mua phân bón (50 xu)',
    upgradeBtn: 'Nâng cấp khu vườn', refreshBtn: '↻ Làm mới', hintBtn: '💡 Gợi ý chăm sóc',
    tapHint: 'Mục tiêu: chạm vào cây để vuốt ve · giữ no/vui/khỏe trên 50 để lớn nhanh',
    adoptHeading: 'Đón thêm cây & trang trí', careBtn: '▶ Chăm sóc', profileTitle: '👤 Hồ sơ & cài đặt',
    msg_noFoodMs: 'Hết thức ăn — nhận quà hằng ngày hoặc thu hoạch để kiếm xu mua phân bón',
    msg_noCreature: 'Chưa có sinh vật', msg_noFood: 'Hết thức ăn — mua thêm hoặc xem quảng cáo thưởng',
    msg_fed: 'Đã cho ăn, no +35', msg_mist: 'Môi trường tươi mát, sức khỏe +15',
    msg_bask: 'Ấm áp dễ chịu, vui +18', msg_clean: 'Sạch sẽ, sức khỏe +20',
    msg_unknownAct: 'Hành động không rõ',
    msg_collectNotReady: 'Chưa sẵn sàng thu thập (cần trưởng thành ≥30, khỏe ≥50)',
    msg_collected: 'Thu thập +{n} xu', msg_noSpecies: 'Không có loài này', msg_noCoins: 'Thiếu xu',
    msg_noRoom: 'Hết chỗ — nâng cấp nơi ở', msg_adopted: 'Đón {name} về nhà!',
    msg_owned: 'Đã có rồi', msg_decorated: 'Trang trí thêm {name}',
    msg_noCoinsUpgrade: 'Thiếu xu nâng cấp', msg_upgraded: 'Nơi ở cấp {n}, chứa tối đa {cap}',
    msg_foodBought: '+10 thức ăn', msg_dailyClaimed: 'Đã nhận quà hôm nay (chuỗi {n} ngày)',
    msg_dailyReward: 'Quà chuỗi ngày {n}: +{coins} xu +{food} thức ăn{gems}',
    msg_dailyGems: ' +{n} ngọc', 'msg_dailyGems.one': ' +{n} ngọc', 'msg_dailyGems.other': ' +{n} ngọc', msg_actionReward: 'Chạm trúng {hits} lần: +{n} xu', 'msg_actionReward.one': 'Chạm trúng {hits} lần: +{n} xu', 'msg_actionReward.other': 'Chạm trúng {hits} lần: +{n} xu',
    mood_great: '😍 Rất vui', mood_ok: '🙂 Ổn', mood_care: '😐 Cần chăm', mood_weak: '😢 Đang yếu',
    disclosureTrial: '{price}/năm sau {n} ngày dùng thử miễn phí; hủy bất cứ lúc nào trước khi hết thử, không trừ tiền.',
    disclosureRenew: '{price}/{period}, tự gia hạn; hủy bất cứ lúc nào.',
    disclosureOnce: '{price} một lần, không tự gia hạn.', period_month: 'tháng', period_year: 'năm',
    comboBonus: 'Combo thưởng +{n}🪙', boardTitle: '🏆 Bảng so sánh & giao lưu',
    linkEmail: 'Liên kết email', vibrate: 'Rung', exportSave: '⬇ Xuất bản lưu (backup)',
    widgetStatus: 'Widget trạng thái', bugTitle: '🐞 Báo lỗi', bugPlaceholder: 'Mô tả lỗi…',
    send: 'Gửi', continueBtn: 'Tiếp tục ▶', arenaTitle: 'Hứng mưa trong {n} giây!',
    arenaHits: 'Trúng:', arenaLeft: 'Còn', arenaSeconds: 'giây',
    mission_feed: 'Bón phân', mission_collect: 'Thu hoạch', mission_visit: 'Ghé thăm bạn',
    onboardingAlt: 'Hướng dẫn chơi {n}',
    canvasAria: 'Khu vườn — chạm hoặc nhấn Enter để vuốt ve cây',
    rainAria: 'Hứng giọt mưa' },
  en: { level: 'Level', chapter: 'Theme', score: 'Score', claim: 'Claim gift', claimed: 'Claimed today',
    streak: '{n}-day streak', shop: 'Shop', album: 'Album', daily: 'Daily',
    missions: 'Missions', music: 'Music', sfx: 'Sound FX', guest: 'Guest', linked: 'Email linked',
    invalidEmail: 'Invalid email', bugQueued: 'Bug report queued (sends when online)',
    paywallUnavailable: 'Real payments are off — purchases here are sandbox tests, no charge.',
    offline: 'Offline — saved on this device', hint: 'Hint: keep hunger/happy/health above 50, collect at growth ≥30',
    synced: '☁ Synced', missionDone: '✅ Mission done +{n}',
    bestValue: 'BEST VALUE', trialBadge: '{n}-DAY FREE TRIAL', buySandbox: 'Buy sandbox',
    confirmSandbox: 'Confirm sandbox {price}? (no charge)',
    sandboxDone: 'Sandbox: {name} (no real charge)',
    entBanner: '⭐ Sandbox entitlement active: {what} · {n} sandbox receipts', 'entBanner.one': '⭐ Sandbox entitlement active: {what} · {n} sandbox receipt', 'entBanner.other': '⭐ Sandbox entitlement active: {what} · {n} sandbox receipts', noAds: 'No ads',
    rewardedTitle: '📺 Rewarded ad TEST', rewardedNote: '{n}/{cap} views today · +100🪙 +5 food/view',
    watchRewarded: 'Watch rewarded TEST', restoreTitle: '↩ Restore purchases',
    restoreNote: 'Only server entitlements count; sandbox receipts unlock nothing real.',
    restoreBtn: 'Restore from server', adCap: 'No rewarded ad views left today',
    adTest: 'TEST ad ({id}): +100🪙 +5 food',
    restored: 'Entitlement restored from server',
    noEntitlement: 'No purchased entitlement on server (sandbox unlocks nothing)',
    coins: '{n} coins', 'coins.one': '{n} coin', 'coins.other': '{n} coins', starterSpecies: 'Starter species', adopt: 'Adopt', owned: 'Owned', decorate: 'Decorate',
    albumHint: 'Unlock art by upgrading your home / collecting', visit: 'Visit',
    visitDone: 'Visited {name}: +10 social coins', refreshed: 'State refreshed',
    weakest: 'Weakest: {stat} {value}/100 — care now · Collect {pct}%',
    allGood: 'All stats look great {value}/100 · Collect {pct}%',
    stat_hunger: 'hunger', stat_happy: 'happiness', stat_health: 'health',
    collection3d: '🧊 3D Collection', you: '(you)', collection: 'Garden collection',
    msFreeNote: '⭐ Microsoft version: Plus is included free, no ads. The packs below are not on sale yet.',
    act_feed: 'Fertilize', act_mist: 'Water', act_bask: 'Sunbathe', act_clean: 'Prune',
    collectBtn: 'Harvest flowers/fruit', rainBtn: '🎯 Catch rain', buyFoodBtn: 'Buy fertilizer (50 coins)',
    upgradeBtn: 'Upgrade garden', refreshBtn: '↻ Refresh', hintBtn: '💡 Care hint',
    tapHint: 'How to play: tap your plant to pet it · keep hunger/happy/health above 50 to grow fast',
    adoptHeading: 'Adopt plants & decor', careBtn: '▶ Care', profileTitle: '👤 Profile & settings',
    msg_noFoodMs: 'Out of food — claim the daily gift or harvest to earn coins for fertilizer',
    msg_noCreature: 'No plant yet', msg_noFood: 'Out of food — buy more or watch a rewarded ad',
    msg_fed: 'Fed, hunger +35', msg_mist: 'Fresh mist, health +15',
    msg_bask: 'Warm and cozy, happiness +18', msg_clean: 'Clean, health +20',
    msg_unknownAct: 'Unknown action',
    msg_collectNotReady: 'Not ready to collect (need growth ≥30, health ≥50)',
    msg_collected: 'Collected +{n} coins', msg_noSpecies: 'No such species', msg_noCoins: 'Not enough coins',
    msg_noRoom: 'No room — upgrade your home', msg_adopted: 'Welcome home, {name}!',
    msg_owned: 'Already owned', msg_decorated: 'Added decor: {name}',
    msg_noCoinsUpgrade: 'Not enough coins to upgrade', msg_upgraded: 'Home level {n}, holds up to {cap}',
    msg_foodBought: '+10 food', msg_dailyClaimed: 'Gift already claimed today ({n}-day streak)',
    msg_dailyReward: 'Day {n} streak gift: +{coins} coins +{food} food{gems}',
    msg_dailyGems: ' +{n} gems', 'msg_dailyGems.one': ' +{n} gem', 'msg_dailyGems.other': ' +{n} gems', msg_actionReward: 'Caught {hits} drops: +{n} coins', 'msg_actionReward.one': 'Caught {hits} drop: +{n} coins', 'msg_actionReward.other': 'Caught {hits} drops: +{n} coins',
    mood_great: '😍 Very happy', mood_ok: '🙂 OK', mood_care: '😐 Needs care', mood_weak: '😢 Weak',
    disclosureTrial: '{price}/year after {n}-day free trial; cancel anytime before trial ends, no charge.',
    disclosureRenew: '{price}/{period}, auto-renews; cancel anytime.',
    disclosureOnce: '{price} one-time, no auto-renew.', period_month: 'month', period_year: 'year',
    comboBonus: 'Combo bonus +{n}🪙', boardTitle: '🏆 Leaderboard & visits',
    linkEmail: 'Link email', vibrate: 'Vibration', exportSave: '⬇ Export save (backup)',
    widgetStatus: 'Status widget', bugTitle: '🐞 Report a bug', bugPlaceholder: 'Describe the bug…',
    send: 'Send', continueBtn: 'Continue ▶', arenaTitle: 'Catch the rain in {n} seconds!',
    arenaHits: 'Caught:', arenaLeft: 'Left', arenaSeconds: 'seconds',
    mission_feed: 'Fertilize', mission_collect: 'Harvest', mission_visit: 'Visit a friend',
    onboardingAlt: 'How to play {n}',
    canvasAria: 'Garden — tap or press Enter to pet your plant',
    rainAria: 'Catch the raindrop' },
};
// Tên loài/decor theo thứ tự core.js SPECIES/DECOR (EN); VI lấy từ core.
export const SPECIES_EN = ['Succulent', 'Cactus', 'Orchid', 'Bonsai', 'Money tree'];
export const DECOR_EN = ['Clay pot', 'Garden lamp', 'Fence', 'Small pond', 'Trellis'];
export function normalizeLang(lang) {
  const primary = String(lang || '').toLowerCase().split(/[-_]/)[0];
  return primary === 'en' || primary === 'vi' ? primary : 'vi';
}
export function t(lang, key, vars = {}) {
  const l = normalizeLang(lang);
  let s = STRINGS[l][key] ?? STRINGS.vi[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.split('{' + k + '}').join(typeof v === 'number' ? fmtNum(l, v) : String(v));
  return s;
}
const LOCALE = { vi: 'vi-VN', en: 'en-US' };
export function fmtNum(lang, n) {
  if (n === null || n === undefined || n === '' || typeof n === 'boolean') return String(n ?? '');
  const v = Number(n);
  // Non-finite must never reach the UI as literal 'NaN'/'Infinity'.
  return Number.isFinite(v) ? new Intl.NumberFormat(LOCALE[normalizeLang(lang)]).format(v) : '—';
}
export function fmtDate(lang, d = new Date()) {
  let date;
  const m = typeof d === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (m) { // date-only = ngay lich local, cam parse UTC lech ngay o TZ am
    date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (date.getFullYear() !== Number(m[1]) || date.getMonth() !== Number(m[2]) - 1 || date.getDate() !== Number(m[3])) return '';
  } else date = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(LOCALE[normalizeLang(lang)],
    { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}
export function speciesName(lang, idx, viName) {
  return normalizeLang(lang) === 'en' ? (SPECIES_EN[idx] || viName) : viName;
}
export function decorName(lang, idx, viName) {
  return normalizeLang(lang) === 'en' ? (DECOR_EN[idx] || viName) : viName;
}

/** Plural-aware t(): key.one/key.other via Intl.PluralRules (EN 1 coin/receipt/gem/drop). */
export function tn(lang, key, n, vars = {}) {
  const l = normalizeLang(lang);
  const cat = new Intl.PluralRules(LOCALE[l]).select(Number(n));
  const k = STRINGS[l][key + '.' + cat] ? key + '.' + cat : key;
  return t(l, k, { n, ...vars });
}
