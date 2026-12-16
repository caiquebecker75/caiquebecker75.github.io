/* SAV044 Polenghi Profissional · motor da apresentação do Sapólio GC 2027 (75 LAB), sem mudança
   Moldura, transição de cinema, cursor e sumário seguem o deck.js do modelo. Por cima disso, cada tela pode ter
   passos internos (vídeo do tour, pontos da peça por peça, abas, linha do tempo): → Enter e espaço avançam o passo
   antes de trocar de tela; ← volta. M sumário, F tela cheia, Home/End. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const stage = $('#stage'), telas = $$('.tela'), total = telas.length, prog = $('#prog i'), cont = $('#cont'), capTxt = $('#capTxt');
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dd = n => String(n).padStart(2, '0');
  let atual = 0, escalaAtual = 1, emTransicao = false, pendente = null, trTimer = 0;

  /* miolo: o conteúdo encolhe por igual; o que tem a classe sangra fica fora */
  telas.forEach(t => {
    const m = document.createElement('div'); m.className = 'miolo';
    [...t.childNodes].forEach(n => { if (!(n.nodeType === 1 && n.classList.contains('sangra'))) m.appendChild(n); });
    t.appendChild(m);
  });
  function escala() { escalaAtual = Math.min(innerWidth / 1600, innerHeight / 900); stage.style.transform = 'scale(' + escalaAtual + ')'; }
  addEventListener('resize', escala); escala();

  /* controladores por tela: {entrar(t, dir), sair(t), avancar() -> bool, voltar() -> bool, espaco() -> bool} */
  const CTL = new Map(), ctl = t => CTL.get(t) || {};

  function contar(el) {
    const alvo = parseFloat(el.dataset.conta), casas = +el.dataset.casas || 0, t0 = performance.now(), dur = 1300;
    const fmt = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
    if (reduz) { el.textContent = fmt.format(alvo); return; }
    (function passo(t) { const p = Math.min(1, (t - t0) / dur), v = alvo * (1 - Math.pow(1 - p, 3)); el.textContent = fmt.format(v); if (p < 1) requestAnimationFrame(passo); })(t0);
  }

  /* moldura: tema do palco, capítulo, progresso, contador */
  function aplicar(n, dir) {
    const velha = telas[atual];
    if (velha !== telas[n]) { (ctl(velha).sair || (() => {}))(velha); velha.querySelectorAll('video').forEach(v => v.pause()); velha.classList.remove('ativa'); }
    atual = n; const t = telas[n], sap = t.classList.contains('sap');
    t.classList.add('ativa');
    stage.className = 't-' + ({ claro: 'claro', claro2: 'claro', escuro: 'escuro', lime: 'lime', foto: 'foto' }[t.dataset.tema] || 'escuro') + (n === 0 ? ' capa' : '') + (sap ? ' sap' : '');
    document.body.classList.toggle('sap', sap);
    capTxt.textContent = t.dataset.cap || '';
    prog.style.width = ((n + 1) / total * 100) + '%';
    cont.textContent = dd(n + 1);
    $('#ant').disabled = n === 0; $('#prox').disabled = n === total - 1;
    t.querySelectorAll('[data-conta]').forEach(contar);
    $$('#sumLista button').forEach(b => b.classList.toggle('atual', +b.dataset.i === n));
    history.replaceState(null, '', '#' + (n + 1));
    (ctl(t).entrar || (() => {}))(t, dir || 1);
    /* tela de transição (16/12, como no Gelar): a cor abre, o nome entra e o deck segue sozinho */
    clearTimeout(trTimer);
    if (t.classList.contains('transicao')) trTimer = setTimeout(() => { if (atual === n) ir(n + 1, 1); }, reduz ? 900 : 2100);
  }

  /* transição de cinema do modelo: faixas pretas fecham, a tela sai com zoom e desfoque, a nova entra do escuro */
  function ir(n, dir) {
    n = Math.max(0, Math.min(total - 1, n));
    if (telas[n].classList.contains('transicao') && n === atual - 1 && n > 0) n -= 1;   /* voltando, a transição é pulada */
    if (emTransicao) { if (n !== atual) pendente = n; return; }
    if (n === atual) return;
    dir = dir || (n === atual - 1 ? -1 : 1);   /* salto pelo sumário ou endereço entra pelo começo da tela */
    const velha = telas[atual], nova = telas[n];
    if (reduz || !velha.animate) { aplicar(n, dir); return; }
    const forte = /s-cap|s-capa|s-fim/.test(nova.className);
    let cine = $('#cine');
    if (!cine) { cine = document.createElement('div'); cine.id = 'cine'; cine.innerHTML = '<i></i><i></i>'; stage.appendChild(cine); }
    const [b1, b2] = cine.children;
    emTransicao = true;
    const ease = 'cubic-bezier(.65,0,.25,1)', t1 = forte ? 520 : 380, t2 = forte ? 950 : 620;
    const fim = () => { emTransicao = false; if (pendente !== null) { const p = pendente; pendente = null; ir(p); } };
    [b1, b2].forEach(b => b.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: t1, easing: ease, fill: 'forwards' }));
    velha.animate([{ transform: 'scale(1) translateX(0)', filter: 'blur(0) brightness(1)' }, { transform: `scale(1.07) translateX(${-dir * 2}%)`, filter: 'blur(10px) brightness(.15)' }], { duration: t1, easing: ease }).onfinish = () => {
      aplicar(n, dir);
      nova.animate([{ transform: `scale(${forte ? 1.16 : 1.08}) translateX(${dir * 2}%)`, filter: 'blur(12px) brightness(.15)' }, { transform: 'scale(1) translateX(0)', filter: 'blur(0) brightness(1)' }], { duration: t2, easing: 'cubic-bezier(.2,.75,.2,1)' });
      [b1, b2].forEach(b => b.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], { duration: t2, delay: forte ? 180 : 60, easing: ease, fill: 'forwards' }));
      setTimeout(fim, t2 * .7);
    };
  }
  const proximo = () => { const c = ctl(telas[atual]); if (!emTransicao && c.avancar && c.avancar()) return; ir(atual + 1, 1); };
  const anterior = () => { const c = ctl(telas[atual]); if (!emTransicao && c.voltar && c.voltar()) return; ir(atual - 1, -1); };

  /* ---------------------------------------------------------------- abas */
  function abas(escopo, aoTrocar) {
    const bts = $$('[data-aba]', escopo), chaves = bts.map(b => b.dataset.aba);
    let k = Math.max(0, bts.findIndex(b => b.classList.contains('on')));
    function usa(i) {
      k = i; const c = chaves[i];
      bts.forEach((b, j) => b.classList.toggle('on', j === i));
      $$('[data-painel]', escopo).forEach(p => p.classList.toggle('on', p.dataset.painel === c));
      $$('[data-img]', escopo).forEach(p => p.classList.toggle('on', p.dataset.img === c));
      if (aoTrocar) aoTrocar(c, i, bts[i]);
    }
    bts.forEach((b, i) => b.addEventListener('click', e => { e.stopPropagation(); usa(i); }));
    usa(k);
    return { usa, get k() { return k; }, n: bts.length };
  }
  function telaAbas(t, aoTrocar) {
    const a = abas(t, aoTrocar);
    CTL.set(t, Object.assign(CTL.get(t) || {}, {
      entrar(_, dir) { a.usa(dir < 0 ? a.n - 1 : 0); },
      avancar() { if (a.k < a.n - 1) { a.usa(a.k + 1); return true; } return false; },
      voltar() { if (a.k > 0) { a.usa(a.k - 1); return true; } return false; },
    }));
  }

  /* ---------------------------------------------------------------- tour em vídeo
     Enter: o texto some, o vídeo leva a câmera até a próxima peça e, quando a cena para, o texto dela aparece.
     Enter durante o movimento pula para o fim do trecho. ← volta para a peça anterior, com o texto dela. */
  function tour(t) {
    const cfg = JSON.parse($('script.dados-paradas', t).textContent);
    const palco = $('.palco-v', t), leg = $('.legenda', t), barra = $('div.paradas', t);
    const P = cfg.paradas, N = P.length, LOOP = cfg.loop;
    let vids = null, k = 0, tocando = -1, topo = null, z = 1, tLeg = 0;
    const repete = $('.repete', t);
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
    function some() { clearTimeout(tLeg); leg.classList.remove('on'); }
    function legenda(atraso) {
      clearTimeout(tLeg);
      const p = P[k];
      leg.innerHTML = `<small>${dd(k + 1)} de ${dd(N)} · ${p.rotulo}</small><h3>${p.titulo}</h3><ul>${p.pontos.map(x => '<li>' + x + '</li>').join('')}</ul>`;
      $$('i', barra).forEach((b, i) => b.classList.toggle('ok', i <= k));
      if (repete) repete.classList.toggle('some', k <= LOOP);
      tLeg = setTimeout(() => leg.classList.add('on'), atraso || 0);
    }
    function parado(i, noFim) {
      const v = vids[i]; if (!v) return; v.pause(); v.onended = null;
      const vai = () => { const tt = noFim ? Math.max(0, (v.duration || 0) - 0.04) : 0; const ok = () => { v.removeEventListener('seeked', ok); mostra(v); }; v.addEventListener('seeked', ok); v.currentTime = tt; };
      if (v.readyState >= 1) vai(); else v.addEventListener('loadedmetadata', vai, { once: true });
    }
    function chegou(i) { tocando = -1; k = i; legenda(120); if (vids[i + 1]) vids[i + 1].preload = 'auto'; }
    function toca(i) {
      const v = vids[i];
      if (t.classList.contains('sem-video') || !v) { k = i; legenda(); return; }
      some(); tocando = i; v.currentTime = 0;
      v.onended = () => { if (tocando === i) chegou(i); };
      v.play().then(() => mostra(v)).catch(() => chegou(i));
    }
    if (repete) repete.addEventListener('click', e => { e.stopPropagation(); if (tocando < 0) toca(LOOP + 1); });
    CTL.set(t, {
      entrar(_, dir) {
        if (!vids) cria();
        tocando = -1; some();
        if (dir < 0) { k = N - 1; parado(N - 1, true); } else { k = 0; parado(1, false); }
        legenda(450);
      },
      sair() { if (vids) vids.forEach(v => v && v.pause()); tocando = -1; some(); },
      avancar() {
        if (tocando > 0) { const v = vids[tocando]; v.pause(); v.currentTime = Math.max(0, (v.duration || 0) - 0.04); mostra(v); chegou(tocando); return true; }
        if (k < N - 1) { toca(k + 1); return true; }
        return false;
      },
      voltar() {
        if (tocando > 0) { const i = tocando; tocando = -1; some(); if (i - 1 === 0) parado(1, false); else parado(i - 1, true); k = i - 1; legenda(200); return true; }
        if (k > 0) { k -= 1; some(); if (k === 0) parado(1, false); else parado(k, true); legenda(200); return true; }
        return false;
      },
    });
  }

  /* ---------------------------------------------------------------- peça por peça (pontos sobre o render) */
  function pecas(t) {
    const dados = JSON.parse($('script.dados-fichas', t).textContent);
    const quadro = $('.pp .quadro', t), ficha = $('.ficha', t), lista = $('.lista', ficha), box = $('.conteudo-box', ficha), zoom = $('.zoom img', ficha);
    let k = 0;
    [...new Set(dados.map(d => d.zoom))].forEach(src => { const im = new Image(); im.src = src; });   /* troca de zoom sem espera */
    dados.forEach((d, i) => {
      const b = document.createElement('button'); b.className = 'pto'; b.textContent = i + 1; b.style.left = d.x + '%'; b.style.top = d.y + '%'; b.dataset.cursor = 'Ver';
      b.addEventListener('click', e => { e.stopPropagation(); usa(i); }); quadro.appendChild(b);
      const c = document.createElement('button'); c.innerHTML = '<span>' + dd(i + 1) + '</span>'; c.dataset.cursor = 'Ver';
      c.addEventListener('click', e => { e.stopPropagation(); usa(i); }); lista.appendChild(c);
    });
    function usa(i) {
      k = i; const d = dados[i];
      $$('.pto', quadro).forEach((b, j) => b.classList.toggle('on', j === i));
      $$('button', lista).forEach((b, j) => b.classList.toggle('on', j === i));
      zoom.src = d.zoom; zoom.style.transformOrigin = (d.zx || 50) + '% ' + (d.zy || 50) + '%'; zoom.style.transform = 'scale(' + (d.zs || 1) + ')';
      box.innerHTML = `<div class="conteudo"><span class="olho">${dd(i + 1)} · ${d.tipo}</span><h3>${d.titulo}</h3><p>${d.texto}</p><div class="mat">${(d.mat || []).map(m => '<span class="chip">' + m + '</span>').join('')}</div></div>`;
    }
    usa(0);
    CTL.set(t, {
      entrar(_, dir) { usa(dir < 0 ? dados.length - 1 : 0); },
      avancar() { if (k < dados.length - 1) { usa(k + 1); return true; } return false; },
      voltar() { if (k > 0) { usa(k - 1); return true; } return false; },
    });
  }

  /* ---------------------------------------------------------------- liga cada tela */
  telas.forEach(t => {
    if (t.classList.contains('s-tour')) tour(t);
    if (t.classList.contains('s-pp')) pecas(t);
    if (t.dataset.passos === 'abas') {
      const anim = $('.anim', t);
      telaAbas(t, () => { if (anim) { anim.classList.remove('on'); anim.querySelectorAll('video').forEach(v => v.pause()); const b = $(anim.dataset.botao); if (b && b.dataset.txt) b.textContent = b.dataset.txt; } });
    }
    /* vídeo em loop que toca sozinho na tela (giro do clipstrip) */
    $$('video[data-loop]', t).forEach(v => {
      v.muted = true; v.playsInline = true; v.loop = true;
      const antes = ctl(t);
      CTL.set(t, Object.assign({}, antes, {
        entrar(tt, dir) {
          (antes.entrar || (() => {}))(tt, dir);
          if (!v.src) {   /* primeira vez: começa no quadro de frente, o mesmo da imagem de espera */
            v.src = v.dataset.src;
            if (v.dataset.inicio) v.addEventListener('loadedmetadata', () => { v.currentTime = +v.dataset.inicio; }, { once: true });
          }
          v.play().catch(() => {});
        },
        sair(tt) { (antes.sair || (() => {}))(tt); v.pause(); },
      }));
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
      if (!v) { v = document.createElement('video'); v.muted = true; v.playsInline = true; an.appendChild(v); v.addEventListener('ended', () => { i = (i + 1) % lista.length; toca(); }); v.addEventListener('error', () => { an.classList.remove('on'); bt.disabled = true; bt.textContent = 'Vídeo indisponível'; }); }
      i = 0; an.classList.add('on'); toca();
    });
  });

  /* próximos passos */
  $$('.s-passos').forEach(t => {
    const ets = $$('.et', t), pr = $('.pr', t); let k = 0;
    const usa = i => { k = i; ets.forEach((e, j) => e.classList.toggle('on', j <= i)); pr.style.width = `calc(${i / (ets.length - 1) * 100}% - ${i / (ets.length - 1) * 42}px)`; };
    ets.forEach((e, i) => e.addEventListener('click', ev => { ev.stopPropagation(); usa(i); }));
    CTL.set(t, {
      entrar(_, dir) { usa(dir < 0 ? ets.length - 1 : 0); },
      avancar() { if (k < ets.length - 1) { usa(k + 1); return true; } return false; },
      voltar() { if (k > 0) { usa(k - 1); return true; } return false; },
    });
  });

  /* ---------------------------------------------------------------- capas de capítulo: trilha e itens levam à tela */
  telas.filter(t => t.classList.contains('s-cap')).forEach(c => {
    const n = c.dataset.capitulo, i0 = telas.indexOf(c);
    $$('.trilha-cap span', c).forEach(s => {
      s.classList.toggle('on', s.dataset.c === n); s.classList.toggle('feito', s.dataset.c < n); s.dataset.cursor = 'Ir';
      s.addEventListener('click', e => { e.stopPropagation(); const alvo = telas.findIndex(t => (t.dataset.cap || '').startsWith('(' + s.dataset.c + ')')); if (alvo >= 0) ir(alvo); });
    });
    const ol = $('.dentro', c);
    if (ol && !ol.hasAttribute('data-fixo')) $$('li', ol).forEach((li, k) => { li.dataset.cursor = 'Ir'; li.addEventListener('click', e => { e.stopPropagation(); ir(i0 + 1 + k); }); });
  });

  /* ---------------------------------------------------------------- caixa de imagem ampliada */
  const caixa = $('#caixa');
  const fecharCaixa = () => caixa.classList.remove('aberta');
  $$('[data-amplia]').forEach(el => el.addEventListener('click', e => {
    e.stopPropagation(); $('#cxImg').src = el.dataset.amplia; $('#cxTxt').textContent = el.dataset.legenda || ''; caixa.classList.add('aberta');
  }));
  caixa.addEventListener('click', e => { if (e.target === caixa || e.target.closest('.fechar')) fecharCaixa(); });

  /* ---------------------------------------------------------------- sumário */
  const sum = $('#sumario'), lista = $('#sumLista'); let capAnt = '';
  telas.forEach((t, i) => {
    const c = (t.dataset.cap || '').match(/^\((\d+)\) (.*)$/);
    if (c && c[1] !== capAnt) { capAnt = c[1]; const h = document.createElement('li'); h.className = 'cap-s'; h.textContent = c[1] + ' · ' + c[2]; lista.appendChild(h); }
    if ((t.classList.contains('s-cap') && !$('.dentro[data-fixo]', t)) || t.classList.contains('transicao')) return;
    const li = document.createElement('li'), b = document.createElement('button');
    b.innerHTML = '<b>' + dd(i + 1) + '</b>' + t.dataset.titulo; b.dataset.cursor = 'Ir'; b.dataset.i = i;
    b.addEventListener('click', e => { e.stopPropagation(); fecharSum(); setTimeout(() => ir(i), 60); });
    li.appendChild(b); lista.appendChild(li);
  });
  function abrirSum() { sum.classList.add('aberto'); }
  function fecharSum() { sum.classList.remove('aberto'); }
  $$('[data-sumario]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); abrirSum(); }));
  $('.fechar', sum).addEventListener('click', e => { e.stopPropagation(); fecharSum(); });

  /* ---------------------------------------------------------------- botões, teclas, clique e toque */
  $('#ant').addEventListener('click', e => { e.stopPropagation(); anterior(); });
  $('#prox').addEventListener('click', e => { e.stopPropagation(); proximo(); });
  const indice = v => /^\d+$/.test(v) ? +v - 1 : telas.findIndex(t => t.id === v);
  $$('[data-ir]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); ir(indice(b.dataset.ir)); }));
  const cheia = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); else document.exitFullscreen(); };
  $$('[data-cheia]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); cheia(); }));
  addEventListener('keydown', e => {
    if (e.target.matches && e.target.matches('input,textarea')) return;
    const k = e.key;
    if (caixa.classList.contains('aberta')) { if (k === 'Escape') fecharCaixa(); return; }
    if (sum.classList.contains('aberto')) { if (k === 'Escape' || k === 'm' || k === 'M') fecharSum(); return; }
    if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); proximo(); }
    else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); anterior(); }
    else if (k === 'Home') ir(0); else if (k === 'End') ir(total - 1);
    else if (k === 'm' || k === 'M') abrirSum();
    else if (k === 'f' || k === 'F') cheia();
  });
  const INTERATIVO = 'a,button,input,video,.amplia,[data-cursor],#sumario,.ct,.dentro li,.trilha-cap span,.abas,.lista,.et';
  $('#wrap').addEventListener('click', e => {
    if (e.target.closest(INTERATIVO) || sum.classList.contains('aberto')) return;
    (e.clientX > innerWidth / 2 ? proximo : anterior)();
  });
  let x0 = null, y0 = null;
  addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; document.body.classList.remove('tem-mouse'); }, { passive: true });
  addEventListener('touchend', e => {
    if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? proximo : anterior)(); x0 = null;
  });
  addEventListener('hashchange', () => { const n = parseInt(location.hash.slice(1), 10); if (!isNaN(n) && n - 1 !== atual) ir(n - 1); });

  /* ---------------------------------------------------------------- cursor e luz (do modelo) */
  const cur = $('#cursor'), anel = $('#anel'), anelTxt = $('#anelTxt');
  let mx = innerWidth / 2, my = innerHeight / 2, ax = mx, ay = my;
  addEventListener('mousemove', e => {
    document.body.classList.add('tem-mouse'); mx = e.clientX; my = e.clientY;
    cur.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
    const alvo = e.target.closest('[data-cursor],a,button,.amplia');
    anel.classList.toggle('sobre', !!alvo);
    anelTxt.textContent = alvo ? (alvo.dataset.cursor || 'Ir') : '';
    const r = stage.getBoundingClientRect();
    stage.style.setProperty('--mx', ((mx - r.left) / escalaAtual) + 'px'); stage.style.setProperty('--my', ((my - r.top) / escalaAtual) + 'px');
  }, { passive: true });
  (function segue() { ax += (mx - ax) * .2; ay += (my - ay) * .2; anel.style.transform = 'translate(' + ax + 'px,' + ay + 'px)'; requestAnimationFrame(segue); })();
  addEventListener('mousedown', () => document.body.classList.add('clicou'));
  addEventListener('mouseup', () => document.body.classList.remove('clicou'));
  const va = $('#verAssim'); if (va) va.addEventListener('click', () => document.body.classList.add('forcar'));

  /* início */
  const h0 = parseInt(location.hash.slice(1), 10);
  const n0 = !isNaN(h0) ? Math.max(0, Math.min(total - 1, h0 - 1)) : 0;
  atual = n0; aplicar(n0, 1);
  window.SAPOLIO = { ir, proximo, anterior, get atual() { return atual; } };
})();
