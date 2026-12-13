/* ===== 外貌 SVG 產生器：用屬性組合出人像，疤痕只是屬性之一 ===== */
const SKIN=['#efcfae','#d9ac80','#b98159','#8a5a3c'];
const HAIRC=['#2a2220','#5a3a26','#c9a15a','#a8a8aa','#7a2f3a','#1f2f4a'];
const CLOTH=['#4a5d73','#6b4f4f','#3f6150','#7a6a3a','#55506e','#2f3640','#8a4f3d'];
function scarBlob(x,y,r){
  return `<g transform="translate(${x},${y}) scale(${r})"><path d="M-1 -.4C-.6 -1 .5 -.9 .9 -.3C1.1 .3 .4 1 -.2 .9C-.8 .8 -1.2 .2 -1 -.4Z" fill="#c4705f" opacity=".82"/><path d="M-.5 -.2C-.2 -.6 .4 -.5 .5 0C.5 .4 0 .6 -.3 .5C-.6 .4 -.7 .1 -.5 -.2Z" fill="#e3a898" opacity=".75"/></g>`;
}
function avatar(a){
  if(a&&a.img&&typeof PORTRAIT!=='undefined'&&PORTRAIT[a.img])return `<img class="pimg" src="${PORTRAIT[a.img]}" alt="">`;
  a=Object.assign({skin:1,hair:'short',hc:0,cl:0,build:1,mood:'flat'},a||{});
  const sk=SKIN[a.skin],hc=HAIRC[a.hc],cl=CLOTH[a.cl],bw=[26,32,40][a.build];
  let s='<svg viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">';
  if(a.hair==='long')s+=`<path d="M30 46C28 24 42 18 50 18S72 24 70 46L74 92H26Z" fill="${hc}"/>`;
  s+=`<path d="M${50-bw} 120C${50-bw} 96 ${58-bw} 84 50 82C${bw+42} 84 ${50+bw} 96 ${50+bw} 120Z" fill="${a.suit?'#23272e':cl}"/>`;
  if(a.suit)s+='<path d="M44 84L50 100L56 84Z" fill="#e8e8e8"/><path d="M50 90l-2 12 2 3 2-3z" fill="#7a1f2a"/>';
  if(a.bag)s+=`<path d="M34 84L66 120" stroke="#2b2118" stroke-width="5"/>`;
  if(a.blood)s+='<path d="M36 100q4-6 8 0t-2 8-6-2z M60 94q5-4 7 2t-3 6z" fill="#8f1d1d" opacity=".85"/>';
  s+=`<rect x="43" y="64" width="14" height="20" rx="5" fill="${sk}"/>`;
  if(a.scar==='neck'||a.scar==='both')s+=scarBlob(52,76,7);
  if(a.scar==='arm')s+=scarBlob(30,100,9)+scarBlob(70,104,8);
  if(a.tattoo)s+='<path d="M39 74q4 4 8 0M53 76q4 4 8 0M44 80q6 3 12 0" stroke="#2a3a4a" stroke-width="1.6" fill="none"/>';
  s+=`<ellipse cx="33" cy="50" rx="3" ry="5" fill="${sk}"/><ellipse cx="67" cy="50" rx="3" ry="5" fill="${sk}"/>`;
  s+=`<ellipse cx="50" cy="48" rx="17" ry="20" fill="${sk}"/>`;
  if(a.scar==='cheek'||a.scar==='both'||a.scar==='jaw')s+=scarBlob(41,55,9);
  if(a.acne)s+='<g fill="#b8524a" opacity=".85"><circle cx="40" cy="54" r="1.2"/><circle cx="44" cy="60" r="1"/><circle cx="58" cy="55" r="1.2"/><circle cx="61" cy="49" r="1"/><circle cx="55" cy="61" r="1.1"/><circle cx="38" cy="47" r="1"/><circle cx="50" cy="40" r="1"/></g>';
  if(a.blood)s+='<path d="M56 38q4 2 3 7t-4 1z" fill="#8f1d1d" opacity=".85"/>';
  const hair={short:`<path d="M32 46C31 28 44 24 50 24S69 29 68 46C64 38 58 34 50 34S36 38 32 46Z" fill="${hc}"/>`,
    gray:`<path d="M32 46C31 28 44 24 50 24S69 29 68 46C64 38 58 34 50 34S36 38 32 46Z" fill="${HAIRC[3]}"/>`,
    long:`<path d="M32 48C30 28 44 24 50 24S70 28 68 48C64 36 58 33 50 33S36 36 32 48Z" fill="${hc}"/>`,
    bun:`<path d="M32 46C31 28 44 24 50 24S69 29 68 46C64 38 58 34 50 34S36 38 32 46Z" fill="${hc}"/><circle cx="50" cy="19" r="7" fill="${hc}"/>`,
    curly:`<g fill="${hc}"><circle cx="36" cy="32" r="7"/><circle cx="46" cy="26" r="8"/><circle cx="57" cy="26" r="8"/><circle cx="65" cy="33" r="7"/><circle cx="33" cy="42" r="5"/><circle cx="67" cy="42" r="5"/></g>`,
    bald:''}[a.hair]||'';
  s+=hair;
  s+='<g fill="#1b1b1b"><circle cx="43" cy="50" r="1.7"/><circle cx="57" cy="50" r="1.7"/></g>';
  s+='<path d="M39 45q4-2 7 0M54 45q4-2 7 0" stroke="#2a2220" stroke-width="1.2" fill="none" opacity=".7"/>';
  if(!a.mask){
    const m={smile:'M44 59Q50 64 56 59',flat:'M45 60H55',worried:'M45 62Q50 57 55 62'}[a.mood];
    s+=`<path d="${m}" stroke="${a.lip?'#c0394f':'#6b3b30'}" stroke-width="${a.lip?2.4:1.6}" fill="none" stroke-linecap="round"/>`;
  }
  if(a.lip)s+='<path d="M39 49q4-2 8 0M53 49q4-2 8 0" stroke="#2a2a3a" stroke-width="1.3" fill="none"/>';
  if(a.mask)s+='<path d="M33 54Q50 51 67 54L65 68Q50 74 35 68Z" fill="#cfd6dc"/><path d="M33 56L28 52M67 56L72 52" stroke="#cfd6dc" stroke-width="1.2"/>';
  if(a.glasses)s+='<g stroke="#222" stroke-width="1.5" fill="none"><circle cx="43" cy="50" r="6"/><circle cx="57" cy="50" r="6"/><path d="M49 50h2"/></g>';
  if(a.cap)s+=`<path d="M31 41C31 22 69 22 69 41Z" fill="${CLOTH[5]}"/><path d="M28 41H72l-3 4H31z" fill="${CLOTH[5]}"/>`;
  return s+'</svg>';
}
