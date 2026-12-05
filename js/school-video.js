/* 3D-ролик на плашке «Об автошколе» (Сергей 05.12, версия 2): светлый ролик в светлой теме, тёмный в тёмной.
   Грузится только ролик текущей темы и только когда плашка видна (preload="none", src ставится при показе);
   без анимации (reduce motion) и в режиме для слабовидящих — неподвижный кадр (poster). */
(function(){
'use strict';
var D=document, H=D.documentElement;
var vs=[].slice.call(D.querySelectorAll('video.sa-vid')); if(!vs.length) return;
var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function theme(){ return H.getAttribute('data-theme')==='dark'?'dark':'light'; }
function hc(){ return H.getAttribute('data-hc')==='1'; }
vs.forEach(function(v){
  var vis=false, cur='';
  v.muted=true; v.defaultMuted=true; v.setAttribute('muted','');
  function sync(){
    var t=theme(), ps=v.getAttribute('data-poster-'+t);
    if(ps&&v.getAttribute('poster')!==ps) v.setAttribute('poster',ps);
    var off=still||hc(), want=(!off&&vis&&!D.hidden)?v.getAttribute('data-'+t):'';
    if(off&&cur){ v.pause(); v.removeAttribute('src'); cur=''; v.load(); return; }
    if(want&&cur!==want){ cur=want; v.src=want; }
    if(want){ var p=v.play(); if(p&&p.catch) p.catch(function(){}); }
    else if(!v.paused) v.pause();
  }
  sync();
  if('IntersectionObserver' in window) new IntersectionObserver(function(e){ vis=e[e.length-1].isIntersecting; sync(); },{threshold:.05}).observe(v);
  else { vis=true; sync(); }
  D.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(H,{attributes:true,attributeFilter:['data-theme','data-hc']});
});
})();
