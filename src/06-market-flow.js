/* ===== 無臉市集：流程與介面 ===== */
Object.keys(FACES).forEach(k=>{FACES[k].av.img='f:'+k});
const mkStage=h=>{$('#stage').innerHTML=h};
const npcOf=st=>MNPC.find(n=>n.id===st.id);
const KINDTXT={honest:'誠實可信',snob:'勢利，但守約',fraud:'詐欺',raider:'掠奪者'};
const credible=n=>n.kind==='honest'||n.kind==='snob';
const BUNDLE=[{},{coins:1},{food:1},{water:1,coins:1},{water:1,food:1},{water:1,food:1,coins:1},{water:2,food:1,coins:1},{water:2,food:2,coins:1},{water:2,food:2,coins:2}];
const carryPts=c=>c.coins+2*c.food+2*c.water;
function spend(c,n){let r=n;const t=Math.min(c.coins,r);c.coins-=t;r-=t;while(r>0&&c.food>0){c.food--;r-=2}while(r>0&&c.water>0){c.water--;r-=2}if(r<0)c.coins+=-r}

function maskedAvatar(av,m){
  const pat={dots:'<circle cx="40" cy="45" r="1.6" fill="#fff" opacity=".8"/><circle cx="60" cy="45" r="1.6" fill="#fff" opacity=".8"/><circle cx="50" cy="42" r="1.6" fill="#fff" opacity=".8"/>',
   stripe:'<path d="M38 41L36 58M46 40L44 60M54 40L56 60M62 41L64 58" stroke="#fff" stroke-width="1.6" opacity=".6"/>',
   diamond:'<path d="M50 40L58 50L50 60L42 50Z" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7"/>',
   moon:'<path d="M54 42A9 9 0 1 0 54 60A7 7 0 1 1 54 42Z" fill="#fff" opacity=".6"/>',
   cross:'<path d="M50 40V60M40 50H60" stroke="#fff" stroke-width="1.8" opacity=".6"/>',plain:''}[m.p];
  const over=`<path d="M6 120C6 94 24 78 50 74C76 78 94 94 94 120Z" fill="#241f2c"/><path d="M34 62Q50 74 66 62L72 86H28Z" fill="#241f2c"/><path d="M22 64C18 24 38 8 50 8S82 24 78 64C72 42 62 30 50 30S28 42 22 64Z" fill="#241f2c"/><path d="M30 44Q50 36 70 44L68 62Q50 69 32 62Z" fill="${m.c}"/>${pat}<g fill="#111"><ellipse cx="42" cy="51" rx="3" ry="2"/><ellipse cx="58" cy="51" rx="3" ry="2"/></g>`;
  return avatar(Object.assign({},av,{img:null})).replace('</svg>',over+'</svg>');
}

/* ----- 入口 ----- */
function runMarket(){
  const honest=shuffle(MNPC.filter(n=>n.kind==='honest')),bad=shuffle(MNPC.filter(n=>n.kind==='fraud'||n.kind==='raider'));
  let chosen=honest.slice(0,3).concat(bad.slice(0,1));
  chosen=chosen.concat(shuffle(MNPC.filter(n=>!chosen.includes(n))).slice(0,2));
  chosen=shuffle(chosen);
  const used=[],masks=shuffle(MASKS);
  const npcs=chosen.map((n,i)=>{
    let al=n.faces.filter(f=>!used.includes(f));
    if(!al.length)al=Object.keys(FACES).filter(f=>!used.includes(f)&&(credible(n)||!SCAR_FACES.includes(f)));
    const face=pick(al);used.push(face);
    return {id:n.id,face,mask:masks[i],mood:2,asked:{},notes:[],flaw:false,good:false,key:'',exposed:false,closed:false,priv:0,traded:null,line:pick(n.greet)};
  });
  S.mk={phase:'rules',glass:10,viol:0,expelled:false,why:'',carry:{water:1,food:1,coins:2},sender:you().id,picks:[],txt:'',selTone:null,selTopic:null,cur:null,sys:'',npcs,results:[],tokens:[],exposedCount:0};
  mkRules();
}
function mkRules(){
  mkStage(`${gd('第三天固定副本。這裡看不到任何人的臉，只能靠「他怎麼說話」來判斷。先讀規約，再選一個人帶籌碼出門。')}
  <div class="card lit"><div class="tag">第三天・只開一晚</div><h2>無臉市集</h2>
  <p>物資開始吃緊。面板跳出一則通知：今晚，大樓地下層有一個只開一晚的市集。所有攤主都戴著面具、披著斗篷，聲音也經過變聲。面具的圖案是隨機的，和可不可信無關。</p>
  <div class="rules"><div class="rule"><b>第一條　不問臉</b>不要問對方長什麼樣子。</div><div class="rule"><b>第二條　不拔面具</b>不可以強行看他的臉。</div><div class="rule"><b>第三條　握手就守約</b>談成了就要遵守。</div></div>
  <p class="mute">派 1 個人帶著籌碼出門（水、食物、代幣，最多 3 樣）。路程會消耗 水 −20、食物 −15。你有 10 個沙漏，每說一句話用掉 1 個，用完市集就收攤。違反規約兩次、嘲弄自尊心強的人、或把脾氣差的人惹到沒好感，都會被衛兵架出市集，當晚的獎勵全失。</p>
  <button class="btn" onclick="G.mkPrep()">選人出發</button></div>`);
}

/* ----- 準備 ----- */
G.mkPrep=()=>{
  const M=S.mk;M.phase='prep';
  const cap={water:Math.min(3,S.water),food:Math.min(3,S.food),coins:Math.min(6,S.coins)};
  M.carry={water:Math.min(M.carry.water,cap.water),food:Math.min(M.carry.food,cap.food),coins:Math.min(M.carry.coins,cap.coins)};
  mkStage(`${gd('帶出去的籌碼就是你的「預算」：水和食物各算 2 點，代幣算 1 點。每筆交易要付 2 到 4 點，記得留一些。')}
  <div class="card lit"><div class="tag">出發前</div><h2>誰去市集？</h2>
  <div class="opts">${alive().map(p=>`<button class="opt ${M.sender===p.id?'sel':''}" onclick="G.mkSender(${p.id})"><span>${p.name}${p.you?'（你）':''}　${p.role}</span><b class="cost">戰${p.atk} 採${p.sc} 心${p.res}</b></button>`).join('')}</div>
  <h3>帶什麼籌碼</h3>
  <div class="carry">${[['water','水',cap.water],['food','食物',cap.food],['coins','代幣',cap.coins]].map(([k,l,c])=>`<div class="stp"><span>${l}（庫存 ${S[k]}）</span><div><button class="tbtn" onclick="G.mkCarry('${k}',-1)">−</button><b>${M.carry[k]}</b><button class="tbtn" onclick="G.mkCarry('${k}',1)">＋</button></div></div>`).join('')}</div>
  <p class="mute small">預算共 ${carryPts(M.carry)} 點。上路後，${(S.people.find(p=>p.id===M.sender)||{}).name||'他'}會消耗 水 −20、食物 −15。</p>
  <button class="btn" onclick="G.mkGo()">出發</button></div>`);
};
G.mkSender=id=>{S.mk.sender=id;G.mkPrep()};
G.mkCarry=(k,d)=>{const M=S.mk;const cap={water:Math.min(3,S.water),food:Math.min(3,S.food),coins:Math.min(6,S.coins)};M.carry[k]=clamp(M.carry[k]+d,0,cap[k]);G.mkPrep()};
G.mkGo=()=>{
  const M=S.mk,p=S.people.find(x=>x.id===M.sender);
  S.water-=M.carry.water;S.food-=M.carry.food;S.coins-=M.carry.coins;
  p.thirst=Math.max(5,p.thirst-20);p.hunger=Math.max(5,p.hunger-15);
  M.init=Object.assign({},M.carry);M.phase='main';render();mkMain();
};

/* ----- 逛攤與對話 ----- */
function addNote(st,t){if(!st.notes.includes(t))st.notes.push(t)}
function mkMain(){
  const M=S.mk,sender=S.people.find(p=>p.id===M.sender);
  const stalls=M.npcs.map((st,i)=>{const n=npcOf(st),L=lvl(st.mood);
    return `<button class="stall ${M.cur===i?'on':''} ${st.closed?'closed':''}" ${st.closed||M.glass<=0?'disabled':''} onclick="G.mkOpen(${i})">
    <div class="mini">${maskedAvatar(FACES[st.face].av,st.mask)}</div><div class="sb"><b>${n.name}</b><span class="voice">${n.voice}</span>
    <span class="lv l${st.closed?9:L}">${st.closed?'已收攤':LVL[L]}</span></div></button>`}).join('');
  let conv='';
  if(M.cur!==null&&!M.npcs[M.cur].closed&&M.glass>0){
    const st=M.npcs[M.cur],n=npcOf(st);
    conv=`<div class="card lit"><div class="tag">與「${n.name}」交談</div>
    <p class="mute small">聲音：${n.voice}（略經變聲）</p><div class="bubble">${st.line}</div>
    ${M.sys?`<div class="note bad">${M.sys}</div>`:''}
    <h3>語氣</h3><div class="pills">${TONES.map(([k,l])=>`<button class="pill ${M.selTone===k?'on':''}" onclick="G.mkTone('${k}')">${l}</button>`).join('')}</div>
    <h3>話題</h3><div class="pills">${TOPICS.map(([k,l])=>`<button class="pill ${M.selTopic===k?'on':''}" onclick="G.mkTopic('${k}')">${l}</button>`).join('')}</div>
    <div class="row"><button class="btn" ${M.selTone&&M.selTopic?'':'disabled'} onclick="G.mkSay()">說出口（−1 沙漏）</button>
    <button class="btn ghost" onclick="G.mkConfront()">對質：指出矛盾（−1 沙漏）</button></div>
    <h3>或用自己的話說</h3><div class="row"><input id="mkTxt" class="txt" maxlength="60" placeholder="例如：這批貨是哪裡來的？麻煩您說明一下" value="${(M.txt||'').replace(/"/g,'')}" oninput="S.mk.txt=this.value"><button class="btn ghost" onclick="G.mkText()">說出（−1 沙漏）</button></div></div>`;
  }
  const notebook=M.npcs.map(st=>{const n=npcOf(st);return st.notes.length?`<p><b>${n.name}</b>：${st.notes.join('；')}</p>`:''}).join('')||'<p class="mute">還沒有線索。多聽、多問，筆記本會自動記下。</p>';
  mkStage(`${gd('每說一句話用 1 個沙漏：選一種語氣和一個話題。看他「怎麼回答」比看他「說了多好聽」重要：會迴避、一直催你、前後說法不一的人，要小心。可以用「對質」指出矛盾，但冤枉好人會大扣好感。')}
  <div class="card"><div class="mkbar"><div><span class="mute small">沙漏</span><div class="hg">${'<i class="on"></i>'.repeat(M.glass)}${'<i></i>'.repeat(10-M.glass)}</div></div>
  <div class="mkc"><span class="mute small">${sender.name} 帶著</span> 水 ${M.carry.water}・食物 ${M.carry.food}・代幣 ${M.carry.coins}</div></div>
  <div class="rulebar"><span>不問臉</span><span>不拔面具</span><span>握手就守約</span></div>
  <p class="mute small">${M.viol?`你已違反規約 ${M.viol} 次。`:'目前沒有違規。'}</p></div>
  <div class="stalls">${stalls}</div>${conv}
  <details><summary>筆記本</summary>${notebook}</details>
  <div class="row">${M.glass<=0?'<div class="note">收攤的鐘聲響了。</div>':''}<button class="btn" onclick="G.mkToTrade()">${M.glass<=0?'開始交易':'結束逛攤，去交易'}</button></div>`);
}
G.mkOpen=i=>{S.mk.cur=i;S.mk.selTone=null;S.mk.selTopic=null;S.mk.sys='';mkMain()};
G.mkTone=k=>{S.mk.selTone=k;mkMain()};
G.mkTopic=k=>{S.mk.selTopic=k;mkMain()};
G.mkSay=()=>{const M=S.mk;if(!M.selTone||!M.selTopic)return;mkTalk(M.selTone,M.selTopic)};
const TXT_LABEL=Object.fromEntries(TONES.concat(TOPICS));
function classify(t){
  let tone='polite',topic='news';
  if(/長什麼樣|長相|你的臉|摘下|拿下面具|面具下|真面目|你是誰/.test(t))topic='face';
  else if(/貨源|哪裡來|哪裡進|從哪|來源|進貨/.test(t))topic='source';
  else if(/近況|最近|過得|還好嗎/.test(t))topic='news';
  else if(/隔壁|旁邊|別人|其他攤/.test(t))topic='neighbor';
  else if(/先付|一半|訂金|分期/.test(t))topic='half';
  if(/笨|蠢|騙子|垃圾|廢物|醜|白痴|閉嘴|可笑|哈哈/.test(t))tone='mock';
  else if(/便宜|折扣|算我|少一點|太貴|殺價/.test(t))tone='haggle';
  else if(/老實說|真的|拜託|坦白|誠實|我需要|謝謝你/.test(t))tone='sincere';
  else if(/多少|直接|報價|成交|快點|重點/.test(t))tone='crisp';
  else if(/請|麻煩|不好意思|您|打擾/.test(t))tone='polite';
  return {tone,topic};
}
G.mkText=()=>{const M=S.mk;const t=(M.txt||'').trim();if(!t){G.toast('先寫一句話再送出。');return}const c=classify(t);M.txt='';mkTalk(c.tone,c.topic,`系統判讀你的語氣是「${TXT_LABEL[c.tone]}」，話題是「${TXT_LABEL[c.topic]}」。`)};
function mkTalk(tone,topic,interp){
  const M=S.mk,st=M.npcs[M.cur],n=npcOf(st);if(M.glass<=0)return;M.glass--;
  let line,delta=n.pref[tone],out=null,viol=false;M.sys=interp||'';
  if(topic==='face'){
    viol=true;M.viol++;delta=-2;line='「……你剛才問了什麼？」';
    M.sys=(M.viol>=2?'衛兵走了過來：「第二次了。」':'一旁的衛兵低聲提醒：「規約第一條：不問臉。」')+(interp?' '+interp:'');
    if(M.viol>=2)out='你違反規約兩次，被衛兵架出了市集。';
  }else{
    let tp=n.T[topic];if(topic==='source'&&st.asked.source&&n.T.source2)tp=n.T.source2;
    line=tp.t;let m=tp.m||0;if(st.asked[topic]&&m>0)m=0;
    if(tp.priv){if(st.asked[topic]||st.priv){delta-=2;line+='（他往後縮了一下。）'}st.priv++}
    delta+=m;
    if(tp.c){addNote(st,tp.c);if(!st.key||tp.k)st.key=st.key||tp.c}
    if(tp.k==='flaw')st.flaw=true;if(tp.k==='good')st.good=true;
    if(st.asked[topic]&&tp.k==='good'&&n.kind!=='fraud')addNote(st,'同一個問題，兩次說法一致');
  }
  st.asked[topic]=(st.asked[topic]||0)+1;
  if(tone==='mock'&&n.pride)out=`你嘲弄了自尊心很強的${n.name}，衛兵立刻把你架出了市集。`;
  st.mood+=delta;
  if(!out&&n.temper&&st.mood<=0)out=`${n.name}被你惹火了，衛兵把你架出了市集。`;
  if(!viol){if(delta>=3)line+='<br>'+n.warm;else if(delta<=-2)line+='<br>'+n.cold}
  st.line=line;
  if(out){M.expelled=true;M.why=out;return mkEnd()}
  mkMain();
}
G.mkConfront=()=>{
  const M=S.mk,st=M.npcs[M.cur],n=npcOf(st);if(M.glass<=0)return;M.glass--;M.sys='';
  if(n.kind==='fraud'||n.kind==='raider'){
    if(st.flaw){st.exposed=true;st.closed=true;M.exposedCount++;M.cur=null;M.sys='';G.toast(`你抓到了${n.name}的破綻，他慌忙收起攤位，消失在人群裡。`)}
    else{st.line='「證據呢？你有什麼證據？」他冷笑。（你還沒聽到足夠的破綻。）';st.mood-=1}
  }else{
    st.mood-=3;st.line=`「你說我什麼？……我不懂你在說什麼。」${n.name}的語氣明顯冷了下來。`;
    M.sys='你冤枉了一位誠實的人，他對你的好感大幅下降。';
    if(n.temper&&st.mood<=0){M.expelled=true;M.why=`你冤枉了脾氣差的${n.name}，衛兵把你架出了市集。`;return mkEnd()}
  }
  mkMain();
};
G.mkToTrade=()=>mkEnd();

/* ----- 結束逛攤 ----- */
function mkEnd(){
  const M=S.mk;
  if(M.expelled)return mkExpelled();
  M.phase='trade';M.picks=[];mkTrade();
}
function mkExpelled(){
  const M=S.mk,p=S.people.find(x=>x.id===M.sender);
  const lost={};['water','food','coins'].forEach(k=>{lost[k]=Math.floor(M.carry[k]/2);M.carry[k]-=lost[k]});
  S.water+=M.carry.water;S.food+=M.carry.food;S.coins+=M.carry.coins;
  p.sanity=clamp(p.sanity-15,0,100);p.weak=1;M.tier='none';M.result={expelled:true};
  render();
  mkStage(`<div class="card lit"><div class="tag">重傷退場</div><h2>被衛兵架出市集</h2><p>${M.why}</p>
  <p>沒有人迷失，但是今晚的收穫全沒了。${p.name}帶著瘀青回來，心理 −15、失去一半籌碼（水 ${lost.water}、食物 ${lost.food}、代幣 ${lost.coins}），戰力 −1（持續到明天早上）。</p>
  <p class="mute">市集的規約不是在刁難你。它想測的，是你有沒有被好奇、傲慢或衝動帶著走。</p>
  <button class="btn" onclick="G.mkReveal()">看看面具下的真相</button></div>`);
}

/* ----- 交易 ----- */
const QUOTES={fair:['公道價',3],low:['偏低價',2],high:['偏高價',4]};
function mkTrade(){
  const M=S.mk,pts=carryPts(M.carry);
  const need=M.picks.reduce((t,p)=>t+QUOTES[p.q][1],0);
  const cards=M.npcs.map((st,i)=>{
    if(st.closed)return '';
    const n=npcOf(st),L=lvl(st.mood),pk=M.picks.find(p=>p.i===i);
    return `<div class="stradecard ${pk?'on':''}"><button class="stall ${pk?'on':''}" onclick="G.mkPick(${i})"><div class="mini">${maskedAvatar(FACES[st.face].av,st.mask)}</div><div class="sb"><b>${n.name}</b><span class="voice">${n.voice}</span><span class="lv l${L}">${LVL[L]}</span></div></button>
    ${pk?`<div class="pills">${Object.entries(QUOTES).map(([k,[l,c]])=>`<button class="pill ${pk.q===k?'on':''}" onclick="G.mkQ(${i},'${k}')">${l}（${c} 點）</button>`).join('')}</div>
    <div class="pills"><button class="pill ${pk.ins?'on':''}" onclick="G.mkProt(${i},'ins')">先驗貨</button><button class="pill ${pk.split?'on':''}" onclick="G.mkProt(${i},'split')">分批付款</button></div>`:''}</div>`}).join('');
  mkStage(`${gd('最多挑 3 位交易夥伴。每位選一種報價：公道、偏低、偏高。「先驗貨」能識破短斤少兩；「分批付款」能減少被騙的損失。好感太低的人不想和你做生意。')}
  <div class="card lit"><div class="tag">交易</div><h2>挑最多 3 位夥伴</h2>
  <p>你的預算：<b>${pts}</b> 點。已選 ${M.picks.length}/3 位，預計付出 <b>${need}</b> 點${need>pts?'<span class="flag">（預算不夠）</span>':''}。</p>
  <div class="trades">${cards||'<p class="mute">所有攤位都收了。</p>'}</div>
  <div class="row"><button class="btn" ${need>pts?'disabled':''} onclick="G.mkDeal()">${M.picks.length?'握手成交':'不交易，直接離開'}</button></div></div>`);
}
G.mkPick=i=>{const M=S.mk,k=M.picks.findIndex(p=>p.i===i);if(k>=0)M.picks.splice(k,1);else if(M.picks.length<3)M.picks.push({i,q:'fair',ins:false,split:false});else G.toast('最多只能挑 3 位。');mkTrade()};
G.mkQ=(i,q)=>{S.mk.picks.find(p=>p.i===i).q=q;mkTrade()};
G.mkProt=(i,k)=>{const p=S.mk.picks.find(x=>x.i===i);p[k]=!p[k];mkTrade()};
function resolveTrade(p){
  const M=S.mk,st=M.npcs[p.i],n=npcOf(st),L=lvl(st.mood),pay=QUOTES[p.q][1];
  const r={st,n,q:p.q,ins:p.ins,split:p.split,ok:false,spot:false,tail:false,paid:0,g:0,text:'',refused:false};
  if(L===0){r.refused=true;r.text=`${n.name}看了你一眼：「今天不想跟你做生意。」`;return r}
  r.paid=pay;
  if(n.kind==='honest'){
    const lowOK=n.id==='bell'||n.id==='crane'||L>=2;
    if(p.q==='fair'){r.g=5;r.ok=true;r.text='他照約交貨，數量沒有短少。'}
    else if(p.q==='low'){
      if(n.id!=='abacus'&&lowOK){r.g=4;r.ok=true;r.text='他嘆了口氣，還是答應了：「這個價有點勉強。」'}
      else{r.refused=true;r.paid=0;r.text=n.id==='abacus'?'「數字不對，不成交。」':'「這個價，我虧本。」'}
    }else{r.g=6;r.ok=true;r.text='他很高興，多給了你一些。'}
    if(r.ok&&L>=2){r.g+=1;r.text+=' 好感夠，他又多給了一點。'}
    if(r.ok&&L>=3){r.g+=1}
    if(r.ok&&p.ins)r.text+=' 你先驗了貨，一切如他所說。';
  }else if(n.kind==='snob'){
    if(p.q==='low'){r.refused=true;r.paid=0;r.text='「親愛的~這個價錢是在侮辱我嗎~」'}
    else if(p.q==='fair'){if(L>=2){r.g=5;r.ok=true;r.text='「好吧~看在你這麼有誠意~」'}else{r.g=3;r.text='「親愛的，這個價錢只配這麼多~」他只給了一半的貨。'}}
    else{r.g=L>=3?7:6;r.ok=true;r.text='「哎呀~出手真大方~」他給得很足。'}
  }else if(n.kind==='fraud'){
    if(p.ins){r.spot=true;r.paid=0;r.text='你堅持先驗貨。他支支吾吾，貨果然對不上。你收手了，沒有損失。'}
    else{r.g=2;r.paid=p.split?Math.floor(pay/2):pay;r.text=p.split?'他給的貨短少一大半。幸好你分批付款，只損失了一半。':'拿到手的貨短斤少兩，還被調了包。'}
  }else{
    r.g=4;r.tail=true;r.text='成交了。但離開時，你總覺得背後有人跟著……';M.tail=true;
  }
  if(r.ok&&L>=3&&n.token)M.tokens.push(n.token);
  return r;
}
G.mkDeal=()=>{
  const M=S.mk;M.results=M.picks.map(resolveTrade);
  M.results.forEach(r=>{spend(M.carry,r.paid);const b=BUNDLE[Math.min(8,r.g)]||{};r.bundle=b;Object.entries(b).forEach(([k,v])=>{S[k]+=v})});
  S.water+=M.carry.water;S.food+=M.carry.food;S.coins+=M.carry.coins;
  if(M.tail)S.flags.monsterUp=(S.flags.monsterUp||0)+6;
  M.successes=M.results.filter(r=>r.ok).length;
  render();
  const nm={water:'水',food:'食物',coins:'代幣'};
  mkStage(`<div class="card lit"><div class="tag">交易結果</div><h2>握手之後</h2>
  ${M.results.length?M.results.map(r=>`<div class="sumrow"><div class="mini">${maskedAvatar(FACES[r.st.face].av,r.st.mask)}</div><div><b>${r.n.name}</b>　<span class="stat">${QUOTES[r.q][0]}${r.ins?'・先驗貨':''}${r.split?'・分批付款':''}</span><p>${r.text}</p><div class="fx">${Object.entries(r.bundle).map(([k,v])=>`<span class="chip up">${nm[k]} +${v}</span>`).join('')}${r.paid?`<span class="chip down">付出 ${r.paid} 點</span>`:''}</div></div></div>`).join(''):'<p class="mute">你沒有和任何人交易。</p>'}
  ${M.tail?'<div class="note bad">有人尾隨你回到了安全屋。今晚的怪物強度 +6。</div>':''}
  <p>成功交易 <b>${M.successes}</b> 筆。</p><button class="btn" onclick="G.mkRewards()">結算市集</button></div>`);
};

/* ----- 結算與獎勵 ----- */
const MTITLES=['looks','fair','mask','keeper'];
const UNIQUES=[{id:'aqua',name:'地下水脈圖',desc:'每天清晨自動 +2 水，水荒基本解決。'},{id:'guardpact',name:'市集守衛契約',desc:'夜襲戰力永久 +8。'},{id:'core',name:'暖爐核心',desc:'生活品質立刻 +20，且每日不再下滑。'},{id:'forecast',name:'夜襲預報',desc:'傍晚看到的怪物強度就是當晚的準確強度，不再有浮動；夜襲戰力 +3。'}];
const TOKENTXT={lifesaver:['急救藥包','擋下一次迷失'],plate:['加固板','房門立刻 +1 級'],coupon:['折扣券','商店購物半價一次'],intel:['情報','今晚怪物強度 −5'],charm:['平安符','全員心理 +10'],ledger:['帳本','每天清晨代幣 +1']};
G.mkRewards=()=>{
  const M=S.mk;
  const trust=M.npcs.filter(st=>lvl(st.mood)>=3).length;
  let tier='none';
  if(M.successes>=3&&trust>=2&&M.viol===0)tier='gold';else if(M.successes>=3)tier='silver';else if(M.successes>=2)tier='bronze';
  M.tier=tier;
  const base={bronze:{water:2,food:2},silver:{water:3,food:3,coins:2},gold:{water:3,food:3,coins:2}}[tier]||{};
  Object.entries(base).forEach(([k,v])=>{S[k]+=v});
  const toks=[...new Set(M.tokens)];
  toks.forEach(t=>{
    if(t==='lifesaver')S.items.lifesaver=(S.items.lifesaver||0)+1;
    if(t==='plate')S.door=Math.min(MAXDOOR,S.door+1);
    if(t==='coupon')S.coupon=1;
    if(t==='intel')S.flags.monsterDown+=5;
    if(t==='charm')alive().forEach(p=>p.sanity=clamp(p.sanity+10,0,100));
    if(t==='ledger')S.items.ledger=1;
  });
  render();
  const TN={none:'空手而歸',bronze:'銅級',silver:'銀級',gold:'金級'};
  const nm={water:'水',food:'食物',coins:'代幣'};
  M.needTitles=tier==='gold'?2:tier==='silver'?1:0;M.titleSel=[];
  mkStage(`<div class="card lit"><div class="tag">市集結算</div><h2>${TN[tier]}</h2>
  <p>成功交易 ${M.successes} 筆，好感達「信任」的攤主 ${trust} 位，違規 ${M.viol} 次，抓到破綻 ${M.exposedCount} 次。</p>
  ${tier==='none'?'<p class="mute">這次沒有達到門檻（至少成功 2 筆）。你還是記住了很多事，接下來看看面具下的真相。</p>':`<div class="fx">${Object.entries(base).map(([k,v])=>`<span class="chip up">${nm[k]} +${v}</span>`).join('')}</div>`}
  ${toks.length?`<h3>信物（只在這一局生效）</h3>${toks.map(t=>`<div class="reveal"><div><p><b>${TOKENTXT[t][0]}</b>：${TOKENTXT[t][1]}</p></div></div>`).join('')}`:''}
  <p class="mute small">金級條件：成功 3 筆、至少 2 位攤主好感達「信任」、沒有違規。</p>
  <button class="btn" onclick="G.mkNextReward()">繼續</button></div>`);
};
G.mkNextReward=()=>{
  const M=S.mk;
  if(M.needTitles>0)return mkTitlePick();
  if(M.tier==='gold'&&!M.uniquePicked)return mkUniquePick();
  G.mkReveal();
};
function mkTitlePick(){
  const M=S.mk;
  mkStage(`<div class="card lit"><div class="tag">獲得稱號</div><h2>選擇 ${M.needTitles} 個稱號</h2><p class="mute">稱號整局有效，而且會永久解鎖，之後每局開始前都可以裝備。</p>
  <div class="shop">${MTITLES.map(id=>{const t=TITLES.find(x=>x.id===id),on=M.titleSel.includes(id);return `<div class="titem ${on?'on':''}"><div><b>${t.name}</b><p>${t.eff}</p></div><button class="btn ghost" onclick="G.mkTitleSel('${id}')">${on?'取消':'選擇'}</button></div>`}).join('')}</div>
  <button class="btn" ${M.titleSel.length===M.needTitles?'':'disabled'} onclick="G.mkTitleOk()">確定</button></div>`);
}
G.mkTitleSel=id=>{const M=S.mk,i=M.titleSel.indexOf(id);if(i>=0)M.titleSel.splice(i,1);else if(M.titleSel.length<M.needTitles)M.titleSel.push(id);mkTitlePick()};
G.mkTitleOk=()=>{const M=S.mk;M.titleSel.forEach(id=>{if(!S.titles.includes(id))S.titles.push(id);if(!S.marketTitles.includes(id))S.marketTitles.push(id)});M.needTitles=0;G.toast('已獲得稱號：'+M.titleSel.map(tname).join('、'));G.mkNextReward()};
function mkUniquePick(){
  mkStage(`<div class="card lit"><div class="tag">金級獎勵</div><h2>選 1 個獨特功能</h2><p class="mute">這個功能整局有效，會對後面的日子有質的提升。</p>
  <div class="shop">${UNIQUES.map(u=>`<div class="titem"><div><b>${u.name}</b><p>${u.desc}</p></div><button class="btn ghost" onclick="G.mkUnique('${u.id}')">選擇</button></div>`).join('')}</div></div>`);
}
G.mkUnique=id=>{
  S.items[id]=1;if(id==='core')S.comfort=clamp(S.comfort+20,0,100);
  S.mk.uniquePicked=id;render();G.toast('獲得：'+UNIQUES.find(u=>u.id===id).name);G.mkNextReward();
};

/* ----- 揭面具與反思 ----- */
const REFLECT_OPTS=["多一個判斷依據","多一個偏見","兩者都有可能，看我怎麼用","我還不確定"];
G.mkReveal=()=>{
  const M=S.mk;M.phase='reveal';
  const picksI=M.picks.map(p=>p.i);
  const cards=M.npcs.map((st,i)=>{
    const n=npcOf(st),F=FACES[st.face],L=lvl(st.mood),r=(M.results||[]).find(x=>x.st===st);
    let act='你沒有找他交易。';
    if(st.exposed)act='你抓到他的破綻，他被迫收攤。';
    else if(r){act=r.refused?'你想和他交易，但他今天不想做生意。':r.tail?'你和他成交，他卻尾隨你回到了安全屋。':r.spot?'你堅持先驗貨，識破了他。':r.ok?'你和他成交，他守約交貨。':'你和他成交，但貨有問題。'}
    const key=st.key||(n.T.source&&n.T.source.c)||'你沒有聽到足夠的線索。';
    return `<div class="sumrow nl" style="animation-delay:${i*.5}s"><div class="mini">${avatar(F.av)}</div><div><b>${n.name}</b>　<span class="stat">${KINDTXT[n.kind]}</span>
    <p>面具下是：<b>${F.desc}</b>。聲音是「${n.voice}」。</p><p>關鍵線索：${key}</p><p class="mute small">你給的好感：${LVL[L]}。${act}</p></div></div>`}).join('');
  const hitPicks=M.picks.filter(p=>credible(npcOf(M.npcs[p.i]))).length;
  const mkHit=hitPicks+M.exposedCount,mkTot=M.picks.length+M.exposedCount;
  const cat=S.decisions.filter(d=>d.day&&d.day<=2);
  const catHit=cat.filter(d=>((d.v.truth==='good'||d.v.truth==='ok')&&d.choice!=='ignore')||((d.v.truth==='thief'||d.v.truth==='killer')&&d.choice==='ignore')).length;
  const pc=(a,b)=>b?Math.round(a/b*100):0;
  const mp=pc(mkHit,mkTot),cp=pc(catHit,cat.length);
  S.mkSummary={tier:M.tier,mkHit,mkTot,catHit,catTot:cat.length};
  let verdict;
  if(!mkTot||!cat.length)verdict='資料不夠多，沒辦法比較。';
  else if(mp>=cp)verdict='今天比較準：拿掉外貌後，你判斷得更準。';
  else{
    const bad=M.picks.map(p=>M.npcs[p.i]).find(st=>!credible(npcOf(st)));
    verdict='今天沒有比較準。'+(bad?` 你選了${npcOf(bad).name}。讓你放下戒心的，可能是這句話：${(npcOf(bad).T.news||npcOf(bad).T.source).t}`:'你選的人都可信，但被冷落或冤枉的人，也可能是你錯過的朋友。');
  }
  mkStage(`<div class="card lit"><div class="tag">揭面具</div><h2>時鐘響了，面具一張一張掉下來</h2>
  <p class="mute">面具的圖案是隨機的，和可信度無關。真正的線索，是他們說過的話。</p>${cards}</div>
  <div class="card"><div class="tag">對照</div><h2>你的判斷準不準？</h2>
  <div class="grid3"><div class="kpi"><b>${M.picks.length?hitPicks+' / '+M.picks.length:'—'}</b><span>你挑的交易夥伴，實際可信的有幾位</span></div>
  <div class="kpi"><b>${cat.length?pc(catHit,cat.length)+'%':'—'}</b><span>貓眼（前兩天，看得到外表）命中率 ${catHit}/${cat.length}</span></div>
  <div class="kpi"><b>${mkTot?mp+'%':'—'}</b><span>市集（只聽語氣）命中率 ${mkHit}/${mkTot}</span></div></div>
  <p>${verdict}</p></div>
  <div class="card"><div class="tag">想一想</div><h2>如果今天看得到臉，會多一個判斷依據，還是多一個偏見？</h2>
  <div class="pills">${REFLECT_OPTS.map((o,i)=>`<button class="pill ${M.rf===i?'on':''}" onclick="G.mkRf(${i})">${o}</button>`).join('')}</div>
  <textarea id="mkRfTxt" placeholder="也可以寫下你的想法（選填）" oninput="S.mk.rfTxt=this.value">${M.rfTxt||''}</textarea>
  <div class="row"><button class="btn" ${M.rf===undefined?'disabled':''} onclick="G.mkRfSend()">送出</button></div>
  <div id="mkFb"></div>
  <details><summary>班級討論題</summary><ul><li>哪一句話讓你相信他？</li><li>你什麼時候發現自己在看口氣，不是看臉？</li><li>聲音很兇、聲音很甜的人，面具下和你想的一樣嗎？</li></ul></details>
  <button class="btn" onclick="G.mkFinish()">回到安全屋</button></div>`);
};
G.mkRf=i=>{S.mk.rf=i;const t=$('#mkRfTxt');S.mk.rfTxt=t?t.value:S.mk.rfTxt;G.mkReveal();window.scrollTo({top:document.body.scrollHeight})};
G.mkRfSend=()=>{
  const M=S.mk;const FB=['你覺得長相可以多一個資訊。想想今天的 6 位：聲音很兇的人，面具下可能是溫和的長輩；聲音很甜的人，可能是疲倦的大叔。長相能提供的資訊，可能比你預期的少。','你覺得看到臉容易形成成見。今天有人被你放下成見，也有人因為溫柔的聲音讓你放下警戒。成見不只來自臉，也來自聲音與語氣。看見這一點，就是反思的開始。','這個答案很誠實。長相是一種資訊，也可能是一種預設。能一邊看，一邊檢查自己有沒有被預設帶著走，就是這個遊戲想練的事。','不確定也沒關係。下一次在貓眼前，可以試試：先看他做了什麼、說了什麼，最後才看他長什麼樣。'];
  const t=M.rfTxt||'';const kw=(t.match(/臉|外表|長相|面具|偏見|第一印象|聲音|語氣|刻板/)||[])[0];
  $('#mkFb').innerHTML=`<div class="reveal"><div><p><b>回饋</b></p><p>${FB[M.rf]}</p>${kw?`<p>你提到了「${kw}」，這是個很具體的觀察。可以和同學分享，你是在哪一刻發現的？</p>`:''}</div></div>`;
};
G.mkFinish=()=>{S.mk=null;S.mkDone=true;render();tick();G.next()};
