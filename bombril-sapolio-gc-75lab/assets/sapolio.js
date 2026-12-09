/* Sapólio GC 2027 · motor da apresentação do cliente (75 LAB)
   Teclas: → Enter avançam (dentro da tela primeiro: vídeos, pontos, abas); espaço também avança, menos nos filmes,
   onde dá play e pausa; ← volta, M sumário, F tela cheia, Home/End. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const stage = $('#stage'), telas = $$('.tela'), total = telas.length;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dd = n => String(n).padStart(2, '0');
  let atual = 0, emTransicao = false, pendente = null;

  /* miolo: tudo que não tem a classe sangra entra no miolo com as margens do palco */
  telas.forEach(t => {
    const m = document.createElement('div'); m.className = 'miolo';
    [...t.childNodes].forEach(n => { if (!(n.nodeType === 1 && n.classList.contains('sangra'))) m.appendChild(n); });
    t.appendChild(m);
  });

  /* palco escalado */
  function escala() { stage.style.transform = 'scale(' + Math.min(innerWidth / 1600, innerHeight / 900) + ')'; }
  addEventListener('resize', escala); escala();

  /* ---------------------------------------------------------------- controladores por tela */
  const CTL = new Map();               // tela -> {entrar(dir), sair(), avancar() -> bool, voltar() -> bool}
  const ctl = t => CTL.get(t) || {};

  /* ---------------------------------------------------------------- navegação */
  function moldura(n) {
    const t = telas[n];
    [...stage.classList].filter(c => c.startsWith('c-')).forEach(c => stage.classList.remove(c));
    stage.classList.add('c-' + (t.dataset.tema || 'noite'));
    if (t.classList.contains('s-capa')) stage.classList.add('c-capa');
    $('#capTxt').textContent = t.dataset.cap || '';
    $('#trilho b').style.width = ((n + 1) / total * 100) + '%';
    $('#cont').textContent = dd(n + 1) + ' / ' + dd(total);
    $('#ant').disabled = n === 0; $('#prox').disabled = n === total - 1;
    $$('#sumLista button').forEach(b => b.classList.toggle('atual', +b.dataset.i === n));
    history.replaceState(null, '', '#' + (n + 1));
    t.querySelectorAll('[data-conta]').forEach(contar);
  }

  /* ---------------------------------------------------------------- transição: cortina dupla
     1. a faixa azul e a branca (com o selo Sapólio × 75 LAB) entram inclinadas, a branca 60 ms depois;
        ao mesmo tempo surgem as faixas de cinema e a tela atual cresce 2%;
     2. com a tela coberta, a velha sai e a nova fica visível por baixo, ainda sem os elementos;
     3. as faixas seguem para o outro lado; pouco antes de liberarem a tela, os elementos da nova sobem.
     Abertura de capítulo segura a cortina mais tempo. Voltar faz a cortina correr no sentido contrário. */
  const cortina = $('#cortina');
  function ir(n, dir) {
    n = Math.max(0, Math.min(total - 1, n));
    if (emTransicao) { if (n !== atual) pendente = n; return; }
    if (n === atual) return;
    dir = dir || (n > atual ? 1 : -1);
    const velha = telas[atual], nova = telas[n];
    (ctl(velha).sair || (() => {}))(velha);
    velha.querySelectorAll('video').forEach(v => v.pause());
    atual = n;
    const entra = () => { moldura(n); (ctl(nova).entrar || (() => {}))(nova, dir); };
    if (reduz) { velha.classList.remove('ativa'); entra(); nova.classList.add('ativa'); return; }
    const cap = nova.classList.contains('s-cap') || nova.classList.contains('s-capa') || nova.classList.contains('s-fim');
    const cobre = cap ? 520 : 380, sai = cap ? 1150 : 860, espera = sai - cobre - 120;
    emTransicao = true;
    cortina.className = ''; void cortina.offsetWidth;
    cortina.className = 'vai' + (cap ? ' cap' : '') + (dir < 0 ? ' volta' : '');
    stage.classList.add('cine');
    setTimeout(() => {
      velha.classList.remove('ativa', 'visivel');
      nova.classList.add('visivel');
      entra();
      setTimeout(() => { nova.classList.add('ativa'); nova.classList.remove('visivel'); }, espera);
    }, cobre);
    setTimeout(() => {
      cortina.className = ''; stage.classList.remove('cine'); emTransicao = false;
      if (pendente !== null) { const p = pendente; pendente = null; ir(p); }
    }, sai);
  }
  const proximo = () => { const c = ctl(telas[atual]); if (!emTransicao && c.avancar && c.avancar()) return; ir(atual + 1, 1); };
  const anterior = () => { const c = ctl(telas[atual]); if (!emTransicao && c.voltar && c.voltar()) return; ir(atual - 1, -1); };

  /* ---------------------------------------------------------------- contadores */
  function contar(el) {
    const alvo = parseFloat(el.dataset.conta), t0 = performance.now(), dur = 1400, fmt = new Intl.NumberFormat('pt-BR');
    if (reduz) { el.textContent = fmt.format(alvo); return; }
    el.textContent = '0';
    setTimeout(() => (function passo(t) { const p = Math.min(1, (t - t0 - 500) / dur); if (p < 0) return requestAnimationFrame(passo); el.textContent = fmt.format(Math.round(alvo * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(passo); })(performance.now()), 0);
  }

  /* ---------------------------------------------------------------- abas (com passos por Enter quando a tela pede) */
  function abas(escopo, aoTrocar) {
    const bts = $$('[data-aba]', escopo).filter(b => b.closest('[data-escopo]') === escopo || (!b.closest('[data-escopo]') && escopo.classList.contains('tela')));
    const chaves = bts.map(b => b.dataset.aba);
    let k = Math.max(0, bts.findIndex(b => b.classList.contains('on')));
    function usa(i) {
      k = i; const c = chaves[i];
      bts.forEach((b, j) => b.classList.toggle('on', j === i));
      $$('[data-painel]', escopo).forEach(p => { if (p.closest('[data-escopo]') === escopo || !p.closest('[data-escopo]')) p.classList.toggle('on', p.dataset.painel === c); });
      $$('[data-img]', escopo).forEach(p => p.classList.toggle('on', p.dataset.img === c));
      $$('[data-marca]', escopo).forEach(p => p.classList.toggle('on', p.dataset.marca.split(' ').includes(c)));
      if (aoTrocar) aoTrocar(c, i, bts[i]);
    }
    bts.forEach((b, i) => b.addEventListener('click', e => { e.stopPropagation(); usa(i); }));
    usa(k);
    return { usa, get k() { return k; }, n: bts.length };
  }

  /* ---------------------------------------------------------------- tour em vídeo (cada avanço toca um trecho) */
  function tour(t) {
    const cfg = JSON.parse($('script.dados-paradas', t).textContent);
    const palco = $('.palco-v', t), leg = $('.legenda', t), barra = $('div.paradas', t);
    const P = cfg.paradas, N = P.length, LOOP = cfg.loop;
    let vids = null, k = 0, tocando = false, topo = null, z = 1;
    P.forEach(() => barra.appendChild(document.createElement('i')));
    function cria() {
      vids = [];
      for (let i = 1; i < N; i++) {
        const v = document.createElement('video');
        v.src = cfg.pasta + dd(i) + '.mp4'; v.muted = true; v.playsInline = true; v.preload = i < 3 ? 'auto' : 'metadata';
        if (i === 1) v.addEventListener('error', () => t.classList.add('sem-video'));
        palco.appendChild(v); vids[i] = v;
      }
    }
    function mostra(v) { if (topo && topo !== v) { const o = topo; setTimeout(() => { o.style.visibility = 'hidden'; }, 90); } v.style.visibility = 'inherit'; v.style.zIndex = ++z; topo = v; }
    function legenda() {
      const p = P[k];
      leg.innerHTML = `<small>${dd(k + 1)} de ${dd(N)} · ${p.rotulo}</small><h3>${p.titulo}</h3><ul>${p.pontos.map(x => '<li>' + x + '</li>').join('')}</ul>`;
      leg.classList.add('on');
      $$('i', barra).forEach((b, i) => b.classList.toggle('ok', i <= k));
    }
    function parado(i, noFim) {
      const v = vids[i]; if (!v) return; v.pause();
      const ir_ = () => { const tt = noFim ? Math.max(0, (v.duration || 0) - 0.04) : 0; const ok = () => { v.removeEventListener('seeked', ok); mostra(v); }; v.addEventListener('seeked', ok); v.currentTime = tt; };
      if (v.readyState >= 1) ir_(); else v.addEventListener('loadedmetadata', ir_, { once: true });
    }
    function toca(i) {
      const v = vids[i];
      if (t.classList.contains('sem-video') || !v) { k = i; legenda(); return; }
      tocando = true; leg.classList.remove('on'); v.currentTime = 0;
      v.onended = () => { k = i; tocando = false; legenda(); if (vids[i + 1]) vids[i + 1].preload = 'auto'; };
      v.play().then(() => mostra(v)).catch(() => { tocando = false; k = i; legenda(); });
    }
    const repete = $('.repete', t);
    if (repete) repete.addEventListener('click', e => { e.stopPropagation(); if (!tocando) toca(LOOP + 1); });
    palco.addEventListener('click', () => proximo());
    CTL.set(t, {
      entrar(_, dir) {
        if (!vids) cria();
        tocando = false;
        if (dir < 0) { k = N - 1; parado(N - 1, true); } else { k = 0; parado(1, false); }
        legenda();
      },
      sair() { vids && vids.forEach(v => v && v.pause()); tocando = false; },
      avancar() { if (tocando) return true; if (k < N - 1) { toca(k + 1); return true; } return false; },
      voltar() { if (tocando) return true; if (k > 0) { k -= 1; leg.classList.remove('on'); if (k === 0) parado(1, false); else parado(k, true); setTimeout(legenda, 160); return true; } return false; },
    });
  }

  /* ---------------------------------------------------------------- peça por peça (pontos sobre o render) */
  function pecas(t) {
    const dados = JSON.parse($('script.dados-fichas', t).textContent);
    const quadro = $('.pp .quadro', t), ficha = $('.ficha', t), lista = $('.lista', ficha), cont = $('.conteudo-box', ficha);
    const zoom = $('.zoom img', ficha);
    let k = 0;
    dados.forEach((d, i) => {
      const b = document.createElement('button'); b.className = 'pto'; b.textContent = i + 1; b.style.left = d.x + '%'; b.style.top = d.y + '%';
      b.addEventListener('click', e => { e.stopPropagation(); usa(i); }); quadro.appendChild(b);
      const c = document.createElement('button'); c.innerHTML = '<span>' + dd(i + 1) + '</span>'; c.addEventListener('click', e => { e.stopPropagation(); usa(i); }); lista.appendChild(c);
    });
    function usa(i) {
      k = i; const d = dados[i];
      $$('.pto', quadro).forEach((b, j) => b.classList.toggle('on', j === i));
      $$('button', lista).forEach((b, j) => b.classList.toggle('on', j === i));
      zoom.src = d.zoom; zoom.style.transformOrigin = (d.zx || 50) + '% ' + (d.zy || 50) + '%'; zoom.style.transform = 'scale(' + (d.zs || 1) + ')';
      cont.innerHTML = `<div class="conteudo"><span class="olho">${dd(i + 1)} · ${d.tipo}</span><h3>${d.titulo}</h3><p>${d.texto}</p><div class="mat">${(d.mat || []).map(m => '<span class="chip">' + m + '</span>').join('')}</div></div>`;
    }
    usa(0);
    CTL.set(t, {
      entrar(_, dir) { usa(dir < 0 ? dados.length - 1 : 0); },
      avancar() { if (k < dados.length - 1) { usa(k + 1); return true; } return false; },
      voltar() { if (k > 0) { usa(k - 1); return true; } return false; },
    });
  }

  /* ---------------------------------------------------------------- filme completo (clique ou espaço: play e pausa) */
  function filme(t) {
    const v = $('video', t), palco = $('.palco-f', t), barra = $('.barra-f', t), b = $('b', barra), tempo = $('.tempo-f', t);
    let carregado = false, raf = 0;
    const mmss = s => isFinite(s) ? dd(Math.floor(s / 60)) + ':' + dd(Math.floor(s % 60)) : '00:00';
    const pinta = () => { const d = v.duration || 0; b.style.width = d ? (v.currentTime / d * 100) + '%' : '0'; tempo.textContent = mmss(v.currentTime) + ' / ' + mmss(d); };
    const roda = () => { pinta(); if (!v.paused) raf = requestAnimationFrame(roda); };
    const carrega = () => { if (carregado) return; carregado = true; v.src = v.dataset.src; v.load(); };
    v.muted = true;
    v.addEventListener('error', () => { t.classList.add('sem-video'); t.classList.remove('tocando'); });
    v.addEventListener('loadedmetadata', pinta);
    v.addEventListener('play', () => { t.classList.add('tocando', 'tocou'); cancelAnimationFrame(raf); roda(); });
    v.addEventListener('pause', () => { t.classList.remove('tocando'); pinta(); });
    function alterna() {
      if (t.classList.contains('sem-video')) return false;
      carrega();
      if (v.paused) v.play().catch(() => {}); else v.pause();
      return true;
    }
    palco.addEventListener('click', e => { e.stopPropagation(); alterna(); });
    barra.addEventListener('click', e => {
      e.stopPropagation(); carrega();
      const r = barra.getBoundingClientRect();
      if (v.duration) { v.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * v.duration; pinta(); }
    });
    CTL.set(t, { entrar() { carrega(); }, sair() { v.pause(); }, espaco: alterna });
  }

  /* ---------------------------------------------------------------- telas com abas que avançam por Enter */
  function telaAbas(t, aoTrocar) {
    const a = abas(t, aoTrocar);
    CTL.set(t, Object.assign(CTL.get(t) || {}, {
      entrar(_, dir) { a.usa(dir < 0 ? a.n - 1 : 0); },
      avancar() { if (a.k < a.n - 1) { a.usa(a.k + 1); return true; } return false; },
      voltar() { if (a.k > 0) { a.usa(a.k - 1); return true; } return false; },
    }));
    return a;
  }

  /* ---------------------------------------------------------------- liga cada tela */
  telas.forEach(t => {
    if (t.classList.contains('s-tour')) tour(t);
    if (t.classList.contains('s-pp')) pecas(t);
    if (t.classList.contains('s-filme')) filme(t);
    if (t.dataset.passos === 'abas') {
      if (t.classList.contains('s-dist')) {
        const mira = $('.mira', t), tr = $('.regua-d .tr b', t);
        telaAbas(t, (c, i, b) => {
          const [x, y, w, h] = b.dataset.mira.split(',').map(Number);
          Object.assign(mira.style, { left: x + '%', top: y + '%', width: w + '%', height: h + '%' }); mira.classList.add('on');
          tr.style.width = (i / 2 * 100) + '%';
        });
      } else if (t.classList.contains('s-mis')) {
        const g = $('.gond', t); telaAbas(t, () => g.classList.add('foco'));
      } else if (t.classList.contains('s-mod')) {
        const anim = $('.anim', t);
        telaAbas(t, () => { if (anim) { anim.classList.remove('on'); anim.querySelectorAll('video').forEach(v => v.pause()); const b = $(anim.dataset.botao); if (b && b.dataset.txt) b.textContent = b.dataset.txt; } });
      } else telaAbas(t);
    }
    $$('[data-escopo]', t).forEach(e => abas(e));
  });

  /* raio-x: a prateleira acende com o GC */
  $$('.prateleira').forEach(p => {
    const t = p.closest('.tela'), bt = $('.liga', p);
    const acende = () => { p.classList.add('viva'); if (bt) bt.textContent = 'Sem o GC'; };
    if (bt) bt.addEventListener('click', e => { e.stopPropagation(); p.classList.toggle('viva'); bt.textContent = p.classList.contains('viva') ? 'Sem o GC' : 'Com o GC Sapólio'; });
    let tm;
    CTL.set(t, {
      entrar() { p.classList.remove('viva'); if (bt) bt.textContent = 'Com o GC Sapólio'; clearTimeout(tm); tm = setTimeout(acende, 2600); },
      sair() { clearTimeout(tm); },
      avancar() { if (!p.classList.contains('viva')) { clearTimeout(tm); acende(); return true; } return false; },
    });
  });

  /* modularidade: vídeos da expansão em sequência, em loop, dentro do quadro */
  $$('.anim').forEach(an => {
    const lista = an.dataset.videos.split(','), bt = $(an.dataset.botao);
    let v = null, i = 0;
    function toca() { v.src = lista[i]; v.play().catch(() => {}); }
    if (bt) bt.addEventListener('click', e => {
      e.stopPropagation();
      if (an.classList.contains('on')) { an.classList.remove('on'); v && v.pause(); bt.textContent = bt.dataset.txt; return; }
      bt.dataset.txt = bt.dataset.txt || bt.textContent; bt.textContent = '■ Voltar às imagens';
      if (!v) { v = document.createElement('video'); v.muted = true; v.playsInline = true; an.appendChild(v); v.addEventListener('ended', () => { i = (i + 1) % lista.length; toca(); }); v.addEventListener('error', () => { an.classList.remove('on'); bt.disabled = true; bt.textContent = 'Vídeo em renderização'; }); }
      i = 0; an.classList.add('on'); toca();
    });
  });

  /* comparador antes e depois: arrastar e varrer ao entrar */
  $$('.comp').forEach(c => {
    let arr = false;
    const pos = e => { const r = c.getBoundingClientRect(); c.style.setProperty('--x', Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)) + '%'); };
    c.addEventListener('pointerdown', e => { arr = true; c.setPointerCapture(e.pointerId); pos(e); e.stopPropagation(); });
    c.addEventListener('pointermove', e => arr && pos(e));
    c.addEventListener('pointerup', () => { arr = false; });
    c.addEventListener('click', e => e.stopPropagation());
  });

  /* stopper frente e verso, montagem da testeira e próximos passos */
  $$('.vira').forEach(v => v.addEventListener('click', e => { e.stopPropagation(); v.classList.toggle('on'); }));
  $$('[data-alterna]').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation(); const alvo = $(b.dataset.alterna); alvo.classList.toggle(b.dataset.classe);
    const on = alvo.classList.contains(b.dataset.classe); b.textContent = on ? b.dataset.on : b.dataset.off;
  }));
  $$('.s-passos').forEach(t => {
    const ets = $$('.et', t), pr = $('.pr', t); let k = 0;
    const usa = i => { k = i; ets.forEach((e, j) => e.classList.toggle('on', j <= i)); pr.style.width = `calc(${i / (ets.length - 1) * 100}% - ${i / (ets.length - 1) * 60}px)`; };
    ets.forEach((e, i) => e.addEventListener('click', ev => { ev.stopPropagation(); usa(i); }));
    CTL.set(t, {
      entrar(_, dir) { usa(dir < 0 ? ets.length - 1 : 0); },
      avancar() { if (k < ets.length - 1) { usa(k + 1); return true; } return false; },
      voltar() { if (k > 0) { usa(k - 1); return true; } return false; },
    });
  });

  /* caixa de imagem ampliada */
  const caixa = $('#caixa');
  $$('[data-amplia]').forEach(f => f.addEventListener('click', e => { e.stopPropagation(); $('img', caixa).src = f.dataset.amplia; caixa.classList.add('aberta'); }));
  caixa.addEventListener('click', () => caixa.classList.remove('aberta'));

  /* sumário */
  const sum = $('#sumario'), lista = $('#sumLista'); let capAnt = '';
  telas.forEach((t, i) => {
    const c = (t.dataset.cap || '').match(/^\((\d+)\) (.*)$/);
    if (c && c[1] !== capAnt) { capAnt = c[1]; const h = document.createElement('li'); h.className = 'cap'; h.textContent = c[1] + ' · ' + c[2]; lista.appendChild(h); }
    if (t.classList.contains('s-cap')) return;
    const li = document.createElement('li'), b = document.createElement('button');
    b.innerHTML = '<b>' + dd(i + 1) + '</b>' + t.dataset.titulo; b.dataset.i = i;
    b.addEventListener('click', e => { e.stopPropagation(); sum.classList.remove('aberto'); setTimeout(() => ir(i), 60); });
    li.appendChild(b); lista.appendChild(li);
  });
  $$('[data-sumario]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); sum.classList.add('aberto'); }));
  $('#sumario .fechar').addEventListener('click', e => { e.stopPropagation(); sum.classList.remove('aberto'); });

  /* botões, teclas e toque */
  $('#ant').addEventListener('click', e => { e.stopPropagation(); anterior(); });
  $('#prox').addEventListener('click', e => { e.stopPropagation(); proximo(); });
  $('#marca').addEventListener('click', e => { e.stopPropagation(); ir(0); });
  const indice = v => /^\d+$/.test(v) ? +v - 1 : telas.findIndex(t => t.id === v);
  $$('[data-ir]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const v = b.dataset.ir; if (v === '+1') proximo(); else ir(indice(v)); }));
  const cheia = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); else document.exitFullscreen(); };
  $$('[data-cheia]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); cheia(); }));
  addEventListener('keydown', e => {
    if (e.target.matches && e.target.matches('input,textarea')) return;
    const k = e.key;
    if (k === 'Escape') { sum.classList.remove('aberto'); caixa.classList.remove('aberta'); return; }
    if (sum.classList.contains('aberto') || caixa.classList.contains('aberta')) return;
    if (k === ' ') { e.preventDefault(); const c = ctl(telas[atual]); if (!emTransicao && c.espaco && c.espaco()) return; proximo(); }
    else if (['ArrowRight', 'Enter', 'PageDown'].includes(k)) { e.preventDefault(); proximo(); }
    else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); anterior(); }
    else if (k === 'Home') ir(0); else if (k === 'End') ir(total - 1);
    else if (k === 'm' || k === 'M') sum.classList.add('aberto');
    else if (k === 'f' || k === 'F') cheia();
  });
  let tx = null;
  addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  addEventListener('touchend', e => { if (tx === null) return; const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 60) (d < 0 ? proximo : anterior)(); tx = null; });
  addEventListener('hashchange', () => { const n = parseInt(location.hash.slice(1), 10); if (!isNaN(n) && n - 1 !== atual) ir(n - 1); });

  /* início */
  const h0 = parseInt(location.hash.slice(1), 10);
  atual = !isNaN(h0) ? Math.max(0, Math.min(total - 1, h0 - 1)) : 0;
  telas[atual].classList.add('ativa'); moldura(atual); (ctl(telas[atual]).entrar || (() => {}))(telas[atual], 1);
  window.SAPOLIO = { ir, proximo, anterior, get atual() { return atual; } };
})();
