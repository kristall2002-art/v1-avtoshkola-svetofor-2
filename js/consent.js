/* Галочка согласия на обработку персональных данных во всех формах записи (05.12, «Светофор»; политика — их «Политика обработки персональных данных» с avtoshkolachel.ru/page4, страница politika.html).
   Без отметки заявка не уходит: проверка — на document в фазе захвата, раньше обработчиков самих форм. */
(function () {
  var POL = 'politika.html';
  var css = '.pd-consent{display:grid;grid-template-columns:20px 1fr;gap:4px 10px;align-items:start;margin:2px 0 14px;font-size:14px;line-height:1.45;color:var(--muted,#5b6472);text-align:left}' +
    '.pd-consent input{width:18px;height:18px;margin:1px 0 0;accent-color:var(--accent,#1a56c4);cursor:pointer}' +
    '.pd-consent label{cursor:pointer;overflow-wrap:anywhere}' +
    '.pd-consent a{color:var(--accent,#1a56c4);text-decoration:underline}' +
    '.pd-err{grid-column:2;display:none;font-size:13px;color:var(--bad,#c62828)}' +
    '.pd-consent.err .pd-err{display:block}.pd-consent.err label{color:var(--bad,#c62828)}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var n = 0;
  function row(f) {
    if (f.querySelector('.pd-consent')) return;
    var id = 'pdc' + (++n), d = document.createElement('div');
    d.className = 'pd-consent';
    d.innerHTML = '<input type="checkbox" id="' + id + '" name="pd_consent">' +
      '<label for="' + id + '">Даю согласие на обработку персональных данных в соответствии с <a href="' + POL + '" target="_blank" rel="noopener">политикой обработки персональных данных</a></label>' +
      '<span class="pd-err">Отметьте согласие, чтобы отправить заявку</span>';
    var a = f.querySelector('.cb-actions') || f.querySelector('button[type="submit"]');
    if (a && a.parentNode) a.parentNode.insertBefore(d, a); else f.appendChild(d);
    d.querySelector('input').addEventListener('change', function () { d.classList.remove('err'); });
  }
  function scan() { var fs = document.querySelectorAll('form.fg'); for (var i = 0; i < fs.length; i++) row(fs[i]); }
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f || !f.matches || !f.matches('form.fg')) return;
    row(f);
    var c = f.querySelector('.pd-consent input');
    if (c && !c.checked) { e.preventDefault(); e.stopImmediatePropagation(); c.closest('.pd-consent').classList.add('err'); try { c.focus({ preventScroll: true }); } catch (x) { c.focus(); } }
  }, true);
  if (document.readyState !== 'loading') scan(); else document.addEventListener('DOMContentLoaded', scan);
  var q = false;
  new MutationObserver(function () { if (q) return; q = true; requestAnimationFrame(function () { q = false; scan(); }); })
    .observe(document.body || document.documentElement, { childList: true, subtree: true });
})();
