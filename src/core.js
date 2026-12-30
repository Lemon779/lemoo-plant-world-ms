
// Pure game logic — testable, no DOM.
export const SPECIES = [{"name": "Sen đá", "color": "#4ade80", "price": 0}, {"name": "Xương rồng", "color": "#16a34a", "price": 150}, {"name": "Lan hồ điệp", "color": "#ec4899", "price": 300}, {"name": "Cây bonsai", "color": "#65a30d", "price": 600}, {"name": "Cây phát tài", "color": "#eab308", "price": 1200}];
export const DECOR = ["Chậu gốm", "Đèn vườn", "Hàng rào", "Hồ nhỏ", "Giàn leo"];
export function newState(now=Date.now()){
  return {v:1, coins:200, gems:5, xp:0, level:1, food:10, habitatLevel:1,
    creatures:[{id:1, sp:0, name:SPECIES[0].name, hunger:80, happy:80, health:90, growth:10, born:now}],
    decor:[], pro:false, adsRemoved:false, lastTick:now, lastDaily:0, dailyStreak:0, bestStreak:0, actionBest:0,
    totalFed:0, totalCollected:0, visits:0, name:"Người chơi LEMOO"};
}

// Anti-cheat/save safety: local save is untrusted input. Clamp every
// numeric field, drop invalid creatures/decor, and never let a forged
// save grant Pro/Remove Ads (entitlement comes from server receipt, or
// Microsoft free-access re-applied by caller after sanitize).
const num=(x,lo,hi,d)=>{const n=Number(x);return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):d;};
export function sanitizeState(raw, now=Date.now(), msEnt=null){
  const base=newState(now);
  if(!raw||typeof raw!=="object"||Array.isArray(raw)) return base;
  const habitatLevel=Math.floor(num(raw.habitatLevel,1,99,1));
  const creatures=(Array.isArray(raw.creatures)?raw.creatures:[])
    .filter(c=>c&&typeof c==="object"&&SPECIES[Math.floor(Number(c.sp))])
    .slice(0,habitatLevel*3)
    .map((c,i)=>{const sp=Math.floor(Number(c.sp));return{
      id:num(c.id,0,Number.MAX_SAFE_INTEGER,i+1),sp,
      name:typeof c.name==="string"&&c.name.trim()?c.name.slice(0,40):SPECIES[sp].name,
      hunger:clamp(num(c.hunger,0,100,80)),happy:clamp(num(c.happy,0,100,80)),
      health:clamp(num(c.health,0,100,90)),growth:clamp(num(c.growth,0,100,10)),
      born:num(c.born,0,now,now)};});
  return {v:1,
    coins:Math.floor(num(raw.coins,0,999999,base.coins)),
    gems:Math.floor(num(raw.gems,0,99999,base.gems)),
    xp:Math.floor(num(raw.xp,0,999999,0)),
    level:Math.floor(num(raw.level,1,999,1)),
    food:Math.floor(num(raw.food,0,99999,base.food)),
    habitatLevel,
    creatures:creatures.length?creatures:base.creatures,
    decor:[...new Set((Array.isArray(raw.decor)?raw.decor:[])
      .map(x=>Math.floor(Number(x))).filter(x=>x>=0&&x<DECOR.length))],
    // Quyen chi giu qua reload khi co proof (msEntitlement tu
    // listPurchases/purchase hoac bien lai sandbox, caller gop);
    // save tu bat pro khong proof van bi cat (28/12).
    pro:raw.pro===true&&msEnt?.pro===true,
    adsRemoved:raw.adsRemoved===true&&msEnt?.removeAds===true,
    lastTick:num(raw.lastTick,0,now,now),
    lastDaily:num(raw.lastDaily,0,now,0),
    dailyStreak:Math.floor(num(raw.dailyStreak,0,9999,0)),
    bestStreak:Math.floor(num(raw.bestStreak,0,9999,0)),
    actionBest:Math.floor(num(raw.actionBest,0,99999,0)),
    totalFed:Math.floor(num(raw.totalFed,0,9999999,0)),
    totalCollected:Math.floor(num(raw.totalCollected,0,9999999,0)),
    visits:Math.floor(num(raw.visits,0,9999999,0)),
    name:typeof raw.name==="string"&&raw.name.trim()?raw.name.slice(0,40):base.name};
}
export function clamp(x){return Number.isFinite(x)?Math.max(0,Math.min(100,x)):0;}
// Security r4 (25/12): sanitizeState siet save luc nap, nhung state trong
// phien bi sua tay/NaN van mua mien phi (coins NaN<gia=false), cho an vo han
// (food NaN), habitat NaN lam vi NaN. Mutator tu lam sach truong so truoc
// khi dung; bien khop sanitizeState nen khong doi hanh vi hop le.
function _fix(s){
  if(!s||typeof s!=="object") return s;
  s.coins=Math.floor(num(s.coins,0,999999,0));
  s.gems=Math.floor(num(s.gems,0,99999,0));
  s.food=Math.floor(num(s.food,0,99999,0));
  s.xp=Math.floor(num(s.xp,0,999999,0));
  s.level=Math.floor(num(s.level,1,999,1));
  s.habitatLevel=Math.floor(num(s.habitatLevel,1,99,1));
  if(!Array.isArray(s.creatures)) s.creatures=[];
  if(!Array.isArray(s.decor)) s.decor=[];
  for(const c of s.creatures){ if(!c||typeof c!=="object") continue;
    c.hunger=clamp(c.hunger); c.happy=clamp(c.happy);
    c.health=clamp(c.health); c.growth=clamp(c.growth); }
  return s;
}
export function tick(s, now=Date.now()){ _fix(s);
  if(!Number.isFinite(now)) now=Date.now();
  if(!Number.isFinite(s.lastTick)||s.lastTick>now) s.lastTick=now;
  const hours=Math.max(0,(now-s.lastTick)/3600000);
  if(hours>0){
    for(const c of s.creatures){
      c.hunger=clamp(c.hunger-hours*4); c.happy=clamp(c.happy-hours*2.5);
      const care=(c.hunger+c.happy)/2;
      c.health=clamp(c.health+(care>50?hours*1.5:-hours*3));
      if(care>40) c.growth=Math.min(100,c.growth+hours*2);
    }
    s.lastTick=now;
  }
  return s;
}
export function score(s){ _fix(s);
  const avg=s.creatures.reduce((a,c)=>a+c.hunger+c.happy+c.health+c.growth,0)/Math.max(1,s.creatures.length);
  return Math.round(s.level*1000+avg*10+s.creatures.length*250+s.decor.length*100+s.totalCollected*5);
}
export function gainXp(s,n){ const add=Number.isFinite(Number(n))?Math.max(0,Math.min(100000,Number(n))):0;
  s.xp=(Number.isFinite(s.xp)?s.xp:0)+add; s.level=Math.max(1,Math.min(999,Math.floor(s.level)||1));
  while(s.level<999&&s.xp>=s.level*100){s.xp-=s.level*100;s.level++;s.gems+=2;s.coins+=100;} return s; }
export function act(s, kind){ _fix(s);
  const c=s.creatures[0]; if(!c) return {ok:false,msgKey:"msg_noCreature",msg:"Chưa có "+ "sinh vật"};
  if(kind==="feed"){ if(s.food<=0) return {ok:false,msgKey:"msg_noFood",msg:"Hết thức ăn — mua thêm hoặc xem quảng cáo thưởng"};
    s.food--; c.hunger=clamp(c.hunger+35); c.happy=clamp(c.happy+8); s.totalFed++; gainXp(s,10);
    return {ok:true,msgKey:"msg_fed",msg:"Đã cho ăn, no +35"}; }
  if(kind==="mist"){ c.health=clamp(c.health+15); c.happy=clamp(c.happy+10); gainXp(s,8); return {ok:true,msgKey:"msg_mist",msg:"Môi trường tươi mát, sức khỏe +15"}; }
  if(kind==="bask"){ c.happy=clamp(c.happy+18); c.growth=Math.min(100,c.growth+4); gainXp(s,8); return {ok:true,msgKey:"msg_bask",msg:"Ấm áp dễ chịu, vui +18"}; }
  if(kind==="clean"){ c.health=clamp(c.health+20); gainXp(s,8); return {ok:true,msgKey:"msg_clean",msg:"Sạch sẽ, sức khỏe +20"}; }
  return {ok:false,msgKey:"msg_unknownAct",msg:"Hành động không rõ"};
}
export function collect(s){ _fix(s);
  const ready=s.creatures.filter(c=>c.growth>=30&&c.health>=50);
  if(!ready.length) return {ok:false,msgKey:"msg_collectNotReady",msg:"Chưa sẵn sàng thu thập (cần trưởng thành ≥30, khỏe ≥50)"};
  const coins=ready.reduce((a,c)=>a+Math.round(20+c.growth/2),0)*(s.pro?2:1);
  for(const c of ready) c.growth=Math.max(10,c.growth-25);
  s.coins+=coins; s.totalCollected+=ready.length; gainXp(s,15);
  return {ok:true,coins,msgKey:"msg_collected",msgVars:{n:coins},msg:"Thu thập +"+coins+" xu"};
}
export function buySpecies(s, idx){ _fix(s);
  const sp=Number.isInteger(idx)?SPECIES[idx]:undefined; if(!sp) return {ok:false,msgKey:"msg_noSpecies",msg:"Không có loài này"};
  if(s.coins<sp.price) return {ok:false,msgKey:"msg_noCoins",msg:"Thiếu xu"};
  if(s.creatures.length>=s.habitatLevel*3) return {ok:false,msgKey:"msg_noRoom",msg:"Hết chỗ — nâng cấp nơi ở"};
  s.coins-=sp.price;
  s.creatures.push({id:Date.now(),sp:idx,name:sp.name,hunger:80,happy:80,health:90,growth:5,born:Date.now()});
  gainXp(s,20); return {ok:true,msgKey:"msg_adopted",msgVars:{name:sp.name,spIdx:idx},msg:"Đón "+sp.name+" về nhà!"};
}
export function buyDecor(s, idx){ _fix(s);
  if(!Number.isInteger(idx)||idx<0||idx>=DECOR.length)
    return {ok:false,msgKey:"msg_noSpecies",msg:"Không có đồ trang trí này"};
  const price=100+idx*100; if(s.coins<price) return {ok:false,msgKey:"msg_noCoins",msg:"Thiếu xu"};
  if(s.decor.includes(idx)) return {ok:false,msgKey:"msg_owned",msg:"Đã có rồi"};
  s.coins-=price; s.decor.push(idx); for(const c of s.creatures)c.happy=clamp(c.happy+10);
  gainXp(s,15); return {ok:true,msgKey:"msg_decorated",msgVars:{name:DECOR[idx],decorIdx:idx},msg:"Trang trí thêm "+DECOR[idx]};
}
export function upgradeHabitat(s){ _fix(s);
  const price=s.habitatLevel*400; if(s.coins<price) return {ok:false,msgKey:"msg_noCoinsUpgrade",msg:"Thiếu xu nâng cấp"};
  s.coins-=price; s.habitatLevel++; gainXp(s,30);
  return {ok:true,msgKey:"msg_upgraded",msgVars:{n:s.habitatLevel,cap:s.habitatLevel*3},msg:"Nơi ở cấp "+s.habitatLevel+", chứa tối đa "+(s.habitatLevel*3)};
}
export function buyFood(s){ _fix(s); if(s.coins<50) return {ok:false,msgKey:"msg_noCoins",msg:"Thiếu xu"}; s.coins-=50; s.food+=10; return {ok:true,msgKey:"msg_foodBought",msg:"+10 thức ăn"}; }
// Daily-login streak (virtual-pet retention loop): reward escalates over a
// 7-day cycle, streak survives a claim 20-48h after the previous one and
// resets after a longer gap. Old saves without streak fields are migrated.
export const DAILY_STREAK_REWARDS=[
  {coins:150,food:5,gems:0},{coins:170,food:5,gems:0},{coins:190,food:8,gems:0},
  {coins:220,food:8,gems:1},{coins:260,food:10,gems:0},{coins:320,food:12,gems:1},
  {coins:500,food:20,gems:3}];
export function dailyReward(s, now=Date.now()){ _fix(s);
  if(!Number.isFinite(now)) now=Date.now();
  if(!Number.isFinite(s.lastDaily)) s.lastDaily=now; // moc hong: chan, khong cap; moc tuong lai giu nguyen chan toi han
  s.dailyStreak=Math.floor(num(s.dailyStreak,0,9999,0));
  s.bestStreak=Math.floor(num(s.bestStreak,0,9999,0));
  if(now-s.lastDaily<20*3600000)
    return {ok:false,streak:s.dailyStreak||0,msgKey:"msg_dailyClaimed",msgVars:{n:s.dailyStreak||0},msg:"Đã nhận quà hôm nay (chuỗi "+(s.dailyStreak||0)+" ngày)"};
  const kept=s.lastDaily>0 && now-s.lastDaily<=48*3600000;
  s.dailyStreak=kept?(s.dailyStreak||0)+1:1;
  s.bestStreak=Math.max(s.bestStreak||0,s.dailyStreak);
  const r=DAILY_STREAK_REWARDS[(s.dailyStreak-1)%7];
  s.lastDaily=now; s.coins+=r.coins; s.food+=r.food; s.gems+=r.gems; gainXp(s,10);
  return {ok:true,streak:s.dailyStreak,coins:r.coins,food:r.food,gems:r.gems,
    msgKey:"msg_dailyReward",msgVars:{n:s.dailyStreak,coins:r.coins,food:r.food,gems:r.gems},msg:"Quà chuỗi ngày "+s.dailyStreak+": +"+r.coins+" xu +"+r.food+" thức ăn"+(r.gems?" +"+r.gems+" ngọc":"")};
}
export const ACTION_HITS_MAX=60; // arena 20s spawn 650ms + click-respawn: 60 la tran nguoi that (truoc 999 farm 4995 xu/lan)
export function actionReward(s, hits){ _fix(s);
  hits=Number.isFinite(Number(hits))?Math.max(0,Math.min(ACTION_HITS_MAX,Math.floor(Number(hits)))):0;
  const coins=hits*5; s.coins+=coins; s.food+=Math.floor(hits/5);
  if(hits>s.actionBest)s.actionBest=hits;
  for(const c of s.creatures)c.happy=clamp(c.happy+Math.min(25,hits));
  gainXp(s,hits*2);
  return {coins,msgKey:"msg_actionReward",msgVars:{hits,n:coins},msg:"Chạm trúng "+hits+" lần: +"+coins+" xu"};
}
export const RIVALS=[["Minh Anh",4200],["Tuấn Kiệt",3600],["Lan Chi",2900],["Đức Huy",2100],["Phương Linh",1400],["Quốc Bảo",800]];
export function leaderboard(s){
  const rows=RIVALS.map(([name,sc])=>({name,score:sc,me:false}));
  rows.push({name:s.name+" (bạn)",score:score(s),me:true});
  return rows.sort((a,b)=>b.score-a.score);
}

export function moodOf(c){const avg=(c.hunger+c.happy+c.health)/3;
  return avg>=75?"😍 Rất vui":avg>=55?"🙂 Ổn":avg>=35?"😐 Cần chăm":"😢 Đang yếu";}
export function careNeed(c){const rows=[["hunger",c.hunger,"feed"],["happy",c.happy,"bask"],["health",c.health,"clean"]];
  rows.sort((a,b)=>a[1]-b[1]);return{stat:rows[0][0],value:Math.round(rows[0][1]),act:rows[0][2],
  urgent:rows[0][1]<50};}
export function collectProgress(s){const c=s.creatures[0];if(!c)return 0;
  return Math.round(Math.min(100,Math.min(c.growth/30,c.health/50)*100));}

export function moodKey(c){const avg=(c.hunger+c.happy+c.health)/3;
  return avg>=75?"mood_great":avg>=55?"mood_ok":avg>=35?"mood_care":"mood_weak";}
