/* ===== 引導、存檔、稱號、開始畫面 ===== */
const store={
  get(k){try{return localStorage.getItem(k)}catch(e){return null}},
  set(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}},
  del(k){try{localStorage.removeItem(k)}catch(e){}}
};
const SAVE_KEY='wf_save_v5',PROF_KEY='wf_profile_v5';
let PROF={unlocked:[],equipped:[],guide:true};
try{const r=store.get(PROF_KEY);if(r)PROF=Object.assign(PROF,JSON.parse(r))}catch(e){}
const saveProf=()=>store.set(PROF_KEY,JSON.stringify(PROF));
const HT=id=>!!(S&&S.titles&&S.titles.includes(id));
const gd=t=>`<div class="guide"><b>引導</b>${t}</div>`;
function applyGuide(){document.body.classList.toggle('noguide',!PROF.guide)}
G.toggleGuide=()=>{PROF.guide=!PROF.guide;saveProf();applyGuide();document.querySelectorAll('.gbtn').forEach(b=>{b.classList.toggle('on',!!PROF.guide);b.textContent='引導：'+(PROF.guide?'開':'關')})};
let toastT=null;
G.toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true},3800)};

/* ----- 稱號 ----- */
const TITLES=[
{id:'looks',name:'看人先看事',eff:'貓眼每天的第一位訪客，會自動先問話（多一條行為線索）',cond:'無臉市集獲得銀牌以上'},
{id:'fair',name:'公道人',eff:'每次事件與交易，代幣 +1',cond:'無臉市集獲得銀牌以上'},
{id:'mask',name:'面具之下',eff:'全員心理流失 −25%',cond:'無臉市集獲得金牌'},
{id:'keeper',name:'守約者',eff:'遞物資給友善訪客時，40% 機會多送 1 水 1 食物當回禮',cond:'無臉市集獲得金牌'},
{id:'nolook',name:'不以貌取人',eff:'外貌問答答對時，代幣額外 +1',cond:'通關，且貓眼決策沒有被外表影響（至少遇到 6 位訪客）'},
{id:'neighbor',name:'好鄰居',eff:'最後一夜，每位回來幫忙的人戰力額外 +2',cond:'單局遞出物資給 3 位以上訪客'},
{id:'hostel',name:'收容所長',eff:'開局房間直接是 Lv2（可住 4 人）',cond:'單局收留 3 位以上訪客'},
{id:'quizmaster',name:'答題達人',eff:'開局代幣 +3',cond:'單局外貌問答答對率 85% 以上（至少 20 題）'},
{id:'iron',name:'鐵門',eff:'開局房門直接是 Lv1',cond:'單局房門升到最高等級'},
{id:'calm',name:'鎮定',eff:'開局全員心理 +10',cond:'通關，且全程沒有人崩潰'},
{id:'medicfriend',name:'急救之友',eff:'開局附贈 1 個醫療包',cond:'單局治療 3 位以上的傷者'},
{id:'bossbreaker',name:'首領終結者',eff:'開局附贈一把短刀',cond:'擊退第七夜的首領'}
];
const tname=id=>(TITLES.find(t=>t.id===id)||{}).name||id;
function applyTitleStart(){
  if(HT('hostel'))S.cap=4;
  if(HT('iron'))S.door=1;
  if(HT('calm'))S.people.forEach(p=>p.sanity=clamp(p.sanity+10,0,100));
  if(HT('medicfriend'))S.medkits+=1;
  if(HT('bossbreaker'))S.items.knife=1;
  if(HT('quizmaster'))S.coins+=3;
}
G.evalTitles=(win,mistakes,acc)=>{
  const st=S.stats,gain=[];
  const ck={nolook:win&&S.decisions.length>=6&&mistakes===0,neighbor:st.gave>=3,hostel:st.joined>=3,
    quizmaster:S.quizTotal>=20&&acc>=85,iron:(S.maxDoor||0)>=MAXDOOR,calm:win&&S.madCount===0,
    medicfriend:st.healed>=3,bossbreaker:win};
  (S.marketTitles||[]).forEach(id=>{ck[id]=true});
  for(const id in ck)if(ck[id]&&!PROF.unlocked.includes(id)){PROF.unlocked.push(id);gain.push(id)}
  saveProf();return gain;
};
G.titles=()=>{
  stage(`<div class="card lit"><div class="tag">稱號</div><h2>開局前，最多裝備 2 個稱號</h2>
  <p class="mute">稱號依你的表現解鎖，效果整局有效。換不同的稱號，每一局的玩法會不太一樣。</p>
  ${gd('稱號靠遊戲中的行為解鎖，例如多收留、多幫助別人、答對問題。解鎖後在這裡裝備。')}
  <div class="shop">${TITLES.map(t=>{const un=PROF.unlocked.includes(t.id),on=PROF.equipped.includes(t.id);
    return `<div class="titem ${on?'on':''} ${un?'':'lock'}"><div><b>${t.name}</b><p>${t.eff}</p><p>${un?'已解鎖':'解鎖條件：'+t.cond}</p></div><button class="btn ghost" ${un?'':'disabled'} onclick="G.equip('${t.id}')">${on?'卸下':(un?'裝備':'未解鎖')}</button></div>`}).join('')}</div>
  <button class="btn" onclick="G.intro()">返回</button></div>`);
};
G.equip=id=>{
  const i=PROF.equipped.indexOf(id);
  if(i>=0)PROF.equipped.splice(i,1);
  else{if(PROF.equipped.length>=2){G.toast('最多裝備 2 個稱號，請先卸下一個。');return}PROF.equipped.push(id)}
  saveProf();G.titles();
};

/* ----- 存檔 / 讀檔 ----- */
let CP=null;
G.cp=label=>{
  const c=Object.assign({},S);['qq','q','ev','v'].forEach(k=>{delete c[k]});
  CP=JSON.stringify({ver:5,uid:UID,label,S:c});store.set(SAVE_KEY,CP);
};
function cpInfo(str){try{const o=JSON.parse(str);return {day:o.S.day,label:o.label,alive:o.S.people.filter(p=>p.alive).length}}catch(e){return null}}
G.saveNow=()=>{
  if(!CP){G.toast('第一天開始後才有進度可以存。');return}
  const ok=store.set(SAVE_KEY,CP),i=cpInfo(CP);
  G.toast(ok?`已存檔：第 ${i.day} 天${i.label==='dusk'?'傍晚':'清晨'}。下次按「繼續遊戲」會回到這裡。`:'這個瀏覽器不允許存檔，請改用「存檔碼」。');
};
function loadFrom(str){
  let o;try{o=JSON.parse(str)}catch(e){return false}
  if(!o||o.ver!==5||!o.S||!o.S.people)return false;
  S=o.S;setMode(S.mode||'full');UID=o.uid||UID;S.notes=[];S.titles=S.titles||[];S.stats=S.stats||{gave:0,joined:0,healed:0};
  CP=str;store.set(SAVE_KEY,str);$('#sheet').hidden=true;render();
  if(o.label==='dusk'){S.cur='dusk';showDusk()}else{S.step=0;G.next()}
  return true;
}
G.continue=()=>{const s=store.get(SAVE_KEY);if(!s||!loadFrom(s))G.toast('找不到可以讀取的存檔。')};
const enc=str=>{const b=new TextEncoder().encode(str);let bin='';b.forEach(x=>{bin+=String.fromCharCode(x)});return btoa(bin)};
const dec=code=>{const bin=atob(code.trim());const b=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return new TextDecoder().decode(b)};
G.codeSheet=()=>{
  $('#sheet').hidden=false;
  $('#sheet').innerHTML=`<div class="card"><h2>存檔碼</h2>
  <p class="mute">如果瀏覽器不能存檔（例如無痕視窗），可以把存檔碼複製起來，下次貼回來繼續。</p>
  <h3>目前進度的存檔碼</h3>
  <textarea id="codeOut" readonly>${CP?enc(CP):'（第一天開始後才有）'}</textarea>
  <div class="row"><button class="btn ghost" onclick="G.copyCode()">複製存檔碼</button></div>
  <h3>貼上存檔碼讀取</h3><textarea id="codeIn" placeholder="把存檔碼貼在這裡"></textarea>
  <div class="row"><button class="btn" onclick="G.loadCode()">讀取</button><button class="btn ghost" onclick="$('#sheet').hidden=true">關閉</button></div></div>`;
};
G.copyCode=()=>{const e=$('#codeOut');e.focus();e.select();try{navigator.clipboard.writeText(e.value).then(()=>G.toast('已複製存檔碼。'),()=>G.toast('請手動複製已選取的文字。'))}catch(x){G.toast('請手動複製已選取的文字。')}};
G.loadCode=()=>{try{const s=dec($('#codeIn').value);if(!loadFrom(s))G.toast('這個存檔碼不正確。')}catch(e){G.toast('這個存檔碼不正確。')}};

/* ----- 開始畫面 ----- */
G.setModeSel=k=>{G.modeSel=k;setMode(k);G.intro()};
G.intro=()=>{
  S=null;render();setMode(G.modeSel||'full');
  const sv=store.get(SAVE_KEY),info=sv&&cpInfo(sv);
  stage(`
<div class="card hero lit"><img class="cover" src="${UIIMG.cover}" alt="全民穿越外貌求生封面"><div class="sub">${MODE.days} 日生存 · 互動體驗 ${MODE.time}</div>
<h1>全民穿越外貌求生</h1><p class="tagline">只有不以貌取人才能活下來</p>
${typeof classBadge==='function'?classBadge():''}<div class="modes">${Object.values(MODES).map(m=>`<button class="mode${m.key===MODE.key?' on':''}" onclick="G.setModeSel('${m.key}')"><b>${m.name}</b><span>${m.desc}</span><small>${m.time}</small></button>`).join('')}</div>
<p>你睜開眼，發現自己站在一間陌生的小房間。面板在眼前亮起：這裡是「安全屋」。只要門窗沒被打破，裡面的人就不會受傷。</p>
<p>每到夜晚，怪物會來敲門，而且一晚比一晚強。接駁艙會在第 ${DAYS+1} 天清晨抵達。你要撐過${CN[DAYS]}個夜晚。最後一夜，會有遠比怪物更強大的首領降臨，光靠你一個人，絕對撐不過去。</p>
<div class="rules">
<div class="rule"><b>貓眼</b>門外會有陌生人求助，你只能從貓眼看到外表和行為。開門、遞物資、不理，由你決定；放進來的，可能是朋友，也可能是小偷或殺手。</div>
<div class="rule"><b>水與食物</b>每個人都會口渴、肚子餓。缺水兩天、缺糧三天就會迷失。外出與戰鬥消耗更大。</div>
<div class="rule"><b>心理與受傷</b>心理每天掉得更快。崩潰的人會傷人、浪費糧食、甚至開門跑掉。被怪物打傷若沒治療，也會迷失。</div>
<div class="rule"><b>外貌問答</b>每天 4 題，答對有代幣，答錯有懲罰。</div>
<div class="rule"><b>代幣</b>問答、事件、賣物資都能賺。用來升級房門、擴建房間、買床鋪、醫療包與武器。</div>
<div class="rule"><b>最後一夜</b>首領要靠你收留的房客，以及被你幫助過、願意回來的人，一起抵禦。</div>
</div>

<div class="row">
<button class="btn" onclick="G.begin()">新遊戲</button>
${info?`<button class="btn ghost" onclick="G.continue()">繼續遊戲（第 ${info.day} 天${info.label==='dusk'?'傍晚':'清晨'}，留下 ${info.alive} 人）</button>`:''}
<button class="btn ghost" onclick="G.titles()">稱號${PROF.equipped.length?'（已裝備 '+PROF.equipped.length+'）':''}</button>
<button class="btn ghost gbtn${PROF.guide?' on':''}" onclick="G.toggleGuide()">引導：${PROF.guide?'開':'關'}</button>
<button class="btn ghost" onclick="G.codeSheet()">存檔碼</button>
</div>
${info?'<p class="mute small">開始新遊戲後，進入第一天時會覆蓋原本的存檔。</p>':''}
<details><summary>給老師與帶領者</summary>
<ul>
<li><b>時間：</b>完整版約 30 分鐘（7 天）、標準版約 20 分鐘（5 天，無市集）、極速版約 12 分鐘（3 天）；每天 4 題外貌問答；建議再留 5–10 分鐘做結算討論。</li>
<li><b>場域：</b>友善校園週、班會課、彈性學習、通識課、校園展覽攤位，皆可直接開啟，不需要註冊或安裝。</li>
<li><b>玩法：</b>單人手機／電腦皆可。課堂建議 3–4 人一組共用一台裝置，每次「貓眼」決策先討論再選。</li>
<li><b>無臉市集：</b>第 3 天固定出現的小關卡（約 4 分鐘）：全場戴面具、只能靠說話與行為判斷，結束後揭開面具對照第一印象。</li>
<li><b>情境題：</b>每天 1 題（共 7 題），沒有扣分；答完會說明較能兼顧安全與尊重的做法，答案會用來調整結算頁推薦的真人故事。</li>
<li><b>前後測與結算：</b>開局與結尾各有 4 題想法小調查（沒有對錯、不計分）；結算頁會顯示「判斷特徵」、根據公開資料改編的真人故事（分四層逐步打開），以及可交給老師的匿名結算碼。</li>
<li><b>存檔：</b>每天清晨與傍晚自動存檔，按「繼續遊戲」就能接續；瀏覽器不能存檔時，可用「存檔碼」。</li>
<li><b>引導：</b>右上角「引導」開關，開啟時每個畫面都有一行提示，適合第一次玩的學生；熟悉後可關閉。</li>
<li><b>備課：</b>不需要準備。遊戲最後的結算頁面已附討論題與帶領提示。</li>
<li><b>提醒：</b>討論時請聚焦在「我們怎麼判斷、怎麼對待」，不要點名班上同學的外貌。</li>
</ul></details>
</div>`);
};
