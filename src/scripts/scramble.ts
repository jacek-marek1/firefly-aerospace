// ---- text scramble: glyphs cycle through random chars (dim) and lock in one by one (bright) ----
export function scramble(el:HTMLElement,speed=1){
  let target='',chars:HTMLSpanElement[]=[],settle:number[]=[],timer=0;
  const pick=(a:string)=>a[Math.floor(Math.random()*a.length)];
  const rnd=(t:string)=>/\d/.test(t)?pick('0123456789'):/[a-z]/.test(t)?pick('abcdefghijklmnopqrstuvwxyz'):/[A-Z]/.test(t)?pick('ABCDEFGHIJKLMNOPQRSTUVWXYZ'):t;
  const render=()=>{const now=performance.now();let busy=false;
    chars.forEach((c,i)=>{const t=target[i];
      if(t===' '||now>=settle[i]){if(c.textContent!==t)c.textContent=t;c.style.opacity='1'}
      else{c.textContent=rnd(t);c.style.opacity='.35';busy=true}});
    if(busy)timer=window.setTimeout(render,Math.max(24,45*speed));else timer=0};
  return (str:string,force=false)=>{
    if(str===target&&!force)return;const old=force?'':target;target=str;
    if(force||chars.length!==str.length||chars[0]?.parentNode!==el){el.textContent='';chars=[...str].map(()=>{const c=document.createElement('span');el.appendChild(c);return c});settle=[...str].map(()=>0)}
    const now=performance.now();let k=0;
    [...str].forEach((ch,i)=>{if(old[i]!==ch){settle[i]=now+(160+(k++)*70+Math.random()*120)*speed}});
    if(!timer)render();
  };
}

