/* Счётчик агентства «Всети» на сайте школы (KATE 27.12.2026): открытая страница, опрос, «Позвонить». Без cookies и хранилища; имя, телефон и ответы опроса не уходят — только сайт, страница, действие, телефон или компьютер.
   w=2 и e=chel — было ли на странице действие человека (да или ничего, без времени и числа), робот без действий в заходы не идёт (KATE 39802f1c, 01.01.2027; «Анализ»: можно).
   ?k=1 — наш просмотр, метка сама переходит на следующие страницы. Пишет autoschool_visits/counter.py в таблицу events. Образец — schet.js «Гостевых домов». */
(function () {
  try {
    if (!/\.vseti-site\.ru$/.test(location.hostname) || location.hostname === 'demo.vseti-site.ru') return;
    var k = /[?&]k=1\b/.test(location.search) ? 1 : 0, was = {}, n = 0;
    var p = location.pathname.replace(/(index)?(\.html)?\/*$/, '').split('/').filter(Boolean).join('-').toLowerCase().slice(0, 40) || 'index';
    var base = 'https://rinazolotareva.ru/vseti-api/avto-hit?s=' + location.hostname.split('.')[0] + '&p=' + p + '&k=' + k + '&w=' + (navigator.webdriver ? 1 : 2) + '&m=' + (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 1 : 0) + '&e=';
    var post = function (e) { if (!(navigator.sendBeacon && navigator.sendBeacon(base + e))) new Image().src = base + e; };
    var once = function (e) { if (!was[e]) { was[e] = 1; post(e); if (e === 'view') tell(); } };
    var tell = function () { if (a === 1 && was.view) { a = 2; post('chel'); } };
    var a=0,mv=0,dey=function(e){if(!e.isTrusted||a)return;if(e.type==='mousemove'&&(!(e.movementX||e.movementY)||++mv<3))return;a=1;tell();};['pointerdown','touchstart','wheel','keydown','mousemove'].forEach(function(t){addEventListener(t,dey,{capture:true,passive:true});});
    var iv = setInterval(function () { if (document.visibilityState === 'visible' && ++n >= 3) { clearInterval(iv); once('view'); } }, 1000);
    document.addEventListener('click', function (e) {
      if (!e.target.closest) return;
      var a = e.target.closest('a[href]');
      if (a && /^tel:/.test(a.href)) { once('view'); post('call'); }
      else if (e.target.closest('#kvForm [data-a],#kvForm .kv-skip')) { once('view'); once('kviz'); }
      if (k && a && a.origin === location.origin && !/[?&]k=1\b/.test(a.search)) a.search += (a.search ? '&' : '?') + 'k=1';
    }, true);
    [['.kv-end', 'kviz-end'], ['.kv-ok', 'kviz-sent']].forEach(function (x) {   /* дошли до имени и телефона; отправили */
      var s = document.querySelector('#kvForm ' + x[0]);
      if (s) new MutationObserver(function () { if (!s.hidden) once(x[1]); }).observe(s, { attributes: true, attributeFilter: ['hidden'] });
    });
  } catch (e) {}
})();
