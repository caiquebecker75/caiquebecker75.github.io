(function(){
  'use strict';
  const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
  const html=document.documentElement,stage=$('#stage'),telas=$$('.tela'),prog=$('#prog i'),cont=$('#cont'),fala=$('#fala'),sum=$('#sumario'),caixa=$('#caixa');
  const modoPdf=new URLSearchParams(location.search).has('pdf');
  if(modoPdf)html.classList.add('pdf');
  const total=telas.length,dd=n=>String(n).padStart(2,'0');let atual=-1,verFala=false;

  /* celular: abaixo de 900 px as telas viram blocos empilhados */
  const ehCel=()=>!modoPdf&&Math.min(innerWidth,screen.width||innerWidth)<900;
  function escala(){
    html.classList.toggle('cel',ehCel());
    if(html.classList.contains('cel')){stage.style.transform='';return;}
    stage.style.transform='scale('+Math.min(innerWidth/1600,innerHeight/900)+')';
  }
  addEventListener('resize',escala);addEventListener('orientationchange',escala);escala();

  /* números que contam */
  function contar(el){
    const alvo=parseFloat(el.dataset.conta),casas=+el.dataset.casas||0,fmt=v=>v.toFixed(casas).replace('.',',');
    if(modoPdf||html.classList.contains('cel')){el.textContent=fmt(alvo);return;}
    const t0=performance.now();(function p(t){const f=Math.min(1,(t-t0)/1200);el.textContent=fmt(alvo*(1-Math.pow(1-f,3)));if(f<1)requestAnimationFrame(p);})(t0);
  }

  /* celular: depois de trocar de aba, a fita mostra a aba escolhida e a página volta para o começo do painel */
  function celAba(st,k){const fita=st.bts[0]&&st.bts[0].parentNode,b=st.bts[k],p=st.pns[k];if(!fita||!b)return;if(window.__celGd)window.__celGd();
    fita.scrollTo({left:Math.max(0,b.offsetLeft-fita.offsetLeft-22),behavior:'smooth'});
    if(p){const y=p.getBoundingClientRect().top-fita.offsetHeight-10;if(y<0)scrollBy({top:y});}}
  /* celular: a fita de abas usa a cor de fundo da própria tela */
  function celFundo(){$$('.abas-bts').forEach(f=>{let e=f.closest('.tela'),c='';while(e&&(!c||c==='rgba(0, 0, 0, 0)'||c==='transparent')){c=getComputedStyle(e).backgroundColor;e=e.parentElement;}f.style.setProperty('--fundo-aba',c);});}
  celFundo();
  /* celular: a gôndola inteira cabe na largura da tela */
  function celGondola(){$$('.gd').forEach(g=>{g.style.zoom='';if(!html.classList.contains('cel'))return;const t=g.closest('.tela');const cs=getComputedStyle(t);const larg=t.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);const w=g.offsetWidth;if(w>larg)g.style.zoom=(larg/w).toFixed(3);});}
  window.__celGd=celGondola;celGondola();addEventListener('resize',celGondola);addEventListener('load',celGondola);
  /* abas com temporizador: abrem sozinhas, uma por vez; o primeiro clique de verdade para tudo */
  const grupos=$$('[data-abas]').map(g=>{
    const bts=$$('.aba',g),pns=$$('.painel',g);
    const st={g,bts,pns,i:0,timer:null,parado:false};
    function mostra(i){st.i=i;g.dataset.on=i;bts.forEach((b,k)=>{b.classList.toggle('on',k===i);b.style.setProperty('--t','0s');b.classList.remove('corre');});pns.forEach((p,k)=>p.classList.toggle('on',k===i));
      pns[i]&&pns[i].querySelectorAll('[data-conta]').forEach(contar);}
    st.mostra=mostra;
    st.agenda=function(){clearTimeout(st.timer);if(st.parado||modoPdf||html.classList.contains('cel'))return;
      const txt=(pns[st.i]&&pns[st.i].textContent||'').trim().split(/\s+/).length;const ms=Math.max(5000,Math.min(14000,txt*260));
      const b=bts[st.i];if(b){b.style.setProperty('--t',ms+'ms');void b.offsetWidth;b.classList.add('corre');}
      st.timer=setTimeout(()=>{mostra((st.i+1)%bts.length);st.agenda();},ms);};
    st.para=function(){st.parado=true;clearTimeout(st.timer);bts.forEach(b=>b.classList.remove('corre'));g.classList.add('parado');};
    bts.forEach((b,k)=>b.addEventListener('click',e=>{e.stopPropagation();st.para();mostra(k);if(html.classList.contains('cel'))celAba(st,k);}));
    mostra(0);return st;
  });
  function iniciaTimers(t){grupos.forEach(st=>{if(t.contains(st.g)&&!st.parado){st.mostra(0);st.agenda();}else clearTimeout(st.timer);});}
  /* o primeiro clique de verdade dentro da tela para os temporizadores dela */
  telas.forEach(t=>t.addEventListener('pointerdown',()=>grupos.forEach(st=>{if(t.contains(st.g))st.para();})));

  /* PDF: uma página por botão (fonte/gerar-pdf.mjs) */
  window.__pdfEstados=function(){const t=telas[atual];const st=grupos.find(s=>t.contains(s.g));return st?st.bts.length:0;};
  window.__pdfEstado=function(k){const t=telas[atual];grupos.filter(s=>t.contains(s.g)).forEach(st=>{st.para();st.mostra(Math.min(k,st.bts.length-1));});};

  const wipe=$('#wipe');let trocando=false;
  function ir(n,aba){
    n=Math.max(0,Math.min(total-1,n));if(n===atual||trocando)return;
    window.__abaEntrada=aba||'ini';
    if(atual<0||modoPdf||html.classList.contains('cel')||matchMedia('(prefers-reduced-motion:reduce)').matches){troca(n);return;}
    trocando=true;const cap=telas[n].classList.contains('cap');
    wipe.classList.remove('vai','capitulo');void wipe.offsetWidth;wipe.classList.toggle('capitulo',cap);wipe.classList.add('vai');stage.classList.add('cine');
    const cobre=cap?520:380,sai=cap?1150:860;
    setTimeout(()=>{troca(n,sai-cobre-120);},cobre);
    setTimeout(()=>{wipe.classList.remove('vai');stage.classList.remove('cine');trocando=false;},sai);
  }
  /* espera: a tela aparece por baixo da cortina e só começa a animar quando a cortina sai, para os infográficos serem vistos */
  function troca(n,espera){
    const ant=atual>=0?telas[atual]:null;
    if(ant){ant.classList.remove('ativa','visivel');ant.classList.add('saindo');setTimeout(()=>ant.classList.remove('saindo'),700);}
    atual=n;const t=telas[n];
    if(espera>0){t.classList.add('visivel');setTimeout(()=>{if(atual===n)entra(t);},espera);}else entra(t);
    prog.style.width=((n+1)/total*100)+'%';cont.textContent=dd(n+1)+' / '+dd(total);
    $('#ant').disabled=n===0;$('#prox').disabled=n===total-1;
    html.dataset.fundo=t.classList.contains('escuro')||t.classList.contains('capa')||t.classList.contains('q-tema-escuro')||t.classList.contains('vermelho')||t.classList.contains('ap')?'escuro':(t.classList.contains('amarelo')?'amarelo':'claro');
    $$('#sumLista button').forEach(b=>b.classList.toggle('atual',+b.dataset.i===n));
    history.replaceState(null,'','#'+(n+1));mostrarFala();marcaFio(t);
  }
  function marcaFio(t){const p=+(t.dataset.parte||0);$$('#fio li').forEach(li=>{const k=+li.dataset.p;li.classList.toggle('on',k===p);li.classList.toggle('feito',k<p);});$('#fio').classList.toggle('some',!p);}
  function entra(t){
    t.classList.remove('visivel');t.classList.add('ativa');
    t.querySelectorAll('[data-conta]').forEach(el=>{if(!el.closest('.painel'))contar(el);});
    iniciaTimers(t);
  }
  function mostrarFala(){const r=telas[atual].querySelector('aside.roteiro');fala.textContent=r?r.textContent.trim():'';fala.classList.toggle('on',verFala&&!!fala.textContent);}

  /* telas com abas (giro, acende ao toque, fotos, grupos de fotos): avançar passa por cada aba antes de trocar de tela; voltar entra na tela anterior pela última aba */
  const abasDe=t=>[].slice.call(t.querySelectorAll('.m6-modos .m6-bt'));
  function avanca(){if(trocando)return;const bs=atual>=0?abasDe(telas[atual]):[];const k=bs.findIndex(b=>b.classList.contains('on'));if(bs.length>1&&k>=0&&k<bs.length-1){bs[k+1].click();return;}ir(atual+1,'ini');}
  function volta(){if(trocando)return;const bs=atual>=0?abasDe(telas[atual]):[];const k=bs.findIndex(b=>b.classList.contains('on'));if(bs.length>1&&k>0){bs[k-1].click();return;}ir(atual-1,'fim');}
  $('#ant').addEventListener('click',e=>{e.stopPropagation();volta();});
  $('#prox').addEventListener('click',e=>{e.stopPropagation();avanca();});
  /* data-ir: número da tela ou o nome em data-tela */
  const alvo=v=>{const k=telas.findIndex(t=>t.dataset.tela===v);if(k>=0)return k;return /^[+-]/.test(v)?atual+(+v):+v;};
  $$('[data-ir]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();ir(alvo(b.dataset.ir));}));
  /* data-aba-ir: um botão dentro de um painel abre outra aba do mesmo grupo */
  $$('[data-aba-ir]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();const st=grupos.find(s=>s.g.contains(b));if(st){st.para();st.mostra(+b.dataset.abaIr);if(html.classList.contains('cel'))celAba(st,+b.dataset.abaIr);}}));
  addEventListener('hashchange',()=>{const n=parseInt(location.hash.slice(1),10);if(!isNaN(n))ir(n-1);});

  /* sumário (tecla M) */
  const lista=$('#sumLista');let cap='';
  telas.forEach((t,i)=>{
    if(t.dataset.capitulo&&t.dataset.capitulo!==cap){cap=t.dataset.capitulo;const h=document.createElement('li');h.className='cap';h.textContent=cap;lista.appendChild(h);}
    const li=document.createElement('li'),b=document.createElement('button');b.innerHTML='<b>'+dd(i+1)+'</b>'+t.dataset.titulo;b.dataset.i=i;
    b.addEventListener('click',e=>{e.stopPropagation();sum.classList.remove('aberto');setTimeout(()=>ir(i),60);});li.appendChild(b);lista.appendChild(li);});
  $$('[data-sumario]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();sum.classList.add('aberto');}));
  $('.fechar',sum).addEventListener('click',e=>{e.stopPropagation();sum.classList.remove('aberto');});
  sum.addEventListener('click',e=>e.stopPropagation());

  /* toda imagem amplia */
  $$('[data-amplia]').forEach(i=>i.addEventListener('click',e=>{e.stopPropagation();$('#cxImg').src=i.dataset.amplia||i.src;$('#cxImg').alt=i.alt||'';caixa.classList.add('aberta');}));
  caixa.addEventListener('click',e=>{e.stopPropagation();caixa.classList.remove('aberta');});

  addEventListener('keydown',e=>{
    if(caixa.classList.contains('aberta')){if(e.key==='Escape')caixa.classList.remove('aberta');return;}
    if(sum.classList.contains('aberto')){if(e.key==='Escape'||e.key==='m'||e.key==='M')sum.classList.remove('aberto');return;}
    if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();avanca();}
    else if(['ArrowLeft','PageUp','Backspace'].includes(e.key)){e.preventDefault();volta();}
    else if(e.key==='Home')ir(0);else if(e.key==='End')ir(total-1);
    else if('nNrR'.includes(e.key)&&e.key.length===1){verFala=!verFala;mostrarFala();}
    else if(e.key==='m'||e.key==='M')sum.classList.add('aberto');
  });
  /* toque: deslizar */
  let x0=null;addEventListener('touchstart',e=>{x0=e.touches[0].clientX;},{passive:true});
  addEventListener('touchend',e=>{if(x0===null||html.classList.contains('cel'))return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>60){if(dx<0)avanca();else volta();}x0=null;});

  /* cursor em dois tons, visível sobre amarelo, vermelho, fotos e fundo escuro */
  if(matchMedia('(pointer:fine)').matches&&!modoPdf){
    document.body.classList.add('tem-mouse');const c=$('#cursor'),a=$('#anel');let x=0,y=0,ax=0,ay=0;
    addEventListener('mousemove',e=>{x=e.clientX;y=e.clientY;c.style.transform='translate('+x+'px,'+y+'px)';a.classList.toggle('gr',!!e.target.closest('a,button,[data-amplia],.aba,.mes'));},{passive:true});
    (function p(){ax+=(x-ax)*.22;ay+=(y-ay)*.22;a.style.transform='translate('+ax+'px,'+ay+'px)';requestAnimationFrame(p);})();
  }
  /* luz que segue o mouse */
  if(!modoPdf)addEventListener('mousemove',e=>{const r=stage.getBoundingClientRect();stage.style.setProperty('--mx',((e.clientX-r.left)/r.width*100)+'%');stage.style.setProperty('--my',((e.clientY-r.top)/r.height*100)+'%');},{passive:true});

  /* celular: tela entra quando aparece na rolagem */
  if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting&&html.classList.contains('cel')){en.target.classList.add('vista');en.target.querySelectorAll('[data-conta]').forEach(contar);}}),{threshold:.15});telas.forEach(t=>io.observe(t));}

  const n0=parseInt(location.hash.slice(1),10);ir(isNaN(n0)?0:n0-1);
})();

/* ===== v2: fumaça da feijoada na capa e appeals do KV em loop (só rodam com a tela ativa) ===== */
(function(){
  function quandoAtiva(sec, liga, desliga){
    var on=false;
    function chk(){var a=sec.classList.contains('ativa'); if(a&&!on){on=true;liga();} else if(!a&&on){on=false;desliga();}}
    new MutationObserver(chk).observe(sec,{attributes:true,attributeFilter:['class']}); chk();
  }
  var capa=document.querySelector('.capa2'), cv=capa&&capa.querySelector('.fumaca');
  if(cv){
    /* vapor realista: texturas de fumaça (ruído fractal com curvas) sobem, crescem, ondulam e se dissolvem, sobrepostas */
    var ctx=cv.getContext('2d'), W=cv.width, H=cv.height, raf=0, ps=[], last=0, prox=0;
    var spr=[0,1,2,3].map(function(k){var im=new Image(); im.src='assets/kv/fumaca-'+k+'.png'; return im;});
    var CX=260, CY=500;
    function nova(t){return {t0:t, dur:5200+Math.random()*2600, im:spr[(Math.random()*4)|0], x:CX+(Math.random()-.5)*230, rot0:(Math.random()-.5)*0.25, drot:(Math.random()-.5)*0.35,
      s0:0.28+Math.random()*0.1, s1:0.62+Math.random()*0.22, sw:12+Math.random()*22, fs:0.6+Math.random()*0.8, fl:Math.random()<.5?-1:1, a:0.42+Math.random()*0.16};}
    function passo(t){
      if(t>prox){ps.push(nova(t)); prox=t+520+Math.random()*420;}
      ctx.clearRect(0,0,W,H); ctx.globalCompositeOperation='lighter';
      for(var i=ps.length-1;i>=0;i--){var p=ps[i], k=(t-p.t0)/p.dur; if(k>=1){ps.splice(i,1); continue;}
        var e=1-Math.pow(1-k,1.6), s=p.s0+(p.s1-p.s0)*e, y=CY-e*170, x=p.x+Math.sin(k*Math.PI*p.fs*2)*p.sw*k;
        var al=p.a*Math.sin(Math.PI*Math.min(1,k*1.15))*(k<0.12?k/0.12:1);
        if(!p.im.complete) continue;
        ctx.save(); ctx.globalAlpha=al; ctx.translate(x,y); ctx.rotate(p.rot0+p.drot*k); ctx.scale(s*p.fl,s);
        ctx.drawImage(p.im,-160,-470,320,512); ctx.restore();}
      raf=requestAnimationFrame(passo);
    }
    quandoAtiva(capa,function(){var t=performance.now(); ps=[]; for(var i=0;i<9;i++){var p=nova(t-i*650); ps.push(p);} prox=t; raf=requestAnimationFrame(passo);},
                     function(){cancelAnimationFrame(raf); ctx.clearRect(0,0,W,H);});
  }
  var gif=document.querySelector('.kvgif');
  if(gif){
    var ims=gif.querySelectorAll('.kg-pilha img'), i=0, tm=0;
    quandoAtiva(gif,function(){tm=setInterval(function(){ims[i].classList.remove('on'); i=(i+1)%ims.length; ims[i].classList.add('on');},900);},
                    function(){clearInterval(tm);});
  }
})();

/* v2.2/v5: miniaturas trocam a imagem principal do mesmo painel (ou da mesma tela) */
document.querySelectorAll('.p1-th').forEach(function(b){b.addEventListener('click',function(e){e.stopPropagation();
  var box=b.closest('.painel')||b.closest('.tela'); var main=box.querySelector('.p1-main');
  box.querySelectorAll('.p1-th').forEach(function(x){x.classList.toggle('on',x===b);}); main.src=b.dataset.src;});});

/* v5: pilhas de KV (um appeal por receita) giram enquanto a tela está ativa; a lista de nomes acompanha */
document.querySelectorAll('.kg-pilha').forEach(function(pi){
  var sec=pi.closest('.tela'), ims=pi.querySelectorAll('img'), nomes=sec.querySelectorAll('.kg-nomes li'), i=0, tm=0;
  if(document.documentElement.classList.contains('pdf'))return;
  function vai(k){ims[i].classList.toggle('on',false); if(nomes[i])nomes[i].classList.toggle('on',false); i=k; ims[i].classList.toggle('on',true); if(nomes[i])nomes[i].classList.toggle('on',true);}
  nomes.forEach(function(li,k){li.addEventListener('click',function(e){e.stopPropagation();vai(k);});});
  new MutationObserver(function(){if(sec.classList.contains('ativa')){if(!tm)tm=setInterval(function(){vai((i+1)%ims.length);},1600);}else{clearInterval(tm);tm=0;}}).observe(sec,{attributes:true,attributeFilter:['class']});
});

/* ===== v6 · Alta Proteína em 3D: giro arrastável, montagem com linha do tempo, fotos e as três montagens juntas ===== */
(function(){
  var pdf=document.documentElement.classList.contains('pdf');
  function quandoAtiva(sec,liga,desliga){var on=false;function chk(){var a=sec.classList.contains('ativa')||sec.classList.contains('vista');if(a&&!on){on=true;liga();}else if(!a&&on){on=false;desliga();}}
    new MutationObserver(chk).observe(sec,{attributes:true,attributeFilter:['class']});chk();}
  var cache={};
  function Seq(base,n){var k=base+'|'+n;if(cache[k])return cache[k];var s={base:base,n:n,ims:[],ok:0,ini:false,cb:[]};
    s.carrega=function(prio){if(s.ini)return;s.ini=true;var ordem=[];for(var i=0;i<n;i+=6)ordem.push(i);for(var j=0;j<n;j++)if(j%6)ordem.push(j);
      ordem.forEach(function(i){var im=new Image();im.decoding='async';im.onload=function(){s.ok++;s.cb.forEach(function(f){f(s);});};im.src=base+String(i).padStart(3,'0')+'.webp';s.ims[i]=im;});};
    s.pronto=function(i){var im=s.ims[i];return im&&im.complete&&im.naturalWidth>0;};
    cache[k]=s;return s;}
  function para(e){e.stopPropagation();}
  /* telas de peça */
  document.querySelectorAll('[data-palco]').forEach(function(pl){
    var sec=pl.closest('.tela'),img=pl.querySelector('.m6-img'),cv=document.createElement('canvas');cv.className='m6-cv';cv.width=900;cv.height=720;img.after(cv);
    var ctx=cv.getContext('2d'),carga=pl.querySelector('.m6-carga i'),bts=[].slice.call(pl.querySelectorAll('.m6-bt'));
    var seqs={};[].forEach.call(pl.querySelectorAll('.m6-seq'),function(d){seqs[d.dataset.modo]={s:Seq(d.dataset.base,+d.dataset.n),loop:d.hasAttribute('data-loop')};});
    var mont=pl.querySelector('.m6-mont'),rg=mont&&mont.querySelector('input'),play=mont&&mont.querySelector('.m6-play'),ets=mont?[].slice.call(mont.querySelectorAll('.m6-et button')):[];
    var modo=null,grupo=null,raf=0,ativo=false,fi=0,tUlt=0,tocando=false,dir=1,arr=null,pausaAte=0,ultimo=-1,vid=pl.querySelector('.m6-vid');
    function paraVid(){if(vid&&!vid.paused)vid.pause();}
    function desenha(s,i){i=Math.max(0,Math.min(s.n-1,Math.round(i)));var j=i;while(j>=0&&!s.pronto(j))j--;if(j<0)return;if(j===ultimo)return;ultimo=j;ctx.drawImage(s.ims[j],0,0,900,720);}
    function marcaEt(s){if(!ets.length)return;var u=fi/(s.n-1),k=-1;ets.forEach(function(b,i){if(u+1e-6>=+b.dataset.t)k=i;});ets.forEach(function(b,i){b.classList.toggle('on',i===k);b.classList.toggle('feito',i<k);});if(rg)rg.value=Math.round(fi);}
    function icone(t){if(!play)return;tocando=t;play.classList.toggle('tocando',t);play.querySelector('path').setAttribute('d',t?'M6 4h4v16H6zM14 4h4v16h-4z':'M7 4l13 8-13 8z');play.querySelector('span').textContent=t?'Pausar':(fi>=seqs.mont.s.n-1?'Montar de novo':'Montar');}
    function loop(t){raf=requestAnimationFrame(loop);var q=seqs[modo];if(!q)return;var s=q.s,dt=tUlt?(t-tUlt)/1000:0;tUlt=t;
      if(q.loop){if(!arr&&t>pausaAte){fi=(fi+dt*11)%s.n;}desenha(s,Math.floor(fi)%s.n);}
      else{if(tocando){var nx=fi+dir*dt*22;var alvo=Math.round(nx);if(s.pronto(Math.min(s.n-1,Math.max(0,alvo)))){fi=nx;}
        if(fi>=s.n-1){fi=s.n-1;icone(false);}if(fi<=0&&dir<0){fi=0;icone(false);}}
        desenha(s,fi);marcaEt(s);}}
    function progresso(s){if(modo&&seqs[modo]&&seqs[modo].s===s){carga.style.width=(s.ok/s.n*100)+'%';pl.classList.toggle('pronto',s.ok>=s.n);}}
    Object.keys(seqs).forEach(function(m){seqs[m].s.cb.push(progresso);});
    function escolhe(m,g){modo=m;grupo=g||null;ultimo=-1;bts.forEach(function(b){b.classList.toggle('on',b.dataset.modo===m&&(b.dataset.grupo||null)===grupo);});
      pl.classList.remove('giro','ilha','mont','fotos','seq','pronto','video');pl.classList.add(m);
      if(m==='video'&&vid){if(!vid.src)vid.src=vid.dataset.src;vid.currentTime=0;var pr=vid.play();if(pr&&pr.catch)pr.catch(function(){});return;}
      paraVid();
      if(m==='fotos'){var tt=[].slice.call(pl.querySelectorAll('.m6-th'));tt.forEach(function(x){x.hidden=!!grupo&&x.dataset.grupo!==grupo;});var vis=tt.filter(function(x){return !x.hidden;});var th=vis.filter(function(x){return x.classList.contains('on');})[0]||vis[0];if(th){tt.forEach(function(x){x.classList.toggle('on',x===th);});img.src=th.dataset.src;}return;}
      var q=seqs[m];if(!q)return;pl.classList.add('seq');q.s.carrega();progresso(q.s);
      if(q.loop){fi=0;}else{fi=0;dir=1;icone(true);}
      desenha(q.s,fi);}
    bts.forEach(function(b){b.addEventListener('click',function(e){e.stopPropagation();escolhe(b.dataset.modo,b.dataset.grupo);});});
    [].forEach.call(pl.querySelectorAll('.m6-th'),function(b){b.addEventListener('click',function(e){e.stopPropagation();[].forEach.call(pl.querySelectorAll('.m6-th'),function(x){x.classList.toggle('on',x===b);});img.src=b.dataset.src;});});
    if(rg){rg.addEventListener('input',function(e){e.stopPropagation();icone(false);fi=+rg.value;});rg.addEventListener('click',para);rg.addEventListener('pointerdown',para);}
    if(play)play.addEventListener('click',function(e){e.stopPropagation();var s=seqs.mont.s;if(tocando){icone(false);return;}if(fi>=s.n-1)fi=0;dir=1;icone(true);});
    ets.forEach(function(b){b.addEventListener('click',function(e){e.stopPropagation();icone(false);fi=+b.dataset.t*(seqs.mont.s.n-1);});});
    /* arrastar para girar */
    pl.addEventListener('pointerdown',function(e){if(!(modo==='giro'||modo==='ilha')||e.target.closest('button,input'))return;e.stopPropagation();arr={x:e.clientX,f:fi};pl.classList.add('arrastando');try{pl.setPointerCapture(e.pointerId);}catch(_){}});
    pl.addEventListener('pointermove',function(e){if(!arr)return;var s=seqs[modo].s,k=pl.getBoundingClientRect().width/900;fi=((arr.f-(e.clientX-arr.x)/(7*k))%s.n+s.n)%s.n;});
    function solta(){if(!arr)return;arr=null;pl.classList.remove('arrastando');pausaAte=performance.now()+2500;}
    pl.addEventListener('pointerup',solta);pl.addEventListener('pointercancel',solta);
    ['click','touchstart','touchend'].forEach(function(ev){pl.addEventListener(ev,para,{passive:true});});
    if(pdf)return;
    quandoAtiva(sec,function(){ativo=true;tUlt=0;if(!bts.length)return;var b0=window.__abaEntrada==='fim'?bts[bts.length-1]:bts[0];escolhe(b0.dataset.modo,b0.dataset.grupo);
        Object.keys(seqs).forEach(function(m,i){setTimeout(function(){if(ativo)seqs[m].s.carrega();},1200+i*1500);});raf=requestAnimationFrame(loop);},
      function(){ativo=false;cancelAnimationFrame(raf);icone(false);paraVid();});
  });
  /* três montagens juntas, em loop */
  document.querySelectorAll('.mt6-c[data-base]').forEach(function(c){
    var sec=c.closest('.tela'),s=Seq(c.dataset.base,+c.dataset.n),cv=document.createElement('canvas');cv.width=900;cv.height=720;c.prepend(cv);
    var ctx=cv.getContext('2d'),et=c.querySelector('.mt6-et'),nomes=JSON.parse(c.dataset.et||'[]'),raf=0,fi=0,t0=0,ult=-1;
    function loop(t){raf=requestAnimationFrame(loop);if(!t0)t0=t;var dur=s.n/22+1.6,u=((t-t0)/1000)%dur,alvo=Math.min(s.n-1,Math.floor(u*22));
      var j=alvo;while(j>=0&&!s.pronto(j))j--;if(j>=0&&j!==ult){ult=j;ctx.drawImage(s.ims[j],0,0,900,720);
        var v=j/(s.n-1),nm='';nomes.forEach(function(p){if(v+1e-6>=p[1]*.9)nm=p[0];});if(et)et.textContent=nm;}}
    if(pdf)return;
    quandoAtiva(sec,function(){s.carrega();t0=0;raf=requestAnimationFrame(loop);},function(){cancelAnimationFrame(raf);});
  });
})();
