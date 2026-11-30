/* Opção 2 em 3D: troca da comunicação, altura da travessa e gancho deslizante.
   Mesmo GLB do AR (gerado da geometria aprovada do Modo). Renderiza só com a tela ativa.
   Cada passo anima em laço: a peça sai e volta, com a câmera no enquadramento do passo. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const tela = document.getElementById('troca');
if (tela) iniciar();

async function iniciar() {
  const box = tela.querySelector('.palco3d');
  const txt = tela.querySelector('#trocaTxt');
  const bts = [...tela.querySelectorAll('[data-passo]')];
  ['wheel', 'touchstart', 'touchmove', 'touchend'].forEach(ev => box.addEventListener(ev, e => e.stopPropagation(), { passive: true }));

  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  box.appendChild(r.domElement);
  const cena = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  cena.environmentIntensity = 0.85;
  const sol = new THREE.DirectionalLight(0xffffff, 1.6);
  sol.position.set(1.4, 3.2, 2.2); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -0.6, right: 0.6, top: 0.6, bottom: -0.6, near: 0.5, far: 8 });
  sol.target.position.set(0, 0, 0); cena.add(sol, sol.target);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.22 }));
  chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; cena.add(chao);

  const cam = new THREE.PerspectiveCamera(28, 1, 0.02, 40);
  const ctl = new OrbitControls(cam, r.domElement);
  ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = 0.5; ctl.maxDistance = 5.5;
  ctl.maxPolarAngle = Math.PI * 0.53;

  const gltf = await new GLTFLoader().loadAsync('assets/modelo/opcao-2.glb');
  const disp = gltf.scene; cena.add(disp);
  disp.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const no = n => disp.getObjectByName(n);
  const base = new Map();
  disp.traverse(o => base.set(o, o.position.clone()));
  const mover = (n, dx, dy, dz) => { const o = no(n); if (!o) return; const b = base.get(o); o.position.set(b.x + dx, b.y + dy, b.z + dz); };
  const zerar = () => base.forEach((p, o) => o.position.copy(p));

  /* passos: enquadramento (alvo em m, azimute a partir da frente para a direita, elevação, distância) e movimento (u de 0 a 1) */
  const PASSOS = [
    { pose: [[0, 0.78, 0.02], 34, 9, 3.35], txt: 'Opção 2 com as mesmas medidas do display atual: 358 × 1.528 × 240 mm.', mov: () => {} },
    { pose: [[0, 1.47, 0.06], 26, 14, 1.65], txt: 'Testeira: o PS de 3 mm corre por baixo da aba de 11 mm e sai por cima. Atrás e em cima o display fica aberto.',
      mov: u => mover('ps-testeira', 0, 0.165 * u, 0) },
    { pose: [[0.18, 0.84, -0.22], 100, 10, 3.4], txt: 'Laterais: o próprio PS fecha a lateral, preso pelas abas, e sai por trás. Sem comunicação, a lateral fica vazada.',
      mov: u => { mover('ps-lat-D', 0, 0, -0.255 * u); mover('ps-lat-E', 0, 0, -0.255 * u); } },
    { pose: [[0, 1.0, 0.0], 0, 4, 2.0], txt: 'Altura regulável: a travessa engata na cremalheira de 25 em 25 mm (garras de chapa nos rasgos 4 × 12).',
      mov: u => { const s = Math.sin(u * Math.PI * 2), dy = 0.05 * s, dz = 0.006 * Math.abs(Math.sin(u * Math.PI * 4));
        ['travessa-2', 'gancho-2-1', 'gancho-2-2', 'gancho-2-3'].forEach(n => mover(n, 0, dy, dz)); } },
    { pose: [[0, 0.70, 0.05], 0, 32, 1.5], txt: 'Largura regulável: cada gancho de 20 cm corre na travessa com a sela e leva o próprio porta-etiqueta.',
      mov: u => { mover('gancho-3-1', -0.03 * u, 0, 0); mover('gancho-3-3', 0.03 * u, 0, 0); mover('gancho-3-2', 0.012 * Math.sin(u * Math.PI), 0, 0); } },
  ];

  function poseCam(p) {
    const [a, az, el, d] = p; const A = THREE.MathUtils.degToRad(az), E = THREE.MathUtils.degToRad(el);
    return { alvo: new THREE.Vector3(...a), pos: new THREE.Vector3(a[0] + d * Math.cos(E) * Math.sin(A), a[1] + d * Math.sin(E), a[2] + d * Math.cos(E) * Math.cos(A)) };
  }
  let voo = null, passo = 0, t0 = performance.now();
  const ease = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  function ir(i, imediato) {
    passo = i; t0 = performance.now(); zerar();
    bts.forEach((b, j) => b.classList.toggle('on', j === i));
    if (txt) txt.textContent = PASSOS[i].txt;
    const alvo = poseCam(PASSOS[i].pose);
    if (imediato) { cam.position.copy(alvo.pos); ctl.target.copy(alvo.alvo); voo = null; return; }
    /* voo em arco (esférico em volta do alvo) */
    const de = { alvo: ctl.target.clone(), off: new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)) };
    const para = { alvo: alvo.alvo, off: new THREE.Spherical().setFromVector3(alvo.pos.clone().sub(alvo.alvo)) };
    let dth = para.off.theta - de.off.theta; if (dth > Math.PI) dth -= 2 * Math.PI; if (dth < -Math.PI) dth += 2 * Math.PI;
    voo = { de, para, dth, t: performance.now(), dur: 1800 };
  }
  bts.forEach((b, j) => b.addEventListener('click', e => { e.stopPropagation(); ir(j); }));
  ctl.addEventListener('start', () => { voo = null; });

  function tam() {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  new ResizeObserver(tam).observe(box);

  /* laço do movimento: sai (1,3 s), espera, volta (1,3 s), espera */
  function u(ms) {
    if (passo === 3) return (ms % 5200) / 5200;
    const T = 5000, x = ms % T;
    if (x < 1300) return ease(x / 1300);
    if (x < 2400) return 1;
    if (x < 3700) return 1 - ease((x - 2400) / 1300);
    return 0;
  }
  let raf = 0;
  function quadro(now) {
    raf = requestAnimationFrame(quadro);
    if (voo) {
      const k = Math.min(1, (now - voo.t) / voo.dur), e = ease(k);
      ctl.target.lerpVectors(voo.de.alvo, voo.para.alvo, e);
      const s = new THREE.Spherical(voo.de.off.radius + (voo.para.off.radius - voo.de.off.radius) * e,
        voo.de.off.phi + (voo.para.off.phi - voo.de.off.phi) * e, voo.de.off.theta + voo.dth * e);
      cam.position.copy(ctl.target).add(new THREE.Vector3().setFromSpherical(s));
      if (k >= 1) voo = null;
    }
    const k = Math.max(0, now - t0 - (passo ? 900 : 0));
    PASSOS[passo].mov(u(k));
    ctl.update();
    r.render(cena, cam);
  }
  const liga = () => { if (!raf) { tam(); raf = requestAnimationFrame(quadro); } };
  const desliga = () => { cancelAnimationFrame(raf); raf = 0; };
  ir(0, true); tam(); r.render(cena, cam);
  const vigia = () => tela.classList.contains('ativa') ? liga() : desliga();
  new MutationObserver(vigia).observe(tela, { attributes: true, attributeFilter: ['class'] });
  vigia();
  /* avanço pelas animações: nesta tela o Avançar/Voltar (teclado, setas da tela, clique nas laterais e deslizar)
     percorre os passos da animação; só depois do último passo troca de tela. Voltando da tela seguinte, entra no último passo. */
  const N = PASSOS.length;
  const ativa = () => tela.classList.contains('ativa');
  const aberto = () => document.querySelector('#sumario.aberto, #caixa.aberta');
  function avancar(d) {
    if (!ativa() || aberto()) return false;
    const j = passo + d; if (j < 0 || j >= N) return false;
    ir(j); return true;
  }
  const AV = ['ArrowRight', 'PageDown', ' ', 'Enter'], VO = ['ArrowLeft', 'PageUp', 'Backspace'];
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,textarea')) return;
    const d = AV.includes(e.key) ? 1 : VO.includes(e.key) ? -1 : 0;
    if (d && avancar(d)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest('#prox,#ant');
    if (b) { if (avancar(b.id === 'prox' ? 1 : -1)) { e.preventDefault(); e.stopImmediatePropagation(); } return; }
    if (!ativa() || !e.target.closest('#wrap')) return;
    if (e.target.closest('.rola,a,button,input,.amplia,[data-cursor],#sumario,model-viewer,.passos')) return;
    if (avancar(e.clientX > innerWidth / 2 ? 1 : -1)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  let tx = null, ty = null;
  addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true, capture: true });
  addEventListener('touchend', e => {
    if (tx === null) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) && !e.target.closest('.palco3d') && avancar(dx < 0 ? 1 : -1)) e.stopImmediatePropagation();
  }, { capture: true });
  const telas = [...document.querySelectorAll('.tela')], minha = telas.indexOf(tela);
  let anterior = telas.findIndex(t => t.classList.contains('ativa'));
  new MutationObserver(() => {
    const i = telas.findIndex(t => t.classList.contains('ativa')); if (i < 0 || i === anterior) return;
    if (i === minha) ir(anterior === minha + 1 ? N - 1 : 0, true);
    anterior = i;
  }).observe(document.getElementById('stage'), { subtree: true, attributes: true, attributeFilter: ['class'] });
  window.__savedent3d = { ir, render: () => { tam(); r.render(cena, cam); }, canvas: r.domElement };
}
