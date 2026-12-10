import { scramble } from './scramble';
import './vehicle';
import Lenis from 'lenis';
// live bar
document.querySelector('[data-close-livebar]')?.addEventListener('click',()=>document.getElementById('livebar')?.remove());
// mega menus (one open at a time) + header turns solid after scroll
const trigs=[...document.querySelectorAll<HTMLElement>('[data-mega]')],megas=trigs.map(t=>document.getElementById('mega-'+t.dataset.mega)!);
const closeAll=()=>{megas.forEach(m=>m.classList.add('hidden'));trigs.forEach(t=>{t.setAttribute('aria-expanded','false');t.classList.remove('is-open')})};
trigs.forEach((t,i)=>t.addEventListener('click',e=>{e.stopPropagation();const open=megas[i].classList.contains('hidden');closeAll();if(open){megas[i].classList.remove('hidden');t.setAttribute('aria-expanded','true');t.classList.add('is-open')}}));
document.addEventListener('click',e=>{if(!(e.target as HTMLElement).closest('.mega'))closeAll()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeAll()});
const hdr=document.getElementById('site-header');
const solid=()=>hdr?.classList.toggle('is-solid',scrollY>24);solid();addEventListener('scroll',solid,{passive:true});
// mobile menu: hamburger -> glass sheet with drill-down panels (Launch / Spacecraft / AI Solutions / Company)
(()=>{
  const btn=document.querySelector<HTMLButtonElement>('.burger'),mm=document.getElementById('mobile-menu');if(!btn||!mm)return;
  const root=document.getElementById('mmp-root')!,subs=[...mm.querySelectorAll<HTMLElement>('.mm-p:not(.mm-p--root)')];
  const show=(key:string|null)=>{
    if(key)mm.dataset.panel=key;else delete mm.dataset.panel;
    root.toggleAttribute('inert',!!key);subs.forEach(p=>p.toggleAttribute('inert',p.id!=='mmp-'+key));
    if(key)subs.find(p=>p.id==='mmp-'+key)?.scrollTo(0,0)};
  const set=(on:boolean)=>{
    if(on){const h=hdr?.getBoundingClientRect().bottom??72;mm.style.setProperty('--mm-top',Math.max(0,h)+'px')}
    mm.classList.toggle('is-open',on);mm.toggleAttribute('inert',!on);mm.setAttribute('aria-hidden',String(!on));
    btn.setAttribute('aria-expanded',String(on));document.documentElement.classList.toggle('mm-open',on);
    const l=(window as any).__lenis;on?l?.stop():l?.start();
    if(!on)setTimeout(()=>{if(!mm.classList.contains('is-open'))show(null)},560)};
  btn.addEventListener('click',()=>set(!mm.classList.contains('is-open')));
  mm.addEventListener('click',e=>{const t=e.target as HTMLElement;
    const o=t.closest<HTMLElement>('[data-mm-open]');if(o){show(o.dataset.mmOpen!);return}
    if(t.closest('[data-mm-back]')){show(null);return}
    if(t.closest('a'))set(false)});
  addEventListener('keydown',e=>{if(e.key!=='Escape'||!mm.classList.contains('is-open'))return;mm.dataset.panel?show(null):set(false)});
  matchMedia('(min-width: 1024px)').addEventListener('change',e=>{if(e.matches)set(false)});
})();
// newsletter
document.querySelectorAll<HTMLFormElement>('[data-newsletter]').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();f.querySelector<HTMLElement>('.nl-done')!.hidden=false}));
// ---- smooth scroll + reveal + parallax ----
(()=>{
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce)return;
  const lenis=new Lenis({lerp:.1,wheelMultiplier:.9});(window as any).__lenis=lenis;
  const raf=(t:number)=>{lenis.raf(t);requestAnimationFrame(raf)};requestAnimationFrame(raf);
  document.addEventListener('click',e=>{const a=(e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    const h=a?.getAttribute('href');if(a&&h&&h.length>1&&document.querySelector(h)){e.preventDefault();lenis.scrollTo(h,{offset:-90,duration:1.4})}});

  // scroll fade-ins removed: sections below the hero are static

  // parallax (as on Version B): photo sits at scale 1.2 and drifts +-9% of its height with scroll
  const par=[...document.querySelectorAll<HTMLImageElement>('main > section:first-of-type > img, #cta > img, main > section:not(#vehicle) .brackets > img, .mcard-img')];
  par.forEach(i=>{if(i.closest('#cta'))i.style.scale='1.2';else if(!i.classList.contains('mcard-img'))i.style.scale='1.2';i.setAttribute('data-parallax','')});
  const tick=()=>{par.forEach(img=>{const s=img.parentElement!.getBoundingClientRect();
    if(s.bottom<0||s.top>innerHeight)return;const p=Math.max(-1,Math.min(1,(s.top+s.height/2-innerHeight/2)/innerHeight));img.style.translate=`0 ${p*-9}%`})};
  lenis.on('scroll',tick);tick();
})();


// ---- Vehicle: numbers + labels scramble in when their row scrolls into view; tooltips on hover ----
(()=>{
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  document.querySelectorAll<HTMLElement>('[data-vehicle]').forEach(sec=>{
  const rows=[...sec.querySelectorAll<HTMLElement>('.border-b')];
  const jobs=new Map<HTMLElement,{el:HTMLElement,text:string,run:(s:string)=>void}[]>();
  rows.forEach(r=>{
    const kids=[...r.querySelectorAll<HTMLElement>('span.label, b, small')];
    const els=kids.length?kids:[r];
    jobs.set(r,els.map(el=>{const text=el.textContent||'';el.style.display=getComputedStyle(el).display==='inline'?'inline-block':'';el.style.minWidth='0';
      const run=scramble(el,.9);el.textContent='\u00a0';return{el,text,run}}));
  });
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;io.unobserve(e.target);
    jobs.get(e.target as HTMLElement)!.forEach((j,i)=>setTimeout(()=>{j.el.textContent='';j.run(j.text)},i*100))}),{threshold:.6});
  rows.forEach(r=>io.observe(r));
  // hotspot tooltips decode on hover
  sec.querySelectorAll<HTMLElement>('.hot').forEach(h=>{const tip=h.querySelector<HTMLElement>('.hot-tip');if(!tip)return;
    const text=tip.textContent||'';const run=scramble(tip,.6);
    h.addEventListener('pointerenter',()=>run(text,true));
    h.addEventListener('focus',()=>run(text,true))});
  });
})();

// ---- version switcher: Product V1 / V2 (one visible at a time) ----
(()=>{
  const root=document.documentElement,btns=[...document.querySelectorAll<HTMLElement>('.ver-toggle [data-product]')];
  const q=new URLSearchParams(location.search).get('product');
  const saved=(q==='v2'||q==='v1')?q:(localStorage.getItem('product')||'v1');
  const apply=(v:string,jump=false)=>{
    const old=document.getElementById(root.dataset.product==='v2'?'vehicle-v2':'vehicle');
    const r=old?.getBoundingClientRect();const inside=!!r&&r.top<innerHeight*.5&&r.bottom>innerHeight*.5;
    root.dataset.product=v;localStorage.setItem('product',v);
    btns.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.product===v)));
    if(jump&&inside){const n=document.getElementById(v==='v2'?'vehicle-v2':'vehicle')!;const y=n.getBoundingClientRect().top+scrollY;
      const l=(window as any).__lenis;l?l.scrollTo(y,{immediate:true}):scrollTo(0,y)}
  };
  apply(saved);
  const frame=document.querySelector<HTMLElement>('.mob-frame'),ifr=frame?.querySelector('iframe') as HTMLIFrameElement|null;
  const vbtns=[...document.querySelectorAll<HTMLElement>('.ver-toggle [data-view]')];
  if(window.self!==window.top)root.classList.add('embed');
  const setView=(m:boolean)=>{
    if(!frame||!ifr)return;
    frame.hidden=!m;vbtns.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.view==='mobile')===m)));
    if(m)ifr.src=location.pathname+'?product='+root.dataset.product+'&embed=1';else ifr.src='about:blank';
    document.body.style.overflow=m?'hidden':'';
  };
  vbtns.forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view==='mobile')));
  btns.forEach(b=>b.addEventListener('click',()=>{apply(b.dataset.product!,true);if(frame&&!frame.hidden)setView(true)}));
})();

// ---- past missions carousel (arrows, progress bars) ----
document.querySelectorAll<HTMLElement>('[data-carousel]').forEach(c=>{
  const tr=c.querySelector<HTMLElement>('[data-car-track]')!,bars=[...c.querySelectorAll<HTMLElement>('.car-bars i')],btns=[...c.querySelectorAll<HTMLButtonElement>('[data-car]')];
  const cards=[...tr.children] as HTMLElement[];
  const upd=()=>{
    const step=cards[1]?cards[1].offsetLeft-cards[0].offsetLeft:tr.clientWidth,i=Math.round(tr.scrollLeft/step);
    bars.forEach((b,k)=>b.classList.toggle('on',k===i));
    btns[0].disabled=tr.scrollLeft<4;btns[1].disabled=tr.scrollLeft>tr.scrollWidth-tr.clientWidth-4;
  };
  btns.forEach(b=>b.addEventListener('click',()=>{const step=cards[1].offsetLeft-cards[0].offsetLeft;tr.scrollBy({left:step*+b.dataset.car!,behavior:'smooth'})}));
  tr.addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);upd();
});
// ---- mobile spec accordion: one open at a time ----
(()=>{
  const mq=matchMedia('(max-width: 1023px)');
  document.querySelectorAll<HTMLElement>('.veh-specs').forEach(box=>{
    const all=[...box.querySelectorAll<HTMLDetailsElement>('details.acc')];
    all.forEach(d=>d.addEventListener('toggle',()=>{if(d.open&&mq.matches)all.forEach(o=>{if(o!==d)o.open=false})}));
  });
})();
