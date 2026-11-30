/* Telas do deck: abas em todas as telas, painel do executivo e cor de fundo do palco por tela. */
(function(){
  /* abas de todas as telas: o deck base só liga a primeira tela de cada tipo */
  document.querySelectorAll('.tela').forEach(function(t){var bts=t.querySelectorAll('[data-aba]');if(!bts.length)return;
    bts.forEach(function(b,k){b.addEventListener('click',function(){
      bts.forEach(function(x,j){x.classList.toggle('on',j===k);});
      t.querySelectorAll('[data-painel]').forEach(function(p,j){p.classList.toggle('on',j===k);});
      t.querySelectorAll('[data-p2]').forEach(function(p){p.classList.toggle('on',+p.dataset.p2===k);});});});});
  (function(){var ab=null;function fecha(){if(!ab)return;ab.hidden=true;document.documentElement.classList.remove('exec-on');var b=ab._bt;ab=null;if(b)b.focus();}
    document.querySelectorAll('.bt-exec').forEach(function(b){var o=document.getElementById('exec-'+b.dataset.exec);if(!o)return;
      b.addEventListener('click',function(e){e.stopPropagation();e.preventDefault();ab=o;o._bt=b;o.hidden=false;o.scrollTop=0;document.documentElement.classList.add('exec-on');o.querySelector('.exec-x').focus();});});
    document.querySelectorAll('.exec-ov').forEach(function(o){o.addEventListener('click',function(e){if(e.target===o||e.target.closest('.exec-x'))fecha();});
      ['wheel','touchstart','touchmove','pointerdown','click'].forEach(function(ev){o.addEventListener(ev,function(e){e.stopPropagation();},{passive:true});});});
    addEventListener('keydown',function(e){if(!ab)return;if(e.key==='Escape')fecha();if(!/^(Tab)$/.test(e.key))e.stopPropagation();},true);})();
  (function(){var s=document.getElementById('stage'),w=document.getElementById('wrap');if(!s||!w)return;
    function f(){var t=s.querySelector('.tela.ativa');if(!t)return;var v=t.dataset.tema||'escuro';if(v==='lime'&&(t.classList.contains('s-cap')||t.classList.contains('capa-kv')))v='lime-lant';if(w.dataset.fundo!==v)w.dataset.fundo=v;}
    new MutationObserver(f).observe(s,{subtree:true,attributes:true,attributeFilter:['class']});f();})();
})();
