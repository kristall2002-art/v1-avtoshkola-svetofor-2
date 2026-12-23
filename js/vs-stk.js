/* Плашка «Спецпредложение» на сайтах автошкол: живой стикер с vseti-site.ru как есть (Сергей 04.12 через KATE).
   Отличия от оригинала: экраны сайта школы — слайды со своей прокруткой (.sec-scroll), окна — .modal.open, меню — #mmenu.open,
   нижняя панель .bar не даёт ставить стикер на неё; источник #promoStk скрыт, копия — ссылка на страницу предложения.
   Living sticker. A fixed-position copy of #promoStk that hops between FREE viewport corners.
   Texts are never written here: everything is cloned from the markup, so translations carry over.
   Only transform and opacity are animated; timers and rAF stop when the tab is hidden. */
(function(){
'use strict';
var D=document, H=D.documentElement;
var src=D.getElementById('promoStk'), hdr=D.getElementById('hdr'), intro=null, bar=D.querySelector('.bar');
if(!src||!H.animate||!window.IntersectionObserver) return;
function hc(){return H.getAttribute('data-hc')==='1';}
function modalOpen(){return !!D.querySelector('.modal.open');}
function sy(){var a=D.querySelector('.sec.active .sec-scroll');return scrollY+(a?a.scrollTop:0);}
var rmq=matchMedia('(prefers-reduced-motion: reduce)'), wmq=matchMedia('(min-width: 1240px)');
if(rmq.matches) return;

var sy0=-1;
var CYCLE=10000, SETTLE=380, EXIT=420, MINGAP=2600;
var FX=['sparks','flip','neon','letters'];
var st={shown:false,ready:false,srcVis:false,hv:false,foc:false,sec:0,secShown:-1,corner:'',fx:'',cmp:false,x:0,y:0,w:0,h:0,Z:1,
  cyc:0,kk:0,settle:0,watch:0,sraf:0,lastScroll:0,lastHide:-1e9,lastShow:-1e9,exitA:null,anims:[],tm:[],raf:0,first:true,popT:0};

/* ---------- layer ---------- */
function el(tag,cls,par){var e=D.createElement(tag);if(cls)e.className=cls;if(par)par.appendChild(e);return e;}
var layer=el('div','stk-fl'); layer.setAttribute('data-s','off');
var tilt=el('div','stk-tilt',layer), o=el('div','stk-o',tilt), m=el('div','stk-m',o);
var halo=el('span','stk-halo',m), ring=el('span','stk-ring',m);
var btn=src.cloneNode(true); btn.removeAttribute('id'); btn.removeAttribute('style'); btn.className='promo-stk'; m.appendChild(btn);
var back=el('span','stk-back',m), tw1=el('i','stk-tw',m), tw2=el('i','stk-tw b',m);
var sp=el('div','stk-sp',tilt), stars=[], i;
[halo,ring,back,tw1,tw2,sp].forEach(function(n){n.setAttribute('aria-hidden','true');});
for(i=0;i<50;i++) stars.push(el('i','stk-st',sp));

/* split texts into words and letters (aria-hidden: the accessible name is the aria-label) */
[].slice.call(btn.querySelectorAll('.ps-a,b,.ps-t')).forEach(function(t){
  var s=t.textContent, prev=null; t.setAttribute('aria-hidden','true'); t.textContent='';
  s.split(/(\s+)/).forEach(function(p){
    if(!p) return;
    if(/^\s+$/.test(p)){ t.appendChild(D.createTextNode(' ')); return; }
    var dash=/^[\u2014\u2013-]$/.test(p), w;
    if(dash&&prev&&t.lastChild&&t.lastChild.nodeType===3){ t.removeChild(t.lastChild); prev.appendChild(D.createTextNode(' ')); w=prev; } /* a lone dash never starts a line */
    else { w=el('span','stk-w',t); prev=w; }
    Array.from(p).forEach(function(c){ var k=el('span','stk-c',w); k.textContent=c; k._c=c; k._p=t; });
  });
});
var chars=[].slice.call(btn.querySelectorAll('.stk-c'));
var bEl=btn.querySelector('b'), bNodes=bEl?[].slice.call(bEl.childNodes):[], bText=bEl?bEl.textContent:'', bDirty=false;
function restoreB(){ if(!bEl||!bDirty) return; bDirty=false; bEl.textContent=''; bNodes.forEach(function(n){bEl.appendChild(n);}); }
/* цена статична: старая 14 990 ₽ зачёркнута, новая 9 990 ₽ крупно — в разметке (Сергей 04.12: «отщёлкивание — шляпа»; перечёркнутая цена) */
H.appendChild(layer);

/* ---------- helpers ---------- */
function now(){return performance.now();}
function rnd(a,b){return a+Math.random()*(b-a);}
function zoomK(){var z=parseFloat(getComputedStyle(H).getPropertyValue('--fs'));return z>0?Math.min(z,1.3):1;}
function an(e,kf,opt){var a=e.animate(kf,opt);st.anims.push(a);return a;}
function later(fn,ms){var t=setTimeout(fn,ms);st.tm.push(t);return t;}
function lock(){ /* fix letter widths so scrambling never changes the sticker size */
  var ws=[],k,c;
  for(k=0;k<chars.length;k++) chars[k].style.width='';
  for(k=0;k<chars.length;k++) ws.push(parseFloat(getComputedStyle(chars[k]).width));
  for(k=0;k<chars.length;k++){ c=chars[k]; c._p._pool=null; if(ws[k]>0){ c.style.width=ws[k]+'px'; c._w=ws[k]; } }
}
function pick(c){ /* a random letter of the same line with a similar width: scrambling stays tidy */
  var pool=c._p._pool||(c._p._pool=chars.filter(function(k){return k._p===c._p&&k._w>0;})), g=[], k, w=c._w||8;
  for(k=0;k<pool.length;k++) if(Math.abs(pool[k]._w-w)<=w*.3+1) g.push(pool[k]);
  if(!g.length) g=pool;
  return g.length?g[Math.floor(Math.random()*g.length)]._c:c._c;
}
function wide(){return wmq.matches;}
function menuOpen(){var mm=D.getElementById('mmenu');return !!(mm&&mm.classList.contains('open'));}
function active(){return st.ready&&!rmq.matches&&!hc()&&!D.hidden&&!modalOpen()&&!menuOpen();}

/* ---------- free-corner search ----------
   No hit-testing (it is slow): one pass over a cached list of content elements, then plain rectangle maths. */
var DECOR='.hero-bg,.sec-bg,.city-bg,.vb,.a4bg,.vl-road,.mesh-flow,.ghost,.hero-veil,.mghost,#intro,.mmenu,.ld-canvas,.cur,.cur-ring';
var MEDIA={IMG:1,VIDEO:1,CANVAS:1,IFRAME:1,INPUT:1,TEXTAREA:1,SELECT:1,BUTTON:1,A:1,SUMMARY:1,PICTURE:1,OBJECT:1,EMBED:1};
var SKIP={SCRIPT:1,STYLE:1,NOSCRIPT:1,LINK:1,META:1,BR:1,SOURCE:1,TEMPLATE:1};
var items=[], itemsT=-1e9;
function ownText(e){var cn=e.childNodes,k;for(k=0;k<cn.length;k++) if(cn[k].nodeType===3&&/\S/.test(cn[k].nodeValue)) return true;return false;}
function collect(){ /* text blocks, media, controls and small painted leaves; refreshed at most every 1.5 s */
  if(now()-itemsT<1500) return;
  var all=D.body.getElementsByTagName('*'), k, e, tn, mq=D.querySelector('.marq'); items=[]; itemsT=now();
  if(mq) items.push(mq); /* the running line moves under a still sticker: treat the whole strip as one block */
  for(k=0;k<all.length;k++){
    e=all[k]; tn=e.tagName;
    if(SKIP[tn]||(mq&&mq.contains(e))) continue;
    if(e instanceof SVGElement){ if(tn==='svg') items.push(e); continue; }
    if(MEDIA[tn]||ownText(e)||!e.firstElementChild){ e._ro=e.closest('[style*="opacity"],.rv'); items.push(e); }
  }
}
function visItems(){
  collect();
  var vw=H.clientWidth, vh=innerHeight, out=[], k, e, r;
  for(k=0;k<items.length;k++){
    e=items[k]; r=e.getBoundingClientRect();
    if(r.width>0&&r.height>0&&r.right>0&&r.left<vw&&r.bottom>0&&r.top<vh){
      if(e._ro&&parseFloat(e._ro.style.opacity!==''?e._ro.style.opacity:getComputedStyle(e._ro).opacity)<.999) r={left:r.left,right:r.right,top:r.top-40,bottom:r.bottom+40,width:r.width,height:r.height+80}; /* still sliding in: reserve its travel */
      out.push({e:e,r:r});
    }
  }
  return out;
}
function hit(r,R){return r.width>0&&r.height>0&&r.right>R.l&&r.left<R.r&&r.bottom>R.t&&r.top<R.b;}
function eo(e,c){ /* effective opacity (0 for hidden): invisible text must not block a corner */
  var v=c.o.get(e); if(v!==undefined) return v;
  var cs=getComputedStyle(e), p=e.parentElement, x=parseFloat(cs.opacity);
  if(isNaN(x)) x=1; if(x<.08&&(e.style.opacity==='0'||e.classList.contains('rv'))) x=1; /* waiting for a reveal animation (.rv на сайтах школ): it will be visible soon */
  if(cs.visibility==='hidden') x=0;
  v=x*(p?eo(p,c):1); c.o.set(e,v); return v;
}
function blocksEl(e,r,R,c){ /* r: border box of e, already known to touch R */
  if(e.closest(DECOR)) return false;
  if(e.closest('.dots')) return false; /* точки навигации — отдельной полосой, см. dotsStrip() */
  if(eo(e,c)<.08) return false;
  if(MEDIA[e.tagName]||e instanceof SVGElement||e.classList.contains('marq')) return true;
  var cn=e.childNodes, n, j, rs, any=false, k;
  for(k=0;k<cn.length;k++){
    n=cn[k];
    if(n.nodeType===3&&/\S/.test(n.nodeValue)){
      any=true; c.rg=c.rg||D.createRange(); c.rg.selectNodeContents(n); rs=c.rg.getClientRects();
      for(j=0;j<rs.length;j++) if(hit(rs[j],R)) return true;
    }
  }
  if(any||e.firstElementChild) return false;
  if(r.width<6||r.height<6) return false;
  var cs=getComputedStyle(e), bg=cs.backgroundColor, a=/rgba\(.*,\s*([\d.]+)\)$/.exec(bg); /* icon, dot, bar */
  return !!((bg&&bg!=='transparent'&&(!a||parseFloat(a[1])>.1))||(cs.borderTopStyle!=='none'&&parseFloat(cs.borderTopWidth)>0)||cs.backgroundImage!=='none');
}
function dotsStrip(){ /* видимая полоса точек навигации справа (кнопки 44 px, точка 8 px по центру) */
  var dz=D.getElementById('dots'), r;
  if(!dz) return null; r=dz.getBoundingClientRect();
  if(!(r.width>0&&r.height>0)) return null;
  var cx=r.left+r.width/2; return {left:cx-22,right:cx+22,top:r.top,bottom:r.bottom,width:44,height:r.height};
}
function freeIn(list,x,y,w,h,mg,c){
  var R={l:x-mg,t:y-mg,r:x+w+mg,b:y+h+mg}, k, it, ds=dotsStrip();
  if(ds&&ds.right>R.l&&ds.left<x+w+4&&ds.bottom>R.t&&ds.top<R.b) return false;
  for(k=0;k<list.length;k++){ it=list[k]; if(hit(it.r,R)&&blocksEl(it.e,it.r,R,c)) return false; }
  return true;
}
function measure(cmp){
  layer.classList.toggle('cmp',cmp); lock();
  st.Z=zoomK(); st.w=btn.offsetWidth*st.Z; st.h=btn.offsetHeight*st.Z;
}
function bottomEdge(){ /* нижняя панель «Маршрут / Позвонить / Записаться» на телефоне: стикер встаёт над ней */
  var vh=innerHeight, r;
  /* панель могла ещё выезжать снизу (r.top за краем экрана) — берём её место по высоте; запас 10 px: повёрнутый стикер шире своей рамки */
  if(bar&&getComputedStyle(bar).display!=='none'){ r=bar.getBoundingClientRect(); if(r.height>0&&r.height<vh*.4) return Math.min(r.top>vh*.5&&r.top<vh?r.top:vh,vh-r.height)-10; }
  return vh;
}
function corners(w,h,top,inset){
  var vw=H.clientWidth, vb=bottomEdge(), ds=dotsStrip(), rx=vw-inset-w;
  if(ds&&ds.left<vw&&ds.left>vw*.6) rx=Math.min(rx,ds.left-8-w); /* правые углы — левее точек навигации */
  return {tr:{x:rx,y:top,t:4},tl:{x:inset,y:top,t:-4},br:{x:rx,y:vb-inset-h,t:-3},bl:{x:inset,y:vb-inset-h,t:3}};
}
function findSpot(){
  var top=Math.max((hdr?hdr.getBoundingClientRect().bottom:0)+24,72), inset=wide()?24:14, mg=wide()?12:10;
  var variants=wide()?[false,true]:[true], vi, names, cs, k, c, vh=innerHeight, vw=H.clientWidth;
  var list=visItems(), ctx={o:new Map(),rg:null};
  for(vi=0;vi<variants.length;vi++){
    measure(variants[vi]);
    if(st.w+2*inset>vw*.62||st.h+top+inset>bottomEdge()*.5) continue;
    cs=corners(st.w,st.h,top,inset);
    names=['tr','tl','br','bl'].sort(function(){return Math.random()-.5;});
    if(st.first){names=['tr','tl','br','bl'];}
    else if(st.corner){names.sort(function(a,b){return (a===st.corner)-(b===st.corner);});}
    for(k=0;k<names.length;k++){
      c=cs[names[k]];
      if(freeIn(list,c.x,c.y,st.w,st.h,mg,ctx)) return {name:names[k],x:c.x,y:c.y,t:c.t,cmp:variants[vi]};
    }
  }
  return null;
}
function stillFree(){
  return freeIn(visItems(),st.x,st.y,st.w,st.h,wide()?12:10,{o:new Map(),rg:null});
}

/* ---------- effects ---------- */
function stopFx(){
  st.anims.forEach(function(a){try{a.cancel();}catch(e){}}); st.anims=[];
  st.tm.forEach(clearTimeout); st.tm=[];
  if(st.raf){cancelAnimationFrame(st.raf);st.raf=0;}
  layer.classList.remove('flare');
  restoreB();
  chars.forEach(function(k){k.classList.remove('scr','hid','res');if(k._c!==undefined&&k.textContent!==k._c)k.textContent=k._c;});
}
function outward(){
  var cx=st.x+st.w/2, cy=st.y+st.h/2;
  return Math.atan2(cy-innerHeight/2,cx-H.clientWidth/2);
}
function glints(n,i0,delay,rmin,rmax){ /* little stars bursting away from the plate edge */
  var hw=btn.offsetWidth/2, hh=btn.offsetHeight/2, k, s, a, r, ex, ey, ox, oy;
  for(k=0;k<n;k++){
    s=stars[i0+k]; a=rnd(0,6.283); r=rnd(rmin,rmax);
    ox=Math.cos(a)*hw*.9; oy=Math.sin(a)*hh*.9; ex=ox+Math.cos(a)*r; ey=oy+Math.sin(a)*r;
    an(s,[{opacity:0,transform:'translate('+ox+'px,'+oy+'px) scale(.2) rotate(0deg)'},{opacity:1,offset:.35},{opacity:0,transform:'translate('+ex+'px,'+ey+'px) scale('+rnd(.7,1.3)+') rotate(120deg)'}],
      {duration:rnd(520,760),delay:delay+rnd(0,260),easing:'cubic-bezier(.2,.7,.3,1)',fill:'backwards'});
  }
}
function fxSparks(){
  var n=st.cmp?22:32, hw=btn.offsetWidth/2, hh=btn.offsetHeight/2, base=outward(), k, s, a, r, sx, sy, tx, ty, sc, d, du, e;
  an(o,[{opacity:0,transform:'scale(.55)'},{opacity:0,transform:'scale(.7)',offset:.5},{opacity:1,transform:'scale(1.07)',offset:.8},{opacity:1,transform:'none'}],{duration:1600,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'});
  an(halo,[{opacity:0},{opacity:0,offset:.45},{opacity:1,offset:.78},{opacity:.42}],{duration:1900,fill:'backwards'});
  for(k=0;k<n;k++){
    s=stars[k]; a=base+rnd(-1.25,1.25); r=rnd(90,230);
    sx=Math.cos(a)*r; sy=Math.sin(a)*r; e=rnd(0,4); tx=e<1?-hw:e<2?hw:rnd(-hw,hw); ty=e<1||e<2?rnd(-hh,hh):(e<3?-hh:hh); tx*=.96; ty*=.96; sc=rnd(.9,1.9); d=rnd(0,620); du=rnd(760,1150);
    an(s,[{opacity:0,transform:'translate('+sx+'px,'+sy+'px) scale(.2) rotate(0deg)'},{opacity:1,offset:.3},{opacity:1,transform:'translate('+tx+'px,'+ty+'px) scale('+sc+') rotate(150deg)',offset:.84},{opacity:0,transform:'translate('+tx+'px,'+ty+'px) scale(0) rotate(230deg)'}],
      {duration:du,delay:d,easing:'cubic-bezier(.3,.6,.3,1)',fill:'backwards'});
  }
  glints(8,34,1250,26,64);
}
function fxFlip(){
  an(o,[{opacity:0},{opacity:1,offset:.1},{opacity:1}],{duration:1400,fill:'backwards'});
  an(m,[{transform:'perspective(800px) rotateY(-540deg) scale(.72)'},{transform:'perspective(800px) rotateY(-180deg) scale(1.1)',offset:.55},{transform:'perspective(800px) rotateY(14deg) scale(1.04)',offset:.87},{transform:'perspective(800px) rotateY(0deg) scale(1)'}],{duration:1400,easing:'cubic-bezier(.22,.9,.28,1)',fill:'backwards'});
  an(halo,[{opacity:0},{opacity:1,offset:.75},{opacity:.42}],{duration:1500,fill:'backwards'});
  glints(7,34,1050,22,56);
}
function fxNeon(){
  an(o,[{opacity:0,transform:'translateY(-32px) scale(.8)'},{opacity:1,transform:'translateY(6px) scale(1.05)',offset:.55},{opacity:1,transform:'translateY(-2px) scale(.99)',offset:.78},{opacity:1,transform:'none'}],{duration:950,easing:'cubic-bezier(.2,.8,.25,1)',fill:'backwards'});
  an(halo,[{opacity:0},{opacity:1,offset:.35},{opacity:1,offset:.62},{opacity:.42}],{duration:1800,fill:'backwards'});
  layer.classList.add('flare'); later(function(){layer.classList.remove('flare');},1800);
}
function fxLetters(){
  var vis=chars.filter(function(k){return k.offsetParent!==null&&k._p!==bEl;}), n=vis.length, t0=now()+160, last=0, k, t1=[], t2=[];
  an(o,[{opacity:0,transform:'scale(.88)'},{opacity:1,transform:'none'}],{duration:340,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'});
  an(halo,[{opacity:0},{opacity:.9,offset:.6},{opacity:.42}],{duration:1500,fill:'backwards'});
  for(k=0;k<n;k++){ vis[k].classList.add('hid'); vis[k]._r=0; t1.push(k*(720/Math.max(n,1))); t2.push(t1[k]+rnd(240,430)); }
  var tick=function(){
    var t=now()-t0, flick=t-last>55, done=0, q, c;
    for(q=0;q<n;q++){
      c=vis[q];
      if(c._r){done++;continue;}
      if(t<t1[q]) continue;
      if(t>=t2[q]){c._r=1;c.classList.remove('scr','hid');c.textContent=c._c;c.classList.add('res');done++;}
      else{
        if(c.classList.contains('hid')){c.classList.remove('hid');c.classList.add('scr');c.textContent=pick(c);}
        else if(flick) c.textContent=pick(c);
      }
    }
    if(flick) last=t;
    if(done<n) st.raf=requestAnimationFrame(tick);
    else { st.raf=0; later(function(){vis.forEach(function(c){c.classList.remove('res');});},500); }
  };
  st.raf=requestAnimationFrame(tick);
  later(function(){glints(6,34,0,20,50);},1150);
}
var FXF={sparks:fxSparks,flip:fxFlip,neon:fxNeon,letters:fxLetters};

/* ---------- show / hide ---------- */
function place(sp_){
  st.x=sp_.x; st.y=sp_.y; st.corner=sp_.name; st.cmp=sp_.cmp;
  layer.style.transform='translate3d('+sp_.x+'px,'+sp_.y+'px,0) scale('+st.Z+')';
  tilt.style.setProperty('--tilt',sp_.t+'deg');
}
function show(){
  if(!active()) return false;
  if(st.exitA){try{st.exitA.cancel();}catch(e){} st.exitA=null;}
  stopFx();
  var s=findSpot();
  if(!s){layer.setAttribute('data-s','off');return false;}
  place(s); st.first=false;
  st.fx=FX[st.sec%FX.length];
  FXF[st.fx]();
  layer.setAttribute('data-s','on');
  st.shown=true; st.secShown=st.sec; st.lastShow=now();
  clearInterval(st.watch); st.watch=setInterval(function(){ if(st.shown&&!stillFree()) hide(null,'now'); },500);
  return true;
}
function hide(cb,fast){
  if(!st.shown){ if(cb) cb(); return; }
  st.shown=false; st.lastHide=now(); clearInterval(st.watch); stopFx();
  if(fast==='now'){ /* content moved under the sticker: get out of the way before the next paint */
    if(st.exitA){try{st.exitA.cancel();}catch(e){} st.exitA=null;}
    layer.setAttribute('data-s','off'); if(cb) cb(); return;
  }
  var dx=(st.corner.charAt(1)==='r'?1:-1)*22, dy=(st.corner.charAt(0)==='t'?-1:1)*14;
  var a=o.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translate('+dx+'px,'+dy+'px) scale(.9)'}],{duration:EXIT,easing:'ease-in',fill:'forwards'});
  st.exitA=a;
  a.onfinish=function(){ if(st.exitA!==a) return; st.exitA=null; layer.setAttribute('data-s','off'); a.cancel(); if(cb) cb(); };
}
function hardHide(){
  clearInterval(st.watch); stopFx(); cancelAnimationFrame(st.sraf); st.sraf=0;
  if(st.exitA){try{st.exitA.cancel();}catch(e){} st.exitA=null;}
  st.shown=false; st.lastHide=now(); layer.setAttribute('data-s','off');
}
function armCycle(){ clearTimeout(st.cyc); st.cyc=setTimeout(cycle,CYCLE); }
function cycle(){
  st.cyc=0;
  if(!active()){ if(st.ready&&!D.hidden&&!rmq.matches&&(wide()||!st.srcVis)) st.cyc=setTimeout(cycle,2500); return; }
  if(st.hv||st.foc){ st.cyc=setTimeout(cycle,1500); return; }
  if(now()-st.lastScroll<SETTLE){ st.cyc=setTimeout(cycle,300); return; }
  if(st.shown){ hide(function(){ if(active()) show(); armCycle(); }); }
  else { show(); armCycle(); }
}
function kick(d){
  clearTimeout(st.kk);
  st.kk=setTimeout(function(){
    st.kk=0;
    if(!active()||st.shown||st.exitA) return;
    if(now()-st.lastScroll<SETTLE){ kick(300); return; }
    var gap=st.lastShow+MINGAP-now(); if(gap>0){ kick(gap); return; }
    if(show()||!st.cyc) armCycle();
  },d||0);
}
function pause(){
  clearTimeout(st.cyc); clearTimeout(st.kk); clearTimeout(st.settle); st.cyc=st.kk=st.settle=0;
  hardHide();
}

/* ---------- events ---------- */
function scrollLoop(){ /* runs after the smooth-scroll step of the same frame, only while the page moves */
  st.sraf=0;
  if(!st.shown) return;
  var y=sy();
  if(y!==sy0){ sy0=y; st.lastScroll=now(); if(!stillFree()){ hide(null,'now'); return; } }
  if(now()-st.lastScroll<600) st.sraf=requestAnimationFrame(scrollLoop);
}
function onScroll(){
  if(!st.ready) return;
  st.lastScroll=now();
  if(st.shown){ sy0=sy(); if(!stillFree()) hide(null,'now'); else if(!st.sraf) st.sraf=requestAnimationFrame(scrollLoop); }
  clearTimeout(st.settle);
  st.settle=setTimeout(onSettle,SETTLE);
}
function onSettle(){
  st.settle=0;
  if(!active()) return;
  if(st.shown){
    if(st.sec!==st.secShown&&!st.hv&&!st.foc){ hide(function(){ if(active()) show(); armCycle(); }); }
  } else if(!st.exitA){ kick(Math.max(0,900-(now()-st.lastHide))); }
}
D.addEventListener('scroll',onScroll,{passive:true,capture:true}); /* экраны прокручиваются внутри .sec-scroll */
D.addEventListener('visibilitychange',function(){ if(D.hidden) pause(); else kick(900); });
var rsT=0;
addEventListener('resize',function(){
  clearTimeout(rsT);
  rsT=setTimeout(function(){ H.classList.toggle('stk-live',wide()&&!rmq.matches); pause(); kick(700); },300);
});
function onRm(){ if(rmq.matches){ pause(); H.classList.remove('stk-live'); layer.remove(); } }
if(rmq.addEventListener) rmq.addEventListener('change',onRm);
/* окно, меню, смена экрана, режим для слабовидящих: под стикером меняется всё — уходим и ищем место заново */
var stMO=new MutationObserver(function(ms){
  if(!active()){ pause(); return; }
  if(ms.some(function(m){return m.attributeName==='data-sec';})){ itemsT=-1e9; if(st.shown) hide(null,'now'); st.sec=+D.body.getAttribute('data-sec')||0; kick(1100); }
  else { itemsT=-1e9; if(!st.shown&&!st.exitA) kick(900); }
});
stMO.observe(D.body,{attributes:true,attributeFilter:['class','data-sec']});
stMO.observe(H,{attributes:true,attributeFilter:['data-hc']});
if(D.getElementById('mmenu')) stMO.observe(D.getElementById('mmenu'),{attributes:true,attributeFilter:['class']});

function popStars(){
  if(now()-st.popT<1200||!st.shown) return; st.popT=now();
  glints(7,42,0,14,40);
}
btn.addEventListener('pointerenter',function(){ st.hv=true; layer.classList.add('hv'); popStars(); });
btn.addEventListener('pointerleave',function(){ st.hv=false; layer.classList.remove('hv'); });
btn.addEventListener('focus',function(){ if(btn.matches(':focus-visible')){ st.foc=true; layer.classList.add('hv'); } });
btn.addEventListener('blur',function(){ st.foc=false; layer.classList.remove('hv'); });

/* current section: thin band in the middle of the viewport */
var secs=[].slice.call(D.querySelectorAll('section'));
var secIO=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ var ix=secs.indexOf(e.target); if(ix>=0) st.sec=ix; } }); },{rootMargin:'-45% 0px -54% 0px'});
secs.forEach(function(s){secIO.observe(s);});
/* start after the intro curtain has gone */
H.classList.toggle('stk-live',wide());
function go(){ if(st.ready) return; st.ready=true; kick(900); }
function introGone(){ return !intro||getComputedStyle(intro).display==='none'; }
function boot(){
  if(introGone()) go();
  else {
    var mo=new MutationObserver(function(){ if(introGone()){ mo.disconnect(); go(); } });
    mo.observe(intro,{attributes:true,attributeFilter:['style']});
    setTimeout(go,7000);
  }
}
/* 23.12 Сергей: «цифры сливаются». Ширина букв фиксируется в lock(); до загрузки шрифта UnbStk она меряется по узкому запасному, и широкие цифры
   наезжают друг на друга. Ждём шрифт до первого показа (не дольше 6 с); пришёл позже — прячем и показываем заново, с верной шириной. */
var FF=D.fonts, FT='СПЕЦПРЕДЛОЖЕНИЕ спецпредложение 0123456789 ₽';
if(!FF||!FF.load) boot();
else {
  var booted=false, start=function(){ if(!booted){ booted=true; boot(); } };
  Promise.all(['700 26px UnbStk','400 11px UnbStk','600 13px Inter'].map(function(f){return FF.load(f,FT);})).then(function(){
    if(booted){ if(st.ready){ pause(); kick(300); } } else start();
  },start);
  setTimeout(start,6000);
}
})();