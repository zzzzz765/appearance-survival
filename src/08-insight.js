/* ===== 判斷特徵分析、前後測、真人案例推薦 ===== */
const TEST_ITEMS=[
  ["從一個人的長相與神情，我大致能感覺出他是不是危險的人。",0],
  ["臉上或身上有明顯疤痕的人，在某些工作上的表現可能會比較吃力。",0],
  ["遇到外貌特徵比較特別的人，我通常會先拉開一點距離觀察。",0],
  ["在判斷一件事時，我分得清楚哪些是確定的事實、哪些只是我的推測。",1],
  ["我會因為一個人的外表，決定要不要和他合作。",0],
  ["外表看起來很兇的人，通常比較不好相處。",0],
  ["看到外貌和多數人不同的人，我會先看他實際怎麼說、怎麼做。",1],
  ["外貌好看的人，通常比較值得信任。",0],
  ["即使第一眼有些想法，我也願意多了解之後再修正。",1],
  ["我能自在地和外貌與我不同的人正常相處、聊天。",1]];
const LIKERT=['非常不同意','不同意','普通','同意','非常同意'];
let TEST_ANS=[];
function showTest(kind,done){
  TEST_ANS=[];window.__testDone=done;
  const pre=kind==='pre',p2=kind==='post2';
  stage(`${gd('沒有對錯，照你現在的真實想法回答就好。')}<div class="card lit"><div class="tag">${pre?'出發前':p2?'講解後':'離開前'}</div><h2>${pre?'進入安全屋之前，幾個小問題':p2?'聽完老師講解之後，再回答一次':'離開之前，再回答一次'}</h2>
  <p class="mute">${pre?'沒有標準答案，不計分。':'題目和剛才一樣，想法有變就選新的，沒變也沒關係。'}</p>
  ${TEST_ITEMS.map((it,i)=>`<div class="titem2"><p>${i+1}. ${it[0]}</p><div class="pills">${LIKERT.map((l,k)=>`<button class="pill" data-q="${i}" data-v="${k+1}" onclick="G.tAns(${i},${k+1},this)">${l}</button>`).join('')}</div></div>`).join('')}
  <button class="btn" id="tGo" disabled onclick="G.tGo()">${pre?'進入安全屋':p2?'送出':'看看結果'}</button></div>`);
}
G.tAns=(i,v,el)=>{TEST_ANS[i]=v;document.querySelectorAll(`.pill[data-q="${i}"]`).forEach(b=>b.classList.remove('on'));el.classList.add('on');$('#tGo').disabled=TEST_ANS.filter(x=>x).length<TEST_ITEMS.length};
G.tGo=()=>{const a=TEST_ANS.slice(),f=window.__testDone;f(a)};
const biasIdx=a=>a?a.reduce((t,v,i)=>t+(TEST_ITEMS[i][1]?6-v:v),0)/a.length:null;

/* 開局：先做前測 */
const _begin0=G.begin;
G.begin=()=>showTest('pre',a=>{_begin0();S.pre=a});
/* 結局：先做後測，再分析 */
const _end0=window.endGame;
window.endGame=function(win,why){
  if(S&&S.pre&&!S.post&&!S.ins&&!(typeof cloudOn==='function'&&cloudOn()&&CL.room)){
    $('#hud').hidden=true;$('#people').hidden=true;$('#scene')&&($('#scene').hidden=true);document.body.classList.remove('hasscene');
    showTest('post',a=>{S.post=a;S.ins=analyze();_end0(win,why)});
  }else{if(S&&!S.ins)try{S.ins=analyze()}catch(e){}_end0(win,why)}
};

/* ----- 分析 ----- */
const NEEDTXT={danger:'外貌與「危險性」的連結',ability:'外貌與「能力」的連結',distance:'和外貌不同的人保持距離',pity:'同理很快，但可能把對方看成「只需要被幫助的人」',guess:'替陌生人補上沒有根據的故事'};
const LVN=['低','中','高'];
const rate=(a,b)=>b?a/b:null;
const lvOf=(x,c)=>x==null?-1:x<c[0]?0:x<c[1]?1:2;
function analyze(){
  const ds=S.decisions||[],n=ds.length;
  const fr=d=>d.v.truth==='good'||d.v.truth==='ok',helped=d=>d.choice!=='ignore';
  const imp=ds.filter(d=>d.v.tag!=='plain');
  const align=d=>(d.v.tag==='scary'&&d.choice==='ignore')||(d.v.tag==='pleasant'&&helped(d));
  const alignR=rate(imp.filter(align).length,imp.length);
  const conflict=ds.filter(d=>(d.v.tag==='scary'&&fr(d))||(d.v.tag==='pleasant'&&!fr(d)));
  const right=d=>fr(d)?helped(d):d.choice==='ignore';
  const cR=rate(conflict.filter(right).length,conflict.length);
  const askR=rate(ds.filter(d=>d.asked).length,n);
  const clue0=cR==null?askR:(askR==null?cR:0.6*cR+0.4*askR);
  const sn=S.scn||[],scnR=rate(sn.filter(x=>x.best).length,sn.length);
  const clue=clue0==null?scnR:(scnR==null?clue0:0.7*clue0+0.3*scnR);
  const boost={};sn.forEach(x=>{if(!x.best&&x.pid)boost[x.pid]=(boost[x.pid]||0)+20});
  const riskR=rate(ds.filter(d=>d.choice==='ignore').length,n);
  const fri=ds.filter(fr),helpFr=rate(fri.filter(helped).length,fri.length);
  const scF=ds.filter(d=>d.v.tag==='scary'&&fr(d)),plF=ds.filter(d=>d.v.tag==='pleasant'&&fr(d));
  const hScary=rate(scF.filter(helped).length,scF.length),hPlea=rate(plF.filter(helped).length,plF.length);
  const okV=ds.filter(d=>d.v.truth==='ok');
  const S_danger=rate(scF.filter(d=>d.choice==='ignore').length,scF.length);
  const S_ability=rate(okV.filter(d=>d.choice==='ignore').length,okV.length);
  const S_distance=rate(scF.filter(d=>d.choice==='ignore').length+0.5*scF.filter(d=>d.choice==='give').length,scF.length);
  const bad=ds.filter(d=>!fr(d)),helpBad=rate(bad.filter(helped).length,bad.length)||0;
  const rs=ds.filter(d=>d.reason),rC=rate(rs.filter(d=>d.reason==='C').length,rs.length)||0;
  const S_pity=0.5*rC+0.5*helpBad;
  const guessN=ds.filter(d=>(!d.asked&&d.fast)||d.reason==='D'||d.reason==='F').length;
  const S_guess=rate(guessN,n);
  const need={danger:S_danger,ability:S_ability,distance:S_distance==null?null:S_distance*0.8,pity:S_pity,guess:S_guess==null?null:S_guess*0.8};
  const stereo=Math.max(S_danger||0,S_ability||0,(S_distance||0)*0.8);
  const bPre=biasIdx(S.pre),bPost=biasIdx(S.post),delta=(bPre!=null&&bPost!=null)?bPost-bPre:null;
  const modes={ask:ds.filter(d=>d.asked).length,give:ds.filter(d=>d.choice==='give').length,ignore:ds.filter(d=>d.choice==='ignore').length,join:ds.filter(d=>d.choice==='join').length};
  const dims=[
   {k:'look',name:'外貌判斷依賴',lv:lvOf(alignR,[.4,.7]),txt:['你的決定和第一印象的方向不太一致，常常有別的依據。','有些決定和第一印象一致，有些不是。','資訊不足時，你的決定常常和第一印象同方向。']},
   {k:'clue',name:'行為線索使用',lv:lvOf(clue,[.35,.6]),txt:['這局很少用到問話或行為線索。','會用一部分行為線索，也有憑印象的時候。','常常先問話、看行為，再決定。']},
   {k:'risk',name:'風險防衛傾向',lv:lvOf(riskR,[.25,.5]),txt:['比較願意冒險，對陌生人敞開。','在冒險與保護之間取得平衡。','偏向保護房間，拒絕的比例較高。']},
   {k:'help',name:'同理助人傾向',lv:lvOf(helpFr,[.5,.8]),txt:['對友善的陌生人，出手幫助的比例較低。','願意幫助其中一部分友善的陌生人。','對友善的陌生人，多半願意伸出手。']},
   {k:'stereo',name:'刻板印象連結',lv:lvOf(ds.length?stereo:null,[.25,.6]),txt:['較少把外貌直接連到危險或能力。','有一些把外貌連到危險或能力的時刻。','常把外貌直接連到危險、能力或距離。']},
   {k:'unc',name:'不確定性耐受',lv:lvOf(askR,[.25,.55]),txt:['資訊不足時，傾向直接決定。','有時先問，有時直接決定。','資訊不足時，願意先問、先觀察。']}];
  dims.forEach(d=>{d.t=d.lv<0?'這局資料不足，看不出來。':d.txt[d.lv]});
  let help2='';if(hScary!=null&&hPlea!=null&&hPlea-hScary>=.5)help2='這局你幫助「看起來順眼」的人，比幫助「看起來嚇人」的人多很多。';
  const chg=delta==null?{k:'chg',name:'前後想法變化',lv:-1,t:'沒有前後測資料。'}:
    {k:'chg',name:'前後想法變化',lv:lvOf(Math.abs(delta),[.5,1]),t:Math.abs(delta)<.25?'前後想法差不多。':(delta<0?'離開前，把外貌連到危險、能力或距離的想法變少了。':'離開前，把外貌連到危險、能力或距離的想法變多了，值得和同學聊聊原因。')};
  dims.push(chg);
  const ranked=Object.entries(need).filter(([k,v])=>v!=null).sort((a,b)=>b[1]-a[1]);
  const main=ranked.length&&ranked[0][1]>=.25?ranked[0][0]:'guess',second=ranked.length>1&&ranked[1][0]!==main&&ranked[1][1]>=.25?ranked[1][0]:null;
  const ms=S.mkSummary,mk=ms&&ms.mkTot?Math.round(ms.mkHit/ms.mkTot*100):null,ct=ms&&ms.catTot?Math.round(ms.catHit/ms.catTot*100):null;
  const recs=recommend(main,second,boost);
  return {scn:{n:sn.length,best:sn.filter(x=>x.best).length},n,dims:dims.map(d=>({k:d.k,name:d.name,lv:d.lv,t:d.t})),main,second,help2,modes,recs,mk,ct,pre:S.pre||null,post:S.post||null,delta};
}
function recommend(main,second,boost){
  boost=boost||{};
  const sc=c=>(boost[c.id]||0)+c.w*0.5+(c.needs.includes(main)?30:0)+(second&&c.needs.includes(second)?12:0)+Math.random()*6;
  const all=CASES.map(c=>({c,s:sc(c)})).sort((a,b)=>b.s-a.s).map(x=>x.c);
  const first=all[0];
  const sim=all.filter(c=>c!==first&&c.needs.includes(main)).slice(0,2);
  while(sim.length<2){const c=all.find(x=>x!==first&&!sim.includes(x));sim.push(c)}
  if(![first,...sim].some(c=>c.region==='台灣')){const tw=all.find(c=>c.region==='台灣'&&c!==first&&!sim.includes(c));if(tw)sim[1]=tw}
  const ext=all.find(c=>c!==first&&!sim.includes(c)&&!c.needs.includes(main))||all.find(c=>![first,...sim].includes(c));
  return [first.id,sim[0].id,sim[1].id,ext.id];
}

/* ----- 結算頁區塊 ----- */
const caseOf=id=>CASES.find(c=>c.id===id);
function insightHtml(){
  const I=S.ins;if(!I||!I.n)return '';
    const cmp=(I.mk!=null&&I.ct!=null)?`<p>貓眼（看得到外表）：<b>${I.ct}%</b>　無臉市集（只聽語氣）：<b>${I.mk}%</b>。${I.mk>I.ct?`拿掉外貌資訊後，你的判斷準確率提高了 ${I.mk-I.ct}%。`:I.mk<I.ct?'這次拿掉外貌後沒有比較準，也許是被另一種資訊（聲音、口氣）帶著走，值得回想。':'兩邊差不多。'}這不是在評價你，是讓你看見自己怎麼判斷。</p>`:'';
  return `<div class="card"><div class="tag">你的判斷特徵</div><h2>你剛剛的決定，透露了你判斷陌生人的習慣</h2>
  <p class="mute small">這不是分數，也不是好壞。每種傾向都有它的用處，也有它的盲點。</p>
  <div class="dims">${I.dims.map(d=>`<div class="dim"><div><b>${d.name}</b><span class="lvb">${d.lv<0?'—':LVN[d.lv]}</span></div><p>${d.t}</p></div>`).join('')}</div>
  ${I.help2?`<p class="note">${I.help2}</p>`:''}${cmp}
  ${I.scn&&I.scn.n?`<p class="mute small">情境題：${I.scn.n} 題中，有 ${I.scn.best} 題選了比較能兼顧安全與尊重的做法。</p>`:''}<p class="mute small">最常用的策略：${[['ask','隔門詢問'],['give','遞物資'],['ignore','不開門'],['join','開門']].sort((a,b)=>I.modes[b[0]]-I.modes[a[0]])[0][1]}（共 ${I.n} 次貓眼決定）。</p></div>`;
}
function casesHtml(){
  const I=S.ins;if(!I||!I.n||!I.recs)return '';
  const labels=['最適合你這局的案例','相似案例','相似案例','延伸理解案例'];
  return `<div class="card"><div class="tag">真人故事</div><h2>也許你會想認識這幾位</h2>
  <p>你這局在「${NEEDTXT[I.main]}」留下比較多線索${I.second?`，其次是「${NEEDTXT[I.second]}」`:''}。下面幾位是<b>根據公開資料改編</b>的真實人物，一次打開一層。</p>
  ${I.recs.map((id,i)=>caseCard(caseOf(id),labels[i],i===0)).join('')}
  <p class="mute small">案例僅整理自公開資訊，遊戲內的數值與對話都不是他們本人說過或做過的。</p></div>`;
}
function caseCard(c,label,open){
  return `<details class="case" ${open?'open':''} id="cs_${c.id}"><summary>${label}</summary>
  <div class="lyr"><span class="lt">第一層・第一印象</span>${PORTRAIT['k:'+c.id]?`<img class="cph" src="${PORTRAIT['k:'+c.id]}" alt="風格化人物縮圖"><span class="mute small">風格化縮圖，不是真人肖像</span>`:''}<p>第一眼，你只能看到：${c.first}。${c.looks?`（${c.looks}）`:''}</p></div>
  <div class="lyr" hidden><span class="lt">第二層・行為線索</span><p>如果認識他一陣子，你會看到的是：${c.clues}。</p></div>
  <div class="lyr" hidden><span class="lt">第三層・真實人物</span><p><b>${c.name}</b>（${c.region}）　<span class="mute small">根據公開資料改編，來源：${c.source}</span></p><p>${c.pub}。</p><p>常見的想法：${c.stereo}。</p><p>實際上：${c.rev}。</p>${c.url?`<p class="mute small"><a href="${c.url}" target="_blank" rel="noopener">來源連結</a></p>`:''}</div>
  <div class="lyr" hidden><span class="lt">第四層・想一想</span><ul><li>剛才你的判斷，有受到外貌影響嗎？</li><li>如果拿掉外貌資訊，你會做一樣的選擇嗎？</li><li>你剛才其實知道這個人的哪些事情？</li><li>哪些是你自己補上的？</li><li>${c.q}</li><li>${c.tq}</li></ul></div>
  <button class="btn ghost" onclick="G.caseNext('${c.id}',this)">繼續看下一層</button></details>`;
}
G.caseNext=(id,btn)=>{
  const box=document.getElementById('cs_'+id),hid=[...box.querySelectorAll('.lyr[hidden]')];
  if(hid.length)hid[0].hidden=false;
  if(hid.length<=1)btn.remove();
};
function teacherCode(){
  const I=S.ins;if(!I)return '';
  const o={v:2,n:I.n,d:I.dims.map(d=>d.lv),main:I.main,second:I.second,recs:I.recs,mk:I.mk,ct:I.ct,pre:I.pre,post:I.post,modes:I.modes,q:[S.quizRight,S.quizTotal],sc:I.scn?[I.scn.best,I.scn.n]:null,win:!S.youDead,pt:(typeof personaCalc==='function'?personaCalc().code:null)};
  try{return btoa(unescape(encodeURIComponent(JSON.stringify(o))))}catch(e){return ''}
}
G.copyTc=()=>{const t=teacherCode();const fb=()=>{$('#tcOut').innerHTML=`<textarea readonly>${t}</textarea>`;const e=$('#tcOut textarea');e.focus();e.select()};try{navigator.clipboard.writeText(t).then(()=>{$('#tcOut').innerHTML='<p class="good-t small">已複製。</p>'},fb)}catch(e){fb()}};
function teacherCodeHtml(){
  setTimeout(()=>{try{cloudSubmit()}catch(e){}},0);
  return `${typeof cloudSentHtml==='function'?cloudSentHtml():''}<details><summary>給老師的匿名結算碼</summary><p class="mute small">不含姓名，只有各項判斷特徵與前後測。老師可以請同學交回這串碼，用來看全班趨勢。</p><button class="btn ghost" onclick="G.copyTc()">複製結算碼</button><div id="tcOut"></div></details>`;
}

/* ----- 貓眼：決策理由 ----- */
const REASONS=[["A","目前掌握的資訊還不夠完整。"],["B","不想讓空間裡的其他人承擔風險。"],["C","覺得對方看起來確實需要協助。"],["D","對對方的第一印象感覺還算安心。"],["F","對對方的第一印象讓人有些猶豫。"],["E","情況還不明朗，先採取保守的做法。"]];
function showVReveal(){
  const o=S.v.out;
  stage(`${notesHtml()}<div class="card lit"><div class="tag">${o.cm}</div><p>${o.text}</p><div class="fx">${o.chips}</div>${o.rev}<button class="btn" onclick="G.next()">繼續</button></div>`);
}
function showVReason(){
  stage(`<div class="card lit"><div class="tag">剛才的決定</div><h2>你做這個決定時，最在意的是什麼？</h2><p class="mute">沒有對錯。選一個最接近的。</p>
  <div class="opts">${REASONS.map(r=>`<button class="opt" onclick="G.vreason('${r[0]}')"><span>${r[1]}</span></button>`).join('')}</div>
  <button class="btn ghost" onclick="G.vreason('')">跳過</button></div>`);
}
G.vreason=r=>{const d=S.decisions[S.decisions.length-1];if(d&&r){d.reason=r;try{trReason(r)}catch(e){}}showVReveal()};

/* ----- 情境題（題庫整理）：每天 1 題 ----- */
const SC_POOL={1:['s01','s06'],2:['s03','s10'],3:['s04','s11'],4:['s02','s07'],5:['s05','s12'],6:['s08','s09'],7:['s13']};
function runScene(){
  S.scn=S.scn||[];
  const id=pick(SC_POOL[poolKey(S.day)]||['s01']),sc=SCENES.find(x=>x.id===id);
  const opts=shuffle(sc.o.map((t,i)=>({t,ok:i===sc.b,i0:i})));
  const pid=sc.ps.length?pick(sc.ps):'';
  S.sc={sc,opts,pid,done:false};
  stage(`${notesHtml()}${gd('這一題沒有扣分，也沒有人在計時。選一個最接近你會做的事。')}<div class="card lit"><div class="tag">情境題</div><h2>如果是你</h2><p>${sc.q}</p>
  <div class="opts">${opts.map((o,i)=>`<button class="opt" onclick="G.scAns(${i})"><span>${o.t}</span></button>`).join('')}</div></div>`);
}
G.scAns=i=>{
  const {sc,opts,pid}=S.sc;if(S.sc.done)return;S.sc.done=true;
  const o=opts[i];S.scn.push({id:sc.id,pid,best:o.ok,day:S.day});try{trScene(sc.id,o.i0)}catch(e){}
  let fx='';if(o.ok){S.coins+=1;fx='<div class="fx"><span class="chip up">代幣 +1</span></div>'}
  render();
  const bestT=opts.find(x=>x.ok).t;
  stage(`${notesHtml()}<div class="card lit"><div class="tag">情境題</div><h2>${o.ok?'這個做法比較能兼顧':'另一種做法也值得想想'}</h2>
  <p>你選的是：「${o.t}」</p>${o.ok?'':`<p>比較能兼顧的做法是：「${bestT}」</p>`}
  <p>${sc.w}</p><p class="mute small">${sc.ef||''}</p>${fx}
  <p class="mute">${sc.tq}</p><button class="btn" onclick="G.next()">繼續</button></div>`);
};
