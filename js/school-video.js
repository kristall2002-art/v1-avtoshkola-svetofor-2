/* 3D-ролик на плашке «Об автошколе» (Сергей 05.12, версия 2): светлый ролик в светлой теме, тёмный в тёмной.
   Грузится только ролик текущей темы и только когда плашка видна (preload="none", src ставится при показе).
   05.12 (Сергей: на телефоне «ничего нету»): встроенные браузеры (Telegram, Xiaomi и другие WebView) не дают видео
   запуститься без касания — тогда ролик стартует с первого касания страницы, а на кадре стоит кнопка «▶».
   Без анимации (reduce motion, экономия энергии) и в режиме для слабовидящих — неподвижный кадр (poster) с той же кнопкой:
   ролик идёт, только если человек сам нажмёт. */
(function(){
'use strict';
var D=document, H=D.documentElement;
var vs=[].slice.call(D.querySelectorAll('video.sa-vid')); if(!vs.length) return;
var mq=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):null;
function theme(){ return H.getAttribute('data-theme')==='dark'?'dark':'light'; }
function hc(){ return H.getAttribute('data-hc')==='1'; }
if(!D.getElementById('sa-play-css')){
  var st=D.createElement('style'); st.id='sa-play-css';
  st.textContent='.sa-box{position:relative;display:block;width:100%;max-width:100%;margin:8px auto 0;line-height:0}'+
    '.sa-box>.sa-vid{margin:0 auto!important}'+
    '.sa-play{position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px 0 0 -28px;padding:0;border:0;border-radius:50%;'+
    'background:rgba(0,0,0,.55);box-shadow:0 2px 10px rgba(0,0,0,.3);cursor:pointer;display:none;-webkit-tap-highlight-color:transparent}'+
    '.sa-play::before{content:"";position:absolute;left:22px;top:17px;border-style:solid;border-width:11px 0 11px 18px;border-color:transparent transparent transparent #fff}'+
    '.sa-box.sa-stop .sa-play{display:block}'+
    '@media (min-width:992px){.sa-box{width:auto;display:table;margin-top:12px}}';
  D.head.appendChild(st);
}
vs.forEach(function(v){
  var vis=false, cur='', user=false, box=v.parentNode;
  v.muted=true; v.defaultMuted=true; v.setAttribute('muted','');
  if(!box.classList.contains('sa-box')){
    box=D.createElement('div'); box.className='sa-box'; v.parentNode.insertBefore(box,v); box.appendChild(v);
    var b=D.createElement('button'); b.type='button'; b.className='sa-play'; b.setAttribute('aria-label','Запустить анимацию'); box.appendChild(b);
    b.addEventListener('click',function(e){ e.stopPropagation(); user=true; sync(true); });
  }
  function stopped(on){ box.classList.toggle('sa-stop',!!on); }
  function play(){
    var p; try{ p=v.play(); }catch(e){ stopped(true); return; }
    if(p&&p.then) p.then(function(){ stopped(false); },function(){ stopped(true); armRetry(); });
    else stopped(v.paused);
  }
  var armed=false;
  function armRetry(){   // без касания видео не идёт — запускаем с первого касания или нажатия на странице
    if(armed) return; armed=true;
    var go=function(){ armed=false; ['touchend','click','keydown'].forEach(function(t){ D.removeEventListener(t,go,true); }); if(vis&&cur&&v.paused) play(); };
    ['touchend','click','keydown'].forEach(function(t){ D.addEventListener(t,go,true); });
  }
  function sync(force){
    var t=theme(), ps=v.getAttribute('data-poster-'+t);
    if(ps&&v.getAttribute('poster')!==ps) v.setAttribute('poster',ps);
    var off=((mq&&mq.matches)||hc())&&!user, want=(!off&&(vis||force)&&!D.hidden)?v.getAttribute('data-'+t):'';
    if(off){ if(cur){ v.pause(); v.removeAttribute('src'); cur=''; v.load(); } stopped(true); return; }
    if(want&&cur!==want){ cur=want; v.src=want; }
    if(want) play();
    else if(!v.paused) v.pause();
  }
  v.addEventListener('playing',function(){ stopped(false); });
  sync();
  if('IntersectionObserver' in window) new IntersectionObserver(function(e){ vis=e[e.length-1].isIntersecting; sync(); },{threshold:.05}).observe(v);
  else { vis=true; sync(); }
  D.addEventListener('visibilitychange',function(){ sync(); });
  new MutationObserver(function(){ sync(); }).observe(H,{attributes:true,attributeFilter:['data-theme','data-hc']});
  if(mq&&mq.addEventListener) mq.addEventListener('change',function(){ sync(); });
});
})();
