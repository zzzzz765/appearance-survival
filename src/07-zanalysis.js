/* ===== 老師端：全班分析（人格分布、教學建議、推薦真實案例） ===== */
const AX_ADV={
  V:'多數同學習慣「先憑第一印象」做判斷。建議帶討論：「把外貌資訊拿掉，你的選擇會改變嗎？」並比較貓眼與無臉市集的答對差異。',
  E:'多數同學能先找線索、看實際行為，是很好的基礎。可以進一步挑戰：「證據不足時，我們怎麼保留安全界線又不貼標籤？」',
  C:'多數同學遇到起鬨或不公時傾向觀望、順勢。建議練習「一句話介入」：轉移話題、私下關心、不轉發，讓「不出聲」也有低門檻的選項。',
  A:'多數同學敢於出聲或破框，很有行動力。可提醒：出聲之前先確認當事人想不想被處理，避免「為了正義」又替他做決定。',
  H:'多數同學的第一反應是「幫忙、包辦、保護」。建議練習多問一句：「你需不需要幫忙？想怎麼做？」把選擇權還給對方，才是平起平坐。',
  P:'多數同學能把對方當成一般人平等互動、尊重界線。可延伸討論：什麼時候「自然相處」和「適度支持」要一起做？'
};
const PT_AXES=[['E','V','判斷依據','線索／證據','直覺／印象'],['A','C','群體行動','主動發聲','保守順勢'],['P','H','對人態度','平起平坐','熱心包辦']];
const BOOST={V:{danger:1,guess:1,ability:.5},C:{distance:1},H:{pity:1.5},A:{},E:{},P:{}};
function recCases(rows){
  const need={ability:.3,pity:.3,distance:.3,danger:.3,guess:.3};
  rows.forEach(r=>{const d=r.data;if(d.main)need[d.main]=(need[d.main]||0)+2;if(d.second)need[d.second]=(need[d.second]||0)+1;
    (d.pt||'').split('').forEach(l=>{const b=BOOST[l]||{};Object.keys(b).forEach(k=>need[k]=(need[k]||0)+b[k])})});
  const sc=c=>c.needs.reduce((t,n)=>t+(need[n]||0),0)*(c.w||50)/100;
  const all=CASES.map(c=>({c,s:sc(c)})).sort((a,b)=>b.s-a.s);
  const tw=all.filter(x=>x.c.region==='台灣').slice(0,2),intl=all.filter(x=>x.c.region!=='台灣').slice(0,2);
  return {need,list:tw.concat(intl)};
}
function classAnalysisHtml(rows){
  const n=rows.length;if(!n)return '<p class="mute small">還沒有同學交件，有資料後這裡會出現全班分析。</p>';
  const pts=rows.filter(r=>r.data.pt&&PERSONA[r.data.pt]);const m=pts.length;
  const cnt={};pts.forEach(r=>cnt[r.data.pt]=(cnt[r.data.pt]||0)+1);
  const sorted=Object.entries(cnt).sort((a,b)=>b[1]-a[1]);
  let h='';
  if(m){
    const [t1,c1]=sorted[0],P1=PERSONA[t1],pc=Math.round(c1/m*100);
    const tied=sorted.filter(x=>x[1]===c1);
    h+=`<h3>全班遊戲人格概況</h3>
    <p>${m} 位同學有人格結果。人數最多的是 <b>${tied.map(x=>x[0]+'「'+PERSONA[x[0]].name+'」').join('、')}</b>，${tied.length>1?'各':''}有 ${c1} 人（約 ${pc}%${tied.length>1?'，並列最多':''}）。</p>
    <p class="small">${P1.adj}「${P1.name}」的特徵：${P1.traits}。${P1.game}</p>
    ${sorted.map(([k,v])=>`<div class="pbar"><span><b>${k}</b> ${escH(PERSONA[k].name)}</span><i style="width:${Math.max(6,Math.round(v/m*100))}%"></i><em>${v} 人・${Math.round(v/m*100)}%</em></div>`).join('')}`;
    // 軸向
    const ax=PT_AXES.map(a=>{const x=pts.filter(r=>r.data.pt.indexOf(a[0])>=0).length;return {a,x,y:m-x}});
    h+=`<h4>三個面向的全班傾向</h4>`+ax.map(o=>{const pctL=Math.round(o.x/m*100);const lead=o.x>=o.y?o.a[0]:o.a[1];return `<div class="pax"><div class="pl"><span>${o.a[3]}（${o.x} 人）</span><span>${o.a[4]}（${o.y} 人）</span></div><div class="pb"><i style="width:${pctL}%"></i><b style="left:${pctL}%"></b></div><div class="pn"><small>${o.a[2]}</small><small>${pctL}% ／ ${100-pctL}%</small></div></div>`}).join('');
    // 教學建議
    const leads=ax.map(o=>o.x>=o.y?o.a[0]:o.a[1]);
    h+=`<h3>教學建議</h3><ul class="adv">`+[...new Set(['V','C','H','A','E','P'].filter(k=>leads.includes(k)))].map(k=>`<li>${AX_ADV[k]}</li>`).join('')+`</ul>
    <details><summary>多數類型（${t1}「${P1.name}」）的講解話術</summary><p>${P1.teach}</p><p class="mute small">小提醒：${P1.blind}</p></details>`;
  }
  // 問答 / 情境 / 前後測
  const accs=rows.map(r=>r.data.q&&r.data.q[1]?r.data.q[0]/r.data.q[1]*100:null).filter(x=>x!=null);
  const scs=rows.map(r=>r.data.sc&&r.data.sc[1]?r.data.sc[0]/r.data.sc[1]*100:null).filter(x=>x!=null);
  const av=a=>a.length?a.reduce((t,v)=>t+v,0)/a.length:null;
  h+=`<h3>遊戲學習表現</h3><p class="small">外貌問答平均答對率 <b>${accs.length?Math.round(av(accs))+'%':'—'}</b>；貓眼情境題平均命中率 <b>${scs.length?Math.round(av(scs))+'%':'—'}</b>。兩者為遊戲表現，不等同態度改變。</p>`;
  if(scs.length&&av(scs)<50)h+=`<p class="small">情境題答對率偏低，顯示情境選擇仍有討論空間（不能單憑答對率推定偏見），建議用貓眼情境題做課堂重玩與討論。</p>`;
  // 推薦案例
  const R=recCases(rows);
  const top=Object.entries(R.need).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>NEEDTXT[x[0]]).filter(Boolean);
  h+=`<h3>推薦的真實案例</h3><p class="mute small">依全班最常見的判斷盲點${top.length?'（'+escH(top.join('、'))+'）':''}與人格傾向挑選，來源為陽光社會福利基金會與 The Scar Free Foundation 公開的故事，內容為改編整理，上課前建議再開原始連結確認細節。</p>`;
  h+=R.list.map(({c})=>`<div class="rcase"><div class="rch"><b>${escH(c.name)}</b><span>${escH(c.region)}・${escH(c.source)}</span></div>
  <p class="small"><b>人物介紹：</b>${escH(c.pub)}。${c.bg&&!c.pub.includes(c.bg.slice(0,8))?escH(c.bg)+'。':''}</p>
  <p class="small"><b>第一眼印象：</b>${escH(c.first)}　<b>常見的刻板想法：</b>${escH(c.stereo)}　<b>事實：</b>${escH(c.rev)}</p>
  <p class="small"><b>可以觀察的線索：</b>${escH(c.clues)}</p>
  <p class="small"><b>討論題：</b>${escH(c.tq)}</p>
  ${c.url?`<a class="small" href="${escH(c.url)}" target="_blank" rel="noopener noreferrer">閱讀原始故事</a>`:''}</div>`).join('');
  return h;
}

/* 同一交件紀錄配對；不以不同學生的平均值相減。 */
function pairedEffect(rows,from,to){
 const valid=v=>typeof v==='number'&&Number.isFinite(v)&&v>=1&&v<=5;
 const pairs=rows.filter(r=>valid(r.data[from])&&valid(r.data[to])).map(r=>[r.data[from],r.data[to]]);
 const n=pairs.length;if(!n)return {n};
 const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
 const ds=pairs.map(([a,b])=>Math.round((b-a)*1000)/1000),pre=mean(pairs.map(p=>p[0])),post=mean(pairs.map(p=>p[1])),delta=mean(ds);
 const down=ds.filter(v=>v<-.0001).length,up=ds.filter(v=>v>.0001).length,same=n-down-up;
 return {n,pre,post,delta,down,up,same};
}
function teacherEffectHtml(rows){
 const n=rows.length, f=v=>v.toFixed(2), pct=(v,d)=>d?Math.round(v/d*100)+'%':'—';
 const valid=v=>typeof v==='number'&&Number.isFinite(v)&&v>=1&&v<=5;
 const counts=['pre','post','p2'].map(k=>rows.filter(r=>valid(r.data[k])).length);
 const comparisons=[['pre','p2','遊戲前 → 教師講解後（主要成效）'],['pre','post','遊戲前 → 遊戲後'],['post','p2','遊戲後 → 教師講解後']];
 const cards=comparisons.map(([a,b,label],i)=>{const x=pairedEffect(rows,a,b);if(!x.n)return i===0?`<div class="effectbox"><b>${label}</b><p>尚無有效配對。請學生完成講解後測，再重新整理。</p></div>`:'';
 const sign=x.delta>0?'+':'';const direction=x.delta<-.0001?'平均下降':x.delta>.0001?'平均上升':'平均無變化';
 return `<div class="effectbox"><h4>${label}</h4><p class="mute small">有效配對 ${x.n}／${n} 人（${pct(x.n,n)}）</p><div class="effectgrid"><div><small>配對前平均</small><strong>${f(x.pre)}</strong></div><div><small>配對後平均</small><strong>${f(x.post)}</strong></div><div><small>平均變化（後－前）</small><strong>${sign}${f(x.delta)}</strong></div></div><div class="effectscale"><span style="width:${(x.pre-1)/4*100}%"></span></div><div class="effectscale after"><span style="width:${(x.post-1)/4*100}%"></span></div><p class="mute small">上：前測；下：後測。量尺 1–5，越低代表自陳外貌偏見傾向越少。</p><div class="effectstack"><i style="width:${x.down/x.n*100}%"></i><i style="width:${x.same/x.n*100}%"></i><i style="width:${x.up/x.n*100}%"></i></div><p>下降 ${x.down} 人（${pct(x.down,x.n)}）・持平 ${x.same} 人（${pct(x.same,x.n)}）・上升 ${x.up} 人（${pct(x.up,x.n)}）</p><p><b>${direction}。</b>${x.delta<-.0001?'配對學生自陳態度朝預期方向變化。':x.delta>.0001?'建議檢視題意理解、課堂討論與學生反思。':'建議透過情境討論了解平均值背後的個別差異。'}${x.n<10?' 目前配對樣本少於 10 人，僅供初步觀察。':''}</p></div>`}).join('');
 return `<section class="teacher-effect"><h3>前後測成效分析</h3><p>以同一位學生的有效前後測配對計算，不將缺測當作零分。</p><div class="effectgrid"><div><small>遊戲前測</small><strong>${counts[0]}／${n}</strong></div><div><small>遊戲後測</small><strong>${counts[1]}／${n}</strong></div><div><small>講解後測</small><strong>${counts[2]}／${n}</strong></div></div>${cards}<details><summary>計分方式與解讀限制</summary><p>10 題五點量表，第 4、7、9、10 題反向計分（6－原分），其餘直接計分，再取平均。下降代表自陳態度改善，不代表實際行為或因果效果已獲證實。課堂模式通常只有遊戲前與講解後兩次測量，因此無法分離遊戲與教師講解的個別效果。目前後端僅保存總指數，不能推算單題改善。</p></details></section>`;
}
