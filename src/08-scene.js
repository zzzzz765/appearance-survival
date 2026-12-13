/* ===== 房間場景：門、房間、家具、房客、貓眼敲門 ===== */
const FASTMODE=()=>!!window.__fast||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const WALLC=['#2d3238','#303f4d','#363d4f','#3d352d','#483a2f'],FLOORC=['#20252b','#252e38','#4a3724','#533a2a','#5d4231'];
const RES_POSES=['sit'];   // 之後補上其他動作：每位房客的 p.pose 可以指定
const BODYC=['#4a5d73','#6b4f4f','#3f6150','#7a6a3a','#55506e','#8a4f3d','#3f5f6a'];

function doorSvg(l){
  const x=262,y=34,w=76,h=138,cx=x+w/2;
  const base=['#7a5a3a','#7d5c3c','#73563a','#656c74','#59606a','#454c55','#394048','#2c3238'][l];
  let s=`<g class="door"><rect x="${x-5}" y="${y-5}" width="${w+10}" height="${h+5}" rx="3" fill="#15181c"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${base}"/>`;
  const rivet=(a,b)=>`<circle cx="${a}" cy="${b}" r="1.7" fill="#9aa1a9"/>`;
  if(l<=2){for(let i=1;i<4;i++)s+=`<line x1="${x+i*w/4}" y1="${y}" x2="${x+i*w/4}" y2="${y+h}" stroke="#000" opacity=".28"/>`}
  if(l===0){s+=`<path d="M${x+14} ${y} l8 22 -7 14 9 24 -6 18" stroke="#2a1d10" stroke-width="2" fill="none"/><rect x="${x+40}" y="${y+60}" width="26" height="9" fill="#d8d2b8" opacity=".75" transform="rotate(-14 ${x+53} ${y+64})"/><rect x="${x+8}" y="${y+98}" width="30" height="8" fill="#d8d2b8" opacity=".7" transform="rotate(10 ${x+23} ${y+102})"/>`}
  if(l>=1&&l<=2){[30,100].concat(l===2?[65]:[]).forEach(o=>{s+=`<rect x="${x}" y="${y+o}" width="${w}" height="9" fill="#8a8f96"/>`+rivet(x+6,y+o+4.5)+rivet(x+w-6,y+o+4.5)+rivet(cx,y+o+4.5)});if(l===2)s+=`<rect x="${cx-4}" y="${y}" width="8" height="${h}" fill="#7a8088" opacity=".85"/>`}
  if(l===3){s+=`<rect x="${x+4}" y="${y+4}" width="${w-8}" height="${h-8}" fill="none" stroke="#8b929a" stroke-width="2"/><line x1="${x}" y1="${y+h/2}" x2="${x+w}" y2="${y+h/2}" stroke="#454b52" stroke-width="2"/>`+[[x+8,y+8],[x+w-8,y+8],[x+8,y+h-8],[x+w-8,y+h-8]].map(p=>rivet(p[0],p[1])).join('')}
  if(l>=4&&l<=5){for(let i=0;i<4;i++)for(let j=0;j<6;j++)s+=rivet(x+10+i*(w-20)/3,y+10+j*(h-20)/5);s+=`<line x1="${x}" y1="${y+h/3}" x2="${x+w}" y2="${y+h/3}" stroke="#2a2f35" stroke-width="2"/><line x1="${x}" y1="${y+2*h/3}" x2="${x+w}" y2="${y+2*h/3}" stroke="#2a2f35" stroke-width="2"/>`;if(l===5)s+=`<path d="M${x+2} ${y+2}L${x+w-2} ${y+h-2}M${x+w-2} ${y+2}L${x+2} ${y+h-2}" stroke="#8b929a" stroke-width="5" opacity=".8"/>`}
  if(l===6){s+=`<rect x="${x+4}" y="${y+4}" width="${w-8}" height="${h-8}" fill="none" stroke="#a0a7af" stroke-width="3"/><path d="M${x+2} ${y+h/2-6}L${x+w-2} ${y+h/2+14}M${x+2} ${y+h/2+14}L${x+w-2} ${y+h/2-6}" stroke="#a0a7af" stroke-width="5"/><circle cx="${cx}" cy="${y+h/2+4}" r="9" fill="none" stroke="#caa04a" stroke-width="3"/>`;for(let i=0;i<7;i++)s+=`<polygon points="${x+i*11},${y+h} ${x+i*11+6},${y+h} ${x+i*11+12},${y+h-10} ${x+i*11+6},${y+h-10}" fill="#d8b73a"/>`}
  if(l===7){s+=`<circle cx="${cx}" cy="${y+h/2+6}" r="24" fill="#20262b" stroke="#aeb5bd" stroke-width="3"/>`;for(let i=0;i<6;i++){const a=i*Math.PI/3;s+=`<line x1="${cx}" y1="${y+h/2+6}" x2="${cx+Math.cos(a)*22}" y2="${y+h/2+6+Math.sin(a)*22}" stroke="#aeb5bd" stroke-width="3"/>`}s+=`<circle cx="${cx}" cy="${y+h/2+6}" r="5" fill="#caa04a"/>`;for(let i=0;i<8;i++)s+=rivet(x+6,y+10+i*17)+rivet(x+w-6,y+10+i*17)}
  if(l<6)s+=`<circle cx="${x+w-11}" cy="${y+h/2+12}" r="3.5" fill="#c9b27a"/>`;
  s+='</g>';
  return s;
}
const ROOMX=[
 {door:[822,238,230,420],rk:1,wh:.095,sp:[18,886],it:[[423,388,340],[1120,722,170],[1310,722,170],[1210,788,170],[1400,792,170]]},
 {door:[822,238,230,420],rk:1,wh:.095,sp:[18,886],it:[[423,388,340],[1120,722,170],[1310,722,170],[1210,788,170],[1400,792,170]]},
 {door:[822,238,230,420],rk:1,wh:.095,sp:[18,886],it:[[423,388,340],[1120,722,170],[1310,722,170],[1210,788,170],[1400,792,170]]},
 {door:[822,238,230,420],rk:1,wh:.095,sp:[18,886],it:[[423,388,340],[1120,722,170],[1310,722,170],[1210,788,170],[1400,792,170]]},
 {door:[822,238,230,420],rk:1,wh:.095,sp:[18,886],it:[[423,388,340],[1120,722,170],[1310,722,170],[1210,788,170],[1400,792,170]]}];
function phPos(lv){const d=ROOMX[lv-1].door,f=DOORI[clamp(S.door,0,7)];return [d[0]+d[2]*f[3],d[1]+d[3]*f[4]]}
function roomItems(){   // 買到的道具 → 依序放進房間圖上的虛線位置
  const it=S.items||{},list=[];
  if(S.weapons||it.knife||it.pistol||it.shotgun)list.push('weapons');
  if(S.medkits>0)list.push('medkit');
  if(it.purifier)list.push('purifier');if(it.farm)list.push('farm');
  if(it.games)list.push('games');if(it.plant)list.push('plant');
  return list;
}
function roomSvg(night){
  const lv=clamp(S.cap-2,1,5),d=ROOMD[lv-1],X=ROOMX[lv-1],k=360/d.W,dl=clamp(S.door,0,7);
  const VH=360*d.H/d.W;let s=`<svg viewBox="0 0 360 ${VH.toFixed(2)}" xmlns="http://www.w3.org/2000/svg" class="rsvg" role="img" aria-label="安全屋的房間">`;
  s+=`<image href="${ROOMIMG[lv-1]}" width="360" height="${VH.toFixed(2)}" preserveAspectRatio="none"/>`;
  const POS={purifier:[1130,765,0],farm:[1300,765,0],medkit:[1440,778,110],games:[1170,862,170],plant:[1380,868,170]};
  roomItems().forEach((nm)=>{
    const sl=nm==='weapons'?X.it[0]:POS[nm];
    if(!sl)return;
    const [cx,by,mw]=sl;
    if(nm==='weapons'){
      const it=S.items||{},ws=[];for(let q=0;q<Math.min(2,S.weapons||0);q++)ws.push('bat');
      if(it.knife)ws.push('knife');if(it.pistol)ws.push('pistol');if(it.shotgun)ws.push('shotgun');
      let hh=d.H*.18,tw=0;const mk=h=>{tw=0;return ws.map(n=>{const m=ITEMI[n],w=h*m[0]/m[1];tw+=w+8;return [n,w,h]})};
      const lim=X.rk?mw*.95:mw*1.9;if(X.rk)hh=Math.min(hh,d.H*(X.wh||.11));let sz=mk(hh);tw-=8;if(tw>lim){hh*=lim/tw;sz=mk(hh);tw-=8}
      let x=cx-tw/2;
      if(!X.rk)s+=`<rect x="${(x-5)*k}" y="${(by-5)*k}" width="${(tw+10)*k}" height="${5*k}" rx="${2*k}" fill="#4a3220" stroke="#14181c" stroke-width=".6"/>`;
      sz.forEach(([n,w,h])=>{s+=`<image href="${ITEMI[n][2]}" x="${x*k}" y="${(by-5-h)*k}" width="${w*k}" height="${h*k}"/>`;x+=w+8});
      return}
    const im=ITEMS[nm],ar=im[0]/im[1];let w=mw,h=w/ar;h=d.H*({games:.15,plant:.19,medkit:.12}[nm]||.25);w=h*ar;if(mw&&w>mw){w=mw;h=w/ar}
    s+=`<image href="${im[2]}" x="${(cx-w/2)*k}" y="${(by-h)*k}" width="${w*k}" height="${h*k}"/>`});
  const [dx,dy,dw,dh]=X.door;
  s+=`<g class="door"><image href="${DOORI[dl][2]}" x="${dx*k}" y="${dy*k}" width="${dw*k}" height="${dh*k}" preserveAspectRatio="none"/></g>`;
  const [ppx,ppy]=phPos(lv),px=ppx*k,py=ppy*k;
  s+=`<g class="ph"><circle cx="${px}" cy="${py}" r="9" fill="transparent" onclick="G.peek()" style="cursor:pointer"/><circle cx="${px}" cy="${py}" r="2.6" fill="none" stroke="#caa04a" stroke-width="1" pointer-events="none"/></g>`;
  s+='</svg>';
  return s;
}
function roomVars(){
  const lv=clamp(S.cap-2,1,5),d=ROOMD[lv-1],[dx,dy,dw]=ROOMX[lv-1].door,[ppx,ppy]=phPos(lv);
  const rw=rwOf(d);return `--rw:${rw}%;--rb:${(rw*.88).toFixed(2)}%;--px:${(ppx/d.W*100).toFixed(1)}%;--py:${(ppy/d.H*100).toFixed(1)}%;--kx:${((dx+dw)/d.W*100+0.5).toFixed(1)}%;--ky:${Math.max(2,dy/d.H*100-9).toFixed(1)}%`;
}
function shopIcon(id){
  const m={weapon:'bat',bed:'bed'+Math.min(3,(S.bedLv||0)+1)};let im;
  if(id==='door')im=DOORI[clamp(Math.min(S.door+1,7),0,7)];else im=ITEMI[m[id]||id];
  if(id==='room'){const n=clamp(S.cap-2+1,1,5);return `<img class="sic wide" src="${ROOMIMG[n-1]}" alt="">`}
  return im?`<img class="sic${id==='door'?' tall':''}" src="${im[2]}" alt="">`:'';
}
const rwOf=d=>d.W/d.H>2.5?6.2:7.5;
function slotOf(i){
  const d=ROOMD[clamp(S.cap-2,1,5)-1],a=d.slots,t=a[Math.min(i,a.length-1)];
  const rw=rwOf(d);return [t[0]/d.W*100-(t[2]?rw*.44:rw/2),(1-(t[1]+8)/d.H)*100,t[2]];
}
function stashHtml(){
  const it=S.items||{},a=[],shown=roomItems().slice(0,ROOMX[clamp(S.cap-2,1,5)-1].it.length);
  const LB={weapons:()=>{const w=[];if(S.weapons)w.push('球棒×'+Math.min(2,S.weapons));if(it.knife)w.push('短刀');if(it.pistol)w.push('手槍');if(it.shotgun)w.push('散彈槍');return w.join('・')},
    medkit:()=>'醫療包×'+S.medkits,purifier:()=>'淨水器',farm:()=>'水耕架',games:()=>'桌遊組',plant:()=>'夜燈盆栽',supplies:()=>''};
  if(S.bedLv)a.push('床鋪 Lv'+S.bedLv);
  roomItems().forEach(n=>{if(!shown.includes(n)){const t=LB[n]();if(t)a.push(t)}});
  return a.length?`<div class="slabel stash">${a.join('・')}</div>`:'';
}
/* ----- 房客立繪：候選人用專屬立繪；其他訪客依外貌特徵自動配一張；阿豪有多種姿勢 ----- */
const GEN_IDS=Object.keys(GENSPR);
const strHash=t=>{let h=7;for(const c of String(t))h=(h*31+c.charCodeAt(0))>>>0;return h};
function pickSpr(p){
  if(p.spr&&SPR[p.spr])return p.spr;
  if(p.you)return p.spr='s1_6';
  if(CANSPR[p.name])return p.spr=CANSPR[p.name];
  const v=VISITORS.find(x=>x.name===p.name),av=p.av||{},look=(v&&v.look)||'';
  const sx=/女|姨|奶|媽|嬤|小姐|少女/.test(look)?'f':/男|爺|叔|伯|大哥|先生|少年|壯漢/.test(look)?'m':((av.lip||av.hair==='long'||av.hair==='bun')?'f':'m');
  const ag=(/老人|爺|奶|嬤|白髮|花白/.test(look)||av.hair==='gray')?'o':(/中年|姨|叔|伯/.test(look)?'m':'y');
  const want=[];['glasses','mask','cap','suit','tattoo','bag'].forEach(k=>{if(av[k])want.push(k)});
  if(av.hair)want.push(av.hair);if(av.build===2)want.push('big');
  const used=new Set(((S&&S.people)||[]).map(q=>q.spr).filter(Boolean));let best=GEN_IDS[0],bs=-99;
  GEN_IDS.forEach(id=>{const g=GENSPR[id];let sc=(g.s===sx?10:0)+(g.a===ag?4:((g.a==='m'||ag==='m')?1:0));
    want.forEach(t=>{if(g.t.includes(t))sc+=2});if(used.has(id))sc-=3;sc+=(strHash(p.name+id)%100)/100;if(sc>bs){bs=sc;best=id}});
  return p.spr=best;
}
function avatarOf(p){
  if(!p)return avatar(null);
  const av=p.av||{};let k=av.img;
  if(!(k&&PORTRAIT[k])){k=p.you?'me':(PORTRAIT['c:'+p.name]?'c:'+p.name:(PORTRAIT['v:'+p.name]?'v:'+p.name:null))}
  return avatar(k?Object.assign({},av,{img:k}):av)}
function sprRel(id,m){const g=(typeof GENSPR!=='undefined'&&GENSPR[id])||{},sx=g.s||(id==='s3_2'||id==='s3_4'?'f':'m'),k=sx==='m'?1.04:.965,st=m[0]/m[1]<.55;return (st?1:m[3])*k}
function sprFor(p){
  const id=pickSpr(p);if(id!=='h_stand')return id;
  const pose=p.inj?'crate':(p.sanity<35?'recline':(p.sanity>=75?'guitar':(((S.day||1)+(p.id||0))%2?'squat':'stand')));
  return HPOSE[pose];
}
const FEET=[[690,846],[430,850],[250,834],[560,868],[140,822],[340,874],[775,884]];
function resHtml(p,i){
  const d=ROOMD[clamp(S.cap-2,1,5)-1],xs=d.W/1774,ys=d.H/887,[cx,fy]=FEET[Math.min(i,FEET.length-1)];
  const id=sprFor(p),m=SPR[id],hs=887*(.43+.07*clamp((fy-760)/110,0,1))*ys,h=hs*sprRel(id,m),w=h*m[0]/m[1];
  const left=(cx*xs-w/2)/d.W*100,bot=(1-fy*ys/d.H)*100,wp=w/d.W*100;
  return `<button class="rsd spr ${p.inj?'inj':''} ${p.mad?'mad':''} ${p.fresh?'enter':''}" style="left:${left.toFixed(2)}%;bottom:${bot.toFixed(2)}%;width:${wp.toFixed(2)}%;z-index:${Math.round(fy/10)}" onclick="G.resInfo(${p.id})" aria-label="${p.name}">
  <img src="${m[2]}" alt=""><i class="mb"><i style="width:${clamp(p.sanity,0,100)}%"></i></i>${p.inj?'<b class="ic">＋</b>':''}${p.mad?'<b class="ic z">！</b>':''}<em>${p.name}</em></button>`;
}
G.resInfo=id=>{const p=S.people.find(x=>x.id===id);if(!p)return;G.toast(`${p.name}（${p.role}）　水 ${Math.round(p.thirst)}・糧 ${Math.round(p.hunger)}・心理 ${Math.round(p.sanity)}${p.inj?'・受傷':''}`)};
G.togglePeople=()=>{$('#people').classList.toggle('open')};

function supHtml(){const r=(k,n)=>`<span class="sp"><img src="${ITEMI[k][2]}"><b>×${n}</b></span>`;const w=S.water||0,f=S.food||0;
  return (w>0||f>0)?`<div class="supl">${w>0?r('water',w):''}${f>0?r('food',f):''}</div>`:''}
let SCN_SIG='';
function renderScene(){
  const el=$('#scene');if(!el)return;
  if(!S||!S.people||!S.people.length||$('#hud').hidden){el.hidden=true;document.body.classList.remove('hasscene');SCN_SIG='';return}
  el.hidden=false;document.body.classList.add('hasscene');
  const night=S.cur==='dusk'||S.cur==='night';
  const al=alive();
  const sig=JSON.stringify([S.door,S.cap,S.bedLv,S.weapons,Object.keys(S.items||{}).sort().join(),S.medkits>0,S.water,S.food,al.map(p=>[p.id,p.inj?1:0,p.mad?1:0,Math.round(p.sanity/10)]),S.day,night]);
  const mode=S.ui||'idle';
  if(sig!==SCN_SIG||!el.firstChild){
    SCN_SIG=sig;
    const sorted=al.slice().sort((a,b)=>(b.you?1:0)-(a.you?1:0));
    el.innerHTML=`<div class="scn ${night?'night':''}" style="aspect-ratio:${ROOMD[clamp(S.cap-2,1,5)-1].W}/${ROOMD[clamp(S.cap-2,1,5)-1].H}"><div class="room" style="${roomVars()}">${roomSvg(night)}${sorted.map((p,i)=>resHtml(p,i)).join('')}<div class="knockb" aria-hidden="true"><img src="${UIIMG.knock}" alt="叩叩叩"></div></div><div class="vig"></div>
    <div class="slabel l"><span>房間 Lv${S.cap-2}・${al.length}/${S.cap} 人</span></div><div class="slabel r"><span>房門 Lv${S.door}・強度 ${DOOR(S.door)}</span></div>
    ${stashHtml()}${supHtml()}<button class="slabel b" onclick="G.togglePeople()">房客數據</button></div>`;
    al.forEach(p=>{p.fresh=false});
  }
  const scn=el.firstChild;if(scn){scn.classList.toggle('knock',mode==='knock');scn.classList.toggle('zoom',mode==='zoom')}
}
const _render0=render;
render=function(){_render0();renderScene()};

/* ----- 貓眼：敲門 → 點貓眼 → 轉場 → 對話視窗 ----- */
function showKnock(){
  S.ui='knock';renderScene();
  stage(`${notesHtml()}${gd('門外有人。點一下門上的貓眼，或按下方按鈕，看看是誰。')}<div class="card lit knockc"><div class="tag">叩叩叩</div><h2>門外傳來敲門聲</h2><p>有人在門外。你要不要湊近貓眼看一眼？</p><button class="btn" onclick="G.peek()">湊近貓眼</button></div>`);
}
G.peek=()=>{
  if(!S||S.ui==='zoom'||S.cur!=='visitor'||!S.v||S.v.done)return;
  S.ui='zoom';renderScene();
  const go=()=>{if(S&&S.cur==='visitor'&&S.v&&!S.v.done&&S.ui==='zoom')showVisitor()};
  if(FASTMODE())go();else setTimeout(go,750);
};
