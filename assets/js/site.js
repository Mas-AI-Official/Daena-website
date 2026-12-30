/* page contents and the deck */
{
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
// the bar turns dark over the footer
const bar=$('bar'),foot=document.querySelector('.more'),toc=[...document.querySelectorAll('.docs-nav a')];
const look=()=>{if(foot){const dark=foot.getBoundingClientRect().top<42;bar.classList.toggle('sc',dark);bar.classList.toggle('light',!dark)}let on=toc[0];for(const a of toc)if($(a.hash.slice(1)).getBoundingClientRect().top<innerHeight*.35)on=a;
  toc.forEach(a=>{const was=a.hasAttribute('aria-current');if(a===on){a.setAttribute('aria-current','true');const u=a.closest('ul');if(!was&&u.scrollWidth>u.clientWidth)u.scrollTo({left:a.offsetLeft-24,behavior:calm?'auto':'smooth'})}else a.removeAttribute('aria-current')})};
addEventListener('scroll',look,{passive:true});look();
const deck=document.querySelector('.deck');
if(deck){const n=deck.children.length,out=document.querySelector('.deck-nav output'),at=()=>Math.round(deck.scrollLeft/deck.clientWidth),go=k=>deck.scrollTo({left:Math.max(0,Math.min(n-1,k))*deck.clientWidth,behavior:calm?'auto':'smooth'});
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(at()+ +b.dataset.go));deck.addEventListener('scroll',()=>{out.textContent=`${at()+1} of ${n}`},{passive:true});
  addEventListener('keydown',e=>{if(e.target.closest('dialog,mas-menu'))return;if(e.key==='ArrowRight')go(at()+1);if(e.key==='ArrowLeft')go(at()-1)})}
}
