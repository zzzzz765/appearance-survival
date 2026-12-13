/* 結尾感謝彈窗＋Google 表單 */
const FORM_URL='https://docs.google.com/forms/d/e/1FAIpQLSc7VuqeA9laayPEVB6ZzKhpTCZA87mpmNEnZvzGENDZ-JSZtQ/viewform?usp=header';
G.thanks=(auto)=>{
  if(auto&&S._thanked)return;S._thanked=1;
  if(document.getElementById('thanks'))return;
  const d=document.createElement('div');d.id='thanks';d.className='thanks-ov';
  d.innerHTML='<div class="thanks-box" role="dialog" aria-modal="true"><h2>感謝你玩到最後</h2><p>謝謝你對這個遊戲的支持。<br>如果願意，請花一分鐘填寫回饋表單，告訴我們你的想法，幫助遊戲變得更好。</p><div class="row"><a class="btn" href="'+FORM_URL+'" target="_blank" rel="noopener">前往填寫表單</a><button class="btn ghost" onclick="G.thanksClose()">稍後再說</button></div></div>';
  d.addEventListener('click',e=>{if(e.target===d)G.thanksClose()});
  document.body.appendChild(d);
};
G.thanksClose=()=>{const d=document.getElementById('thanks');if(d)d.remove()};
