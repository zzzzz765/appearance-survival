const CLOUD_URL='https://script.google.com/macros/s/AKfycbxf55GKvvfBe0_8Ggqqrg5KSeqcFEkFMNEWoHuvTTVQ-i3sIb19xwdyPHAFmMFbu8ZL/exec';/* ← 部署 Apps Script 後，把 /exec 網址貼在這裡（見 cloud/Code.gs）。留空＝不啟用課堂功能 */
/* ===== 課堂功能：學生加入／交件，老師開班／查看（驗證全部在後端） ===== */
const CL={room:'',nick:'',label:'',token:'',sent:false};
try{const o=JSON.parse(localStorage.getItem('wf_class')||'null');if(o&&o.room){CL.room=o.room;CL.nick=o.nick||'';CL.label=o.label||'';CL.token=o.token||''}}catch(e){}
const escH=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cloudOn=()=>!!CLOUD_URL;
async function cloud(req){
  if(!CLOUD_URL)return {ok:false,err:'off'};
  try{const r=await fetch(CLOUD_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(req)});return await r.json()}
  catch(e){return {ok:false,err:'net'}}
}
const ERRTXT={no_room:'找不到這個房間代碼，或房間已關閉。',auth:'房間代碼或管理碼不正確。',locked:'輸入錯誤次數太多，請 15 分鐘後再試。',rate:'操作太頻繁，請稍後再試。',net:'連不上課堂伺服器，請檢查網路。',off:'課堂功能尚未啟用。',busy:'伺服器忙碌，請再試一次。',full:'這個房間的資料已滿。',too_big:'資料太大。',server:'伺服器發生問題，請稍後再試。',session:'房間連線已失效，請重新加入房間。',duplicate:'這份遊戲結果已經送出過了。'};
const errMsg=r=>ERRTXT[r&&r.err]||'發生問題，請再試一次。';
const normC=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');

/* ----- 學生端 ----- */
G.classSheet=()=>{
  const sh=$('#sheet');sh.hidden=false;
  sh.innerHTML=`<div class="card"><h2>加入房間</h2>
  <p class="mute">輸入老師給的房間代碼。只會送出匿名的結算數據，不需要真實姓名。</p>
  <label class="fld">房間代碼<input id="clRoom" maxlength="8" autocomplete="off" placeholder="例如 K7M2QX" value="${escH(CL.room)}"></label>
  <label class="fld">暱稱（可用代號）<input id="clNick" maxlength="20" autocomplete="off" placeholder="例如 小明 或 座號 12" value="${escH(CL.nick)}"></label>
  <div id="clMsg" class="mute small"></div>
  <div class="row"><button class="btn" onclick="G.classJoin()">加入</button>${CL.room?'<button class="btn ghost" onclick="G.classLeave()">離開房間</button>':''}<button class="btn ghost" onclick="$(\'#sheet\').hidden=true">取消</button></div></div>`;
};
G.classJoin=async()=>{
  const room=normC($('#clRoom').value),nick=$('#clNick').value.trim();
  if(room.length!==6){$('#clMsg').textContent='房間代碼是 6 個字。';return}
  $('#clMsg').textContent='確認中…';
  const r=await cloud({a:'join',room,nick});
  if(!r.ok){$('#clMsg').textContent=errMsg(r);return}
  CL.room=room;CL.nick=r.nick||nick||'匿名';CL.label=r.label||'';CL.token=r.token||'';
  try{localStorage.setItem('wf_class',JSON.stringify({room:CL.room,nick:CL.nick,label:CL.label,token:CL.token}))}catch(e){}
  $('#sheet').hidden=true;G.toast('已加入房間 '+room);G.intro();
};
G.classLeave=()=>{CL.room='';CL.nick='';CL.label='';CL.token='';try{localStorage.removeItem('wf_class')}catch(e){}$('#sheet').hidden=true;G.intro()};
function classBadge(){
  const st=(cloudOn()&&CL.room)?`<p class="mute small">已加入房間 <b>${escH(CL.room)}</b>${CL.label?'（'+escH(CL.label)+'）':''}・暱稱「${escH(CL.nick)}」。遊戲結束後會自動送出匿名結算。</p>`:'';
  return `<div class="row" style="margin:10px 0 0">${classBtn()}</div>${st}`;
}
function classBtn(){return `<button class="btn ghost" onclick="G.classMenu()">${CL.room&&cloudOn()?'房間：'+escH(CL.room):'房間（老師／學生）'}</button>`}
G.classMenu=()=>{
  const sh=$('#sheet');sh.hidden=false;
  sh.innerHTML=`<div class="card"><h2>房間</h2>
  <p class="mute">老師建立房間後，會得到<b>房間代碼</b>給學生；學生輸入房間代碼加入，遊戲結束後匿名結算會自動送給老師。</p>
  ${cloudOn()?'':'<p class="note">目前尚未連線到課堂伺服器（部署後端並填入 CLOUD_URL 後才能使用）。</p>'}
  <div class="roomchoice"><button class="rc" onclick="$('#sheet').hidden=true;G.teacher()"><b>創建房間</b><span>我是老師，要開一個房間</span></button>
  <button class="rc" onclick="G.classSheet()"><b>加入房間</b><span>我是學生，有房間代碼</span></button></div>
  <div class="row"><button class="btn ghost" onclick="$('#sheet').hidden=true">關閉</button></div></div>`;
};
function cloudPayload(){
  const I=S.ins||{};
  return {v:1,mode:S.mode||'full',days:DAYS,win:!S.youDead,alive:S.people.filter(p=>p.alive).length,
    q:[S.quizRight,S.quizTotal],sc:I.scn?[I.scn.best,I.scn.n]:null,
    pre:typeof biasIdx==='function'?biasIdx(S.pre):null,post:typeof biasIdx==='function'?biasIdx(S.post):null,
    main:I.main||null,second:I.second||null,pt:(typeof personaCalc==='function'?personaCalc().code:null),dims:(I.dims||[]).map(d=>[d.k,d.lv])};
}
async function cloudSubmit(){
  if(!cloudOn()||!CL.room||CL.sent||!S||!S.ins)return;
  CL.sent=true;
  const r=await cloud({a:'submit',room:CL.room,token:CL.token,data:cloudPayload()});
  const el=$('#clSent');if(el)el.textContent=r.ok?'已送出匿名結算給老師。':'送出失敗：'+errMsg(r);
  if(!r.ok)CL.sent=false;
}
G.cloudRetry=()=>cloudSubmit();
function cloudSentHtml(){return (cloudOn()&&CL.room)?`<p class="mute small" id="clSent">送出中…</p><button class="btn ghost" onclick="G.cloudRetry()">重新送出</button>`:''}


/* ----- 講解後測（學生端）：老師講解完後再做一次同樣的題目，只送出偏見指數 ----- */
function post2Html(){
  if(!(cloudOn()&&CL.room))return '';
  return `<div id="p2box"><div class="tag">講解後測</div><h2>老師講解完之後再按</h2><p class="mute small">遊戲結束不用再測。等老師講解完，再按下面的按鈕，把和遊戲前同樣的題目回答一次。老師會看到全班「遊戲前、講解後」的變化（匿名）。</p><div class="row"><button class="btn" id="p2btn" onclick="G.post2()">做講解後測</button></div><div id="p2msg" class="mute small"></div></div><hr>`;
}
G.post2=()=>{
  if(CL.p2done)return;
  const keep=$('#stage').innerHTML;
  showTest('post2',async a=>{
    const v=biasIdx(a);
    const r=await cloud({a:'post2',room:CL.room,token:CL.token,p2:v});
    stage(keep);
    const m=$('#p2msg'),b=$('#p2btn');
    if(r.ok||r.err==='duplicate'){CL.p2done=true;if(b)b.disabled=true;if(m)m.textContent=r.ok?'已送出，謝謝你。':'你已經送出過講解後測了。'}
    else if(m)m.textContent='送出失敗：'+(r.err==='no_result'?'請先等結算成功送出給老師，再按一次。':errMsg(r));
  });
};

/* ----- 老師端（?role=teacher） ----- */
const TC={room:'',adm:'',data:null};
G.teacher=()=>{
  S=null;try{render()}catch(e){}
  if(!cloudOn()){stage(`<div class="card lit"><h2>老師後台</h2><p class="mute">課堂功能尚未啟用。請依 <b>cloud/Code.gs</b> 開頭的步驟部署後端，並把網址填入 <b>07-zcloud.js</b> 的 CLOUD_URL。</p><button class="btn ghost" onclick="G.intro()">回到遊戲</button></div>`);return}
  stage(`<div class="card lit"><div class="tag">老師後台</div><h2>課堂管理</h2>
  <p class="mute">創建房間會產生兩組代碼：<b>房間代碼</b>給學生，<b>管理碼</b>只給你，查看結果需要兩者同時正確。驗證在伺服器端進行。</p>
  <label class="fld">房間名稱（選填，學生也看得到）<input id="tLabel" maxlength="30" placeholder="例如 二年三班 公民課"></label>
  <div class="row"><button class="btn" onclick="G.tcCreate()">創建房間</button></div><div id="tcNew"></div>
  <hr><h3>查看既有房間</h3>
  <label class="fld">房間代碼<input id="tRoom" maxlength="8" autocomplete="off"></label>
  <label class="fld">管理碼<input id="tAdm" type="password" autocomplete="off" placeholder="XXXX-XXXX-XXXX"></label>
  <div id="tMsg" class="mute small"></div>
  <div class="row"><button class="btn" onclick="G.tcLogin()">查看結果</button><button class="btn ghost" onclick="G.intro()">回到遊戲</button></div></div>`);
};
G.tcCreate=async()=>{
  $('#tcNew').innerHTML='<p class="mute small">建立中…</p>';
  const r=await cloud({a:'create',label:$('#tLabel').value.trim()});
  if(!r.ok){$('#tcNew').innerHTML=`<p class="bad-t">${escH(errMsg(r))}</p>`;return}
  $('#tcNew').innerHTML=`<div class="codebox"><div><span>房間代碼（給學生）</span><b id="cRoom">${escH(r.room)}</b></div><div><span>管理碼（只給你，只顯示這一次）</span><b id="cAdm">${escH(r.admin)}</b></div></div>
  <p class="mute small">請現在就抄下或複製管理碼：伺服器只存雜湊，遺失無法找回。資料保留 ${r.retainDays} 天。</p>
  <div class="row"><button class="btn ghost" onclick="G.tcCopy()">複製兩組代碼</button></div>`;
  $('#tRoom').value=r.room;$('#tAdm').value=r.admin;
};
G.tcCopy=()=>{const t=`房間代碼：${$('#cRoom').textContent}\n管理碼：${$('#cAdm').textContent}`;try{navigator.clipboard.writeText(t).then(()=>G.toast('已複製'))}catch(e){G.toast('請手動抄寫')}};
G.tcLogin=async()=>{
  const room=normC($('#tRoom').value),adm=normC($('#tAdm').value);
  $('#tMsg').textContent='查詢中…';
  const r=await cloud({a:'results',room,admin:adm});
  if(!r.ok){$('#tMsg').textContent=errMsg(r);return}
  TC.room=room;TC.adm=adm;TC.data=r;G.tcShow();
};
const avg=a=>{a=a.filter(x=>x!=null&&!isNaN(x));return a.length?a.reduce((t,v)=>t+v,0)/a.length:null};
const f1=v=>v==null?'—':v.toFixed(1);
G.tcShow=()=>{
  const d=TC.data,rows=d.rows,n=rows.length;
  rows.forEach(r=>{['pre','post','p2'].forEach(k=>{if(!(r.data[k]>0))r.data[k]=null})});
  const wins=rows.filter(r=>r.data.win).length;
  const acc=avg(rows.map(r=>r.data.q&&r.data.q[1]?r.data.q[0]/r.data.q[1]*100:null));
  const pre=avg(rows.map(r=>r.data.pre)),post=avg(rows.map(r=>r.data.post)),p2=avg(rows.map(r=>r.data.p2)),p2n=rows.filter(r=>r.data.p2!=null).length;
  const mainCnt={};rows.forEach(r=>{if(r.data.main)mainCnt[r.data.main]=(mainCnt[r.data.main]||0)+1});
  const ptCnt={};rows.forEach(r=>{if(r.data.pt)ptCnt[r.data.pt]=(ptCnt[r.data.pt]||0)+1});
  const lab=k=>(typeof NEEDTXT!=='undefined'&&NEEDTXT[k])||k||'—';
  const MN={full:'完整',std:'標準',fast:'極速'};
  stage(`<div class="card lit"><div class="tag">房間 ${escH(TC.room)}${d.open?'':'（已關閉）'}</div><h2>${escH(d.label||'課堂結果')}</h2>
  <div class="grid3"><div class="kpi"><b>${n}</b><span>已交件</span></div><div class="kpi"><b>${n?Math.round(wins/n*100):0}%</b><span>撐過全程</span></div><div class="kpi"><b>${acc==null?'—':Math.round(acc)+'%'}</b><span>外貌問答平均答對率</span></div></div>
  <h3>成效變化：偏見指數（1～5，越低表示把外貌連到危險／能力／距離的想法越少）</h3>
  <div class="tl3"><div><b>${f1(pre)}</b><span>遊戲前</span></div>${post!=null?`<div><b>${f1(post)}</b><span>遊戲後</span></div>`:''}<div><b>${p2n?f1(p2):'—'}</b><span>講解後（${p2n}／${n} 人）</span></div></div>
  <p class="mute small">講解後測由學生在結算頁、老師講解完後自行按「做講解後測」送出；按「重新整理」可看到最新人數。</p>
  <h3>最常見的判斷特徵</h3>
  ${Object.entries(mainCnt).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<p class="small">${v} 人・${escH(lab(k))}</p>`).join('')||'<p class="mute small">還沒有資料。</p>'}
  ${classAnalysisHtml(rows)}
  <h3>每位同學</h3><div class="tblw"><table class="tbl"><tr><th>暱稱</th><th>版本</th><th>結果</th><th>問答</th><th>情境</th><th>偏見 前→後→講解後</th><th>人格</th></tr>
  ${rows.map(r=>{const q=r.data.q||[0,0],s=r.data.sc;return `<tr><td>${escH(r.nick)}</td><td>${MN[r.data.mode]||'—'}</td><td>${r.data.win?'撐過':'未撐過'}</td><td>${q[0]}/${q[1]}</td><td>${s?s[0]+'/'+s[1]:'—'}</td><td>${f1(r.data.pre)}→${f1(r.data.post)}→${f1(r.data.p2)}</td><td>${escH(r.data.pt||'—')}</td></tr>`}).join('')}</table></div>
  <div class="row"><button class="btn" onclick="G.tcRefresh()">重新整理</button><button class="btn ghost" onclick="G.tcCsv()">下載 CSV</button>${d.open?'<button class="btn ghost" onclick="G.tcClose()">關閉房間（停止收件）</button>':''}<button class="btn ghost" onclick="G.teacher()">返回</button></div></div>`);
};
G.tcRefresh=async()=>{const r=await cloud({a:'results',room:TC.room,admin:TC.adm});if(r.ok){TC.data=r;G.tcShow()}else G.toast(errMsg(r))};
G.tcClose=async()=>{if(!confirm('關閉後學生就不能再交件，確定嗎？'))return;const r=await cloud({a:'close',room:TC.room,admin:TC.adm});if(r.ok){G.toast('已關閉');G.tcRefresh()}else G.toast(errMsg(r))};
G.tcCsv=()=>{
  const q=v=>{v=String(v==null?'':v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const head=['暱稱','時間','版本','天數','撐過','存活人數','問答對','問答總','情境對','情境總','前測偏見','後測偏見','講解後偏見','主要特徵','次要特徵','遊戲人格'];
  const lines=[head].concat(TC.data.rows.map(r=>{const d=r.data,qq=d.q||[],s=d.sc||[];return [r.nick,new Date(r.ts).toLocaleString('zh-TW'),d.mode,d.days,d.win?1:0,d.alive,qq[0],qq[1],s[0],s[1],d.pre,d.post,d.p2,d.main,d.second,d.pt]}));
  const blob=new Blob(['﻿'+lines.map(l=>l.map(q).join(',')).join('\r\n')],{type:'text/csv'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='課堂結果_'+TC.room+'.csv';a.click();
};
