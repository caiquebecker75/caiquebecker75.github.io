/* SAV044 · Polenghi Profissional · peças próprias por cima do motor do Sapólio
   Giro 360 arrastável: 72 quadros do display. Gira sozinho devagar enquanto a tela está ativa;
   ao arrastar, o giro segue o dedo ou o mouse e o arraste não troca de tela. */
(function () {
  'use strict';
  document.querySelectorAll('.giro360').forEach(function (g) {
    var n = +g.dataset.n, base = g.dataset.base, img = g.querySelector('img'), barra = g.querySelector('.carga');
    var tela = g.closest('.tela'), quadros = [], k = 0, carregados = 0, pedido = false, arrasta = null, ultimo = 0, parado = 0;
    var nome = function (i) { return base + String(i).padStart(3, '0') + '.webp'; };
    function carrega() {
      if (pedido) return; pedido = true;
      for (var i = 0; i < n; i++) (function (i) {
        var im = new Image(); im.decoding = 'async';
        im.onload = im.onerror = function () { carregados++; if (barra) { barra.style.width = (carregados / n * 100) + '%'; if (carregados === n) setTimeout(function () { barra.style.opacity = 0; }, 400); } };
        im.src = nome(i); quadros[i] = im;
      })(i);
    }
    function mostra(i) { k = ((i % n) + n) % n; img.src = nome(k); }
    function passo(t) {
      if (tela.classList.contains('ativa')) {
        carrega();
        if (!arrasta && t - parado > 1600 && t - ultimo > 115 && carregados >= n * .6) { ultimo = t; mostra(k + 1); }
      }
      requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
    function xDe(e) { return e.touches ? e.touches[0].clientX : e.clientX; }
    function inicio(e) { e.stopPropagation(); carrega(); arrasta = { x: xDe(e), k: k }; g.classList.add('arrastando'); }
    function move(e) {
      if (!arrasta) return; e.stopPropagation(); if (e.cancelable && e.touches) e.preventDefault();
      var dx = xDe(e) - arrasta.x, px = g.getBoundingClientRect().width / 36;   /* meia largura = meia volta */
      mostra(arrasta.k - Math.round(dx / px));
    }
    function fim(e) { if (!arrasta) return; e.stopPropagation(); arrasta = null; parado = performance.now(); g.classList.remove('arrastando'); }
    g.addEventListener('mousedown', inicio); addEventListener('mousemove', move); addEventListener('mouseup', fim);
    g.addEventListener('touchstart', inicio, { passive: true }); g.addEventListener('touchmove', move, { passive: false }); g.addEventListener('touchend', fim);
    g.addEventListener('click', function (e) { e.stopPropagation(); });
  });
})();

/* Montagem quadro a quadro (padrão Bordon): 216 quadros do display R03 montando, em loop a 12 quadros/s.
   Segura o primeiro quadro 0,9 s e o último 2,2 s. O slider faz scrubbing; os passos da lista são clicáveis e acendem com a etapa.
   Carrega quando a tela (ou a anterior) fica ativa: primeiro 1 quadro a cada 6, depois o resto. */
(function () {
  'use strict';
  document.querySelectorAll('.mont-p').forEach(function (g) {
    var n = +g.dataset.n, base = g.dataset.base, ets = g.dataset.etapas.split(',').map(Number);
    var tela = g.closest('.tela'), ctl = tela.querySelector('.mont-ctl'), lis = tela.querySelectorAll('.passos-m li[data-i]');
    var img = g.querySelector('img'), barra = g.querySelector('.carga'), sl = ctl.querySelector('input'), bt = ctl.querySelector('.mont-play'), rot = ctl.querySelector('.mont-et');
    var ok = [], carregados = 0, pedido = false, k = 0, toca = true, ultimo = 0, ativa = false, mexe = false;
    var nome = function (i) { return base + String(i).padStart(3, '0') + '.webp'; };
    function um(i) { var im = new Image(); im.decoding = 'async'; im.onload = im.onerror = function () { ok[i] = true; carregados++; if (barra) { barra.style.width = (carregados / n * 100) + '%'; if (carregados === n) setTimeout(function () { barra.style.opacity = 0; }, 400); } }; im.src = nome(i); }
    function carrega() { if (pedido) return; pedido = true; var i; for (i = 0; i < n; i += 6) um(i); for (i = 0; i < n; i++) if (i % 6) um(i); }
    function etapa(i) { var e = -1; ets.forEach(function (s, j) { if (i >= s) e = j; }); return e; }
    function mostra(i) {
      k = Math.max(0, Math.min(n - 1, i)); var j = k;
      if (!ok[j]) { j = Math.round(k / 6) * 6; if (j >= n) j -= 6; }
      img.src = nome(j); if (!mexe) sl.value = k;
      var e = etapa(k);
      rot.textContent = e < 0 ? 'Peças soltas' : (k > ets[ets.length - 1] + 27 ? 'Pronto · 40,8 × 32 × 159,8 cm' : (e + 1) + ' · ' + lis[e].dataset.nome);
      lis.forEach(function (li, x) { li.classList.toggle('on', x === e); li.classList.toggle('feito', x < e); });
    }
    function botao() { bt.textContent = toca ? 'Pausar' : (k >= n - 1 ? 'Montar de novo' : 'Montar'); }
    function passo(t) {
      var a = tela.classList.contains('ativa');
      if (a || (tela.previousElementSibling && tela.previousElementSibling.classList.contains('ativa'))) carrega();
      if (a && !ativa) { toca = true; mostra(0); ultimo = t; botao(); }
      ativa = a;
      if (a && toca && carregados >= n) {
        var espera = k === 0 ? 900 : (k >= n - 1 ? 2200 : 83);
        if (t - ultimo > espera) { ultimo = t; mostra(k >= n - 1 ? 0 : k + 1); }
      }
      requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
    bt.addEventListener('click', function (e) { e.stopPropagation(); carrega(); if (!toca && k >= n - 1) mostra(0); toca = !toca; ultimo = performance.now(); botao(); });
    sl.addEventListener('input', function (e) { e.stopPropagation(); mexe = true; toca = false; mostra(+sl.value); mexe = false; botao(); });
    lis.forEach(function (li) { li.addEventListener('click', function (e) { e.stopPropagation(); carrega(); mostra(+li.dataset.i); toca = true; ultimo = performance.now(); botao(); }); });
    [g, ctl].forEach(function (el) { ['click', 'mousedown', 'touchstart', 'touchmove', 'touchend'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); }); });
  });
})();

/* Display em vídeo: a etapa acende conforme o vídeo anda; clicar numa etapa leva o vídeo até ela. */
(function () {
  'use strict';
  document.querySelectorAll('.s-dvid').forEach(function (t) {
    var v = t.querySelector('video'), bs = [].slice.call(t.querySelectorAll('.fases button')), ts = bs.map(function (b) { return +b.dataset.t; });
    function marca() { var c = v.currentTime, k = 0; ts.forEach(function (x, i) { if (c >= x - 0.05) k = i; }); bs.forEach(function (b, i) { b.classList.toggle('on', i === k); }); }
    v.addEventListener('timeupdate', marca); v.addEventListener('seeked', marca);
    bs.forEach(function (b, i) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var vai = function () { v.currentTime = ts[i]; v.play().catch(function () {}); marca(); };
        if (!v.src) { v.src = v.dataset.src; v.addEventListener('loadedmetadata', vai, { once: true }); } else vai();
      });
    });
    marca();
  });
})();
