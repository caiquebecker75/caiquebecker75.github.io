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
