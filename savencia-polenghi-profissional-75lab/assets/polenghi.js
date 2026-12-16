/* SAV044 · Polenghi Profissional · peças próprias por cima do motor do Sapólio
   Giro 360 arrastável: 72 quadros do display. Gira sozinho devagar enquanto a tela está ativa;
   ao arrastar, o giro segue o dedo ou o mouse e o arraste não troca de tela. */
(function () {
  'use strict';
  document.querySelectorAll('.giro360').forEach(function (g) {
    var n = +g.dataset.n, base = g.dataset.base, img = g.querySelector('img'), barra = g.querySelector('.carga');
    var A = +(g.dataset.arco || 0), p = 0, dir = 1;   /* data-arco: só o arco da frente, ±A quadros (as costas nunca aparecem); vai e volta */
    var lista = []; if (A) { for (var j = -A; j <= A; j++) lista.push((j + n) % n); } else { for (var j2 = 0; j2 < n; j2++) lista.push(j2); }
    var tela = g.closest('.tela'), quadros = [], k = 0, carregados = 0, pedido = false, arrasta = null, ultimo = 0, parado = 0;
    /* planogramas: marcas [data-painel][data-base] dentro do palco; as abas da tela trocam a base e o quadro atual cruza suave */
    var marcas = [].slice.call(g.querySelectorAll('[data-painel][data-base]')), bases = [base];
    marcas.forEach(function (m) { if (bases.indexOf(m.dataset.base) < 0) bases.push(m.dataset.base); });
    var nome = function (i, b) { return (b || g.dataset.base) + String(i).padStart(3, '0') + '.webp'; };
    function carrega() {
      if (pedido) return; pedido = true;
      bases.forEach(function (b, x) {
        lista.forEach(function (i) {
          var im = new Image(); im.decoding = 'async';
          if (!x) im.onload = im.onerror = function () { carregados++; if (barra) { barra.style.width = (carregados / lista.length * 100) + '%'; if (carregados === lista.length) setTimeout(function () { barra.style.opacity = 0; }, 400); } };
          im.src = nome(i, b); quadros.push(im);
        });
      });
    }
    function troca(b) {
      if (b === g.dataset.base) return;
      var f = img.cloneNode(); f.className = 'giro-fant'; f.removeAttribute('alt'); img.parentNode.insertBefore(f, img.nextSibling);
      g.dataset.base = b; img.src = nome(k);
      requestAnimationFrame(function () { requestAnimationFrame(function () { f.style.opacity = 0; }); });
      setTimeout(function () { f.remove(); }, 800);
    }
    if (marcas.length && window.MutationObserver) new MutationObserver(function () {
      marcas.forEach(function (m) { if (m.classList.contains('on')) troca(m.dataset.base); });
    }).observe(g, { subtree: true, attributes: true, attributeFilter: ['class'] });
    function mostra(i) { if (A) { p = Math.max(-A, Math.min(A, i)); k = (p + n) % n; } else { k = ((i % n) + n) % n; p = k; } img.src = nome(k); }
    function auto() { if (!A) return mostra(p + 1); if (p >= A) dir = -1; else if (p <= -A) dir = 1; mostra(p + dir); }
    function passo(t) {
      if (tela.classList.contains('ativa')) {
        carrega();
        if (!arrasta && t - parado > 1600 && t - ultimo > 115 && carregados >= lista.length * .6) { ultimo = t; auto(); }
      }
      requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
    function xDe(e) { return e.touches ? e.touches[0].clientX : e.clientX; }
    function inicio(e) { e.stopPropagation(); carrega(); arrasta = { x: xDe(e), k: p }; g.classList.add('arrastando'); }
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
  document.querySelectorAll('.s-dvid, .s-kvid').forEach(function (t) {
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

/* peças de gôndola (10/12/2026): a miniatura ativa (o motor de abas troca com → e ←) diz qual peça está aberta;
   a aba da esquerda abre a primeira opção da peça. O contador do palco mostra a opção dentro da peça. */
document.querySelectorAll('.s-pg').forEach(function (t) {
  var ths = Array.prototype.slice.call(t.querySelectorAll('.pg-ths [data-aba]')), n = t.querySelector('.pg-n'), base = t.querySelector('.pg-base');
  if (!ths.length || !base) return;
  function marca() {
    var b = ths.filter(function (x) { return x.classList.contains('on'); })[0] || ths[0], g = b.closest('.pg-g');
    var irm = Array.prototype.slice.call(g.querySelectorAll('[data-aba]')), dd = function (v) { return (v < 10 ? '0' : '') + v; };
    if (t.dataset.g !== g.dataset.g) t.dataset.g = g.dataset.g;
    if (n) n.textContent = dd(irm.indexOf(b) + 1) + ' / ' + dd(irm.length);
  }
  new MutationObserver(marca).observe(base, { subtree: true, attributes: true, attributeFilter: ['class'] });
  t.querySelectorAll('.pg-lista button').forEach(function (bt) {
    bt.addEventListener('click', function (e) {
      e.stopPropagation();
      var p = t.querySelector('.pg-g[data-g="' + bt.dataset.g + '"] [data-aba]'); if (p) p.click();
    });
  });
  marca();
});

/* contador do palco (KV, lâmina): opção ativa / total, seguindo as miniaturas que o motor de abas troca com → e ← */
document.querySelectorAll('.tela .m6-n').forEach(function (n) {
  var t = n.closest('.tela'), ths = Array.prototype.slice.call(t.querySelectorAll('.m6-ths [data-aba]'));
  if (!ths.length) return;
  var dd = function (v) { return (v < 10 ? '0' : '') + v; };
  function marca() { var i = ths.findIndex(function (b) { return b.classList.contains('on'); }); n.textContent = dd(Math.max(0, i) + 1) + ' / ' + dd(ths.length); }
  new MutationObserver(marca).observe(t.querySelector('.m6-ths'), { subtree: true, attributes: true, attributeFilter: ['class'] });
  marca();
});

/* 14/12 · animação das faixas no palco do display: recomeça do início sempre que a aba dela abre */
document.querySelectorAll('.pg-im figure.pg-video').forEach(function (f) {
  var v = f.querySelector('video'), on = f.classList.contains('on');
  new MutationObserver(function () {
    var agora = f.classList.contains('on'); if (agora === on) return; on = agora;
    if (agora) { if (!v.src) v.src = v.dataset.src; try { v.currentTime = 0; } catch (e) {} v.play().catch(function () {}); } else v.pause();
  }).observe(f, { attributes: true, attributeFilter: ['class'] });
});

/* subcapa das peças (16/12/2026): a linha da peça leva à tela dela; nas peças de gôndola, abre a aba da peça */
document.querySelectorAll('.s-pecas .dentro li[data-g]').forEach(function (li) {
  li.addEventListener('click', function () {
    var alvo = document.getElementById(li.dataset.ir), t0 = Date.now();
    if (!alvo) return;
    (function espera() {   /* espera a tela entrar (a troca de tela abre a primeira aba) e só então abre a aba da peça */
      if (!alvo.classList.contains('ativa') || alvo.style.transform) { if (Date.now() - t0 < 5000) setTimeout(espera, 120); return; }
      setTimeout(function () { var b = alvo.querySelector('.pg-lista button[data-g="' + li.dataset.g + '"]'); if (b) b.click(); }, 150);
    })();
  });
});

/* troca da faixa (16/12/2026): o loop só carrega e toca com a tela de renders do estudo aberta */
document.querySelectorAll('.troca-fx').forEach(function (f) {
  var t = f.closest('.tela'), v = f.querySelector('video');
  if (!t || !v) return;
  function olha() {
    if (t.classList.contains('ativa')) { if (!v.getAttribute('src')) v.src = f.dataset.src; var pr = v.play(); if (pr) pr.catch(function () {}); }
    else v.pause();
  }
  new MutationObserver(olha).observe(t, { attributes: true, attributeFilter: ['class'] });
  olha();
});
