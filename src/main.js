// Simulation World client: canvas habitat động (species sprite thật,
// parallax theme, hạt/burst atlas, mascot), chăm sóc/thu thập/action,
// album cinematic/panorama, shop sandbox, daily, leaderboard, sync.
import * as C from './core.js';
import * as meta from './meta.js';
import { t, tn, normalizeLang, fmtNum, fmtDate, speciesName, decorName } from './i18n.js';
import { initBackend, track, trackWin, getCrashLog, isTestTraffic } from './analytics.js';
import { PLAN_CATALOG } from './logic/billing.js';
import { canWatchRewarded, recordRewardedWatch, REWARDED_DAILY_CAP } from './logic/monetization.js';
import { sandboxPurchase, restorePurchases, ADMOB_CONFIG } from './app/billing.js';
import { openCollection } from './journey.js';
import { isMicrosoftBuild, applyMicrosoftFreeAccess, microsoftStoreEnv } from './store-target.js';
import { renderMicrosoftShop, restoreMsEntitlement, showShopFeedback } from './shop.js';
import { msIapEnabled } from './digital-goods.js';
const microsoftBuild = isMicrosoftBuild();
const storeEnv = microsoftStoreEnv();
const msIap = msIapEnabled(storeEnv); // false toi khi add-on In Store + bat flag

const GROUP_PHOTO = "assets-full/postcard/group_photo.webp";
const POSTCARDS = ["assets-full/postcard/ch01_spring-garden_postcard.webp", "assets-full/postcard/ch02_rose-gate_postcard.webp", "assets-full/postcard/ch03_herb-corner_postcard.webp", "assets-full/postcard/ch04_bonsai-court_postcard.webp", "assets-full/postcard/ch05_sunflower-field_postcard.webp", "assets-full/postcard/ch06_rain-garden_postcard.webp", "assets-full/postcard/ch07_autumn-yard_postcard.webp", "assets-full/postcard/ch08_moon-garden_postcard.webp", "assets-full/postcard/ch09_pond-side_postcard.webp", "assets-full/postcard/ch10_golden-greenhouse_postcard.webp"];
const STORIES = ["assets-full/story/ch01_spring-garden_story.webp", "assets-full/story/ch02_rose-gate_story.webp", "assets-full/story/ch03_herb-corner_story.webp", "assets-full/story/ch04_bonsai-court_story.webp", "assets-full/story/ch05_sunflower-field_story.webp", "assets-full/story/ch06_rain-garden_story.webp", "assets-full/story/ch07_autumn-yard_story.webp", "assets-full/story/ch08_moon-garden_story.webp", "assets-full/story/ch09_pond-side_story.webp", "assets-full/story/ch10_golden-greenhouse_story.webp"];
const PORTRAITS = ["assets-full/portrait/succulent_1_portrait.webp", "assets-full/portrait/succulent_2_portrait.webp", "assets-full/portrait/succulent_3_portrait.webp", "assets-full/portrait/cactus_1_portrait.webp", "assets-full/portrait/cactus_2_portrait.webp", "assets-full/portrait/cactus_3_portrait.webp", "assets-full/portrait/orchid_1_portrait.webp", "assets-full/portrait/orchid_2_portrait.webp", "assets-full/portrait/orchid_3_portrait.webp", "assets-full/portrait/bonsai_1_portrait.webp", "assets-full/portrait/bonsai_2_portrait.webp", "assets-full/portrait/bonsai_3_portrait.webp", "assets-full/portrait/moneytree_1_portrait.webp", "assets-full/portrait/moneytree_2_portrait.webp", "assets-full/portrait/moneytree_3_portrait.webp", "assets-full/portrait/decor1_lv1_portrait.webp", "assets-full/portrait/decor1_lv2_portrait.webp", "assets-full/portrait/decor2_lv1_portrait.webp", "assets-full/portrait/decor2_lv2_portrait.webp", "assets-full/portrait/decor3_lv1_portrait.webp", "assets-full/portrait/decor3_lv2_portrait.webp", "assets-full/portrait/decor4_lv1_portrait.webp", "assets-full/portrait/decor4_lv2_portrait.webp", "assets-full/portrait/decor5_lv1_portrait.webp", "assets-full/portrait/decor5_lv2_portrait.webp"];
const G = window.GAME, $ = id => document.getElementById(id);
const escHtml = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PROFILE_KEY = 'lemoo-plant-world-profile';
const SAVE_KEY = 'plant-world-save-v1';
const SETTINGS_KEY = 'lemoo-plant-world-settings';
let profile = meta.loadProfile(localStorage, PROFILE_KEY);
meta.saveProfile(localStorage, profile, PROFILE_KEY);
try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(profile.settings)); } catch {}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
initBackend(profile);
let lang = normalizeLang(profile.lang);
let config = meta.DEFAULT_CONFIG;
let state;
try { const _rc=(profile.sandboxReceipts||[]).filter(r=>r&&r.sandbox===true&&!r.cancelled);
  state = C.sanitizeState(JSON.parse(localStorage.getItem(SAVE_KEY)), Date.now(),
    { pro: profile.msEntitlement?.pro===true||_rc.some(r=>typeof r.planId==='string'&&r.planId!=='remove-ads'),
      removeAds: profile.msEntitlement?.removeAds===true||_rc.length>0 }); }
catch { state = C.newState(); }
if (microsoftBuild && !msIap) applyMicrosoftFreeAccess(state);
C.tick(state);
if (msIap) restoreMsEntitlement({ profile, state, storeEnv,
  save: () => save(), grantCoins: n => { state.coins += n; } }).catch(() => {});
let themeIdx = Math.min(9, Math.max(0, (state.habitatLevel || 1) - 1));
let combo = 0, comboAt = 0;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const imgCache = new Map();
// Perf r2 25/12: tran 64 bitmap giai ma, LRU — 10 theme khong giu het RAM.
function img(src) {
  const hit = imgCache.get(src);
  if (hit) { imgCache.delete(src); imgCache.set(src, hit); return hit; }
  const i = new Image(); i.src = src; imgCache.set(src, i);
  if (imgCache.size > 64) imgCache.delete(imgCache.keys().next().value);
  return i;
}
const ready = i => i.complete && i.naturalWidth > 0;
const themeKey = () => G.themes[themeIdx];
const themePrefix = () => `ch${String(themeIdx + 1).padStart(2, '0')}_${themeKey()}`;
const speciesFile = sp => G.species[sp];
function stageOf(c) { return c.growth >= 70 ? 3 : c.growth >= 35 ? 2 : 1; }

const canvas = $('game'), ctx = canvas.getContext('2d');
let W = 0, H = 0;
// Cong11: tran DPR ban dau theo may, tu ha xuong 1.0 neu khung hinh
// cham ben vung (EMA rAF >40ms trong 120 khung) — may yeu/render phan
// mem giu FPS, may manh giu nguyen net. Chi ha, khong nang lai trong phien.
let dprCap = (navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4?1.25:1.5;
let resizeSig = '';
function resize() {
  const r = canvas.getBoundingClientRect();
  if (r.width < 10) return;
  const dpr = Math.min(dprCap, window.devicePixelRatio || 1); // cong11 DPR thich ung may yeu (nhu Mahjong/Merge)
  // Perf r2 28/12: window resize + ResizeObserver cung ban -> realloc
  // canvas 2 lan; sig gom dpr nen ha dprCap van realloc dung 1 lan.
  const sig = `${Math.round(r.width)}x${Math.round(r.height)}@${dpr}`;
  if (sig === resizeSig) return;
  resizeSig = sig;
  canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium'; // 'high' rat dat khi scale toan man tren render phan mem (cong11)
  W = r.width; H = r.height;
}
addEventListener('resize', resize);
new ResizeObserver(resize).observe(canvas);

const particles = [], floaters = [], rings = [], confetti = [];
// Renderer stats that (cong12 detail): dem draw call/path/style moi khung.
const __sceneStats={draw_calls:0,meshes:0,materials:0,lights:3,source:'canvas2d renderer that: dem fill/stroke/drawImage/text + style phan biet moi khung'};
window.__lemooSceneStats=__sceneStats;
window.__lemooStatsSampling=true; // cong11: chi dem 1/60 khung
(function(){const P=CanvasRenderingContext2D.prototype;let calls=0,paths=0;const styles=new Set();
 ['fill','stroke','drawImage','fillText','strokeText','fillRect','strokeRect','clearRect'].forEach(m=>{
  const orig=P[m];P[m]=function(){if(window.__lemooStatsSampling){calls++;try{styles.add(String(this.fillStyle));styles.add(String(this.strokeStyle))}catch(e){}}
   return orig.apply(this,arguments)}});
 const bp=P.beginPath;P.beginPath=function(){if(window.__lemooStatsSampling)paths++;return bp.apply(this,arguments)};
 window.__lemooSceneFrameEnd=function(){if(!window.__lemooStatsSampling)return;
  __sceneStats.draw_calls=calls;__sceneStats.meshes=paths;
  __sceneStats.materials=styles.size;calls=0;paths=0;styles.clear();
  window.__lemooStatsSampling=false};})();
const spriteCache=new Map();
function scaledSprite(im,cssSize){
  const dpr=Math.min(dprCap,window.devicePixelRatio||1);
  const px=Math.max(8,Math.round(cssSize*dpr)),key=im.src+'|'+px;
  let c=spriteCache.get(key);
  if(!c){c=document.createElement('canvas');c.width=px;c.height=px;
    const g=c.getContext('2d');g.imageSmoothingQuality='high';
    g.filter='saturate(1.2) contrast(1.05)';g.drawImage(im,0,0,px,px);g.filter='none';
    // Perf r2 25/12: evict cu nhat thay clear-all (decode lai ca 24)
    if(spriteCache.size>24)spriteCache.delete(spriteCache.keys().next().value);
    spriteCache.set(key,c);}
  return c;
}

const MAX_PARTICLES = REDUCED ? 40 : 160;
let shake = 0, mascotMood = 0, mascotUntil = 0, burstFx = null, tapHop = null;
const easeOutBack = x => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);
function burst(cx, cy, n = 26) {
  for (let i = 0; i < n && particles.length < MAX_PARTICLES; i++) {
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 220;
    particles.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90,
      life: .7 + Math.random() * .5, t: 0, rot: Math.random() * 7,
      frame: i % 16, size: 20 + Math.random() * 26 });
  }
  rings.push({ x: cx, y: cy, t: 0 });
  burstFx = { x: cx, y: cy, at: performance.now() };
}
function confettiRain() {
  for (let i = 0; i < 90 && confetti.length < 140; i++)
    confetti.push({ x: Math.random() * W, y: -20 - Math.random() * 140,
      vx: (Math.random() - .5) * 80, vy: 90 + Math.random() * 140,
      rot: Math.random() * 7, t: 0, frame: i % 16 });
}
function floater(text, big = false) {
  floaters.push({ x: W / 2, y: H * .3, text, t: 0, big });
}
function toastMsg(r) { if (!r) return; if (!r.msgKey) { const text = r.msg || ''; if (text) toast(text); return text; }
  const v = { ...(r.msgVars || {}) };
  if (v.spIdx != null) v.name = speciesName(lang, v.spIdx, v.name);
  if (v.decorIdx != null) v.name = decorName(lang, v.decorIdx, v.name);
  if (r.msgKey === 'msg_dailyReward') v.gems = v.gems ? tn(lang, 'msg_dailyGems', v.gems, { n: fmtNum(lang, v.gems) }) : '';
  for (const k of ['n','coins','food','hits','cap']) if (typeof v[k] === 'number') v[k] = fmtNum(lang, v[k]);
  const key = microsoftBuild && r.msgKey === 'msg_noFood' ? 'msg_noFoodMs' : r.msgKey;
  const text = tn(lang, key, v.hits ?? v.n ?? 0, v); toast(text); return text; }
function disclosure(pl) { return pl.trialDays ? t(lang, 'disclosureTrial', { price: pl.priceLabel, n: pl.trialDays })
  : pl.autoRenews ? t(lang, 'disclosureRenew', { price: pl.priceLabel, period: t(lang, 'period_' + pl.period) })
  : t(lang, 'disclosureOnce', { price: pl.priceLabel }); }
function toast(m) {
  $('toast').textContent = m; $('toast').classList.add('show');
  setTimeout(() => $('toast').classList.remove('show'), 2600);
}
function playSfx(name, vol = .7) {
  if (!profile.settings.sfx) return;
  const a = new Audio(`assets-full/sfx/${name}.ogg`); a.volume = Math.min(1, vol);
  a.playbackRate = 0.94 + Math.random() * 0.12; // bien the cao do, chong lap don dieu
  a.play().catch(() => {});
}
let musicAlt = false;
function startAudio() {
  if (!profile.settings.music) return;
  const p = themePrefix();
  const music = $('music'), amb = $('ambience');
  const src = musicAlt ? `assets-full/music-b/${p}_loop_b.ogg` : `assets-full/music/${p}_loop.ogg`;
  if (!music.src.endsWith(src)) music.src = src;
  if (!amb.src.endsWith(`${p}_ambience.ogg`)) amb.src = `assets-full/ambience/${p}_ambience.ogg`;
  amb.volume = .3;
  music.volume = 0; // fade-in nhac, tranh bat tieng dot ngot
  music.play().catch(() => {}); amb.play().catch(() => {});
  clearInterval(startAudio._fade);
  startAudio._fade = setInterval(() => {
    music.volume = Math.min(.62, music.volume + .06);
    if (music.volume >= .62) clearInterval(startAudio._fade);
  }, 90);
}
$('music').addEventListener('ended', () => { musicAlt = !musicAlt; startAudio(); });

function save() {
  profile.progress = meta.mergeProgress(profile.progress, {
    level: state.level, habitatLevel: state.habitatLevel, bestScore: C.score(state),
    totalFed: state.totalFed, totalCollected: state.totalCollected, visits: state.visits });
  profile.wallet = { coins: state.coins, gems: state.gems };
  profile.lang = lang;
  meta.saveProfile(localStorage, profile, PROFILE_KEY);
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(profile.settings));
    localStorage.setItem('lemoo-plant-world-board', JSON.stringify(
      { theme: themeIdx + 1, score: C.score(state), at: Date.now() }));
  } catch {}
  syncSoon();
}
let syncTimer = null;
function syncSoon() { clearTimeout(syncTimer); syncTimer = setTimeout(syncNow, 1500); }
async function syncNow() {
  if (isTestTraffic()) { $('offline-note').textContent = t(lang, 'offline'); return; }
  try {
    const r = await fetch(G.backend + '/sync', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: profile.id, name: state.name, score: C.score(state), state }) });
    const j = await r.json().catch(() => null);
    $('offline-note').textContent = j?.ok ? t(lang, 'synced') : t(lang, 'offline');
  } catch { $('offline-note').textContent = t(lang, 'offline'); }
}
function mission(id) {
  const m = meta.progressMission(profile, id);
  if (m) {
    if (m.rewardKind === 'gems') state.gems += m.reward; else state.coins += m.reward;
    toast(t(lang, 'missionDone', { n: fmtNum(lang, m.reward) })); playSfx('coin');
  }
}
function careCombo() {
  const now = Date.now();
  combo = now - comboAt < 8000 ? combo + 1 : 1;
  comboAt = now;
  if (combo >= 2) {
    floater('🔥 Combo x' + fmtNum(lang, combo), combo >= 4);
    playSfx('combo_' + String(Math.min(12, combo)).padStart(2, '0'), .55);
    window.LemooPraise?.combo(combo);
  }
  return combo;
}

let lastFrame = performance.now(), lastDrawAt = 0;
let frameEma = 16, slowFrames = 0, lowFx = false;
function draw(now) {
  const rawMs = now - lastFrame;
  const dt = Math.min(.05, rawMs / 1000); lastFrame = now;
  if (rawMs > 0 && rawMs < 250) { // bo qua khung dau/tab an
    frameEma = frameEma * 0.95 + rawMs * 0.05;
    if (frameEma > 36 && !lowFx) {
      // 40 khung cham ben vung: ha DPR + tat CSS filter toan man +
      // giam ambient (g11lowfx2 low_end ratio 0.3506<0.4, ambient
      // hoa/buom/bui ~150 path/khung tren CPU throttle) — may manh
      // giu nguyen hinh.
      if (++slowFrames >= 18) { dprCap = 1; lowFx = true; spriteCache.clear(); slowFrames = 0; draw._bg = null;
        document.body.classList.add('gs-lowfx'); resize(); }
    } else slowFrames = 0;
  }
  const busy = particles.length || confetti.length || rings.length || shake > 0 || burstFx;
  if (!busy && now - lastDrawAt < (lowFx ? 40 : 33)) { requestAnimationFrame(draw); return; }
  lastDrawAt = now;
  if (W < 10) { resize(); requestAnimationFrame(draw); return; }
  window.__lemooStatsSampling = ((draw._n=(draw._n||0)+1) % 60 === 1);
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (shake > 0) { ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    shake *= .85; if (shake < .3) shake = 0; }
  if (burstFx && !REDUCED) { // impact zoom quanh diem cham
    const zk = (now - burstFx.at) / 800;
    if (zk < 1) { const zs = 1 + 0.034 * Math.sin(Math.PI * zk);
      ctx.translate(burstFx.x, burstFx.y); ctx.scale(zs, zs);
      ctx.translate(-burstFx.x, -burstFx.y); } }
  const p = themePrefix(), drift = REDUCED ? 0 : Math.sin(now / 6000) * 3;
  // Nền habitat composite tĩnh 1 lần (far/mid/fore + nắng ấm + vignette):
  // ánh sáng có hướng, bớt hạt nhiễu chồng lớp, 1 drawImage/khung (FPS).
  const bgImgs = ['far', 'mid', 'fore'].map(l => img(`assets-full/backgrounds/${p}_${l}.webp`));
  const bgKey = [Math.round(W), Math.round(H), p,
    ...bgImgs.map(im => ready(im) ? 1 : 0)].join('|');
  if (!draw._bg || draw._bgKey !== bgKey) {
    const dpr = Math.min(dprCap, devicePixelRatio || 1); // composite cung tran DPR cong11
    const c = document.createElement('canvas');
    c.width = Math.round((W + 28) * dpr); c.height = Math.round(H * dpr);
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 14, 0);
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#6fae94'); grad.addColorStop(0.55, '#478a66');
    grad.addColorStop(1, '#1d4a32');
    g.fillStyle = grad; g.fillRect(-14, 0, W + 28, H);
    g.filter = 'saturate(1.2) contrast(1.05)';
    bgImgs.forEach((im, li) => {
      if (!ready(im)) return;
      const scale = Math.max(W / im.naturalWidth, H / im.naturalHeight) * 1.06;
      const w = im.naturalWidth * scale, h = im.naturalHeight * scale;
      g.globalAlpha = li === 2 ? 0.35 : li === 1 ? 0.85 : 0.95;
      g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); g.globalAlpha = 1;
    });
    g.filter = 'none';
    // nắng ấm góc trên phải + quầng sáng giữa habitat + vignette đáy
    const sun = g.createRadialGradient(W * 0.82, H * 0.1, 10, W * 0.82, H * 0.1, W * 0.75);
    sun.addColorStop(0, 'rgba(255,236,170,0.55)'); sun.addColorStop(1, 'rgba(255,236,170,0)');
    g.fillStyle = sun; g.fillRect(0, 0, W, H);
    const spot = g.createRadialGradient(W / 2, H * 0.58, 30, W / 2, H * 0.58, W * 0.8);
    spot.addColorStop(0, 'rgba(255,244,200,0.18)'); spot.addColorStop(1, 'rgba(255,244,200,0)');
    g.fillStyle = spot; g.fillRect(0, 0, W, H);
    // Decor seed doi theo tung man/chuong (cong 37): RNG mulberry32
    // seeded(level.id) -> vi tri/kich thuoc/mau cay-co-hoa khac nhau
    // moi theme, on dinh trong cung mot man (khong nhay moi khung,
    // nam trong composite cache theo theme). Khong doi gameplay/unlock.
    const level = { id: themeIdx + 1 };
    const seeded = seed => () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let z = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    };
    const rng = seeded(level.id * 7919 + 104729);
    const decorPalette = [
      ['rgba(255,183,197,.9)', 'rgba(255,220,130,.9)', 'rgba(255,255,255,.85)'],
      ['rgba(244,114,182,.9)', 'rgba(251,207,232,.9)', 'rgba(254,215,170,.9)'],
      ['rgba(167,243,208,.9)', 'rgba(110,231,183,.9)', 'rgba(254,249,195,.9)'],
      ['rgba(196,181,253,.9)', 'rgba(253,224,171,.9)', 'rgba(255,255,255,.85)'],
    ][themeIdx % 4];
    g.fillStyle = G.dir === 'fish-world' ? 'rgba(8,80,90,0.0)' : 'rgba(18,70,48,0.20)';
    for (let i = 0; i < (G.dir === 'fish-world' ? 0 : 7); i++) {
      const tx = rng() * W, th = H * (0.13 + rng() * 0.14);
      g.beginPath(); g.ellipse(tx, H * 0.66 - th * 0.4, 20 + rng() * 26, th * 0.55, 0, 0, 7); g.fill();
      g.fillRect(tx - 3, H * 0.66 - th * 0.4, 6, th * 0.5);
    }
    for (let i = 0; i < 46; i++) {
      const gx = rng() * W, gh = 12 + rng() * 30, gy = H - 4;
      const lean = (rng() - 0.5) * 14;
      g.strokeStyle = rng() < 0.66 ? 'rgba(24,96,60,0.55)' : 'rgba(46,150,96,0.6)';
      g.lineWidth = 2.4; g.beginPath(); g.moveTo(gx, gy);
      g.quadraticCurveTo(gx + lean * 0.5, gy - gh * 0.6, gx + lean, gy - gh); g.stroke();
      if (rng() < 0.18) {
        g.fillStyle = decorPalette[Math.floor(rng() * decorPalette.length)];
        g.beginPath(); g.arc(gx + lean, gy - gh, 2.6 + rng() * 2, 0, 7); g.fill();
      }
    }
    window.__lemooDecorSeed = level.id;
    const vig = g.createLinearGradient(0, H * 0.72, 0, H);
    vig.addColorStop(0, 'rgba(6,30,20,0)'); vig.addColorStop(1, 'rgba(6,30,20,0.38)');
    g.fillStyle = vig; g.fillRect(0, 0, W, H);
    if (G.dir === 'plant-world') {
      // Nang/hang rao/luong dat tinh: ve 1 lan trong composite thay vi
      // fill gradient toan man moi khung (cong 11 FPS tuong doi).
      const sg = g.createRadialGradient(W * .84, H * .08, 8, W * .84, H * .08, W * .8);
      sg.addColorStop(0, 'rgba(254,240,138,0.5)'); sg.addColorStop(1, 'rgba(254,240,138,0)');
      g.fillStyle = sg; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(120,72,20,0.55)'; g.lineWidth = 5;
      for (let i = 0; i < 9; i++) { const fx = 8 + i * (W - 16) / 8;
        g.beginPath(); g.moveTo(fx, H * .8); g.lineTo(fx, H * .92); g.stroke(); }
      g.beginPath(); g.moveTo(0, H * .85); g.lineTo(W, H * .85); g.stroke();
      g.fillStyle = 'rgba(87,52,20,0.65)';
      g.beginPath(); g.ellipse(W / 2, H + 26, W * 0.75, 58, 0, 0, 7); g.fill();
    }
    draw._bg = c; draw._bgKey = bgKey;
  }
  ctx.drawImage(draw._bg, -14 + Math.round(drift * 0.5), 0, W + 28, H);

  // Ban sac habitat tung world (canvas dong, deterministic theo now)
  if (G.dir === 'fish-world') {
    ctx.save();
    for (let i = 0; i < 4; i++) { // tia sang xuyen nuoc
      const rx = W * (0.14 + i * 0.24) + Math.sin(now / 2600 + i) * 9;
      const lg = ctx.createLinearGradient(rx, 0, rx + 46, H);
      lg.addColorStop(0, 'rgba(190,242,255,0.20)'); lg.addColorStop(1, 'rgba(190,242,255,0)');
      ctx.fillStyle = lg; ctx.beginPath();
      ctx.moveTo(rx, 0); ctx.lineTo(rx + 34, 0); ctx.lineTo(rx + 92, H); ctx.lineTo(rx + 18, H);
      ctx.closePath(); ctx.fill();
    }
    for (let i = 0; i < 26; i++) { // bong bong noi len
      const bx = (i * 53.7) % W + Math.sin(now / 700 + i * 1.9) * 5;
      const by = H - ((now * 0.028 * (1 + (i % 3) * 0.35) + i * 61.3) % (H + 24)) + 12;
      const br = 2.2 + (i % 4) * 1.5;
      ctx.strokeStyle = 'rgba(224,242,254,0.75)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(bx - br * .35, by - br * .35, br * .28, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(254,243,199,0.5)'; // cat day be
    ctx.beginPath(); ctx.ellipse(W / 2, H + 18, W * 0.72, 44, 0, 0, 7); ctx.fill();
    ctx.restore();
  } else if (G.dir === 'plant-world') {
    // Nang/hang rao/luong dat da nam trong composite tinh (cong 11);
    // chi mam non sway con ve dong moi khung.
    ctx.save();
    ctx.strokeStyle = 'rgba(163,230,53,0.8)'; ctx.lineWidth = 2.6; // mam non
    for (let i = 0; i < 16; i++) { const gx = (i * 43.9) % W, gy = H - 8 - (i % 3) * 5;
      const sway = Math.sin(now / 800 + i) * 3;
      ctx.beginPath(); ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + sway, gy - 13, gx + sway * 1.6, gy - 22 - (i % 4) * 4); ctx.stroke(); }
    ctx.restore();
  } else {
    ctx.save();
    const lamp = ctx.createLinearGradient(W * .78, 0, W * .6, H * .72); // den suoi
    lamp.addColorStop(0, 'rgba(253,224,171,0.42)'); lamp.addColorStop(1, 'rgba(253,224,171,0)');
    ctx.fillStyle = lamp; ctx.beginPath();
    ctx.moveTo(W * .7, 0); ctx.lineTo(W * .88, 0); ctx.lineTo(W * .96, H * .74); ctx.lineTo(W * .44, H * .74);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#78350f'; ctx.fillRect(W * .72, 0, W * .14, 14);
    ctx.strokeStyle = 'rgba(92,54,20,0.85)'; ctx.lineWidth = 13; ctx.lineCap = 'round'; // canh cay
    ctx.beginPath(); ctx.moveTo(-8, H * .88);
    ctx.quadraticCurveTo(W * .4, H * .8, W * .72, H * .86); ctx.stroke();
    ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(W * .34, H * .73);
    ctx.quadraticCurveTo(W * .44, H * .6, W * .58, H * .56); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; // phan chieu kinh chuong
    ctx.beginPath(); ctx.moveTo(W * .06, 0); ctx.lineTo(W * .2, 0);
    ctx.lineTo(W * .08, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, W - 8, H - 8);
    ctx.restore();
  }


  // hạt bụi sáng lơ lửng (ambient, deterministic theo thời gian)
  if (!REDUCED) {
    ctx.fillStyle = 'rgba(255,248,210,0.5)';
    for (let i = 0; i < (lowFx ? 8 : 22); i++) {
      const mx = ((i * 67.3 + now * 0.008 * (1 + i % 3)) % (W + 20)) - 10;
      const my = (i * 41.7) % H + Math.sin(now / 900 + i * 1.3) * 6;
      ctx.globalAlpha = 0.16 + 0.2 * (0.5 + 0.5 * Math.sin(now / 700 + i * 2.1));
      ctx.beginPath(); ctx.arc(mx, my, 1.4 + (i % 3), 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Ban doi ambient song dong: dan ca / buom / dom dom (deterministic)
  if (!REDUCED) {
    ctx.save();
    if (G.dir === 'fish-world') {
      for (let i = 0; i < 7; i++) { // dan ca nho boi nguoc chieu hero
        const fx = W - ((now * 0.045 * (1 + (i % 3) * .3) + i * 83) % (W + 90)) + 45;
        const fy = H * (0.16 + (i % 4) * 0.09) + Math.sin(now / 500 + i * 2) * 6;
        const fs = 9 + (i % 3) * 4;
        ctx.fillStyle = i % 2 ? 'rgba(125,211,252,.75)' : 'rgba(251,191,36,.7)';
        ctx.beginPath(); ctx.ellipse(fx, fy, fs, fs * .45, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(fx + fs, fy); ctx.lineTo(fx + fs * 1.7, fy - fs * .5);
        ctx.lineTo(fx + fs * 1.7, fy + fs * .5); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(20,120,110,.55)'; // rong bien tien canh
      for (let i = 0; i < 12; i++) { const gx = (i * 37.7) % W, gh = 34 + (i % 4) * 16;
        const sw = Math.sin(now / 900 + i) * 7;
        ctx.beginPath(); ctx.ellipse(gx + sw * .4, H - gh / 2, 6, gh / 2, sw * .012, 0, 7); ctx.fill(); }
    } else if (G.dir === 'plant-world') {
      for (let i = 0; i < (lowFx ? 3 : 5); i++) { // buom bay quanh vuon
        const bx = W * (0.15 + i * 0.18) + Math.sin(now / 1300 + i * 2.4) * 26;
        const by = H * (0.2 + (i % 3) * 0.13) + Math.cos(now / 700 + i) * 12;
        const flap = Math.abs(Math.sin(now / 90 + i)) * .8 + .2;
        ctx.fillStyle = ['rgba(244,114,182,.85)','rgba(251,191,36,.85)','rgba(167,139,250,.85)'][i % 3];
        ctx.beginPath(); ctx.ellipse(bx - 7 * flap, by, 8 * flap, 5, -.6, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(bx + 7 * flap, by, 8 * flap, 5, .6, 0, 7); ctx.fill();
      }
      for (let i = 0; i < (lowFx ? 8 : 18); i++) { // hoa tien canh rung rinh
        const gx = (i * 29.3) % W, gy = H - 6 - (i % 3) * 7, sw = Math.sin(now / 800 + i) * 2.5;
        ctx.strokeStyle = 'rgba(34,120,60,.8)'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(gx, H); ctx.quadraticCurveTo(gx + sw, gy + 12, gx + sw, gy); ctx.stroke();
        ctx.fillStyle = ['#f472b6','#fbbf24','#fff','#a78bfa'][i % 4];
        if (lowFx) { ctx.beginPath(); ctx.arc(gx + sw, gy, 4.6, 0, 7); ctx.fill(); }
        else for (let pt = 0; pt < 5; pt++) { const a = pt / 5 * 6.283;
          ctx.beginPath(); ctx.arc(gx + sw + Math.cos(a) * 4, gy + Math.sin(a) * 4, 3.2, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(gx + sw, gy, 2.6, 0, 7); ctx.fill();
      }
    } else {
      for (let i = 0; i < 16; i++) { // dom dom trong chuong
        const fx = (i * 53.1 + Math.sin(now / 1100 + i * 2) * 18 + W) % W;
        const fy = H * (0.18 + (i % 5) * 0.14) + Math.cos(now / 800 + i) * 9;
        const gl = .35 + .65 * Math.abs(Math.sin(now / 600 + i * 1.7));
        ctx.fillStyle = `rgba(253,224,71,${gl})`;
        ctx.beginPath(); ctx.arc(fx, fy, 2.6, 0, 7); ctx.fill();
        ctx.fillStyle = `rgba(253,224,71,${gl * .22})`;
        ctx.beginPath(); ctx.arc(fx, fy, 8, 0, 7); ctx.fill();
      }
      ctx.fillStyle = 'rgba(30,90,50,.5)'; // la tien canh
      for (let i = 0; i < 10; i++) { const gx = (i * 43.7) % W, gh = 26 + (i % 3) * 14;
        const sw = Math.sin(now / 1000 + i) * 4;
        ctx.beginPath(); ctx.ellipse(gx + sw, H - gh / 2, 9, gh / 2, sw * .02, 0, 7); ctx.fill(); }
    }
    ctx.restore();
  }
  // decor đã mua trong habitat
  state.decor.forEach((di, i) => {
    const im = img(`assets-full/decor/decor${di + 1}_lv${state.habitatLevel >= 3 ? 2 : 1}.webp`);
    if (ready(im)) {
      const s = Math.min(92, W * .22);
      ctx.drawImage(scaledSprite(im, s), 12 + i * (s * .72), H - s - 8, s, s);
    }
  });
  // creatures: sprite thật, bob/swim, squash pop khi chăm sóc
  const n = Math.max(1, state.creatures.length);
  state.creatures.forEach((c, i) => {
    const im = img(`assets-full/species/${speciesFile(c.sp)}_${stageOf(c)}.webp`);
    const s = Math.min(380, W * .88, H * .72) / Math.max(1, n * .72) * (0.92 + c.growth / 420); // hero vua canvas, nhan/bar khong tran
    let cx = W * (i + .5) / n + (REDUCED ? 0 : Math.sin(now / 1400 + i * 1.7) * 5);
    let cy = H * .44 + (REDUCED ? 0 : Math.sin(now / 950 + i * 2.1) * 5);
    if (i === 0 && tapHop && !REDUCED) { // nhay toi diem cham roi ve cho
      const hk = (now - tapHop.at) / 950;
      if (hk >= 1) tapHop = null;
      else { const e = Math.sin(Math.PI * hk);
        cx += (Math.max(60, Math.min(W - 60, tapHop.x)) - cx) * e * .62;
        cy += (Math.max(70, Math.min(H - 90, tapHop.y)) - cy) * e * .62
              - Math.sin(Math.PI * hk) * 26; } }
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath(); ctx.ellipse(cx, cy + s * .42, s * .34, s * .09, 0, 0, 7); ctx.fill();
    if (ready(im)) {
      const pop = 1 + Math.sin(now / 800 + i) * .006;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(pop, 2 - pop > 1.04 ? .96 : 1 / pop);
      ctx.drawImage(scaledSprite(im, s), -s / 2, -s / 2, s, s); ctx.restore();
    }
    ctx.font = '900 14px system-ui'; ctx.textAlign = 'center';
    const label = `${C.moodOf(c).split(' ')[0]} ${speciesName(lang, c.sp, c.name)}${state.pro ? ' ⭐' : ''} · ${fmtNum(lang, Math.round(c.growth))}%`;
    const lw = ctx.measureText(label).width + 26, ly = cy + s * .52;
    ctx.fillStyle = 'rgba(6,24,18,.72)';
    ctx.beginPath(); ctx.roundRect(cx - lw / 2, ly - 15, lw, 26, 13); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillText(label, cx, ly + 3);
    // thanh no/vui/khỏe co nhan icon, bo tron, doc duoc o 360px
    [['hunger', '#f59e0b', '🍽'], ['happy', '#ec4899', '😊'], ['health', '#22c55e', '❤']].forEach(([k, col, ic], j) => {
      const bw = Math.min(150, s * 1.05), x = cx - bw / 2 + 12, y = cy + s * .62 + j * 14;
      ctx.font = '11px system-ui'; ctx.textAlign = 'right'; ctx.fillText(ic, x - 4, y + 9);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,.5)';
      ctx.beginPath(); ctx.roundRect(x, y, bw, 9, 5); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.roundRect(x, y, Math.max(9, bw * c[k] / 100), 9, 5); ctx.fill();
    });
  });
  // mascot atlas góc habitat (MASCOT_STRIP ngoài vùng creature)
  const MASCOT_STRIP = 54;
  const mascot = img('assets-full/sprites/mascot.webp');
  if (ready(mascot)) {
    const mood = now < mascotUntil ? mascotMood : 0;
    const frame = Math.floor(now / 280) % 4, cs = mascot.naturalWidth / 4;
    const ms = Math.min(64, MASCOT_STRIP + 10);
    ctx.drawImage(mascot, frame * cs, mood * cs, cs, cs,
      W - ms - 6, 4 + (REDUCED ? 0 : Math.sin(now / 550) * 3), ms, ms);
  }
  // burst + particle atlas
  if (burstFx) {
    const k = (now - burstFx.at) / 980;
    if (k >= 1) burstFx = null;
    else {

      // Streak toa + glow toan khung: burst doc ro, divergence that
      const glow = ctx.createRadialGradient(burstFx.x, burstFx.y, 10,
        burstFx.x, burstFx.y, Math.max(W, H) * .75);
      glow.addColorStop(0, `rgba(255,240,180,${.34 * (1 - k)})`);
      glow.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.translate(burstFx.x, burstFx.y);
      ctx.strokeStyle = `rgba(255,217,61,${.85 * (1 - k)})`; ctx.lineCap = 'round';
      for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + k * .7;
        const r0 = 26 + k * 150, r1 = r0 + 34 + k * 70;
        ctx.lineWidth = 4.5 * (1 - k) + 1;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke(); }
      ctx.restore();
      const ba = img('assets-full/sprites/burst.webp');
      if (ready(ba)) {
        const fr = Math.min(15, Math.floor(k * 16)), cs = ba.naturalWidth / 4;
        const s = 200 + k * 240;
        ctx.globalAlpha = 1 - k * .5;
        ctx.drawImage(ba, (fr % 4) * cs, Math.floor(fr / 4) * cs, cs, cs,
          burstFx.x - s / 2, burstFx.y - s / 2, s, s);
        ctx.globalAlpha = 1;
      }
    }
  }
  const patlas = img('assets-full/sprites/particle.webp');
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i]; pt.t += dt;
    if (pt.t > pt.life) { particles.splice(i, 1); continue; }
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt; pt.rot += dt * 4;
    ctx.globalAlpha = 1 - pt.t / pt.life;
    if (ready(patlas)) {
      const cs = patlas.naturalWidth / 4, fr = pt.frame % 16;
      ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot);
      ctx.drawImage(patlas, (fr % 4) * cs, Math.floor(fr / 4) * cs, cs, cs,
        -pt.size / 2, -pt.size / 2, pt.size, pt.size);
      ctx.restore();
    } else {
      ctx.fillStyle = '#ffd93d';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 4, 0, 7); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i]; r.t += dt;
    if (r.t > .45) { rings.splice(i, 1); continue; }
    const k = r.t / .45;
    ctx.globalAlpha = (1 - k) * .85; ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = 5 * (1 - k) + 1;
    ctx.beginPath(); ctx.arc(r.x, r.y, 24 + 90 * k, 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (let i = confetti.length - 1; i >= 0; i--) {
    const c = confetti[i]; c.t += dt;
    if (c.t > 3.2 || c.y > H + 30) { confetti.splice(i, 1); continue; }
    c.x += c.vx * dt; c.y += c.vy * dt; c.rot += dt * 5;
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    if (ready(patlas)) {
      const cs = patlas.naturalWidth / 4, fr = c.frame % 16;
      ctx.drawImage(patlas, (fr % 4) * cs, Math.floor(fr / 4) * cs, cs, cs, -13, -13, 26, 26);
    }
    ctx.restore();
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i]; f.t += dt;
    if (f.t > 1.4) { floaters.splice(i, 1); continue; }
    const pop = f.t < .18 ? easeOutBack(f.t / .18) : 1;
    ctx.globalAlpha = 1 - Math.max(0, f.t - .7) / .7;
    ctx.font = `900 ${(f.big ? 30 : 21) * pop}px system-ui`; ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,30,20,.85)';
    const fy = f.y - f.t * 52;
    ctx.strokeText(f.text, f.x, fy); ctx.fillStyle = '#ffd93d'; ctx.fillText(f.text, f.x, fy);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  window.__lemooSceneFrameEnd?.();
  requestAnimationFrame(draw);
}

function renderPanels() {
  C.tick(state);
  $('hud-wallet').textContent = `🪙 ${fmtNum(lang, state.coins)} · 💎 ${fmtNum(lang, state.gems)} · 🍽 ${fmtNum(lang, state.food)}`;
  $('hud-title').textContent = `${t(lang, 'level')} ${fmtNum(lang, state.level)} · ⭐${fmtNum(lang, state.completedOrders ?? state.totalCollected)}`;
  $('hud-score').textContent = `${t(lang, 'score')}: ${fmtNum(lang, C.score(state))}`;
  const c = state.creatures[0];
  $('hud-goal').textContent = c
    ? `🍽${fmtNum(lang, Math.round(c.hunger))} 😊${fmtNum(lang, Math.round(c.happy))} ❤${fmtNum(lang, Math.round(c.health))}`
    : '';
  $('level-input').value = themeIdx + 1;
  $('btn-lang').textContent = lang === 'vi' ? 'English' : 'Tiếng Việt';
  const c3 = $('btn-collection3d'); if (c3) c3.textContent = t(lang, 'collection3d');
  // daily
  $('daily-title').textContent = '📅 ' + t(lang, 'daily') + ' · ' + t(lang, 'missions') + ' · ' + fmtDate(lang);
  $('daily-streak').textContent = '🔥 ' + t(lang, 'streak', { n: fmtNum(lang, state.dailyStreak || profile.daily.streak || 0) });
  $('btn-claim').textContent = '🎁 ' + t(lang, 'claim');
  $('daily-list').innerHTML = meta.dailyMissions(profile)
    .map(m => `<li>${m.done ? '✅' : '⬜'} ${t(lang, 'mission_' + m.id)} — ${fmtNum(lang, m.progress)}/${fmtNum(lang, m.target)} <small>+${fmtNum(lang, m.reward)}</small></li>`).join('');
  // shop sandbox + species/decor. Microsoft flag IAP tat: van hien moi
  // goi MS_PRODUCTS + restore, bam bao chua mo ban/Plus da gom mien
  // phi (khong gia ban, khong track checkout); species/decor bang xu
  // trong game o duoi.
  if (microsoftBuild && !msIap) applyMicrosoftFreeAccess(state);
  $('shop-title').textContent = '🛒 ' + t(lang, 'shop');
  if (msIap) {
    // IAP that (add-on In Store + flag bat): shop MS, khong sandbox/rewarded.
    $('shop-note').textContent = '';
    $('planned-items').innerHTML = '';
    renderMicrosoftShop($('shop-items'), { lang, profile, state, storeEnv,
      save: () => { save(); }, grantCoins: n => { state.coins += n; } });
  } else if (microsoftBuild) {
    $('shop-note').textContent = t(lang, 'msFreeNote');
    $('planned-items').innerHTML = '';
    renderMicrosoftShop($('shop-items'), { lang, profile, state, storeEnv, unavailable: true,
      save: () => { save(); }, grantCoins: n => { state.coins += n; } });
  } else {
  $('shop-note').textContent = t(lang, 'paywallUnavailable');
  if (!window.__shopViewTracked) { window.__shopViewTracked = true; track('shop_view'); track('paywall_view'); }
  const rewarded = profile.rewarded || { watchedToday: 0, credits: 0 };
  const entBanner = (state.pro || state.adsRemoved)
    ? `<div class="ent-banner">${tn(lang, 'entBanner', (profile.sandboxReceipts || []).length, { what: [state.pro ? 'Pro' : '', state.adsRemoved ? t(lang, 'noAds') : ''].filter(Boolean).join(' + '), n: fmtNum(lang, (profile.sandboxReceipts || []).length) })}</div>` : '';
  $('shop-items').innerHTML = entBanner + '<div class="plan-grid">' + PLAN_CATALOG.map((pl, i) =>
    `<div class="plan-card${pl.id === 'yearly' ? ' best' : ''}">${pl.id === 'yearly' ? `<span class="badge">${t(lang, 'bestValue')}</span>` : ''}${pl.trialDays ? `<span class="badge" style="right:auto;left:10px">${t(lang, 'trialBadge', { n: fmtNum(lang, pl.trialDays) })}</span>` : ''}
     <b>${pl.name}</b><div class="price">${pl.priceLabel}</div>
     <small>${disclosure(pl)}</small>
     <button data-plan="${pl.id}">${t(lang, 'buySandbox')}</button></div>`).join('')
    + `<div class="plan-card"><b>${t(lang, 'rewardedTitle')}</b>
     <div class="reward-bar"><i style="width:${Math.min(100, (rewarded.watchedToday || 0) / REWARDED_DAILY_CAP * 100)}%"></i></div>
     <small>${t(lang, 'rewardedNote', { n: fmtNum(lang, rewarded.watchedToday || 0), cap: fmtNum(lang, REWARDED_DAILY_CAP) })}</small>
     <button data-rewarded="1">${t(lang, 'watchRewarded')}</button></div>`
    + `<div class="plan-card"><b>${t(lang, 'restoreTitle')}</b>
     <small>${t(lang, 'restoreNote')}</small>
     <button data-restore="1">${t(lang, 'restoreBtn')}</button></div></div>`;
  $('planned-items').innerHTML = `<p><small>${PLAN_CATALOG.map(pl => disclosure(pl)).join(' ')}</small></p>`;
  $('shop-items').querySelectorAll('[data-plan]').forEach(btn => btn.onclick = () => {
    const pl = PLAN_CATALOG.find(x => x.id === btn.dataset.plan);
    if (!btn.dataset.armed) { // xac nhan 2 buoc, doc disclosure truoc khi mua sandbox
      btn.dataset.armed = '1'; btn.classList.add('armed');
      btn.textContent = t(lang, 'confirmSandbox', { price: pl.priceLabel });
      setTimeout(() => { delete btn.dataset.armed; btn.classList.remove('armed');
        btn.textContent = t(lang, 'buySandbox'); }, 4000);
      return;
    }
    if (!btn.dataset.armed) { // xac nhan 2 buoc, doc disclosure truoc khi mua sandbox
      btn.dataset.armed = '1'; btn.classList.add('armed');
      btn.textContent = t(lang, 'confirmSandbox', { price: pl.priceLabel });
      setTimeout(() => { delete btn.dataset.armed; btn.classList.remove('armed');
        btn.textContent = t(lang, 'buySandbox'); }, 4000);
      return;
    }
    if (!btn.dataset.armed) { // xac nhan 2 buoc, doc disclosure truoc khi mua sandbox
      btn.dataset.armed = '1'; btn.classList.add('armed');
      btn.textContent = t(lang, 'confirmSandbox', { price: pl.priceLabel });
      setTimeout(() => { delete btn.dataset.armed; btn.classList.remove('armed');
        btn.textContent = t(lang, 'buySandbox'); }, 4000);
      return;
    }
    profile.sandboxReceipts = [...(profile.sandboxReceipts || []),
      sandboxPurchase(pl.id, pl.productId, pl.trialDays)];
    if (pl.id !== 'remove-ads') state.pro = true;
    state.adsRemoved = true;
    track('package_click'); track('checkout_start'); track('purchase_sandbox');
    toast(t(lang, 'sandboxDone', { name: pl.name })); playSfx('pro');
    confettiRain(); save(); renderPanels();
    showShopFeedback(t(lang, 'sandboxDone', { name: pl.name }), lang);
  });
  const rw = $('shop-items').querySelector('[data-rewarded]');
  if (rw) rw.onclick = () => {
    const today = meta.localDayKey();
    profile.rewarded = profile.rewarded || { watchedToday: 0, credits: 0 };
    if (!canWatchRewarded(profile.rewarded, today)) { toast(t(lang, 'adCap')); showShopFeedback(t(lang, 'adCap'), lang); return; }
    profile.rewarded = recordRewardedWatch(profile.rewarded, today);
    state.coins += 100; state.food += 5; track('rewarded_test_click');
    toast(t(lang, 'adTest', { id: ADMOB_CONFIG.rewardedUnitId.split('/')[1] }));
    playSfx('coin'); save(); renderPanels();
    showShopFeedback(t(lang, 'adTest', { id: ADMOB_CONFIG.rewardedUnitId.split('/')[1] }), lang);
  };
  const rs = $('shop-items').querySelector('[data-restore]');
  if (rs) rs.onclick = async () => {
    showShopFeedback(lang === 'en' ? 'Checking your purchases…' : 'Đang kiểm tra giao dịch…', lang);
    const ent = await restorePurchases(profile.id).catch(() => null);
    const text = !ent
      ? (lang === 'en' ? 'Restore failed, please retry.' : 'Khôi phục chưa thành công, thử lại sau.')
      : t(lang, ent.plus || ent.removeAds ? 'restored' : 'noEntitlement');
    toast(text); showShopFeedback(text, lang);
  };
  }
  $('species-shop').innerHTML = C.SPECIES.map((sp, i) =>
    `<div class="ocard"><img class="face" loading="lazy" decoding="async" src="assets-full/species/${speciesFile(i)}_2.webp" alt="">
     <span style="flex:1"><b>${speciesName(lang, i, sp.name)}</b><br><small>${sp.price ? tn(lang, 'coins', sp.price, { n: fmtNum(lang, sp.price) }) : t(lang, 'starterSpecies')}</small></span>
     <button data-buy="${i}">${t(lang, 'adopt')}</button></div>`).join('')
    + C.DECOR.map((dname, i) =>
    `<div class="ocard"><img class="face" loading="lazy" decoding="async" src="assets-full/decor/decor${i + 1}_lv1.webp" alt="">
     <span style="flex:1"><b>${decorName(lang, i, dname)}</b><br><small>${state.decor.includes(i) ? t(lang, 'owned') : tn(lang, 'coins', 100 + i * 100, { n: fmtNum(lang, 100 + i * 100) })}</small></span>
     <button data-decor="${i}">${t(lang, 'decorate')}</button></div>`).join('');
  $('species-shop').querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
    const r = C.buySpecies(state, +b.dataset.buy); const text = toastMsg(r);
    if (r.ok) { playSfx('buy'); burst(W / 2, H * .55, 34); mascotMood = 3; mascotUntil = performance.now() + 2200; }
    save(); renderPanels();
    showShopFeedback(`${text} · ${tn(lang, 'coins', state.coins, { n: fmtNum(lang, state.coins) })}`, lang);
  });
  $('species-shop').querySelectorAll('[data-decor]').forEach(b => b.onclick = () => {
    const r = C.buyDecor(state, +b.dataset.decor); const text = toastMsg(r);
    if (r.ok) { playSfx('unlock'); burst(W / 2, H * .6, 28); }
    save(); renderPanels();
    showShopFeedback(`${text} · ${tn(lang, 'coins', state.coins, { n: fmtNum(lang, state.coins) })}`, lang);
  });
  // album: panorama + cinematic theme hiện tại + 50 tranh theme
  $('album-title').textContent = '🖼 ' + t(lang, 'album');
  $('album-hint').textContent = t(lang, 'albumHint');
  const p = themePrefix();
  const unlocked = Math.min(50, state.habitatLevel * 5 + state.totalCollected);
  // Perf r2 25/12: album 97 img chi dung lai khi theme/unlocked doi.
  const albumKey = p + '|' + unlocked;
  if (renderPanels._albumKey !== albumKey) {
  renderPanels._albumKey = albumKey;
  let albumHtml = `<img loading="lazy" style="width:100%;aspect-ratio:16/9" alt="panorama" src="assets-full/panorama/${p}_panorama.webp">`
    + `<video controls preload="none" style="width:100%;aspect-ratio:9/16;max-height:420px" poster="assets-full/keyart/${p}_cover.webp" src="assets-full/cinematic/${p}.mp4"></video>`;
  for (let i = 0; i < 50; i++) {
    const chN = Math.floor(i / 5) + 1, v = (i % 5) + 1;
    const src = `assets-full/album/ch${String(chN).padStart(2, '0')}_${G.themes[chN - 1]}_album_${v}.webp`;
    albumHtml += `<img loading="lazy" class="${i < unlocked ? '' : 'locked'}" alt="album ${i + 1}" src="${src}">`;
  }
  albumHtml += `<img loading="lazy" style="width:100%;aspect-ratio:16/9" alt="group" src="${GROUP_PHOTO}">` + POSTCARDS.map(src => `<img loading="lazy" style="width:100%;aspect-ratio:16/9" alt="postcard" src="${src}">`).join('')
    + STORIES.map(src => `<img loading="lazy" style="width:31%;aspect-ratio:2/3" alt="story" src="${src}">`).join('')
    + PORTRAITS.map(src => `<img loading="lazy" alt="portrait" src="${src}">`).join('');
  $('album-row').innerHTML = albumHtml;
  }
  // leaderboard + visit
  $('board').innerHTML = C.leaderboard(state).map((r, i) =>
    `<div class="ocard"><span style="flex:1">#${fmtNum(lang, i + 1)} ${escHtml(r.me ? state.name + ' ' + t(lang, 'you') : r.name)}</span><b>${fmtNum(lang, r.score)}</b>
     ${r.me ? '' : `<button data-visit="${escHtml(r.name)}">${t(lang, 'visit')}</button>`}</div>`).join('');
  $('board').querySelectorAll('[data-visit]').forEach(b => b.onclick = async () => {
    state.visits++; state.coins += 10; mission('visit');
    toast(t(lang, 'visitDone', { name: b.dataset.visit })); playSfx('visit');
    try { if (!isTestTraffic()) await fetch(G.backend + '/visit', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target: b.dataset.visit }) }); } catch {}
    save(); renderPanels();
  });
  // profile/settings
  $('profile-kind').textContent = profile.kind === 'email' ? '📧 ' + profile.email
    : '👤 ' + t(lang, 'guest') + ' · ' + profile.displayName;
  $('lbl-music').textContent = t(lang, 'music');
  $('lbl-sfx').textContent = t(lang, 'sfx');
  $('chk-music').checked = profile.settings.music;
  $('chk-sfx').checked = profile.settings.sfx;
  $('chk-vibrate').checked = profile.settings.vibrate;
  document.documentElement.lang = lang;
  document.querySelectorAll('#action-row [data-act]').forEach(b => {
    b.textContent = t(lang, 'act_' + b.dataset.act); });
  $('collect').textContent = t(lang, 'collectBtn');
  $('play-action').textContent = t(lang, 'rainBtn');
  $('buyfood').textContent = t(lang, 'buyFoodBtn');
  $('upgrade').textContent = t(lang, 'upgradeBtn');
  $('btn-replay').textContent = t(lang, 'refreshBtn');
  $('btn-hint').textContent = t(lang, 'hintBtn');
  $('tap-hint').textContent = t(lang, 'tapHint');
  $('adopt-heading').textContent = t(lang, 'adoptHeading');
  $('btn-adventure').textContent = t(lang, 'careBtn');
  $('btn-daily').textContent = '📅 ' + t(lang, 'daily');
  $('profile-title').textContent = t(lang, 'profileTitle');
  $('board-title').textContent = t(lang, 'boardTitle');
  $('btn-email').textContent = t(lang, 'linkEmail');
  $('lbl-vibrate').textContent = t(lang, 'vibrate');
  $('btn-export').textContent = t(lang, 'exportSave');
  $('btn-widget').textContent = t(lang, 'widgetStatus');
  $('bug-title').textContent = t(lang, 'bugTitle');
  $('bug-input').placeholder = t(lang, 'bugPlaceholder');
  $('bug-input').setAttribute('aria-label', t(lang, 'bugPlaceholder'));
  $('btn-bug').textContent = t(lang, 'send');
  $('btn-next').textContent = t(lang, 'continueBtn');
  $('arena-title').textContent = t(lang, 'arenaTitle', { n: fmtNum(lang, 20) });
  $('arena-hits-label').textContent = t(lang, 'arenaHits');
  $('arena-left-label').textContent = t(lang, 'arenaLeft');
  $('arena-seconds').textContent = t(lang, 'arenaSeconds');
  canvas.setAttribute('aria-label', t(lang, 'canvasAria'));
  document.querySelectorAll('#onboarding-row img').forEach((img, i) => {
    img.alt = t(lang, 'onboardingAlt', { n: fmtNum(lang, i + 1) }); });
}

function doAction(kind) {
  startAudio();
  const r = C.act(state, kind);
  toastMsg(r);
  if (r.ok) {
    playSfx(kind === 'feed' ? 'feed' : kind === 'mist' ? 'mist' : kind === 'bask' ? 'bask' : 'clean');
    const cb = careCombo();
    burst(W / 2, H * .58, 26 + cb * 5);
    if (cb >= 3) { const bonus = cb * 5; state.coins += bonus;
      floater(t(lang, 'comboBonus', { n: fmtNum(lang, bonus) })); }
    mascotMood = 1; mascotUntil = performance.now() + 1600;
    if (profile.settings.vibrate) navigator.vibrate?.(25);
    if (kind === 'feed') mission('feed');
    track('booster_use');
  } else { playSfx('error'); shake = 5; }
  save(); renderPanels();
}
document.querySelectorAll('#action-row [data-act]').forEach(b =>
  b.onclick = () => doAction(b.dataset.act));
$('collect').onclick = () => {
  const r = C.collect(state); toastMsg(r);
  if (r.ok) {
    playSfx('collect'); playSfx('coin', .5); confettiRain();
    burst(W / 2, H * .45, 44); floater('+' + fmtNum(lang, r.coins) + '🪙', true);
    mascotMood = 3; mascotUntil = performance.now() + 2400;
    mission('collect'); trackWin(profile); window.LemooPraise?.win();
  } else playSfx('error');
  save(); renderPanels();
};
$('buyfood').onclick = () => { toastMsg(C.buyFood(state)); playSfx('buy'); save(); renderPanels(); };
$('upgrade').onclick = () => {
  const r = C.upgradeHabitat(state); toastMsg(r);
  if (r.ok) {
    themeIdx = Math.min(9, state.habitatLevel - 1);
    playSfx('unlock'); confettiRain(); track('level_start');
    window.LemooPraise?.record();
  }
  save(); renderPanels();
};
$('btn-claim').onclick = () => {
  const r = C.dailyReward(state);
  const m = meta.claimDaily(profile);
  toastMsg(r); if (r.ok || m.ok) { track('daily_claim'); playSfx('daily'); confettiRain(); }
  save(); renderPanels();
};
$('btn-adventure').onclick = () => { startAudio(); track('level_start'); playSfx('level_start'); };
$('btn-daily').onclick = () => { document.getElementById('daily-title')?.scrollIntoView({ behavior: 'smooth' }); };
$('btn-level-go').onclick = () => {
  const n = Math.max(1, Number($('level-input').value) || 1);
  themeIdx = (n - 1) % 10;
  track('level_start'); startAudio(); save(); renderPanels();
};
$('btn-replay').onclick = () => { C.tick(state); toast(t(lang, 'refreshed')); save(); renderPanels(); };
$('btn-hint').onclick = () => { const c = state.creatures[0];
  const need = c ? C.careNeed(c) : null;
  toast(need ? `${t(lang, C.moodKey(c))} · ${t(lang, need.value >= 90 ? 'allGood' : 'weakest', { stat: t(lang, 'stat_' + need.stat), value: fmtNum(lang, need.value), pct: fmtNum(lang, C.collectProgress(state)) })}`
             : t(lang, 'hint'));
  floater('💡', true); playSfx('button'); };
$('btn-lang').onclick = () => { lang = lang === 'vi' ? 'en' : 'vi'; save(); renderPanels(); };
$('btn-next').onclick = () => { $('overlay').hidden = true; };
$('btn-email').onclick = () => {
  const r = meta.linkEmail(profile, $('email-input').value.trim());
  $('profile-msg').textContent = r.ok ? t(lang, 'linked') : t(lang, 'invalidEmail');
  save(); renderPanels();
};
$('btn-bug').onclick = () => {
  const text = $('bug-input').value.trim(); if (!text) return;
  track('bug_report');
  meta.queueBugReport(profile, text, { level: state.level, theme: themeIdx + 1, online: navigator.onLine,
    errorLog: getCrashLog().map((e) => `${e.kind}: ${e.message}`) });
  $('bug-input').value = ''; $('bug-msg').textContent = t(lang, 'bugQueued');
  save();
};
$('btn-export').onclick = () => {
  const blob = new Blob([JSON.stringify({ profile, state }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'plant-world-backup.json'; a.click();
  URL.revokeObjectURL(a.href);
};
$('btn-widget').onclick = () => { location.href = 'widget.html'; };
$('chk-music').onchange = e => {
  profile.settings.music = e.target.checked;
  if (!e.target.checked) { $('music').pause(); $('ambience').pause(); } else startAudio();
  save();
};
$('chk-sfx').onchange = e => { profile.settings.sfx = e.target.checked; save(); };
$('chk-vibrate').onchange = e => { profile.settings.vibrate = e.target.checked; save(); };
canvas.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  const r = canvas.getBoundingClientRect();
  canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true }));
});
canvas.addEventListener('pointerdown', e => {
  startAudio();
  const r = canvas.getBoundingClientRect();
  burst(e.clientX - r.left, e.clientY - r.top, 44);
  tapHop = { x: e.clientX - r.left, y: e.clientY - r.top, at: performance.now() };
  careCombo(); floater('💚');
  const c = state.creatures[0];
  if (c) { c.happy = C.clamp(c.happy + 2); }
  playSfx('button', .45);
  if (profile.settings.vibrate) navigator.vibrate?.(15);
  save(); renderPanels();
});
// Action mini-game 20s
let playing = false;
// Pause modal (shell .gs-modal) mo thi dung gio arena + dung spawn:
// persona 25/12 do duoc gio chay 18->12 trong 3s pause, user mat luot choi.
const arenaPaused = () => !!document.querySelector('.gs-modal:not([hidden])');
$('play-action').onclick = (ev) => {
  if (playing) return; playing = true;
  // A11y r1 29/12: mo bang ban phim (click detail=0) thi focus vao target,
  // target het han khi dang focus phai chuyen focus sang target ke (truoc
  // day focus roi ve body, nguoi dung ban phim khong choi duoc), Escape
  // thoat arena va tra focus ve nut mo, diem doc qua aria-live o index.
  const keyboardStart = !ev || ev.detail === 0;
  let hits = 0, left = 20;
  const arena = $('arena'); arena.classList.add('on');
  $('arena-score').textContent = '0';
  const endArena = () => {
    if (!playing) return;
    clearInterval(iv); playing = false; arena.classList.remove('on');
    arena.querySelectorAll('.target').forEach(x => x.remove());
    document.removeEventListener('keydown', onKey);
    toastMsg(C.actionReward(state, hits));
    if (hits >= 15) { confettiRain(); window.LemooPraise?.great(); }
    save(); renderPanels();
    if (keyboardStart) $('play-action').focus({ preventScroll: true });
  };
  const onKey = (e) => { if (e.key === 'Escape') endArena(); };
  document.addEventListener('keydown', onKey);
  const spawn = () => {
    if (!playing) return;
    if (arenaPaused()) { setTimeout(spawn, 650); return; }
    const target = document.createElement('button');
    target.className = 'target'; target.setAttribute('aria-label', t(lang, 'rainAria'));
    target.innerHTML = `<img alt="" src="assets-full/species/${speciesFile(state.creatures[0]?.sp || 0)}_2.webp">`;
    target.dataset.emoji = '🌿';
    target.style.left = (5 + Math.random() * 85) + '%';
    target.style.top = (10 + Math.random() * 75) + '%';
    target.onclick = () => { hits++; $('arena-score').textContent = fmtNum(lang, hits);
      playSfx('action_hit', .6);
      const wasFocused = document.activeElement === target;
      target.remove(); spawn();
      if (wasFocused) arena.querySelector('.target')?.focus({ preventScroll: true }); };
    arena.appendChild(target);
    if (keyboardStart && (document.activeElement === document.body
        || document.activeElement === $('play-action'))) {
      target.focus({ preventScroll: true });
    }
    setTimeout(() => {
      const wasFocused = document.activeElement === target;
      target.remove();
      if (wasFocused && playing) arena.querySelector('.target')?.focus({ preventScroll: true });
    }, 1400);
    setTimeout(spawn, 650);
  };
  spawn();
  const iv = setInterval(() => {
    if (arenaPaused()) return;
    left--; $('arena-time').textContent = fmtNum(lang, left);
    if (left <= 0) endArena();
  }, 1000);
};
fetch('backend-config.json').then(r => r.ok ? r.json() : null)
  .then(remote => { config = meta.applyRemoteConfig(config, remote); renderPanels(); })
  .catch(() => {});
window.addEventListener('online', renderPanels);
window.addEventListener('offline', renderPanels);
// Perf r2 28/12: tab an khong tick/render 60s; tick theo thoi gian troi
// nen visible bu du 1 lan. Bo C.tick trung (renderPanels da tick).
setInterval(() => { if (!document.hidden) renderPanels(); }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) renderPanels(); });
resize(); save(); renderPanels(); requestAnimationFrame(draw);
// Widget deep-link: ?act=feed|collect|daily thuc thi that roi xoa tham so
try {
  const actParam = new URLSearchParams(location.search).get('act');
  if (actParam) {
    history.replaceState(null, '', location.pathname);
    setTimeout(() => {
      if (actParam === 'feed') doAction('feed');
      else if (actParam === 'collect') $('collect').click();
      else if (actParam === 'daily') $('btn-daily').click();
    }, 600);
  }
} catch {}
try { document.body.dataset.lemooReady = '1'; } catch (e) {}

// Collection 3D (journey pack GLB+PBR): nut that trong panel album.
try {
  // Panel album khong co loi vao tu bottom nav (gs-full an panel):
  // dat nut trong panel Cua hang de nguoi choi bam duoc that (G35 22/12).
  const albumRow = document.getElementById('shop-items') || document.getElementById('album-row');
  if (albumRow && !document.getElementById('btn-collection3d')) {
    const b = document.createElement('button');
    b.id = 'btn-collection3d'; b.type = 'button';
    b.textContent = t(lang, 'collection3d');
    b.style.cssText = 'min-height:52px;border-radius:16px;padding:10px 18px;font-weight:800;margin:8px 0';
    b.onclick = () => openCollection(document.documentElement.lang === 'en' ? 'en' : 'vi');
    albumRow.parentElement.insertBefore(b, albumRow);
  }
} catch { /* album chua san sang */ }
