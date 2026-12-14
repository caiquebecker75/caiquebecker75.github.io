/* PAN003 · Panasonic nanocare: abas, vídeos e as partículas nanoe das aberturas. */
(function(){
  /* partículas subindo nas aberturas de capítulo, como as que saem da saída nanoe do secador */
  document.querySelectorAll('.s-cap[data-tema=lime]').forEach(function(t){var r=function(a,b){return a+Math.random()*(b-a);};
    for(var i=0;i<16;i++){var b=document.createElement('span');b.className='bolha'+(Math.random()<.35?' cheia':'');
      b.style.left=r(1010,1560)+'px';b.style.top=r(380,820)+'px';b.style.setProperty('--s',Math.round(r(8,34))+'px');
      b.style.setProperty('--d',r(4.5,8.5).toFixed(2)+'s');b.style.setProperty('--t',(-r(0,8)).toFixed(2)+'s');b.style.setProperty('--x',Math.round(r(-20,90))+'px');t.appendChild(b);}});
  /* abas de todas as telas: o deck base só liga a primeira tela de cada tipo */
  document.querySelectorAll('.tela').forEach(function(t){var bts=t.querySelectorAll('[data-aba]');if(!bts.length)return;
    bts.forEach(function(b,k){b.addEventListener('click',function(){
      bts.forEach(function(x,j){x.classList.toggle('on',j===k);});
      t.querySelectorAll('[data-painel]').forEach(function(p,j){p.classList.toggle('on',j===k);});
      t.querySelectorAll('[data-p2]').forEach(function(p){p.classList.toggle('on',+p.dataset.p2===k);});});});});
  /* laterais da janela na cor da tela ativa */
  (function(){var s=document.getElementById('stage'),w=document.getElementById('wrap');if(!s||!w)return;
    function f(){var t=s.querySelector('.tela.ativa');if(!t)return;var v=t.dataset.tema||'escuro';if(w.dataset.fundo!==v)w.dataset.fundo=v;}
    new MutationObserver(f).observe(s,{subtree:true,attributes:true,attributeFilter:['class']});f();})();
  /* vídeos só tocam na tela ativa e no painel visível */
  var st=document.getElementById('stage');if(!st)return;
  function videos(){document.querySelectorAll('video').forEach(function(v){var t=v.closest('.tela'),p=v.closest('[data-p2],[data-painel]');
    var vis=t&&t.classList.contains('ativa')&&(!p||p.classList.contains('on'));
    if(vis){var pr=v.play();if(pr&&pr.catch)pr.catch(function(){});}else{v.pause();}});}
  new MutationObserver(videos).observe(st,{subtree:true,attributes:true,attributeFilter:['class']});videos();
  /* os botões de aba avançam sozinhos em todas as telas, com tempo para ler e a barrinha de tempo no botão,
     como o deck base já faz na primeira tela de cada tipo (as demais ficavam paradas).
     O primeiro clique da pessoa na tela para o avanço até ela sair e voltar. No modo PDF não roda. */
  (function(){
    if(document.documentElement.classList.contains('pdf'))return;
    var timer=null,telaAuto=null;
    function leitura(txt){return Math.max(4500,Math.min(12000,3000+String(txt||'').replace(/\s+/g,' ').trim().length*45))+2500;}
    function para(){clearTimeout(timer);timer=null;document.querySelectorAll('.relogio-auto.pn-auto').forEach(function(r){r.remove();});}
    function liga(t){
      para();if(!t)return;
      var bts=[].slice.call(t.querySelectorAll('[data-aba]')),pns=t.querySelectorAll('[data-painel]');
      if(bts.length<2||document.querySelector('.'+t.classList[1])===t)return;      /* a primeira tela de cada tipo já é do deck base */
      var i=Math.max(0,bts.findIndex(function(b){return b.classList.contains('on');}));
      function espera(){
        var d=leitura(pns[i]?pns[i].textContent:''),b=bts[i];
        if(getComputedStyle(b).position==='static')b.style.position='relative';
        var r=document.createElement('i');r.className='relogio-auto pn-auto';b.appendChild(r);r.style.transitionDuration=d+'ms';void r.offsetWidth;r.classList.add('corre');
        timer=setTimeout(function(){para();i=(i+1)%bts.length;bts[i].click();espera();},d);
      }
      espera();
    }
    function troca(){var t=st.querySelector('.tela.ativa');if(t!==telaAuto){telaAuto=t;liga(t);}}
    new MutationObserver(troca).observe(st,{subtree:true,attributes:true,attributeFilter:['class']});troca();
    st.addEventListener('pointerdown',function(e){if(e.isTrusted&&e.target.closest('.tela.ativa'))para();},true);
  })();
})();
