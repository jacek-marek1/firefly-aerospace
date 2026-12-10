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
  if(document.getElementById('preloader')?.isConnected&&!document.documentElement.classList.contains('hero-go'))lenis.stop();
  addEventListener('intro:done',()=>lenis.start());
  const raf=(t:number)=>{lenis.raf(t);requestAnimationFrame(raf)};requestAnimationFrame(raf);
  document.addEventListener('click',e=>{const a=(e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    const h=a?.getAttribute('href');if(a&&h&&h.length>1&&document.querySelector(h)){e.preventDefault();lenis.scrollTo(h,{offset:-90,duration:1.4})}});

  const tag=(sel:string,kind='',stagger=0,root:ParentNode=document)=>root.querySelectorAll<HTMLElement>(sel).forEach((el,i)=>{
    if(el.hasAttribute('data-reveal'))return;el.setAttribute('data-reveal',kind);if(stagger)el.style.setProperty('--d',`${i*stagger}ms`)});
  // sections
  document.querySelectorAll('main > section:not(:first-of-type)').forEach(sec=>{
    sec.querySelectorAll<HTMLElement>('.eyebrow, h2, h3:not(.h-sm), .body-md, .body-lg, .btn, [class*="aspect-"]').forEach((el,i)=>{
      if(el.closest('[data-reveal]')||el.closest('.btn'))return;
      const isImg=el.className.includes('aspect-');
      el.setAttribute('data-reveal',isImg?'img':'');el.style.setProperty('--d',`${isImg?0:Math.min(i,5)*90}ms`)});
  });
  // grids & rows: stagger children
  document.querySelectorAll('main .grid.border-t, [data-theme="on-accent"] .border-t, main section .md\\:grid-cols-3').forEach(g=>
    Array.from(g.children).forEach((c,i)=>{const el=c as HTMLElement;if(el.hasAttribute('data-reveal'))return;el.setAttribute('data-reveal','');el.style.setProperty('--d',`${i*110}ms`)}));
  // vehicle stat rows
  document.querySelectorAll<HTMLElement>('[data-vehicle] .border-b').forEach((r,i)=>{r.setAttribute('data-reveal','');r.style.setProperty('--d',`${(i%6)*70}ms`)});
  // footer
  document.querySelectorAll<HTMLElement>('footer h2, footer form, footer h5, footer ul').forEach((el,i)=>{el.setAttribute('data-reveal','');el.style.setProperty('--d',`${Math.min(i,8)*70}ms`)});

  // clipped elements (img/line) can't be observed directly -> observe their parent and map back
  const map=new Map<Element,HTMLElement[]>();
  // start the image reveal only once the photo is decoded (no pop-in / half-painted frames)
  const show=(t:HTMLElement)=>{const im=t.getAttribute('data-reveal')==='img'?t.querySelector('img'):null;
    if(!im){t.classList.add('in');return}
    Promise.race([im.decode().catch(()=>{}),new Promise(r=>setTimeout(r,1500))]).then(()=>requestAnimationFrame(()=>t.classList.add('in')))};
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){(map.get(e.target)||[]).forEach(show);io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  document.querySelectorAll<HTMLElement>('[data-reveal]').forEach(el=>{
    const k=el.getAttribute('data-reveal');const t=(k==='img'||k==='line')?el.parentElement!:el;
    if(!map.has(t)){map.set(t,[]);io.observe(t)}map.get(t)!.push(el)});

  // parallax (as on Version B): photo sits at scale 1.14 and drifts +-6% of its height with scroll
  const par=[...document.querySelectorAll<HTMLImageElement>('main > section:first-of-type > img, #cta > img, main > section:not(#vehicle) .brackets > img, .mcard-img')];
  par.forEach(i=>{if(i.closest('#cta'))i.style.scale='1.15';else if(!i.closest('main > section:first-of-type')&&!i.classList.contains('mcard-img'))i.style.scale='1.14';i.setAttribute('data-parallax','')});
  const tick=()=>{par.forEach(img=>{const s=img.parentElement!.getBoundingClientRect();
    if(s.bottom<0||s.top>innerHeight)return;const p=Math.max(-1,Math.min(1,(s.top+s.height/2-innerHeight/2)/innerHeight));img.style.translate=`0 ${p*-6}%`})};
  lenis.on('scroll',tick);tick();
})();


// ---- intro: preloader countdown -> hero entrance ----
(()=>{
  const root=document.documentElement,pl=document.getElementById('preloader');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  // tag hero pieces: header chrome, breadcrumb items one by one, then eyebrow, title, copy, buttons
  const hero=document.querySelector('main > section')!;
  let d=0;const step=(el:Element|null,kind='',gap=160)=>{if(!el)return;el.setAttribute('data-hero',kind);(el as HTMLElement).style.setProperty('--d',`${d}ms`);d+=gap};
  step(document.getElementById('livebar'),'fade',0);step(document.getElementById('site-header'),'fade',120);
  hero.querySelectorAll('nav[aria-label="Breadcrumb"] > *').forEach(c=>step(c,'',90));
  d+=60;
  step(hero.querySelector('.eyebrow'),'',150);step(hero.querySelector('h1'),'h1',170);step(hero.querySelector('p'),'',130);
  hero.querySelectorAll('.btn').forEach(b=>step(b,'',90));
  hero.querySelector(':scope > img')?.setAttribute('data-hero','img');
  const go=()=>{root.classList.add('hero-go');dispatchEvent(new Event('intro:done'))};
  if(!pl||reduce){pl?.remove();go();return}
  document.body.style.overflow='hidden';
  const pct=document.getElementById('pl-pct')!,bar=document.getElementById('pl-bar')!,st=document.getElementById('pl-status')!;
  // real work: hero photo, fonts, first rocket frames
  let loaded=0;const tasks=3;const tick=()=>{loaded++};
  const hi=hero.querySelector<HTMLImageElement>(':scope > img');
  hi&&!hi.complete?hi.addEventListener('load',tick,{once:true}):tick();
  document.fonts.ready.then(tick);
  const rk=new Image();rk.onload=rk.onerror=tick;rk.src='/alpha360/f0000.png';
  const MIN=950,t0=performance.now();let shown=0;
  const labels=['Systems check','Fueling','Engine chill','Pressurization','Ignition'];
  let last=performance.now();
  const frame=()=>{
    const now=performance.now(),dt=Math.min(600,now-last);last=now; // frame-rate independent easing
    const t=Math.min(1,(now-t0)/MIN),time=1-Math.pow(1-t,2.2),real=loaded/tasks;
    const target=Math.min(time,real<1?Math.min(.9,real):1);
    shown+= (target-shown)*(1-Math.exp(-dt/70)); if(target>=1&&shown>.995)shown=1;
    bar.style.transform=`scaleX(${shown})`;pct.textContent=String(Math.round(shown*100)).padStart(3,'0')+'%';
    st.textContent=shown>=1?'Liftoff':labels[Math.min(labels.length-1,Math.floor(shown*labels.length))];
    if(shown<1){requestAnimationFrame(frame);return}
    setTimeout(()=>{pl.classList.add('done');document.body.style.overflow='';go();setTimeout(()=>pl.remove(),1100)},60); // hero starts while the black screen is still fading, no hard cut
  };
  requestAnimationFrame(frame);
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
// ---- feature panels: desktop = the photo column widens to full-bleed as you scroll (text becomes a glass card); phones = simple reveal ----
(()=>{
  const panels=[...document.querySelectorAll<HTMLElement>('[data-fpanel]')];if(!panels.length)return;
  const desk=()=>matchMedia('(min-width:1024px)').matches,sm=(t:number)=>t*t*(3-2*t),cl=(v:number)=>Math.max(0,Math.min(1,v));
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.3});
  panels.forEach(el=>io.observe(el));
  const geo=new Map<HTMLElement,{l:number,r:number}>();
  const measure=()=>panels.forEach(el=>{
    const w=el.querySelector<HTMLElement>('.fp-in')!,cs=getComputedStyle(w),r=w.getBoundingClientRect(),L=r.left+parseFloat(cs.paddingLeft),R=r.right-parseFloat(cs.paddingRight),gap=80,col=(R-L-gap)/2,vw=document.documentElement.clientWidth;
    geo.set(el,el.classList.contains('is-right')?{l:L+col+gap,r:vw-R}:{l:L,r:vw-(L+col)});
  });
  // scroll-driven, eased with a little inertia so it never snaps; starts as the panel enters the screen
  const cur=new Map<HTMLElement,number>(),curE=new Map<HTMLElement,number>();
  const run=()=>{
    if(!desk()){panels.forEach(el=>{el.style.removeProperty('--p');el.style.removeProperty('--e');['ct','cr','cb','cl'].forEach(k=>el.style.removeProperty('--'+k))});return}
    const vh=innerHeight;
    panels.forEach(el=>{
      const g=geo.get(el);if(!g)return;const r=el.getBoundingClientRect();if(r.bottom<-50||r.top>vh+50)return;
      const D=vh*.55+.38*(r.height-vh),tgt=cl((vh*.55-r.top)/D);
      let c=cur.get(el)??tgt;c+=(tgt-c)*.14;if(Math.abs(tgt-c)<.0005)c=tgt;cur.set(el,c);
      const p=c*c*c*(c*(c*6-15)+10);
      // exit: once the sticky stage starts to leave, the photo eases back in (narrows, fades, drifts) instead of being cut off by the next panel
      const eT=sm(cl((vh-r.bottom)/(vh*.75)));let e=curE.get(el)??eT;e+=(eT-e)*.14;if(Math.abs(eT-e)<.0005)e=eT;curE.set(el,e);
      const vw=document.documentElement.clientWidth;
      el.style.setProperty('--p',p.toFixed(4));el.style.setProperty('--e',e.toFixed(4));
      el.style.setProperty('--cl',(g.l*(1-p)+vw*.05*e).toFixed(1)+'px');el.style.setProperty('--cr',(g.r*(1-p)+vw*.05*e).toFixed(1)+'px');
      el.style.setProperty('--ct',(vh*.17*(1-p)+vh*.1*e).toFixed(1)+'px');el.style.setProperty('--cb',(vh*.17*(1-p)+vh*.1*e).toFixed(1)+'px');
    });
  };
  const loop=()=>{run();requestAnimationFrame(loop)};
  const all=()=>{measure();run()};
  addEventListener('resize',all);addEventListener('load',all);all();requestAnimationFrame(loop);
})();

// ---- mobile spec accordion: one open at a time ----
(()=>{
  const mq=matchMedia('(max-width: 1023px)');
  document.querySelectorAll<HTMLElement>('.veh-specs').forEach(box=>{
    const all=[...box.querySelectorAll<HTMLDetailsElement>('details.acc')];
    all.forEach(d=>d.addEventListener('toggle',()=>{if(d.open&&mq.matches)all.forEach(o=>{if(o!==d)o.open=false})}));
  });
})();
