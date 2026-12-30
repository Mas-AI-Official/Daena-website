/* Daena's own touches on the shared MAS-AI menu (assets/menu/mas-menu.js, used as it comes) */
customElements.whenDefined('mas-menu').then(()=>{
const menu=document.getElementById('bar'),r=menu&&menu.shadowRoot;if(!r)return;
// the first drop-down also holds Daena's other pages, so it isn't only "On this page"
for(const b of [r.querySelector('nav [data-k=own]'),r.querySelector('[aria-controls=f-own]')])if(b)b.textContent='This site';
// mark the page you're on
const here=location.pathname.replace(/\/$/,'/index.html').split('/').pop();
r.querySelectorAll('.own a').forEach(a=>{const h=a.getAttribute('href');if(h[0]!=='#'&&h===here){a.setAttribute('aria-current','page');a.style.textDecoration='underline';a.style.textUnderlineOffset='5px'}});
// links to a part of the same page: go there once the menu has closed
menu.addEventListener('click',e=>{const a=e.composedPath().find(n=>n.localName==='a'),h=a&&a.getAttribute('href');if(!h||h[0]!=='#'||h.length<2)return;e.preventDefault();
  setTimeout(()=>{if(self.daenaJump)self.daenaJump(h);else document.getElementById(h.slice(1)).scrollIntoView();const t=document.getElementById(h.slice(1));if(!t.hasAttribute('tabindex'))t.tabIndex=-1;t.focus({preventScroll:true})},30)});
});
