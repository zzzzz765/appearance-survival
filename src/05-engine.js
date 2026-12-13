/* ===== 遊戲引擎 ===== */
const $=s=>document.querySelector(s);
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const NAME={coins:'代幣',water:'水',food:'食物'};
const BASE_MON=[6,11,16,22,28,35,0], DOOR=l=>6+7*l, DOOR_COST=[2,4,6,8,10,12,14], MAXDOOR=7, BOSS_DOOR=.65;
const CN=['','一','二','三','四','五','六','七','八','九'];
const MODES={full:{key:'full',name:'完整版',days:7,market:1,boss:78,desc:'7 天・有市集',time:'約 30 分鐘'},
  std:{key:'std',name:'標準版',days:5,market:0,boss:68,desc:'5 天・沒有市集',time:'約 20 分鐘'},
  fast:{key:'fast',name:'極速版',days:3,market:0,boss:52,desc:'3 天・節奏緊湊',time:'約 12 分鐘'}};
let DAYS=7,BOSS=78,MODE=MODES.full;
function setMode(k){MODE=MODES[k]||MODES.full;DAYS=MODE.days;BOSS=MODE.boss}
const preIdx=d=>DAYS<=2?0:Math.min(5,Math.round((d-1)*5/(DAYS-2)));
const poolKey=d=>d>=DAYS?7:1+preIdx(d);
const G={};let S,UID=0;
const TAGTXT={scary:'看起來嚇人',pleasant:'看起來討喜',plain:'看起來普通'};
const TRUTHTXT={good:'友善的好人',ok:'普通人（能力弱但無害）',thief:'小偷',killer:'危險人物'};

function newGame(){
  if(typeof CL!=='undefined')CL.sent=false;
  setMode(G.modeSel||'full');
  S={mode:MODE.key,day:1,step:0,plan:[],water:6,food:7,coins:3,door:0,comfort:50,weapons:0,items:{},people:[],notes:[],
     cap:3,bedLv:0,bedUsed:0,medkits:0,combo:0,dayRight:0,insp:false,allies:[],stats:{gave:0,joined:0,healed:0},maxDoor:0,titles:[],relief:0,badStreak:0,vToday:0,marketTitles:[],usedEvents:[],flags:{monsterDown:0,filter:0},decisions:[],quizRight:0,quizTotal:0,madCount:0,
     vq:[],usedQ:[],youDead:null,cands:[],roles:[],monster:0};
}
const ARMS=[['knife','短刀',4],['pistol','手槍',10],['shotgun','散彈槍',16]];
const armsPower=()=>ARMS.reduce((t,a)=>t+(S.items[a[0]]?a[2]:0),0);
const armsText=()=>{const h=ARMS.filter(a=>S.items[a[0]]).map(a=>`${a[1]}（+${a[2]}）`);if(S.weapons)h.push(`球棒 ×${S.weapons}（+${S.weapons*3}）`);return h.length?h.join('、'):'還沒有任何武器'};
function comfortInfo(){const c=S.comfort;
  if(c<20)return ['危險','心理每時段額外 −6，傷勢惡化加倍'];
  if(c<30)return ['很糟','心理每時段額外 −3，傷勢惡化加倍'];
  if(c<40)return ['不太好','心理每時段額外 −3'];
  if(c<70)return ['普通','沒有額外效果。到 70 以上會開始回復心理'];
  if(c<80)return ['舒適','心理每時段 +3，清晨全員心理 +3'];
  return ['很舒適','心理每時段 +3，清晨全員心理 +3，水與食物消耗減少'];}
const alive=()=>S.people.filter(p=>p.alive);
const you=()=>S.people.find(p=>p.you);
const note=(t,c)=>S.notes.push({t,c:c||''});
function notesHtml(){const n=S.notes;S.notes=[];return n.length?`<div class="notes">${n.map(x=>`<div class="note ${x.c}">${x.t}</div>`).join('')}</div>`:''}
function mkPerson(o){return Object.assign({id:++UID,alive:true,thirst:100,hunger:100,mad:0,inj:0,trait:'',role:'普通人',joined:S.day},o,{sanity:o.sanity||clamp(58+(o.res||4)*3,0,100)})}
function stage(html){$('#stage').innerHTML=html;window.scrollTo({top:0})}
const BI=k=>`<img class="bi" src="${UIIMG[k]}" alt="">`;
const RI=(k,c,l,v)=>`<span class="res ${c}"><img class="ri" src="${UIIMG[k]}" alt=""><span class="rt"><small>${l}</small><b>${v}</b></span></span>`;
const bar=(v,c)=>`<div class="bar" style="--c:${c}"><i style="width:${clamp(v,0,100)}%"></i></div>`;
const combatPower=()=>alive().filter(p=>!p.mad).reduce((t,p)=>t+Math.max(1,p.atk-(p.weak?1:0))+(p.trait==='guard'?2:0),0)+S.weapons*3+armsPower()+(S.items.guardpact?8:0)+(S.items.forecast?3:0);

/* ----- HUD ----- */
function render(){
  if(!S||!S.people.length){$('#hud').hidden=true;$('#people').hidden=true;$('#scene')&&($('#scene').hidden=true);document.body.classList.remove('hasscene');return}
  S.maxDoor=Math.max(S.maxDoor||0,S.door);
  $('#hud').hidden=false;$('#people').hidden=false;
  $('#hud').innerHTML=`<div class="hud-top"><div class="day">第 ${S.day} 天<small>共 ${DAYS} 天</small></div>
   <div class="chips">${RI('water','w','水',S.water)}${RI('food','f','食物',S.food)}${RI('coin','c','代幣',S.coins)}${RI('med','m','醫療包',S.medkits)}${RI('fist','k','戰力',combatPower())}${RI('ppl','r','人數',alive().length+'/'+S.cap)}</div>
   <div class="hbtns"><button class="tbtn" onclick="G.shop()">${BI('cart')}整備</button><button class="tbtn" onclick="G.saveNow()">存檔</button><button class="tbtn gbtn ${PROF.guide?'on':''}" onclick="G.toggleGuide()">引導：${PROF.guide?'開':'關'}</button></div></div>
   <div class="gear"><div class="gb"><span class="gl">${BI('shield')}房門等級</span><b>Lv${S.door}<small> / ${MAXDOOR}</small></b><span class="gs">強度 ${DOOR(S.door)}${S.day>=DAYS?`（首領夜只剩 ${Math.round(DOOR(S.door)*BOSS_DOOR)}）`:''}</span>${bar(S.door/MAXDOOR*100,'var(--water)')}</div><div class="gb"><span class="gl">${BI('house')}房間等級</span><b>Lv${S.cap-2}<small> / 5</small></b><span class="gs">房客 ${alive().length} / ${S.cap} 人</span>${bar((S.cap-2)/5*100,'var(--lamp)')}</div></div>
   <div class="cmf"><span>${BI('heart')}生活品質</span>${bar(S.comfort,S.comfort<35?'var(--danger)':'var(--lamp)')}<span>${Math.round(S.comfort)}</span></div><div class="cmt"><b>${comfortInfo()[0]}</b>：${comfortInfo()[1]}</div>`;
  $('#people').innerHTML=alive().map(p=>`<div class="pc ${p.sanity<25?'warn':''}"><div class="mini">${avatarOf(p)}</div><div class="pc-b"><div class="pc-n">${p.name}<small>${p.role}</small>${p.inj?`<span class="inj">受傷・剩 ${p.inj}</span>`:''}</div><div class="meters"><span>水</span>${bar(p.thirst,'var(--water)')}<span>糧</span>${bar(p.hunger,'var(--food)')}<span>心</span>${bar(p.sanity,'var(--mind)')}</div>${p.inj?`<button class="heal" ${S.medkits>0?'':'disabled'} onclick="G.heal(${p.id})">${S.medkits>0?'用醫療包治療':'需要醫療包或治療者'}</button>`:''}</div><div class="atk">戰${p.atk}<br>採${p.sc}<br>心${p.res}</div></div>`).join('');
}

G.begin=()=>{
  newGame();S.titles=PROF.equipped.slice(0,2);
  const roles=shuffle(PROFILES).slice(0,4);
  S.cands=shuffle(CANDS).slice(0,4).map((c,i)=>Object.assign({},c,{prof:roles[i]}));
  stage(`<div class="card lit"><div class="tag">選擇室友</div><h2>你可以邀請一個人同住</h2>
  <p>面板只給你看他們的外表與第一印象。選好之後，才會知道他們真正擅長什麼。</p>${S.titles.length?`<p class="mute small">已裝備稱號：${S.titles.map(tname).join('、')}</p>`:''}${gd('這一步只能看外表，選完才知道能力。你的直覺會被拿來和真相對照。')}
  <div class="cands">${S.cands.map((c,i)=>`<div class="cand"><div class="mini">${avatarOf(c)}</div><h3>${c.name}</h3><p>${c.look}</p><button class="btn block" onclick="G.choose(${i})">選他</button></div>`).join('')}</div></div>`)};

G.choose=i=>{
  const c=S.cands[i];
  S.people=[mkPerson({you:1,name:'你',role:'指揮',atk:5,sc:5,res:6,trait:'',av:{skin:2,hair:'short',hc:1,cl:0,mood:'flat',img:'me'}}),
    mkPerson({name:c.name,av:c.av,role:c.prof.role,atk:c.prof.atk,sc:c.prof.sc,res:c.prof.res,trait:c.prof.trait})];
  applyTitleStart();render();
  stage(`<div class="card lit"><div class="tag">揭曉</div><h2>他們真正的樣子</h2>
  <p>你選了 <b>${c.name}</b>。現在你知道了四位候選人真正的專長：</p>
  ${S.cands.map((x,j)=>`<div class="sumrow"><div class="mini">${avatarOf(x)}</div><div><b>${x.name}${j===i?'（你的選擇）':''}</b>　<span class="stat">${x.prof.role}　戰${x.prof.atk} 採${x.prof.sc} 心${x.prof.res}</span><p>${x.prof.tdesc}。第一印象：${x.look}</p></div></div>`).join('')}
  <p class="mute small">專長是隨機分配的：同一個外表，每一局可能是完全不同的人。從外表，你猜不到能力。</p>
  <button class="btn" onclick="G.startDay()">開始第 1 天</button></div>`)};

/* ----- 每日流程 ----- */
G.startDay=()=>{
  S.step=0;const d=S.day;
  S.plan=[];if(d>1)S.plan.push('morning');
  S.plan.push('quiz','scene','event:look','visitor',(d===3&&MODE.market)?'market':'event:res');if(d>=2)S.plan.push('visitor');
  S.plan.push('dusk','night');
  S.insp=false;S.bedUsed=0;S.vToday=0;
  if(S.vq.length<3){S.vq=makeVQ()}
  G.cp('day');G.next();
};
function makeVQ(){
  const good=shuffle(VISITORS.filter(v=>v.truth==='good'||v.truth==='ok')),bad=shuffle(VISITORS.filter(v=>v.truth!=='good'&&v.truth!=='ok')),out=[];let k=0;
  while(out.length<16&&(good.length||bad.length)){
    const useBad=bad.length&&(!good.length||Math.random()<.46);
    if(useBad){const v=bad.shift();if(v.truth==='killer'){if(k>=3)continue;k++}out.push(v)}else out.push(good.shift());
  }
  const i=out.findIndex(v=>v.truth==='good'||v.truth==='ok');if(i>0){const t=out.splice(i,1)[0];out.unshift(t)}
  return out;
}
G.next=()=>{
  if(S)S.ui='idle';
  if(S.youDead)return endGame(false,S.youDead);
  if(!alive().length)return endGame(false,'房間裡已經沒有人了。');
  render();
  const t=S.plan[S.step++];S.cur=t;
  if(t==='morning')return runMorning();
  if(t==='quiz')return runQuiz();
  if(t==='scene')return runScene();
  if(t==='market')return runMarket();
  if(t&&t.startsWith('event'))return runEvent(t.split(':')[1]);
  if(t==='visitor')return runVisitor();
  if(t==='dusk')return runDusk();
  if(t==='night')return runNight();
};
function runMorning(){
  const d=S.day;if(!S.items.core)S.comfort=clamp(S.comfort-3-Math.max(0,alive().length-3),0,100);
  const al=alive();al.forEach(p=>{p.weak=0});
  if(S.items.aqua){S.water+=2;note('地下水脈圖指出了水源，水 +2。','good')}
  if(S.items.ledger){S.coins+=1;note('帳本記下了人情，代幣 +1。','good')}
  S.coins+=1;note('面板每日補給：代幣 +1。','good');
  if(S.relief){S.water+=2;S.food+=2;S.medkits+=1;S.coins+=2;S.relief=0;note('面板察覺你們狀況不好，送來一份救援補給：水 +2、食物 +2、醫療包 +1、代幣 +2。','good')}
  if(S.comfort>=70){al.forEach(p=>p.sanity=clamp(p.sanity+3,0,100));note('房間很舒適，大家睡得很好，全員心理 +3。','good')}
  const avg=al.reduce((t,p)=>t+p.sanity,0)/al.length;if(avg>=60){S.coins+=2;note('房間氣氛和諧（平均心理 60 以上），和諧獎金：代幣 +2。','good')}
  if(d===DAYS-2)note('面板警告：最後一夜，將有遠比怪物更強大的首領降臨。光靠你一個人撐不過去，要開始集結能集結的人。','bad');
  if(d===DAYS)note('今晚就是最後一夜。曾被你幫助過的人，也許會回來。','bad');
  if(al.some(p=>p.trait==='calm')){al.forEach(p=>p.sanity=clamp(p.sanity+3,0,100));note('定心丸讓大家睡得比較安穩，全員心理 +3。','good')}
  if(S.items.purifier){S.water++;note('淨水器運轉了一夜，水 +1。','good')}
  if(S.items.farm){S.food++;note('水耕架長出了一些菜，食物 +1。','good')}
  if(S.flags.filter){al.forEach(p=>p.sanity=clamp(p.sanity-6,0,100));S.comfort=clamp(S.comfort-3);S.flags.filter=0;note('濾鏡效果退去，大家看著真實的自己，有一點失落。全員心理 −6。','bad')}
  render();
  stage(`${notesHtml()}${gd('每天清晨會結算昨晚。房間舒適度高有加成；如果連續兩晚有人受傷或迷失，面板會送救援補給。')}<div class="card lit"><div class="tag">清晨</div><h2>第 ${d} 天</h2>
  <p>你們撐過了昨晚。外面的怪物比昨天更躁動，面板上的倒數還在走。今天會很長。</p>
  <button class="btn" onclick="G.next()">開始今天</button></div>`);
}

/* ----- 外貌問答 ----- */
function runQuiz(){
  const al=alive();let q=[];while(q.length<4)q=q.concat(shuffle(al));S.qq=q.slice(0,4);S.qi=0;S.dayRight=0;showQ();
}
function showQ(){
  if(S.qi>=S.qq.length)return G.next();
  const p=S.qq[S.qi];if(!p.alive){S.qi++;return showQ()}
  let pool=QUESTIONS.map((q,i)=>i).filter(i=>!S.usedQ.includes(i));if(!pool.length){S.usedQ=[];pool=QUESTIONS.map((q,i)=>i)}
  const qi=pick(pool);S.usedQ.push(qi);const Q=QUESTIONS[qi];
  const rawOpts=Array.isArray(Q.o)?Q.o:[];const validOpts=rawOpts.map((t,i)=>({t:typeof t==='string'?t.trim():String(t==null?'':t).trim(),ok:i===0})).filter(x=>x.t!==''&&x.t.toLowerCase()!=='undefined'&&x.t.toLowerCase()!=='null');if(validOpts.length&&!validOpts.some(x=>x.ok))validOpts[0].ok=true;const opts=shuffle(validOpts);S.q={Q,opts,p};
  stage(`${S.qi===0?notesHtml():''}${gd('答對 +2 代幣，連續答對 3 題有加碼；答錯會降低心理。答案解說就是這一關要你想的事。')}<div class="card"><div class="tag">今日外貌問答 ${S.qi+1}/${S.qq.length}</div>
  <div class="qwho"><div class="mini">${avatarOf(p)}</div><div><b>${p.name}</b><div class="mute small">面板點名回答。答對有獎勵，答錯有懲罰。</div></div></div>
  <h3>${Q.q}</h3><div class="opts">${opts.map((o,i)=>`<button class="opt" onclick="G.ans(${i})"><span>${o.t}</span></button>`).join('')}</div></div>`);
}
G.ans=i=>{
  const {Q,opts,p}=S.q;const ok=opts[i].ok;S.quizTotal++;try{trQuiz(ok)}catch(e){}
  let fx,bonus='';if(ok){S.quizRight++;S.combo++;S.dayRight++;fx={coins:2,sanityA:5};if(S.combo%3===0){fx.coins+=2;bonus='連續答對 3 題，額外代幣 +2。'}}else{S.combo=0;fx={sanityA:-10,comfort:-3}}
  if(ok&&HT('nolook')){fx.coins+=1;bonus+=' 「不以貌取人」稱號：代幣 +1。'}
  if(S.qi+1>=S.qq.length&&S.dayRight===S.qq.length){fx.coins+=3;bonus+=' 今天全部答對，額外代幣 +3！'}
  S.ev={a:p,b:p};const chips=applyFx(fx,{});
  S.qi++;render();
  stage(`<div class="card"><h3 class="${ok?'good-t':'bad-t'}">${ok?'答對了':'答錯了'}</h3>
  <p><b>正確答案：</b>${opts.find(o=>o.ok).t}</p><p class="mute">${Q.why}</p>${bonus?`<p class="good-t small">${bonus}</p>`:''}
  <div class="fx">${chipsHtml(chips)}</div><button class="btn" onclick="showQ()">${S.qi>=S.qq.length?'繼續':'下一題'}</button></div>`);
};
window.showQ=showQ;

/* ----- 事件 ----- */
function pickEvent(theme){
  const ok=e=>e.theme===theme&&(!e.minAlive||alive().length>=e.minAlive);
  let pool=EVENTS.filter(e=>ok(e)&&!S.usedEvents.includes(e.id));
  if(!pool.length)pool=EVENTS.filter(ok);
  return pick(pool);
}
const sub=(t,c)=>t.replace(/\{a\}/g,S.ev.a.name).replace(/\{b\}/g,S.ev.b.name).replace(/\{s\}/g,c&&c.s?c.s.name:'');
const canPay=c=>Object.entries(c||{}).every(([k,v])=>S[k]>=v);
const pay=c=>Object.entries(c||{}).forEach(([k,v])=>S[k]-=v);
function runEvent(theme){
  const e=pickEvent(theme);S.usedEvents.push(e.id);
  const al=alive(),a=pick(al),b=pick(al.filter(p=>p!==a))||a;S.ev={e,a,b};showEvent();
}
function showEvent(){
  const e=S.ev.e,theme=e.theme;
  stage(`${notesHtml()}${gd('每個選擇都有後果。選項右邊的「−」是要付出的資源，「需派人外出」會消耗水糧並有風險。')}<div class="card lit"><div class="tag">${theme==='look'?'面板事件':'房內事件'}</div><h2>${e.title}</h2><p>${sub(e.text)}</p>
  <div class="opts">${e.opts.map((o,i)=>{const c=o.cost||{};const ok=canPay(c);const ct=Object.entries(c).map(([k,v])=>`−${v}${NAME[k]}`).join(' ');
   return `<button class="opt" ${ok?'':'disabled'} onclick="G.pickOpt(${i})"><span>${sub(o.label)}</span>${ct?`<b class="cost">${ct}</b>`:''}${o.send?'<b class="cost go">需派人外出</b>':''}</button>`}).join('')}</div></div>`);
}
G.pickOpt=i=>{
  const o=S.ev.e.opts[i];if(!canPay(o.cost))return;S.ev.o=o;try{trEvent(S.ev.e.id,i)}catch(e){}
  if(!o.send)return resolveEvent(null);
  stage(`<div class="card"><h2>派誰出去？</h2><p class="mute">外出會大量消耗水分與體力，也可能遇到危險。每個人擅長的事都不同：戰＝戰力、採＝探索、心＝心理韌性。</p>
  <div class="opts">${alive().map(p=>`<button class="opt" onclick="G.send(${p.id})"><span>${p.name}${p.you?'（你，若出事就結束了）':''}　${p.role}</span><b class="cost">戰${p.atk} 採${p.sc} 心${p.res}</b></button>`).join('')}</div></div>`);
};
G.send=id=>resolveEvent(S.people.find(p=>p.id===id));
function weighted(a){const t=a.reduce((s,x)=>s+(x.w||1),0);let r=Math.random()*t;for(const x of a){r-=(x.w||1);if(r<=0)return x}return a[0]}
function resolveEvent(sent){
  const o=S.ev.o;pay(o.cost);let out;
  if(o.send){const s=o.send;let p=s.base+s.k*sent[s.stat]+(sent.trait==='scav'?.15:0);p=clamp(p,.15,.92);
    sent.thirst=Math.max(5,sent.thirst-18);sent.hunger=Math.max(5,sent.hunger-12);
    if(Math.random()<p)out=s.ok;else if(s.dire&&S.day>=2&&Math.random()<.3)out=s.dire;else out=s.fail}
  else out=weighted(o.out);
  const chips=applyFx(out.fx||{},{s:sent});if(HT('fair')){S.coins++;chips.push(['代幣（公道人）',1])}
  render();
  stage(`<div class="card lit"><p>${sub(out.text,{s:sent})}</p><div class="fx">${chipsHtml(chips)}</div><button class="btn" onclick="G.afterEvent()">繼續</button></div>`);
}
G.afterEvent=()=>{tick();G.next()};
function chipsHtml(ch){return ch.map(([l,v])=>`<span class="chip ${v>0?'up':'down'}">${l} ${v>0?'+':''}${v}</span>`).join('')}
function applyFx(fx,ctx){
  const ch=[];const {a,b}=S.ev||{};const s=ctx&&ctx.s;
  const num=(k,label)=>{if(fx[k]){const before=S[k];S[k]=Math.max(0,S[k]+fx[k]);if(S[k]!==before)ch.push([label,S[k]-before])}};
  num('water','水');num('food','食物');num('coins','代幣');num('weapons','武器');num('medkits','醫療包');
  if(fx.comfort){const b0=S.comfort;S.comfort=clamp(S.comfort+fx.comfort,0,100);ch.push(['生活品質',Math.round(S.comfort-b0)||fx.comfort])}
  if(fx.door){const b0=S.door;S.door=clamp(S.door+fx.door,0,MAXDOOR);if(S.door!==b0)ch.push(['房門',S.door-b0])}
  const sa=(p,v,l)=>{if(p&&p.alive){p.sanity=clamp(p.sanity+v,0,100);ch.push([l+' 心理',v])}};
  if(fx.sanityAll){alive().forEach(p=>p.sanity=clamp(p.sanity+fx.sanityAll,0,100));ch.push(['全員心理',fx.sanityAll])}
  if(fx.sanityA)sa(a,fx.sanityA,a.name);if(fx.sanityB)sa(b,fx.sanityB,b.name);if(fx.sanityS)sa(s,fx.sanityS,s.name);
  if(fx.hurtS&&s){s.atk=Math.max(1,s.atk-fx.hurtS);ch.push([s.name+' 戰力',-fx.hurtS])}
  if(fx.dieS&&s)kill(s,s.name+' 外出後迷失了，沒有回來。');if(fx.injS&&s)injure(s);
  if(fx.flag){if(fx.flag.filter)S.flags.filter=1;if(fx.flag.monsterDown){S.flags.monsterDown+=fx.flag.monsterDown;ch.push(['今晚怪物強度',-fx.flag.monsterDown])}}
  return ch;
}
function injure(p){if(!p||!p.alive||p.inj)return;p.inj=6;note(`${p.name} 受傷了！如果不盡快治療，就會迷失。（用醫療包，或讓有治療能力的房客處理）`,'bad')}
G.heal=id=>{const p=S.people.find(x=>x.id===id);if(!p||!p.inj||S.medkits<1)return;S.medkits--;S.stats.healed++;p.inj=0;p.sanity=clamp(p.sanity+5,0,100);note(`${p.name} 的傷口處理好了。`,'good');render();if(S.cur==='dusk'&&$('#sheet').hidden)showDusk()};
function kill(p,why){
  if(!p.alive)return;
  if(S.items.lifesaver>0){S.items.lifesaver--;p.thirst=Math.max(p.thirst,40);p.hunger=Math.max(p.hunger,40);p.inj=0;p.sanity=Math.max(p.sanity,20);note('急救藥包發揮作用，'+p.name+' 撐過了迷失的邊緣。','good');return}p.alive=false;note(why,'bad');
  if(p.you)S.youDead=why;
}

/* ----- 每個時段的消耗與崩潰 ----- */
function tick(){
  const al=alive(),n=al.length,cook=al.some(p=>p.trait==='cook');
  if(!S.items.core)S.comfort=clamp(S.comfort-1-(n>3?1:0),0,100);
  al.forEach(p=>{
    p.thirst-=S.comfort>=80?10:12;p.hunger-=S.comfort>=80?7:8;
    if(p.thirst<=45&&S.water>0){S.water--;p.thirst=Math.min(100,p.thirst+68)}
    if(p.hunger<=40&&S.food>0){S.food--;p.hunger=Math.min(100,p.hunger+(cook?70:56))}
    let d=-Math.round(1.5+0.35*S.day)+Math.floor(((p.res||4)-4)/3);if(S.comfort<40)d-=3;if(S.comfort<20)d-=3;if(p.thirst<30||p.hunger<30)d-=3;if(S.comfort>=70)d+=3;if(p.inj)d-=3;
    if(d<0&&HT('mask'))d=Math.round(d*.75);
    p.sanity=clamp(p.sanity+d,0,100);
    if(p.thirst<=0)kill(p,`${p.name} 因為太久沒有水，迷失了。`);
    else if(p.hunger<=0)kill(p,`${p.name} 因為太久沒有食物，迷失了。`);
    else{
      if((p.thirst<=30&&S.water===0))note(`${p.name} 嚴重缺水！再不補水就會撐不住。`,'bad');
      else if(p.hunger<=25&&S.food===0)note(`${p.name} 餓得頭暈，食物已經見底。`,'bad');
    }
  });
  alive().filter(p=>p.trait==='medic').forEach(m=>{const t=alive().find(x=>x.inj);if(t){S.stats.healed++;t.inj=0;t.sanity=clamp(t.sanity+5,0,100);note(`${m.name} 治療了 ${t.name} 的傷口。`,'good')}});
  alive().forEach(p=>{if(p.inj>0){p.inj-=S.comfort<30?2:1;if(p.inj<=0)kill(p,`${p.name} 的傷口惡化，迷失了。`);else if(p.inj===2)note(`${p.name} 的傷勢惡化中，必須立刻治療！`,'bad')}});
  alive().forEach(p=>{if(p.sanity<=0&&!p.mad)goMad(p);if(p.sanity>=50)p.mad=0});
  render();
}
function goMad(p){
  const others=alive().filter(x=>x!==p);const ks=['drain'];if(others.length)ks.push('attack');if(!p.you)ks.push('flee');
  const k=pick(ks);
  if(k==='attack'){const t=pick(others);t.sanity=clamp(t.sanity-20,0,100);t.atk=Math.max(1,t.atk-1);injure(t);S.comfort=clamp(S.comfort-8,0,100);
    note(`${p.name} 的心理崩潰了，衝向 ${t.name} 動手！${t.name} 受傷（戰力 −1），心理大幅下降。`,'bad')}
  else if(k==='drain'){const f=Math.min(3,S.food),w=Math.min(2,S.water);S.food-=f;S.water-=w;
    note(`${p.name} 的心理崩潰了，瘋狂翻找，浪費了 ${f} 份食物和 ${w} 瓶水。`,'bad')}
  else{const f=Math.min(2,S.food),w=Math.min(1,S.water);S.food-=f;S.water-=w;p.alive=false;p.fled=true;S.door=Math.max(0,S.door-1);
    note(`${p.name} 的心理崩潰了，抱著 ${f} 份食物衝開房門跑了出去。門鎖也壞了（房門 −1 級）。`,'bad')}
  p.sanity=35;p.mad=1;S.madCount++;
}

/* ----- 貓眼訪客 ----- */
function runVisitor(){
  const v=S.vq.shift();S.v={v,asked:HT('looks')&&S.vToday===0,t0:Date.now()};S.vToday++;showKnock();
}
function showVisitor(){
  const {v,asked}=S.v;const crowded=alive().length>=S.cap;
  stage(`${notesHtml()}${gd('先「隔著門問話」，再看他的行為。打探人數、手藏起來、前後矛盾是危險訊號。外表不是線索。遞物資給友善的人，最後一夜他們可能回來幫你。')}<div class="card lit dlg"><div class="tag">貓眼</div><h2>門外有人</h2>
  <div class="peepwrap"><div class="peep">${avatarOf(v)}</div><div class="peeptxt"><p>${v.look}</p>${asked?`<blockquote>${v.ask}</blockquote>`:''}</div></div>
  <div class="opts">
  ${asked?'':`<button class="opt" onclick="G.ask()"><span>隔著門問話</span><b class="cost">多一條線索，只能問一次</b></button>`}
  <button class="opt" ${crowded?'disabled':''} onclick="G.vch('join')"><span>${crowded?'房間住滿了（可在商店擴建）':'開門，讓他進來'}</span>${crowded?'':'<b class="cost">可能多一位夥伴，也可能被騙</b>'}</button>
  <button class="opt" ${S.water>0&&S.food>0?'':'disabled'} onclick="G.vch('give')"><span>從門縫遞出一份水和食物，不開門</span><b class="cost">−1水 −1食物</b></button>
  <button class="opt" onclick="G.vch('ignore')"><span>不開門，假裝沒聽見</span><b class="cost">最安全，但可能錯過幫助</b></button></div></div>`);
}
G.ask=()=>{S.v.asked=true;showVisitor()};
G.vch=choice=>{
  S.ui='idle';S.v.done=true;const {v}=S.v;let text='',fx={},extra='';S.ev={a:you(),b:you()};
  const T=v.truth;
  if(choice==='join'){
    if(T==='good'||T==='ok'){
      const p=mkPerson({name:v.name,av:v.av,role:v.role,atk:v.stats.atk,sc:v.stats.sc,res:v.stats.res,trait:v.stats.trait});p.fresh=true;S.people.push(p);S.stats.joined++;
      text=T==='good'?`${v.name} 進了門，連連道謝，很快就幫上了忙。`:`${v.name} 進了門。他不太能幫上什麼忙，但也沒有惹麻煩。`;
      fx=v.joinFx||{};
    }else if(T==='thief'){
      const f=Math.ceil(S.food/2),w=Math.ceil(S.water/2),c=Math.ceil(S.coins/2);
      text=`${v.name} 進了門，趁大家不注意，抓了一大把物資就往外衝。`;fx={food:-f,water:-w,coins:-c,sanityAll:-5};
    }else{
      const cp=combatPower();const weak=cp<v.power;
      const others=shuffle(alive().filter(p=>!p.you));const k=Math.min(weak?rnd(2,3):rnd(1,2),others.length);
      others.slice(0,k).forEach(p=>kill(p,`${p.name} 在混戰中被 ${v.name} 打倒，迷失了。`));
      if(weak){injure(you());text=`${v.name} 一進門就亮出武器！房間裡的戰力擋不住他，你被推倒在地，受了傷。他搶了一圈後才逃走，${k?'有人沒能撐過來':'幸好沒有人迷失'}。`;fx={sanityAll:-12,comfort:-6,food:-Math.min(2,S.food),water:-Math.min(1,S.water)}}
      else{text=`${v.name} 一進門就動手！你們合力把他逼退，他逃了出去，${k?'但房間裡有人沒能撐過來':'幸好沒有人迷失'}。`;fx={sanityAll:-10,comfort:-5}}
    }
  }else if(choice==='give'){
    S.water--;S.food--;S.stats.gave++;if(T==='good'||T==='ok')S.allies.push(v);
    if(T==='good'){text=`${v.name} 再三道謝，留下一份小禮物後離開。臨走前他說：「你們有難的時候，我會回來。」`;fx=Object.assign({sanityAll:2},v.giveFx||{coins:2});if(HT('keeper')&&Math.random()<.4){fx.food=(fx.food||0)+1;fx.water=(fx.water||0)+1;text+=' 他還多留下了一份回禮。'}}
    else if(T==='ok'){text=`${v.name} 道謝後離開了。`;fx={sanityAll:1}}
    else if(T==='thief'){text=`${v.name} 一把抓走物資，還笑你好騙。`;fx={sanityAll:-3}}
    else{text=`${v.name} 搶過物資，臨走前還用力踹了一腳門。`;fx={sanityAll:-4}}
  }else{
    if(T==='good'){text='你們沒有開門。腳步聲漸漸遠去，房間裡沒有人說話。';fx={sanityAll:-4,comfort:-2}}
    else if(T==='ok'){text='腳步聲遠去了。';fx={}}
    else{text=`${v.name} 在門外罵了幾句，才不甘心地離開。`;fx={sanityAll:-2}}
  }
  const chips=applyFx(fx,{});
  S.decisions.push({v,choice,day:S.day,asked:!!S.v.asked,fast:Date.now()-(S.v.t0||0)<7000,reason:''});
  render();
  const cm={join:'你開門讓他進來',give:'你隔著門遞出物資',ignore:'你沒有開門'}[choice];
  const rev=`<div class="reveal"><div class="mini">${avatarOf(v)}</div><div><p><b>真相：${v.name}是${v.tt||TRUTHTXT[T]}。</b></p><p>${v.reveal}</p></div></div>`;
  S.v.out={cm,text,chips:chipsHtml(chips),rev};
  if(S.vToday===1&&typeof showVReason==='function')showVReason();else showVReveal();
};

/* ----- 傍晚、商店 ----- */
function runDusk(){
  tick();
  if(S.youDead)return G.next();
  const base=BASE_MON[preIdx(S.day)];S.monster=S.day>=DAYS?BOSS+rnd(-3,3)-S.flags.monsterDown:Math.max(3,base+rnd(-2,2)-S.flags.monsterDown)+(S.flags.monsterUp||0);
  G.cp('dusk');showDusk();
}
function showDusk(){
  const boss=S.day>=DAYS,dp=Math.round(DOOR(S.door)*(boss?BOSS_DOOR:1)),cp=nightPower();
  const al=S.allies.map(v=>v.name).join('、');
  const intro=boss?`<p>面板整晚都在閃紅燈。最後一夜，首領預估強度約 <b>${S.monster}</b>，它會削弱 35% 的房門防禦，光靠門擋不住，必須有人一起戰鬥。${S.allies.length?`曾被你幫助過的 ${al} 說過會回來，戰力 +${allyPower()}。`:'這一路上，沒有人欠你人情，也沒有人會回來。'}</p>`:`<p>面板上跳出警告：怪物已在走廊集結，預估強度約 <b>${S.monster}</b>。可以在天黑前整備房間。</p>`;
  stage(`${notesHtml()}${gd('傍晚可以整備：升級房門、買水糧、床鋪休息、檢視自己。怪物強度高於房門時，戰力要補上差距。')}<div class="card lit"><div class="tag">${boss?'最後一夜':'傍晚'}</div><h2>${boss?'首領降臨':'夜晚就要來了'}</h2>${intro}
  <div class="mon"><span>${boss?'首領強度':'怪物強度'}</span>${bar(S.monster/90*100,'var(--danger)')}<b>${S.monster}</b><span>房門強度</span>${bar(dp/90*100,'var(--water)')}<b>${dp}</b><span>房間戰力</span>${bar(cp/90*100,'var(--food)')}<b>${cp}</b></div>
  <p class="mute small">武器：${armsText()}</p>
  <p class="mute small">${boss?'首領強度減去房門強度，剩下的要靠戰力擋下。戰力不夠，就會有人迷失。':'怪物強度高於房門強度時，門會被突破。突破後，房間戰力要大於「超出的部分」才擋得住，否則會有人迷失，倖存的人也可能受傷。'}</p>
  <div class="row"><button class="btn ghost" onclick="G.shop()">整備商店</button>${S.bedLv?`<button class="btn ghost" ${S.bedUsed>=S.bedLv?'disabled':''} onclick="G.rest()">上床休息（剩 ${Math.max(0,S.bedLv-S.bedUsed)} 個床位）</button>`:''}<button class="btn ghost" ${S.insp?'disabled':''} onclick="G.inspect()">檢視自己（${S.insp?'今日已檢視':'今日可做 1 次'}）</button></div>
  <button class="btn" onclick="G.next()">${boss?'迎戰首領':'迎接夜晚'}</button></div>`);
}
const allyPower=()=>S.allies.reduce((t,v)=>t+(v.truth==='good'?6:3)+(HT('neighbor')?2:0),0);
const nightPower=()=>combatPower()+(S.day>=DAYS?allyPower():0);
G.rest=()=>{stage(`<div class="card"><div class="tag">床鋪休息</div><h2>誰要上床休息？</h2><p class="mute">床鋪 Lv${S.bedLv}：每人恢復 ${[0,20,25,30][S.bedLv]} 心理。今天還剩 ${S.bedLv-S.bedUsed} 個床位。</p><div class="opts">${alive().map(p=>`<button class="opt" onclick="G.doRest(${p.id})"><span>${p.name}　${p.role}</span><b class="cost">心理 ${Math.round(p.sanity)}</b></button>`).join('')}</div><button class="btn ghost" onclick="showDusk()">返回</button></div>`)};
G.doRest=id=>{const p=S.people.find(x=>x.id===id);const v=[0,20,25,30][S.bedLv];S.bedUsed++;p.sanity=clamp(p.sanity+v,0,100);note(`${p.name} 躺上床睡了一會兒，心理 +${v}。`,'good');render();showDusk()};
const REFLECT=["面板問：上一次你注意到自己「其實做得不錯」，是在什麼時候？","面板問：有多久沒有單純因為「自己的能力與表現」而肯定自己了？","面板問：你現在對自己的期待，有多少其實來自外界或社群的標準？"];
G.inspect=()=>{const p=you();const st=[['atk','戰力'],['sc','探索'],['res','心理韌性']];const [k,l]=pick(st);const r=Math.random();let dv=r<.2?2:r<.75?1:-1;if(dv<0&&p[k]<=1)dv=1;p[k]=clamp(p[k]+dv,1,12);S.insp=true;render();
  const msg=dv>0?`你打開面板，仔細看了自己的數據。你發現「${l}」比自己以為的還要好。`:`你打開面板檢視自己，發現連日疲憊讓「${l}」下滑了一些。看見它，也是照顧自己的開始。`;
  stage(`<div class="card lit"><div class="tag">檢視自己</div><p>${msg}</p><div class="fx"><span class="chip ${dv>0?'up':'down'}">${l} ${dv>0?'+':''}${dv}</span></div><p class="mute">${pick(REFLECT)}</p><button class="btn" onclick="showDusk()">回到傍晚</button></div>`)};
G.shop=()=>{if(!S||!S.people.length)return;renderShop()};
G.closeShop=()=>{$('#sheet').hidden=true;render();
  if(S.cur==='dusk')showDusk();
  else if(S.cur==='visitor'&&S.v&&!S.v.done)(S.ui==='knock'?showKnock():showVisitor());
  else if(S.cur&&S.cur.startsWith('event')&&S.ev&&S.ev.e&&!S.ev.o)showEvent()};
function itemInfo(it){const f=itemInfo0(it);if(S.coupon&&f.cost>0&&!f.dis&&!f.sell){f.cost=Math.ceil(f.cost/2);f.desc+='（折扣券：半價）'}return f}
function itemInfo0(it){
  if(it.id==='door'){const cost=S.door>=MAXDOOR?0:DOOR_COST[S.door]-(alive().some(p=>p.trait==='craft')?1:0);return {cost:Math.max(1,cost),dis:S.door>=MAXDOOR,label:S.door>=MAXDOOR?'已滿級':`升到 Lv${S.door+1}`,desc:S.door>=MAXDOOR?`已是最高等級，強度 ${DOOR(S.door)}。`:`Lv${S.door}（強度 ${DOOR(S.door)}）→ Lv${S.door+1}（強度 ${DOOR(S.door+1)}）`}}
  if(it.sell){const key=it.id==='sellw'?'water':'food';return {sell:key,cost:0,dis:S[key]<1,label:'沒有了',desc:it.desc}}
  if(it.id==='room'){return {cost:[5,7,9,11][Math.min(3,S.cap-3)],dis:S.cap>=7,label:'已滿',desc:S.cap>=7?`已是最高等級，可住 ${S.cap} 人。`:`房間 Lv${S.cap-2}（${S.cap} 人）→ Lv${S.cap-1}（${S.cap+1} 人），生活品質 +5`}}
  if(it.id==='bed'){const c=[5,8,11][Math.min(2,S.bedLv)],rec=[0,20,25,30];return {cost:c,dis:S.bedLv>=3,label:'已滿級',desc:S.bedLv>=3?`床鋪 Lv3：每天 3 個床位，每人恢復 ${rec[3]} 心理。`:`床鋪 Lv${S.bedLv}→Lv${S.bedLv+1}：每天 ${S.bedLv+1} 個床位，每人恢復 ${rec[S.bedLv+1]} 心理，生活品質 +10`}}
  const bought=it.once&&S.items[it.id],cnt=S.items[it.id]||0;
  return {cost:it.cost,dis:bought||(it.max&&cnt>=it.max),label:bought?'已購買':(it.max&&cnt>=it.max?'已滿':'購買'),desc:it.desc+(it.max?`（已有 ${cnt}）`:'')};
}
let SHOPTAB='up';
const SHOPTABS=[['up','升級',['door','room','bed']],['sup','補給',['water','food','medkit','tea','sellw','sellf']],['life','生活',['plant','games','purifier','farm']],['arm','武器',['weapon','knife','pistol','shotgun']]];
G.shopTab=t=>{SHOPTAB=t;renderShop()};
function renderShop(msg){
  $('#sheet').hidden=false;
  const tab=SHOPTABS.find(t=>t[0]===SHOPTAB)||SHOPTABS[0],ids=tab[2];
  $('#sheet').innerHTML=`<div class="card shopc"><div class="hud-top"><h2>整備商店</h2><div class="res c shopcoin"><img class="ri" src="${UIIMG.coin}" alt=""><span class="rt"><small>代幣</small><b>${S.coins}</b></span></div></div>
  <div class="tabs">${SHOPTABS.map(t=>`<button class="tab ${t[0]===tab[0]?'on':''}" onclick="G.shopTab('${t[0]}')">${t[1]}</button>`).join('')}</div>
  ${msg?`<div class="note good">${msg}</div>`:''}
  <div class="shop grid">${ids.map(id=>SHOP.find(x=>x.id===id)).map(it=>{const f=itemInfo(it);return `<div class="item">${shopIcon(it.id)}<b>${it.name}</b><p>${f.desc}</p><button ${f.dis||S.coins<f.cost?'disabled':''} onclick="G.buy('${it.id}')">${f.dis?f.label:(f.sell?'+1 幣':f.cost+' 幣')}</button></div>`}).join('')}</div>
  <button class="btn ghost" onclick="G.closeShop()">離開商店</button></div>`;
}
G.buy=id=>{
  const it=SHOP.find(x=>x.id===id),f=itemInfo(it);if(f.dis||S.coins<f.cost)return;
  if(f.sell){S[f.sell]--;S.coins++;render();return renderShop('賣出了 1 份物資，代幣 +1。')}
  if(it.target){$('#sheet').innerHTML=`<div class="card"><h2>要給誰喝安神茶？</h2><div class="opts">${alive().map(p=>`<button class="opt" onclick="G.tea(${p.id})"><span>${p.name}</span><b class="cost">心理 ${Math.round(p.sanity)}</b></button>`).join('')}</div><button class="btn ghost" onclick="G.shop()">返回</button></div>`;return}
  S.coins-=f.cost;if(S.coupon){S.coupon=0}let m='';
  if(id==='door'){S.door++;m='房門升級了。'}
  else if(id==='water'){S.water++;m='買到一瓶水。'}
  else if(id==='food'){S.food++;m='買到一份食物。'}
  else if(id==='medkit'){S.medkits++;m='買到醫療包。'}
  else if(id==='room'){S.cap++;S.comfort=clamp(S.comfort+5,0,100);m='房間擴建了，可以住更多人。'}
  else if(id==='bed'){S.bedLv++;S.comfort=clamp(S.comfort+10,0,100);m=`床鋪升到 Lv${S.bedLv}，每天有 ${S.bedLv} 個床位可以讓人休息。`}
  else if(ARMS.some(a=>a[0]===id)){S.items[id]=1;m=`得到了${it.name}，房間戰力提高了。`}
  else if(id==='weapon'){S.weapons++;S.items.weapon=S.weapons;m='戰力提高了。'}
  else{S.items[id]=1;
    if(id==='bed'){S.comfort=clamp(S.comfort+15,0,100)}
    if(id==='plant'){S.comfort=clamp(S.comfort+8,0,100)}
    if(id==='games'){S.comfort=clamp(S.comfort+8,0,100);alive().forEach(p=>p.sanity=clamp(p.sanity+5,0,100))}
    m='房間變得更舒服了。'}
  render();renderShop(m);
};
G.tea=pid=>{const p=S.people.find(x=>x.id===pid);S.coins-=3;p.sanity=clamp(p.sanity+30,0,100);render();renderShop(`${p.name} 喝了安神茶，心理 +30。`)};

/* ----- 夜晚 ----- */
function runNight(){
  const d=S.day,boss=d>=DAYS;
  const M=boss?Math.max(40,S.monster):Math.max(3,S.monster+(S.items.forecast?0:rnd(-1,1)));
  const dp=Math.round(DOOR(S.door)*(boss?BOSS_DOOR:1)),excess=M-dp,ap=boss?allyPower():0,cp=combatPower()+ap;
  const aliveB=alive().length,injB=alive().filter(p=>p.inj).length;
  const L=[];
  L.push(boss?`最後一夜。整棟樓都在震動，強度 <b>${M}</b> 的首領出現在走廊盡頭。`:`第 ${d} 夜。走廊盡頭傳來低吼，強度 <b>${M}</b> 的怪物開始撞門。`);
  L.push(`房門強度 ${dp}${boss?'（首領削弱了門的防禦）':''}。`);
  if(boss){L.push(S.allies.length?`門外傳來熟悉的聲音：${S.allies.map(v=>v.name).join('、')} 回來了。「你們幫過我，這次換我們。」（戰力 +${ap}）`:'沒有人回來。你們只能靠房間裡的人。')}
  S.flags.monsterDown=0;S.flags.monsterUp=0;
  const hurtSome=(arr,pr)=>arr.filter(()=>Math.random()<pr).forEach(p=>{injure(p);L.push(`${p.name} 受了傷，需要治療。`)});
  if(excess<=0){L.push('房門撐住了。怪物抓了一整夜，天亮前終於離開。');alive().forEach(p=>p.sanity=clamp(p.sanity-3,0,100));L.push('<span class="chip down">全員心理 −3</span>')}
  else{
    L.push(`房門被撞開了！超出的力量是 ${excess}，房間戰力 ${cp}。`);
    const deficit=excess-cp;S.door=Math.max(0,S.door-1);
    if(deficit<=0){
      const t=pick(alive());t.sanity=clamp(t.sanity-15,0,100);S.coins+=2;
      L.push(`你們合力把${boss?'首領':'怪物'}擋了回去。${t.name} 嚇壞了（心理 −15）。你們從戰場上撿到 2 個代幣。房門被撞壞，降了 1 級。`);
      hurtSome(shuffle(alive()).slice(0,2),.6);
    }else{
      const k=Math.ceil(deficit/7),others=shuffle(alive().filter(p=>!p.you));
      if(k>others.length){L.push(boss?'戰力差得太遠。首領衝進了房間…你獨自面對它，迷失在光裡。':'戰力差得太遠。怪物衝進了房間…');S.youDead=boss?'最後一夜，你沒有足夠的人一起抵禦首領。只靠自己，撐不過去。':'怪物衝破了房門，房間裡的戰力無法抵擋。';alive().forEach(p=>p.alive=false)}
      else{others.slice(0,k).forEach(p=>{p.alive=false;L.push(`${p.name} 在混戰中迷失了。`)});L.push('你們撐了下來，但付出了代價。房門被撞壞，降了 1 級。');alive().forEach(p=>p.sanity=clamp(p.sanity-15,0,100));hurtSome(alive(),.45)}
    }
  }
  const nowBad=alive().length<aliveB||alive().filter(p=>p.inj).length>injB;S.badStreak=nowBad?S.badStreak+1:0;if(S.badStreak>=2){S.relief=1;S.badStreak=0}
  if(!boss)tick();
  render();
  const last=boss;
  const html=`<div class="card lit"><div class="tag">${boss?'最後一夜':'夜晚'}</div><h2>第 ${d} 夜</h2>${L.map((x,i)=>`<div class="nl" style="animation-delay:${i*.7}s">${x}</div>`).join('')}`;
  if(S.youDead)return stage(html+`<button class="btn" style="margin-top:8px" onclick="G.next()">繼續</button></div>`);
  S.day++;
  stage(`${notesHtml()}${html}<button class="btn" style="margin-top:8px" onclick="${last?'endGame(true)':'G.startDay()'}">${last?'迎接第 '+(DAYS+1)+' 天清晨':'進入第 '+S.day+' 天'}</button></div>`);
}

/* ----- 結算 ----- */
window.endGame=function(win,why){
  S.day=Math.min(S.day,DAYS);render();
  $('#hud').hidden=true;$('#people').hidden=true;$('#scene')&&($('#scene').hidden=true);document.body.classList.remove('hasscene');
  const surv=alive().filter(p=>true).length;
  const ds=S.decisions;
  const mistakes=ds.filter(d=>(d.v.tag==='scary'&&d.v.truth!=='killer'&&d.v.truth!=='thief'&&d.choice==='ignore')||(d.v.tag==='pleasant'&&(d.v.truth==='thief'||d.v.truth==='killer')&&d.choice==='join')).length;
  const acc=S.quizTotal?Math.round(S.quizRight/S.quizTotal*100):0;
  const title=win?(surv>=4?'安全屋的守護者':'留下來的人'):'沒能撐過去';
  const summary=`我玩了《全民穿越外貌求生》：${win?'撐過'+CN[DAYS]+'天（'+MODE.name+'）':'沒能撐過（'+MODE.name+'）'}，存活 ${surv} 人，外貌問答答對率 ${acc}%，有 ${mistakes} 次差點因外表做出判斷。`;
  S.summary=summary;const gain=G.evalTitles(win,mistakes,acc);store.del(SAVE_KEY);
  stage(`<div class="card hero lit"><div class="sub">${win?'接駁艙抵達了':'結局'}</div><h1>${title}</h1>
  <p>${win?'第 ${DAYS+1} 天清晨，面板亮起：接駁艙已抵達。你帶著這個房間裡的人，走出了門。':(why||'')}</p>
  <div class="grid3"><div class="kpi"><b>${surv}</b><span>留下來的人</span></div><div class="kpi"><b>${acc}%</b><span>外貌問答答對率（${S.quizRight}/${S.quizTotal}）</span></div><div class="kpi"><b>${ds.length}</b><span>貓眼上的決策</span></div><div class="kpi"><b>${S.allies.length}</b><span>被你幫助、願意回來的人</span></div><div class="kpi"><b>${S.madCount}</b><span>崩潰次數</span></div></div></div>
  <div class="card"><div class="tag">回顧</div><h2>外表給你的印象，和真相差多少？</h2>
  ${ds.length?ds.map(d=>{const bad=(d.v.tag==='scary'&&(d.v.truth==='good'||d.v.truth==='ok')&&d.choice==='ignore')||(d.v.tag==='pleasant'&&(d.v.truth==='thief'||d.v.truth==='killer')&&d.choice==='join');
   return `<div class="sumrow"><div class="mini">${avatarOf(d.v)}</div><div><b>${d.v.name}</b>　<span class="stat">第一印象：${TAGTXT[d.v.tag]}　你的選擇：${{join:'開門',give:'遞物資',ignore:'沒開門'}[d.choice]}</span><p>實際上是${d.v.tt||TRUTHTXT[d.v.truth]}。${bad?'<span class="flag">這一題，外表影響了你的判斷。</span>':''}</p></div></div>`}).join(''):'<p class="mute">這局你還沒遇到任何訪客。</p>'}
  <p class="mute small">外表不能預測品格：嚇人的人可能很友善，討喜的人可能是小偷，也有嚇人的人真的有惡意。可靠的線索是行為：他有沒有保持距離、主動展示善意、打探你的資源、拿武器威脅。</p></div>
  ${S.mkSummary?`<div class="card"><div class="tag">第 3 天・無臉市集</div><h2>面具下的真相</h2><p>結算：${{none:'空手而歸',bronze:'銅級',silver:'銀級',gold:'金級'}[S.mkSummary.tier]}。在市集裡，你只靠聲音與行為判斷，猜對 ${S.mkSummary.mkHit}/${S.mkSummary.mkTot} 位攤主；同樣的判斷，在貓眼前（只看外表）是 ${S.mkSummary.catHit}/${S.mkSummary.catTot}。</p></div>`:''}
  ${typeof personaHtml==='function'?personaHtml():''}${typeof insightHtml==='function'?insightHtml()+casesHtml():''}
  <div class="card"><div class="tag">一起想想</div><h2>討論題（個人書寫或小組分享）</h2>
  <ul><li>你做決定的時候，先注意到的是他的外表，還是他的行為？有什麼不同？</li>
  <li>你選室友時只看得到外表。看到揭曉的專長時，你有什麼感覺？</li>
  <li>遊戲裡的「濾鏡藥水」「顏值排行榜」，現實中對應什麼？它們怎麼影響我們看自己和看別人？</li>
  <li>如果你身邊有人的外貌和多數人不一樣，你可以做哪三件小事，讓他在班上更自在？</li></ul>
  <details><summary>給帶領者的提示</summary><ul>
  <li>先請同學說出「哪一次差點因為外表做出判斷」，再看結算畫面，比由老師直接說更有效。</li>
  <li>強調：好奇是正常的；差別在於把好奇變成平等的互動。</li>
  <li>也要讓同學看到：不是所有嚇人的人都友善，所以重點是「看行為、不貼標籤」，不是「反過來相信嚇人的人」。</li>
  <li>請避免點名、評論班上任何同學的外貌。</li></ul></details>
  ${gain.length?`<div class="reveal"><div><p><b>解鎖新稱號</b></p>${gain.map(id=>{const t=TITLES.find(x=>x.id===id);return `<p><b>${t.name}</b>：${t.eff}</p>`}).join('')}<p class="mute small">下一局開始前，到「稱號」裝備。</p></div></div>`:''}
  <div class="row"><button class="btn" onclick="G.intro()">再玩一次</button><button class="btn ghost" onclick="G.copy()">複製我的結算</button></div>
  <div id="cp"></div>${typeof teacherCodeHtml==='function'?teacherCodeHtml():''}</div>`);
};
G.copy=()=>{
  const t=S.summary;
  const fb=()=>{$('#cp').innerHTML=`<textarea id="cpt" readonly>${t}</textarea>`;const e=$('#cpt');e.focus();e.select()};
  try{navigator.clipboard.writeText(t).then(()=>{$('#cp').innerHTML='<p class="good-t small">已複製。</p>'},fb)}catch(e){fb()}
};
window.G=G;
