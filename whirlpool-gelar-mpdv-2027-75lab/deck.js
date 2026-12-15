// Projeto MPDV Gelar 2027 · Whirlpool · deck em slides com 3D em tempo real (three.js r170) · 75 LAB
// Medidas em metros. Brastemp Frost Free Duplex inox 176 × 62,1 cm; Consul Frost Free Duplex 183,4 × 62,1 cm.
// Os textos dos slides ficam no index.html. Aqui ficam a geladeira, as peças, as câmeras, a navegação e o verificador.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const REDUZ = matchMedia('(prefers-reduced-motion: reduce)').matches;
// As duas marcas ficam na mesma página: cada slide traz data-marca="b" (Brastemp) ou "c" (Consul); capa e fim não têm marca.
// MARCA é a marca do slide atual (na capa e no fim, fica a do último slide com marca).
let MARCA = 'b';
const MJ = { b: 'brastemp', c: 'consul' };
const NOME_MARCA = { b: 'Brastemp', c: 'Consul' };
const marcaDe = (sec) => sec?.dataset.marca || null;
const marcaItem = (id) => (ITENS[id]?.marca === 'consul' ? 'c' : 'b');
const OPEN = THREE.MathUtils.degToRad(112);
const fmt = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const dois = (n) => String(n).padStart(2, '0');

// ---------- planograma base (peças por área) ----------
// Áreas: pr0/pr1/pr2 prateleiras de baixo, meio e cima · gav gaveta · pp0–pp3 compartimentos da porta (de baixo para cima)
// fzf/fzs freezer embaixo e em cima · fp0/fp1 porta do freezer. Cada slide pode trocar áreas com data-plano.
const PLANO = {
  b: { pr0: ['B07'], pr1: ['B06', 'B08'], pr2: ['B11', 'B09'], gav: ['B19'], pp0: ['B12', 'B13', 'B14'], pp1: ['B16', 'B18'], pp2: ['B17'], pp3: [],
       fzf: ['B20', 'B02'], fzs: ['B01'], fp0: ['B03', 'B05'], fp1: [] },
  c: { pr0: ['C19'], pr1: ['C06', 'C20'], pr2: ['C08', 'C07'], gav: ['C18'], pp0: ['C10', 'C11', 'C13', 'C12'], pp1: ['C15', 'C16'], pp2: ['C14'], pp3: [],
       fzf: ['C21', 'C02'], fzs: ['C01'], fp0: ['C03', 'C04'], fp1: [] },
};
const AREA = {
  pr2: 'Prateleira de cima', pr1: 'Prateleira do meio', pr0: 'Prateleira de baixo', gav: 'Gaveta de hortifrúti',
  pp0: 'Porta · garrafas', pp1: 'Porta · temperos', pp2: 'Porta · potes pequenos', pp3: 'Porta · alto',
  fzs: 'Freezer · em cima', fzf: 'Freezer · embaixo', fp0: 'Porta do freezer', fp1: 'Porta do freezer · alto',
};
const ORDEM_AREAS = ['fzs', 'fzf', 'fp1', 'fp0', 'pr2', 'pr1', 'pr0', 'gav', 'pp3', 'pp2', 'pp1', 'pp0'];
const parsePlano = (s) => Object.fromEntries((s || '').split(';').filter(Boolean).map((p) => { const [a, ids] = p.split('='); return [a.trim(), ids ? ids.split(',').map((x) => x.trim()).filter(Boolean) : []]; }));

// ---------- renderer / cena ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.domElement.id = 'gl';
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const BG = new THREE.Color('#c6c9cc');
scene.background = BG;
scene.fog = new THREE.Fog(BG, 7, 18);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.02, 60);
camera.position.set(-2, 1.4, 4.2);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 0.25;
controls.maxDistance = 9;
controls.maxPolarAngle = Math.PI * 0.53;
controls.target.set(0, 0.9, 0);

scene.add(new THREE.HemisphereLight('#ffffff', '#8b8f93', 0.7));
const sol = new THREE.DirectionalLight('#ffffff', 1.9);
sol.position.set(-1.4, 6, 4.6);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 0.5, far: 14 });
sol.shadow.radius = 6; sol.shadow.blurSamples = 16;
sol.shadow.bias = -0.0004;
sol.shadow.normalBias = 0.02;
scene.add(sol, sol.target);
const fill = new THREE.DirectionalLight('#eef3ff', 0.6);
fill.position.set(3, 2.2, 4);
scene.add(fill);

// chão e parede de estúdio, cinza e vazio
const chao = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ color: '#b9bcbf', roughness: 0.92 }));
chao.rotation.x = -Math.PI / 2; chao.position.z = 5; chao.receiveShadow = true; scene.add(chao);
const parede = new THREE.Mesh(new THREE.PlaneGeometry(60, 8), new THREE.MeshStandardMaterial({ color: '#c3c6c9', roughness: 0.95 }));
parede.position.set(0, 4, -2.4); parede.receiveShadow = true; scene.add(parede);

// ---------- texturas geradas ----------
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const escovado = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) {
    const v = 95 + Math.random() * 90; g.strokeStyle = `rgba(${v},${v},${v},0.35)`;
    g.lineWidth = Math.random() < 0.8 ? 1 : 2; const x = Math.random() * w;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (Math.random() - 0.5) * 3, h); g.stroke();
  }
}, false);
escovado.wrapS = escovado.wrapT = THREE.RepeatWrapping; escovado.repeat.set(2, 1);
const sombraTex = canvasTex(128, 128, (g, w, h) => {
  const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  r.addColorStop(0, 'rgba(0,0,0,0.85)'); r.addColorStop(0.55, 'rgba(0,0,0,0.35)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, h);
});
const painelTex = canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e8f6ff'; g.textAlign = 'center'; g.font = '300 64px Lexend, system-ui, sans-serif';
  g.fillText('4°', w / 2, 150); g.fillText('-18°', w / 2, 300);
  g.font = '400 22px Lexend, system-ui, sans-serif'; g.fillStyle = '#9fd3ff';
  g.fillText('REFRIGERADOR', w / 2, 185); g.fillText('FREEZER', w / 2, 335);
  g.strokeStyle = '#9fd3ff'; g.lineWidth = 3;
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(w / 2 - 60 + i * 60, 420, 16, 0, Math.PI * 2); g.stroke(); }
});

// ---------- materiais ----------
const M = {
  inox: new THREE.MeshPhysicalMaterial({ color: '#e4e7e9', metalness: 0.92, roughness: 0.3, roughnessMap: escovado, envMapIntensity: 2.2 }),
  inoxLat: new THREE.MeshStandardMaterial({ color: '#c2c6ca', metalness: 0.6, roughness: 0.4, envMapIntensity: 1.6 }),
  branco: new THREE.MeshPhysicalMaterial({ color: '#f1f2f0', roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.12 }),
  brancoLat: new THREE.MeshStandardMaterial({ color: '#e9eae8', roughness: 0.45 }),
  liner: new THREE.MeshStandardMaterial({ color: '#f5f6f7', roughness: 0.42 }),
  linerEsc: new THREE.MeshStandardMaterial({ color: '#e3e6e8', roughness: 0.5 }),
  gaxeta: new THREE.MeshStandardMaterial({ color: '#4a4e52', roughness: 0.85 }),
  rodape: new THREE.MeshStandardMaterial({ color: '#2b2d30', roughness: 0.7 }),
  vidro: new THREE.MeshPhysicalMaterial({ color: '#dcefed', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.3, depthWrite: false }),
  perfil: new THREE.MeshStandardMaterial({ color: '#dfe2e4', roughness: 0.35 }),
  plast: new THREE.MeshPhysicalMaterial({ color: '#e6f0f1', roughness: 0.2, transparent: true, opacity: 0.34, depthWrite: false }),
  plastBase: new THREE.MeshStandardMaterial({ color: '#eef1f2', roughness: 0.4 }),
  plastBorda: new THREE.MeshPhysicalMaterial({ color: '#f4f8f8', roughness: 0.15, transparent: true, opacity: 0.45, depthWrite: false }),
  vidroPreto: new THREE.MeshPhysicalMaterial({ color: '#0c0d0f', roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03 }),
  painel: new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffffff', emissiveMap: painelTex, emissiveIntensity: 1.3, roughness: 0.1 }),
  puxCinza: new THREE.MeshStandardMaterial({ color: '#8d9196', roughness: 0.45 }),
  led: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#f3f7ff', emissiveIntensity: 0 }),
  petg: new THREE.MeshPhysicalMaterial({ color: '#e7f3f2', roughness: 0.12, metalness: 0, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }),
  petgAresta: new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 }),
  fita: new THREE.MeshStandardMaterial({ color: '#f6f2d6', roughness: 0.6, transparent: true, opacity: 0.85 }),
  pedestal: new THREE.MeshStandardMaterial({ color: '#eceeef', roughness: 0.55 }),
};

// só o alfa da textura, com cor própria (logo em baixo-relevo, verso branco seletivo)
function alfaMat(tex, cor, lit = true, extra = {}) {
  const m = lit ? new THREE.MeshStandardMaterial({ color: cor, map: tex, roughness: 0.5, transparent: true, alphaTest: 0.05, ...extra })
    : new THREE.MeshBasicMaterial({ color: cor, map: tex, transparent: true, alphaTest: 0.05, ...extra });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>',
      '#ifdef USE_MAP\n diffuseColor.a *= texture2D( map, vMapUv ).a;\n#endif');
  };
  return m;
}

function caixa(w, h, d, mat, x, y, z, pai, sombra = false) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = sombra; pai.add(m); return m;
}

// ---------- geladeira ----------
const SPEC = {
  b: { nome: 'Brastemp', H: 1.76, W: 0.621, D: 0.66, frY: [0.10, 1.12], fzY: [1.235, 1.70], prat: [0.34, 0.58, 0.82], fzPrat: 1.505,
       split: 1.18, bins: [0.12, 0.50, 0.74, 0.96], fzBins: [1.27, 1.53], x: 0 },
  c: { nome: 'Consul', H: 1.834, W: 0.621, D: 0.64, frY: [0.10, 1.15], fzY: [1.27, 1.77], prat: [0.34, 0.60, 0.86], fzPrat: 1.54,
       split: 1.21, bins: [0.12, 0.52, 0.76, 1.00], fzBins: [1.30, 1.565], x: 0 },
};
const T = 0.045, ZPRAT = -0.15;
const fridges = {};
const relatorio = [];

function buildFridge(k) {
  const s = SPEC[k], g = new THREE.Group(); g.position.x = s.x; scene.add(g);
  const { H, W, D } = s, iw = W - 2 * T;
  const ext = k === 'b' ? M.inoxLat : M.brancoLat, L = M.liner;
  const lat = (sx) => {
    const mats = sx < 0 ? [L, ext, ext, ext, ext, ext] : [ext, L, ext, ext, ext, ext];
    const m = new THREE.Mesh(new THREE.BoxGeometry(T, H - 0.004, D), mats);
    m.position.set(sx * (W / 2 - T / 2), H / 2, -D / 2); m.castShadow = true; m.receiveShadow = true; g.add(m);
  };
  lat(-1); lat(1);
  const topo = new THREE.Mesh(new THREE.BoxGeometry(iw, H - s.fzY[1], D), [ext, ext, ext, L, ext, ext]);
  topo.position.set(0, (H + s.fzY[1]) / 2, -D / 2); topo.castShadow = true; g.add(topo);
  const base = new THREE.Mesh(new THREE.BoxGeometry(iw, s.frY[0], D), [ext, ext, L, ext, M.rodape, ext]);
  base.position.set(0, s.frY[0] / 2, -D / 2); base.castShadow = true; g.add(base);
  const fundo = new THREE.Mesh(new THREE.BoxGeometry(iw, H, 0.05), [ext, ext, ext, ext, L, ext]);
  fundo.position.set(0, H / 2, -D + 0.025); fundo.castShadow = true; g.add(fundo);
  const mull = new THREE.Mesh(new THREE.BoxGeometry(iw, s.fzY[0] - s.frY[1], D - 0.05), [L, L, L, L, ext, L]);
  mull.position.set(0, (s.fzY[0] + s.frY[1]) / 2, -(D - 0.05) / 2); g.add(mull);
  caixa(0.13, 0.5, 0.012, M.linerEsc, 0, s.frY[1] - 0.3, -D + 0.056, g);
  caixa(0.13, 0.22, 0.012, M.linerEsc, 0, s.fzY[1] - 0.14, -D + 0.056, g);
  const led = caixa(0.22, 0.006, 0.04, M.led.clone(), 0, s.frY[1] - 0.003, -0.3, g);
  const ledFz = caixa(0.16, 0.006, 0.03, M.led.clone(), 0, s.fzY[1] - 0.003, -0.25, g);
  const pd = ZPRAT + D - 0.05;
  const prat = (y, mat = M.vidro) => {
    caixa(iw - 0.004, 0.006, pd, mat, 0, y - 0.003, ZPRAT - pd / 2, g);
    caixa(iw - 0.004, 0.02, 0.012, M.perfil, 0, y - 0.006, ZPRAT + 0.006, g);
    caixa(0.012, 0.01, pd, M.perfil, -iw / 2 + 0.008, y - 0.011, ZPRAT - pd / 2, g);
    caixa(0.012, 0.01, pd, M.perfil, iw / 2 - 0.008, y - 0.011, ZPRAT - pd / 2, g);
  };
  s.prat.forEach((y) => prat(y));
  prat(s.fzPrat, M.plast);
  const gy0 = s.frY[0] + 0.004, gy1 = s.prat[0] - 0.014, gh = gy1 - gy0, gz = ZPRAT - 0.012, gd = pd - 0.03;
  caixa(iw - 0.014, gh, 0.006, M.plast, 0, gy0 + gh / 2, gz, g);
  caixa(iw - 0.014, 0.024, 0.012, M.perfil, 0, gy1 - 0.012, gz + 0.003, g);
  caixa(0.006, gh, gd, M.plast, -iw / 2 + 0.01, gy0 + gh / 2, gz - gd / 2, g);
  caixa(0.006, gh, gd, M.plast, iw / 2 - 0.01, gy0 + gh / 2, gz - gd / 2, g);
  caixa(iw - 0.014, 0.004, gd, M.plastBase, 0, gy0, gz - gd / 2, g);
  [[W / 2 - 0.05, H + 0.008]].forEach(([x, y]) => caixa(0.07, 0.016, 0.09, k === 'b' ? M.inoxLat : M.brancoLat, x, y, -0.03, g, true));

  const portas = {};
  const porta = (nome, y0, y1, liY0, liY1, bins) => {
    const h = y1 - y0, pg = new THREE.Group(); pg.position.set(W / 2, y0, 0.002); g.add(pg);
    const corpo = new THREE.Mesh(new RoundedBoxGeometry(W, h, 0.058, 3, 0.006), k === 'b' ? M.inox : M.branco);
    corpo.position.set(-W / 2, h / 2, 0.029); corpo.castShadow = true; corpo.receiveShadow = true; pg.add(corpo);
    const gw = 0.02, gi = 0.01;
    caixa(W - 2 * gi, gw, 0.0035, M.gaxeta, -W / 2, gi + gw / 2, -0.00175, pg);
    caixa(W - 2 * gi, gw, 0.0035, M.gaxeta, -W / 2, h - gi - gw / 2, -0.00175, pg);
    caixa(gw, h - 2 * gi, 0.0035, M.gaxeta, -gi - gw / 2, h / 2, -0.00175, pg);
    caixa(gw, h - 2 * gi, 0.0035, M.gaxeta, -W + gi + gw / 2, h / 2, -0.00175, pg);
    const lw = iw - 0.014, ly0 = liY0 - y0, ly1 = liY1 - y0;
    caixa(lw, ly1 - ly0, 0.03, M.liner, -W / 2, (ly0 + ly1) / 2, -0.015, pg).userData.interno = true;
    const bw = lw - 0.02;
    bins.forEach((by) => {
      const ly = by - y0;
      [caixa(bw, 0.006, 0.11, M.plastBase, -W / 2, ly, -0.03 - 0.055, pg),
       caixa(bw, 0.038, 0.005, M.plast, -W / 2, ly + 0.019, -0.1425, pg),
       caixa(bw, 0.004, 0.007, M.plastBorda, -W / 2, ly + 0.038, -0.1425, pg),
       caixa(0.005, 0.07, 0.11, M.plast, -W / 2 - bw / 2, ly + 0.035, -0.085, pg),
       caixa(0.005, 0.07, 0.11, M.plast, -W / 2 + bw / 2, ly + 0.035, -0.085, pg)].forEach((m) => (m.userData.interno = true));
    });
    portas[nome] = { g: pg, a: 0, alvo: 0, y0 };
    return pg;
  };
  const pfr = porta('fr', 0.03, s.split - 0.004, s.frY[0] + 0.01, s.frY[1] - 0.01, s.bins);
  const pfz = porta('fz', s.split + 0.004, H, s.fzY[0] + 0.01, s.fzY[1] - 0.01, s.fzBins);
  if (k === 'b') {
    const fw = 0.058, hz = H - s.split - 0.004;
    caixa(fw, hz - 0.012, 0.004, M.vidroPreto, -W + fw / 2 + 0.006, hz / 2, 0.0595, pfz);
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.08), M.painel);
    disp.position.set(-W + fw / 2 + 0.006, hz * 0.62, 0.0618); pfz.add(disp);
    const hf = s.split - 0.034;
    caixa(fw, 0.30, 0.004, M.vidroPreto, -W + fw / 2 + 0.006, hf - 0.156, 0.0595, pfr);
    caixa(0.022, 0.24, 0.03, M.inoxLat, -W + 0.075, 0.13, 0.073, pfz, true);
    caixa(0.022, 0.34, 0.03, M.inoxLat, -W + 0.075, hf - 0.19, 0.073, pfr, true);
  } else {
    const pz = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.24, 0.035, 2, 0.01), M.puxCinza);
    pz.position.set(-W + 0.04, 0.14, 0.072); pz.castShadow = true; pfz.add(pz);
    const pr = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.34, 0.035, 2, 0.01), M.puxCinza);
    pr.position.set(-W + 0.04, s.split - 0.034 - 0.2, 0.072); pr.castShadow = true; pfr.add(pr);
  }
  const logoTex = k === 'b' ? TEX.marcaB : TEX.marcaC;
  const lw = k === 'b' ? 0.06 : 0.11, lh = lw * logoTex.image.height / logoTex.image.width;
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), alfaMat(logoTex, k === 'b' ? '#3b3e42' : '#8f959a', true, { metalness: 0.3, roughness: 0.4 }));
  logo.position.set(-W / 2, s.split - 0.034 - 0.07, 0.0587); pfr.add(logo);

  const luzFr = new THREE.PointLight('#f2f6ff', 0, 1.6, 2); luzFr.position.set(0, s.frY[1] - 0.06, -0.2); g.add(luzFr);
  const luzFz = new THREE.PointLight('#f2f6ff', 0, 1.0, 2); luzFz.position.set(0, s.fzY[1] - 0.05, -0.2); g.add(luzFz);

  // fileiras de peças (âncora, largura útil, altura livre, profundidade máx. do apoio)
  const fil = {};
  const fileira = (nome, pai, x, y, z, larg, hmax, dmax, vira) => {
    const a = new THREE.Group(); a.position.set(x, y, z); if (vira) a.rotation.y = Math.PI; pai.add(a);
    fil[nome] = new Fileira(nome, k, a, larg, hmax, dmax);
  };
  const ZF = -0.205;
  fileira('pr0', g, 0, s.prat[0] + 0.0005, ZF, iw - 0.03, s.prat[1] - s.prat[0] - 0.012, 0.12);
  fileira('pr1', g, 0, s.prat[1] + 0.0005, ZF, iw - 0.03, s.prat[2] - s.prat[1] - 0.012, 0.12);
  fileira('pr2', g, 0, s.prat[2] + 0.0005, ZF, iw - 0.03, s.frY[1] - s.prat[2] - 0.012, 0.12);
  fileira('gav', g, 0, s.frY[0] + 0.007, -0.215, iw - 0.05, s.prat[0] - s.frY[0] - 0.03, 0.1);
  fileira('fzf', g, 0, s.fzY[0] + 0.0005, ZF, iw - 0.03, s.fzPrat - s.fzY[0] - 0.012, 0.12);
  fileira('fzs', g, 0, s.fzPrat + 0.0005, ZF, iw - 0.03, s.fzY[1] - s.fzPrat - 0.012, 0.12);
  const fy0 = 0.03, zY0 = s.split + 0.004, bw = iw - 0.014 - 0.02 - 0.02;
  s.bins.forEach((by, i) => fileira('pp' + i, pfr, -W / 2, by - fy0 + 0.003, -0.122, bw, (s.bins[i + 1] ?? s.split) - by - 0.012, 0.085, true));
  s.fzBins.forEach((by, i) => fileira('fp' + i, pfz, -W / 2, by - zY0 + 0.003, -0.122, bw, (s.fzBins[i + 1] ?? s.fzY[1]) - by - 0.012, 0.085, true));

  fridges[k] = { s, g, portas, luzFr, luzFz, led, ledFz, fil, pfr, pfz };
}

// ---------- peça de PETG (arte na frente, branco seletivo no verso, apoio dobrado) ----------
let APOIO = 'tri';
const ITENS = {}, TEX = {};

function apoio(w, h, tipo, dmax) {
  // peça larga (acima de 25 cm) leva dois apoios a 1/4 e 3/4 da largura, para não envergar nas pontas
  const g = new THREE.Group(), tk = 0.0012, ws = Math.min(0.55 * w, 0.06);
  const xs = w > 0.25 ? [-w * 0.27, w * 0.27] : [0];
  const add = (geo, x, y, z, rx = 0) => {
    const m = new THREE.Mesh(geo, M.petg); m.position.set(x, y, z); m.rotation.x = rx; g.add(m);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), M.petgAresta); e.position.copy(m.position); e.rotation.x = rx; g.add(e);
  };
  const fita = (x, y, hh) => { const f = new THREE.Mesh(new THREE.BoxGeometry(ws * 0.8, hh, 0.0008), M.fita); f.position.set(x, y, -0.0006); g.add(f); };
  for (const x of xs) {
    if (tipo === 'tri') {
      const d = Math.min(0.32 * h, dmax), hs = Math.min(0.55 * h, 0.16), L = Math.hypot(d, hs);
      add(new THREE.BoxGeometry(ws, tk, d), x, tk / 2, -d / 2);
      add(new THREE.BoxGeometry(ws, L, tk), x, hs / 2, -d / 2, Math.atan2(d, hs));
      add(new THREE.BoxGeometry(ws, 0.025, tk), x, hs, -0.0016);
      fita(x, hs, 0.018);
    } else {
      const d = Math.min(0.3 * h, dmax, 0.09), hq = d;
      add(new THREE.BoxGeometry(ws, tk, d), x, tk / 2, -d / 2);
      add(new THREE.BoxGeometry(ws, hq, tk), x, hq / 2, -d);
      add(new THREE.BoxGeometry(ws, tk, d), x, hq, -d / 2);
      add(new THREE.BoxGeometry(ws, 0.022, tk), x, hq - 0.011, -0.0016);
      fita(x, hq - 0.011, 0.016);
    }
  }
  return g;
}

// ---------- cubo giratório (aresta de 16 cm, quatro faces de alimento, logo no topo) ----------
// As faces vêm de cubo/ (geradas por _SCRIPTS/cubo_faces.py). Com o corpo girando +90°, a face de -x vem para a frente,
// então f0 fica em +z, f1 em -x, f2 em -z e f3 em +x.
const CUBO = { L: 0.16 };
const CUBO_DIR = { b: 'cubo', c: 'cubo-consul' };
const CUBO_MAT = {};
function cubo(m) {
  const L = CUBO.L, g = new THREE.Group(); g.userData = { id: 'CUBO', w: L, h: L };
  if (!CUBO_MAT[m]) {
    // cor conferida por pixel: com 0,82 e rugosidade alta, a frente lê #E2620C para o laranja #DF6211 (luz cheia lava para coral)
    const mat = (t) => new THREE.MeshStandardMaterial({ map: t, color: new THREE.Color(0.82, 0.82, 0.82), roughness: 0.7, envMapIntensity: 0.4, metalness: 0 });
    const F = TEX.cubo[m]; // f0, f1, f2, f3, topo, base · ordem do BoxGeometry: +x, -x, +y, -y, +z, -z
    CUBO_MAT[m] = [mat(F[3]), mat(F[1]), mat(F[4]), mat(F[5]), mat(F[0]), mat(F[2])];
  }
  const corpo = new THREE.Group(); corpo.position.z = -L / 2; g.add(corpo);
  const geo = new RoundedBoxGeometry(L, L, L, 3, 0.0025); geo.translate(0, L / 2, 0);
  const c = new THREE.Mesh(geo, CUBO_MAT[m]); c.castShadow = true; c.receiveShadow = true; corpo.add(c);
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.45, L * 1.45), new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false, opacity: 0.45, color: '#000' }));
  sm.rotation.x = -Math.PI / 2; sm.position.set(0, 0.0012, -L / 2); sm.renderOrder = 1; sm.userData.sombra = true; g.add(sm);
  g.userData.corpo = corpo;
  return g;
}

function peca(id, dmax, m) {
  if (id === 'CUBO') return cubo(CUBO_DIR[m] ? m : MARCA); // no palco, o cubo é da marca do slide
  const it = ITENS[id], tex = TEX[id], w = it.w / 100, h = it.h / 100;
  const g = new THREE.Group(); g.userData = { id, w, h };
  const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
  const frente = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, toneMapped: false, color: '#fbfbfb' }));
  frente.position.z = 0.0007; frente.renderOrder = 2; g.add(frente);
  const verso = new THREE.Mesh(geo, alfaMat(tex, '#f1f1ee', true, { alphaTest: 0.04 }));
  verso.rotation.y = Math.PI; verso.position.z = -0.0007; g.add(verso);
  g.add(apoio(w, h, APOIO, dmax));
  const sw = w + 0.03, sd = Math.min(0.32 * h, dmax) + 0.05;
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(sw, sd), new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false, opacity: 0.55, color: '#000' }));
  sm.rotation.x = -Math.PI / 2; sm.position.set(0, 0.0012, -sd / 2 + 0.02); sm.renderOrder = 1; sm.userData.sombra = true; g.add(sm);
  return g;
}

class Fileira {
  constructor(nome, marca, ancora, larg, hmax, dmax, gap = 0.014) {
    Object.assign(this, { nome, marca, ancora, larg, hmax, dmax, gap, ids: [], pecas: [] });
  }
  monta(ids) {
    (this.to || []).forEach(clearTimeout); this.to = [];
    this.pecas.forEach((p) => this.ancora.remove(p));
    this.ids = ids.slice();
    const ws = ids.map((id) => ITENS[id].w / 100);
    const tot = ws.reduce((a, b) => a + b, 0) + this.gap * Math.max(0, ids.length - 1);
    let x = -tot / 2;
    this.pecas = ids.map((id, i) => {
      const p = peca(id, this.dmax, this.marca); p.position.x = x + ws[i] / 2; x += ws[i] + this.gap;
      this.ancora.add(p); return p;
    });
    // verificador: largura útil e altura livre
    const msg = (t) => { if (!relatorio.includes(t)) relatorio.push(t); };
    if (tot > this.larg + 1e-4) msg(`${this.marca}.${this.nome}: largura ${(tot * 100).toFixed(1)} > ${(this.larg * 100).toFixed(1)} cm`);
    ids.forEach((id) => { const h = ITENS[id].h / 100; if (h > this.hmax + 1e-4) msg(`${this.marca}.${this.nome}: ${id} altura ${(h * 100).toFixed(1)} > ${(this.hmax * 100).toFixed(1)} cm`); });
  }
  troca(ids, anima = true) {
    if (ids.join() === this.ids.join() && this.pecas.length === ids.length) return;
    if (!anima || REDUZ || !this.pecas.length) { this.monta(ids); return; }
    const velhas = this.pecas;
    tween(0.32, (k) => velhas.forEach((p) => (p.rotation.y = k * Math.PI / 2)), () => {
      this.monta(ids);
      this.pecas.forEach((p) => (p.rotation.y = -Math.PI / 2));
      tween(0.4, (k) => this.pecas.forEach((p) => (p.rotation.y = -Math.PI / 2 * (1 - k))));
    });
  }
  refaz() { this.monta(this.ids); }
  // reorganiza deslizando as peças que ficam; a que sai encolhe e a que entra aparece depois que abriram espaço
  desliza(ids, atraso = 0) {
    (this.to || []).forEach(clearTimeout); this.to = [];
    if (REDUZ) { this.monta(ids); return; }
    const velhas = new Map(this.pecas.map((p) => [p.userData.id, p]));
    const ws = ids.map((id) => ITENS[id].w / 100);
    const tot = ws.reduce((a, b) => a + b, 0) + this.gap * Math.max(0, ids.length - 1);
    let x = -tot / 2;
    this.pecas = ids.map((id, i) => {
      const alvo = x + ws[i] / 2; x += ws[i] + this.gap;
      let p = velhas.get(id);
      if (p) {
        velhas.delete(id);
        this.to.push(setTimeout(() => { const x0 = p.position.x; tween(0.7, (k) => (p.position.x = x0 + (alvo - x0) * k)); }, atraso * 1000));
      } else {
        p = peca(id, this.dmax, this.marca); p.position.x = alvo; p.scale.setScalar(0.0001); this.ancora.add(p);
        this.to.push(setTimeout(() => tween(0.6, (k) => p.scale.setScalar(Math.max(0.0001, k)), null, backOut), (atraso + 0.7) * 1000));
      }
      return p;
    });
    velhas.forEach((p) => tween(0.3, (k) => p.scale.setScalar(Math.max(0.0001, 1 - k)), () => this.ancora.remove(p)));
    this.ids = ids.slice();
  }
}

// ---------- palco dos giros ----------
const PX = 7.0;
const palco = new THREE.Group(); palco.position.set(PX, 0, 0); scene.add(palco);
const ped = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.86, 0.56, 3, 0.012), M.pedestal);
ped.position.set(0, 0.43, -0.1); ped.castShadow = true; ped.receiveShadow = true; palco.add(ped);
const tampo = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.008, 0.58), M.vidro); tampo.position.set(0, 0.864, -0.1); palco.add(tampo);
const PY = 0.868;
const ancGiro = new THREE.Group(); ancGiro.position.set(0, PY, 0.05); palco.add(ancGiro);
const giro = new Fileira('giro', 'palco', ancGiro, 2.4, 1, 0.12, 0.06);

// ---------- animação ----------
const tweens = new Set();
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const backOut = (k) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2;
function tween(dur, fn, fim, curva = ease) { const t = { t0: performance.now(), dur: REDUZ ? 0.001 : dur, fn, fim, curva }; tweens.add(t); return t; }

let camTw = null;
function voa(pos, alvo, dur = 1.8) {
  if (camTw) tweens.delete(camTw);
  const p0 = camera.position.clone(), a0 = controls.target.clone();
  controls.enabled = false;
  camTw = tween(dur, (k) => { camera.position.lerpVectors(p0, pos, k); controls.target.lerpVectors(a0, alvo, k); },
    () => { controls.enabled = true; camTw = null; });
}

function portas(e) {
  const f = fridges[MARCA];
  for (const n of ['fz', 'fr']) {
    const p = f.portas[n], de = p.a, para = (e[n] || 0) * OPEN;
    clearTimeout(p.to);
    if (Math.abs(de - para) < 1e-3) { if (p.tw) { tweens.delete(p.tw); p.tw = null; } continue; }
    const atraso = n === 'fr' && para > de ? 0.25 : 0;
    if (p.tw) tweens.delete(p.tw);
    p.to = setTimeout(() => { const de2 = p.a; p.tw = tween(1.5, (q) => { p.a = de2 + (para - de2) * q; }, () => { p.tw = null; }); }, atraso * 1000);
  }
}

// ---------- textos automáticos ----------
const nome = (id) => ITENS[id].nome;
const medida = (id) => `${fmt(ITENS[id].w)} × ${fmt(ITENS[id].h)} cm`;
const lista = (ids) => ids.map((id) => `${nome(id)} (${medida(id)})`).join(', ');

// ---------- slides ----------
const slides = $$('.slide');
const N = slides.length;
let atual = -1, cenaAtual = '', pronto = false, ver3d = false, fadeAte = 0, aspEf = 1, giroT0 = 0;
let timers = [], tweensEnche = [];

function cfg(sec) {
  if (sec._cfg) return sec._cfg;
  const d = sec.dataset, c = { tipo: sec.classList.contains('s3d') ? '3d' : 'html', cena: d.cena, cam: d.cam };
  c.giro = d.giro ? d.giro.split(',').map((x) => x.trim()) : null;
  const [fr, fz] = (d.portas || '0,0').split(',').map(Number); c.portas = { fr, fz };
  c.marca = marcaDe(sec);
  c.plano = { ...(PLANO[c.marca] || {}), ...parsePlano(d.plano) };
  return (sec._cfg = c);
}

// enquadramento com o painel de texto: a cena fica centrada na área livre (à direita no desktop, em cima no celular)
function layout() {
  const W = innerWidth, H = innerHeight, lado = W >= 900 && W / H >= 1.05;
  const pw = lado ? Math.round(Math.min(600, Math.max(400, W * 0.37))) : 0;
  const ph = lado ? 0 : Math.round(H * 0.44);
  document.body.classList.toggle('lado', lado);
  document.documentElement.style.setProperty('--pw', pw + 'px');
  document.documentElement.style.setProperty('--ph', ph + 'px');
  renderer.setSize(W, H);
  const fw = W - pw, fh = H - ph;
  camera.aspect = fw / fh;
  camera.setViewOffset(fw, fh, -pw, 0, W, H);
  camera.updateProjectionMatrix();
  aspEf = fw / fh;
}

// recuo da câmera conforme a área livre: planos gerais dependem da altura; closes, da largura da prateleira
const GERAIS = ['fechada', 'aberta', 'completa'];
function aspectoK(nomeCam) { const a = aspEf; return GERAIS.includes(nomeCam) ? (a < 0.75 ? 0.75 / a : 1) : Math.min(2.4, Math.max(1, 1.45 / a)); }
function cam(nomeCam) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  if (nomeCam === 'palco') return palcoCam();
  const f = fridges[MARCA], s = f.s, fx = s.x;
  const porta = (n, lx, ly, lz, dist, dy = 0.015) => {
    const p = f.portas[n].g, sv = p.rotation.y; p.rotation.y = OPEN; p.updateMatrixWorld(true);
    const alvo = p.localToWorld(V(lx, ly, lz)); const n0 = p.localToWorld(V(lx, ly, lz - 1)).sub(alvo).normalize();
    p.rotation.y = sv; p.updateMatrixWorld(true);
    return [alvo.clone().addScaledVector(n0, dist).add(V(0, dy, 0)), alvo];
  };
  switch (nomeCam) {
    case 'fechada': return [V(fx - 2.02, 1.26, 4.3), V(fx - 0.08, 0.9, -0.2)];
    case 'aberta': return [V(fx - 0.6, 1.27, 4.72), V(fx - 0.12, 0.9, -0.15)];
    case 'completa': return [V(fx - 1.26, 1.33, 4.55), V(fx - 0.1, 0.9, -0.15)];
    case 'pr1': return [V(fx - 0.08, s.prat[1] + 0.2, 0.72), V(fx, s.prat[1] + 0.085, -0.22)];
    case 'pr01': return [V(fx - 0.1, s.prat[1] + 0.12, 1.02), V(fx, (s.prat[0] + s.prat[1]) / 2 + 0.06, -0.22)];
    case 'pr0': return [V(fx - 0.08, s.prat[0] + 0.2, 0.72), V(fx, s.prat[0] + 0.085, -0.22)];
    case 'fzs': return [V(fx - 0.08, s.fzPrat + 0.2, 0.72), V(fx, s.fzPrat + 0.085, -0.22)];
    case 'pr2': return [V(fx - 0.08, s.prat[2] + 0.24, 0.78), V(fx, s.prat[2] + 0.11, -0.22)];
    case 'gav': return [V(fx - 0.05, s.prat[0] + 0.2, 0.72), V(fx, s.frY[0] + 0.1, -0.2)];
    case 'fz': return [V(fx - 0.08, s.fzY[0] + 0.3, 0.95), V(fx, s.fzY[0] + 0.2, -0.22)];
    case 'pp0': return porta('fr', -s.W / 2, s.bins[0] - 0.03 + 0.15, -0.12, 0.78);
    case 'pp12': return porta('fr', -s.W / 2, s.bins[1] - 0.03 + 0.14, -0.12, 0.8);
    case 'fp0': return porta('fz', -s.W / 2, s.fzBins[0] - s.split + 0.1, -0.12, 0.7, 0.02);
  }
  return [V(fx - 2.05, 1.4, 4.15), V(fx - 0.14, 0.88, -0.1)];
}
function palcoCam() {
  const ps = giro.pecas; if (!ps.length) return [new THREE.Vector3(PX, 1.1, 2), new THREE.Vector3(PX, 1, 0)];
  let x0 = Infinity, x1 = -Infinity, hm = 0;
  ps.forEach((p) => { const { w, h } = p.userData; x0 = Math.min(x0, p.position.x - w / 2); x1 = Math.max(x1, p.position.x + w / 2); hm = Math.max(hm, h); });
  const um = ps.length === 1;
  const W = x1 - x0 + (um ? 0.2 : 0.12), H = hm + (um ? 0.2 : 0.16), t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dist = Math.max(H / (2 * t) * 1.45, W / (2 * t * aspEf) * 1.12, 0.55);
  const cx = PX + (x0 + x1) / 2 + (um ? 0.02 : 0), cy = PY + hm * 0.5;
  const alto = ps[0].userData.id === 'CUBO' ? 0.4 : 0.16;
  return [new THREE.Vector3(cx - dist * 0.12, cy + dist * alto, 0.05 + dist), new THREE.Vector3(cx, cy - 0.01, 0.0)];
}

function enquadra(c, dur) {
  const [p, a] = cam(c.cam);
  const k = c.cam === 'palco' ? 1 : aspectoK(c.cam); p.sub(a).multiplyScalar(k).add(a);
  const longe = camera.position.distanceTo(p) > 4;
  voa(p, a, dur ?? (longe ? 1.0 : c.cena === 'giro' ? 1.1 : 1.8));
  sol.position.set(a.x - 1.4, 6, 4.6); sol.target.position.set(a.x, 0.8, 0);
}

function aplicaPlano(plano, anima) {
  const f = fridges[MARCA].fil;
  for (const n in f) f[n].troca(plano?.[n] ?? [], anima);
}

function limpaEnche() {
  timers.forEach(clearTimeout); timers = [];
  tweensEnche.forEach((t) => tweens.delete(t)); tweensEnche = [];
  for (const k in fridges) { const f = fridges[k].fil; for (const n in f) f[n].pecas.forEach((p) => p.scale.setScalar(1)); }
}
// as peças entram uma a uma, depois que as portas começam a abrir
function enche() {
  const f = fridges[MARCA].fil;
  const ordem = ['pr2', 'pr1', 'pr0', 'gav', 'fzs', 'fzf', 'pp0', 'pp1', 'pp2', 'pp3', 'fp0', 'fp1'];
  let n = 0;
  ordem.forEach((a) => (f[a]?.pecas || []).forEach((p) => {
    p.scale.setScalar(0.0001);
    const t0 = REDUZ ? 0 : 1000 + n++ * 140;
    timers.push(setTimeout(() => { tweensEnche.push(tween(0.6, (k) => p.scale.setScalar(Math.max(0.0001, k)), null, backOut)); }, t0));
  }));
}

function aplica3d(c, anima) {
  limpaEnche(); paraCubo();
  if (c.cena === 'tour' || c.cena === 'enche' || c.cena === 'cuboGel') {
    aplicaPlano(c.plano, anima && c.cena === 'tour' && cenaAtual === 'tour');
    if (c.cena === 'enche') enche();
  }
  if (c.cena === 'giro' || c.cena === 'estrutura' || c.cena === 'cubo') {
    giro.gap = c.cena === 'estrutura' ? 0.22 : 0.06; giro.monta(c.giro); giroT0 = performance.now() / 1000;
    if (c.cena === 'estrutura') montaEstrutura();
  }
  montaRotulos(c);
  cenaAtual = c.cena;
  portas(c.cena === 'tour' || c.cena === 'enche' || c.cena === 'cuboGel' ? c.portas : { fr: 0, fz: 0 });
  enquadra(c, anima ? undefined : 0.001);
  if (c.cena === 'cubo') { cuboEst.alvo = 0; cuboEst.prox = performance.now() / 1000 + 2.2; marcaFace(); }
  if (c.cena === 'cuboGel') iniciaCuboGel();
}

// ---------- cubo: gira de face em face no palco; na geladeira, muda de lugar ----------
const cuboEst = { alvo: 0, prox: 0, tw: null };
const faceDe = (a) => ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4;
function marcaFace() { $$('[data-faces] li', slides[atual]).forEach((li) => li.classList.toggle('on', +li.dataset.face === faceDe(cuboEst.alvo))); }
function giraCubo(alvo, dur = 1.1) {
  const corpo = giro.pecas[0]?.userData.corpo; if (!corpo) return;
  if (cuboEst.tw) tweens.delete(cuboEst.tw);
  const a0 = corpo.rotation.y; cuboEst.alvo = alvo; marcaFace();
  cuboEst.tw = tween(dur, (k) => (corpo.rotation.y = a0 + (alvo - a0) * k), () => (cuboEst.tw = null));
}
function escolheFace(n) {
  const passos = (n - faceDe(cuboEst.alvo) + 4) % 4;
  cuboEst.prox = performance.now() / 1000 + 7;
  if (passos) giraCubo(cuboEst.alvo + passos * Math.PI / 2, 0.8 + 0.3 * passos);
}
const cuboGel = { i: -1, timer: 0, to: 0 };
const lugaresCubo = () => $$('[data-lugares] li', slides[atual]);
function paraCubo() {
  clearInterval(cuboGel.timer); clearTimeout(cuboGel.to); cuboGel.i = -1;
  for (const k in fridges) for (const n in fridges[k].fil) { const r = fridges[k].fil[n]; (r.to || []).forEach(clearTimeout); r.to = []; }
}
function poeCubo(i) {
  const sec = slides[atual]; if (cfg(sec).cena !== 'cuboGel') return;
  const lis = lugaresCubo(); if (!lis.length) return;
  i = (i + lis.length) % lis.length;
  const f = fridges[MARCA].fil, base = cfg(sec).plano, ant = cuboGel.i;
  if (i === ant) return;
  cuboGel.i = i;
  if (ant >= 0) { const a = lis[ant].dataset.area; f[a].desliza(base[a] || [], 0.25); }
  const li = lis[i], a = li.dataset.area;
  if (li.dataset.cam) enquadra({ cam: li.dataset.cam, cena: 'cuboGel' }, REDUZ ? 0.001 : 1.5);
  f[a].desliza([...(base[a] || []), 'CUBO'], 0.8);
  const cb = f[a].pecas.find((p) => p.userData.id === 'CUBO'); if (cb) cb.userData.corpo.rotation.y = +li.dataset.face * Math.PI / 2;
  lis.forEach((l, j) => l.classList.toggle('on', j === i));
  $$('[data-livre-cubo]').forEach((el) => (el.textContent = `Altura livre ${fmt(f[a].hmax * 100)} cm · cubo ${fmt(CUBO.L * 100)} cm`));
}
function iniciaCuboGel() {
  cuboGel.to = setTimeout(() => { poeCubo(0); cuboGel.timer = setInterval(() => poeCubo(cuboGel.i + 1), 5200); }, REDUZ ? 0 : 2100);
}

// transição de marca (slide .transicao): entra, mostra o logo e segue sozinha; voltando, ela é pulada
let trTimer = 0;
function vai(i, anima = true) {
  i = Math.max(0, Math.min(N - 1, i));
  const ant = atual; if (i === ant) return;
  clearTimeout(trTimer);
  if (slides[i].classList.contains('transicao') && i === ant - 1 && i > 0) { vai(i - 1, anima); return; }
  atual = i;
  slides.forEach((s, j) => { s.classList.toggle('ativo', j === i); s.setAttribute('aria-hidden', j === i ? 'false' : 'true'); });
  const sec = slides[i], c = cfg(sec);
  if (c.marca) MARCA = c.marca;
  if (c.marca) document.body.dataset.marca = c.marca; else delete document.body.dataset.marca;
  for (const k in fridges) fridges[k].g.visible = k === MARCA;
  $('#base .info').textContent = `Projeto MPDV Gelar 2027 · Whirlpool · ${c.marca ? NOME_MARCA[c.marca] : 'Brastemp e Consul'}`;
  if (sec.classList.contains('transicao')) trTimer = setTimeout(() => { if (atual === i) vai(i + 1); }, REDUZ ? 900 : 1900);
  document.body.classList.toggle('escuro', sec.dataset.tema === 'escuro');
  $('#cnt').textContent = `${dois(i + 1)} / ${dois(N)}`;
  $('#bar i').style.width = `${((i + 1) / N) * 100}%`;
  const capAtual = CAPS.filter((x) => x.i <= i).pop();
  $$('#caps button').forEach((b) => b.classList.toggle('on', b.dataset.n === capAtual?.n));
  try { history.replaceState(null, '', `#${i + 1}`); } catch (err) { /* sandbox */ }
  if (c.tipo === '3d') {
    mostra3d(true);
    if (pronto) aplica3d(c, anima && Math.abs(i - ant) === 1);
  } else {
    mostra3d(false);
    [...$('#labels').children].forEach((d) => d.remove());
  }
  if (c.cena !== 'cuboGel') paraCubo();
  fechaZoom();
  if (sec.dataset.sec === 'itens') vitrine();
}

function mostra3d(on) {
  if (!on && ver3d) fadeAte = performance.now() + 800;
  ver3d = on;
  document.body.classList.toggle('ver3d', on);
  document.body.classList.toggle('carregando', on && !pronto);
  controls.enabled = on && !camTw;
}

// rótulos sobre as peças da estrutura
function montaRotulos(c) {
  const box = $('#labels'); [...box.children].forEach((d) => d.remove());
  if (c.cena !== 'estrutura') return;
  giro.pecas.forEach((p, i) => {
    const d = document.createElement('div');
    const b = document.createElement('b'); b.textContent = i === 0 ? 'Triângulo' : 'Quadrado';
    const s = document.createElement('span'); s.textContent = medida(p.userData.id);
    d.append(b, s); d._p = p; box.append(d);
  });
}
function montaEstrutura() {
  giro.pecas.forEach((p, i) => { p.remove(p.children[2]); p.add(apoio(p.userData.w, p.userData.h, i === 0 ? 'tri' : 'quad', 0.12)); });
}

// ---------- cotas da peça em destaque ----------
const vtmp = new THREE.Vector3();
const proj = (x, y, z) => { vtmp.set(x, y, z).project(camera); return [(vtmp.x * 0.5 + 0.5) * innerWidth, (-vtmp.y * 0.5 + 0.5) * innerHeight]; };
function cota(g, A, B, txt, lado, o) {
  g.style.opacity = o; if (o <= 0.01) return;
  const [l, t1, t2, r, tx] = g.children;
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * 6, ny = dx / L * 6;
  const set = (el, a, b, c, d) => { el.setAttribute('x1', a); el.setAttribute('y1', b); el.setAttribute('x2', c); el.setAttribute('y2', d); };
  set(l, A[0], A[1], B[0], B[1]); set(t1, A[0] - nx, A[1] - ny, A[0] + nx, A[1] + ny); set(t2, B[0] - nx, B[1] - ny, B[0] + nx, B[1] + ny);
  const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
  tx.textContent = txt;
  const px = lado === 'baixo' ? mx : mx + 12, py = lado === 'baixo' ? my + 22 : my + 4;
  tx.setAttribute('x', px); tx.setAttribute('y', py);
  const bb = tx.getBBox();
  r.setAttribute('x', bb.x - 6); r.setAttribute('y', bb.y - 3); r.setAttribute('width', bb.width + 12); r.setAttribute('height', bb.height + 6);
}
function cotas() {
  const gw = $('#cw'), gh = $('#ch');
  const e = slides[atual] && cfg(slides[atual]);
  if (ver3d && e && e.cena === 'cubo' && giro.pecas[0]?.userData.corpo && !camTw) {
    const p = giro.pecas[0], L = CUBO.L, o = Math.max(0, Math.cos(4 * p.userData.corpo.rotation.y)) ** 12; p.getWorldPosition(vtmp);
    const x = vtmp.x, y = vtmp.y, z = vtmp.z;
    cota(gw, proj(x - L / 2, y + 0.002, z + 0.05), proj(x + L / 2, y + 0.002, z + 0.05), `${fmt(L * 100)} cm`, 'baixo', o);
    cota(gh, proj(x + L / 2 + 0.03, y, z), proj(x + L / 2 + 0.03, y + L, z), `${fmt(L * 100)} cm`, 'lado', o);
    return;
  }
  if (!ver3d || !e || e.cena !== 'giro' || giro.pecas.length !== 1 || camTw) { gw.style.opacity = 0; gh.style.opacity = 0; return; }
  const p = giro.pecas[0], { w, h, id } = p.userData; p.getWorldPosition(vtmp);
  const x = vtmp.x, y = vtmp.y, z = vtmp.z, o = Math.max(0, Math.cos(p.rotation.y)) ** 10;
  const A = proj(x - w / 2, y + 0.002, z + 0.05), B = proj(x + w / 2, y + 0.002, z + 0.05);
  const C = proj(x + w / 2 + 0.03, y, z), D = proj(x + w / 2 + 0.03, y + h, z);
  cota(gw, A, B, `${fmt(ITENS[id].w)} cm`, 'baixo', o);
  cota(gh, C, D, `${fmt(ITENS[id].h)} cm`, 'lado', o);
}

// ---------- verificador de interseção (portas fechadas, todos os slides 3D) ----------
function caixaDe(o) {
  const b = new THREE.Box3(); o.updateWorldMatrix(true, true);
  o.traverse((m) => { if (m.isMesh && !m.userData.sombra) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); } });
  return b;
}
function encolhe(b, e = 0.0008) { return b.clone().expandByScalar(-e); }
function verificaGeladeira(k) {
  const f = fridges[k], sv = [f.portas.fr.a, f.portas.fz.a];
  f.pfr.rotation.y = 0; f.pfz.rotation.y = 0; f.g.updateWorldMatrix(true, true);
  const fixas = [], internas = [];
  f.g.children.forEach((c) => { if (c.isMesh) fixas.push({ n: 'gabinete', b: caixaDe(c) }); });
  [f.pfr, f.pfz].forEach((p) => p.children.forEach((c) => { if (c.isMesh && c.userData.interno) internas.push({ n: 'porta', b: caixaDe(c) }); }));
  let n = 0;
  internas.forEach((a) => fixas.forEach((b) => { if (encolhe(a.b).intersectsBox(b.b)) { n++; relatorio.push(`${k}: peça da porta cruza o gabinete`); } }));
  const planos = [];
  slides.forEach((sec) => {
    const c = cfg(sec); if (c.marca !== k) return;
    if (c.cena === 'tour' || c.cena === 'enche') planos.push(c.plano);
    if (c.cena === 'cuboGel') $$('[data-lugares] li', sec).forEach((li) => { const a = li.dataset.area; planos.push({ ...c.plano, [a]: [...(c.plano[a] || []), 'CUBO'] }); });
  });
  planos.forEach((pl) => {
    const cx = [];
    for (const nomeF in f.fil) { const r = f.fil[nomeF]; r.monta(pl[nomeF] ?? []); r.pecas.forEach((p) => cx.push({ n: `${nomeF}:${p.userData.id}`, b: caixaDe(p) })); }
    cx.forEach((a, i) => {
      fixas.concat(internas).forEach((b) => { if (encolhe(a.b).intersectsBox(b.b)) { n++; relatorio.push(`${k}: ${a.n} cruza ${b.n}`); } });
      cx.slice(i + 1).forEach((b) => { if (encolhe(a.b).intersectsBox(b.b)) { n++; relatorio.push(`${k}: ${a.n} cruza ${b.n}`); } });
    });
  });
  for (const nomeF in f.fil) { f.fil[nomeF].monta([]); }
  f.portas.fr.a = sv[0]; f.portas.fz.a = sv[1];
  f.pfr.rotation.y = sv[0]; f.pfz.rotation.y = sv[1];
  console.log(`VERIFICADOR ${SPEC[k].nome}: ${n} interseções em ${planos.length} slides`);
  return n;
}

// ---------- conteúdo HTML gerado a partir dos itens ----------
const CAT = { saladas: 'Saladas', potes: 'Refeições', bebidas: 'Bebidas', temperos: 'Temperos e molhos', congelados: 'Congelados', gaveta: 'Hortifrúti' };
const img = (id, extra = '') => `<img src="${ITENS[id].img}" alt="${nome(id)}" ${extra}>`;
const LISTA = { b: [], c: [] }; // peças de cada marca, por categoria (vitrine e peça a peça)
let CAPS = []; // capítulos do menu do topo: { n, i, m }

function preencheHTML() {
  const ordem = Object.keys(CAT);
  const meus = (m) => Object.values(ITENS).filter((it) => it.marca === MJ[m]);
  const mDe = (el) => marcaDe(el.closest('.slide')) || 'b';
  for (const m of ['b', 'c']) LISTA[m] = meus(m).sort((a, b) => ordem.indexOf(a.cat) - ordem.indexOf(b.cat) || a.id.localeCompare(b.id)).map((it) => it.id);
  $$('[data-conta=itens]').forEach((el) => (el.textContent = LISTA[mDe(el)].length));
  $$('[data-conta=brastemp],[data-conta=consul]').forEach((el) => (el.textContent = Object.values(ITENS).filter((it) => it.marca === el.dataset.conta).length));
  // capa: uma coluna por marca (o dobro, para o laço contínuo)
  // data-metade="1" ou "2": a coluna leva metade das peças (capa da Consul, com duas colunas da mesma marca)
  $$('.fita[data-marca]').forEach((el) => { const h = Object.values(ITENS).filter((it) => it.marca === el.dataset.marca).filter((it, i) => !el.dataset.metade || i % 2 === +el.dataset.metade - 1).map((it) => `<div class="peca">${img(it.id, 'decoding="async"')}</div>`).join(''); el.innerHTML = h + h; });
  $$('[data-mosaico]').forEach((el) => (el.innerHTML = el.dataset.mosaico.split(',').map((id) => `<div>${img(id)}</div>`).join('')));
  $$('[data-tira=cats]').forEach((el) => (el.innerHTML = ordem.map((c) => [c, meus(mDe(el)).filter((it) => it.cat === c).length]).filter(([, n]) => n).map(([c, n]) => `<div>${CAT[c]}<b>${n}</b></div>`).join('')));
  // área por área: peças com foto e medida; contador das áreas
  $$('[data-lista]').forEach((el) => {
    const c = cfg(el.closest('.slide')); const ids = el.dataset.lista.split(',').flatMap((a) => c.plano[a.trim()] || []);
    el.innerHTML = ids.map((id) => `<li><div class="im">${img(id)}</div><b>${nome(id)}</b><span>${medida(id)}</span></li>`).join('');
  });
  for (const m of ['b', 'c']) {
    const areas = slides.filter((s) => marcaDe(s) === m && s.querySelector('[data-ordem]'));
    areas.forEach((s, i) => $$('[data-ordem]', s).forEach((el) => (el.textContent = `${dois(i + 1)} de ${dois(areas.length)}`)));
  }
  $$('[data-sec=itens]').forEach(montaVitrine);
  // peça a peça: miniaturas de todas as peças da marca
  $$('[data-minis]').forEach((el) => (el.innerHTML = LISTA[mDe(el)].map((id) => `<button data-id="${id}" title="${nome(id)}" aria-label="${nome(id)}">${img(id, 'loading="lazy"')}</button>`).join('')));
  $$('[data-sec=peca]').forEach((sp) => { const L = LISTA[mDe(sp)]; mostraPeca(L.includes(sp.dataset.giro) ? sp.dataset.giro : L[0], false, sp); });
}

// altura livre de cada área (depois que a geladeira existe)
function preenche3D() {
  $$('[data-livre]').forEach((el) => { const r = fridges[cfg(el.closest('.slide')).marca]?.fil[el.dataset.livre]; if (r) el.textContent = `Altura livre ${fmt(r.hmax * 100)} cm · peça mais alta ${fmt(Math.max(0, ...(cfg(el.closest('.slide')).plano[el.dataset.livre] || []).map((id) => ITENS[id].h)))} cm`; });
}

// peça a peça: troca a peça do palco, o título, a medida e a miniatura ativa
function mostraPeca(id, anima = true, sec = null) {
  if (!ITENS[id]) return;
  sec = sec || slides.find((s) => s.dataset.sec === 'peca' && marcaDe(s) === marcaItem(id)); if (!sec) return;
  const L = LISTA[marcaDe(sec)], it = ITENS[id], c = cfg(sec), i = L.indexOf(id);
  sec.dataset.giro = id; c.giro = [id];
  $$('[data-n]', sec).forEach((el) => (el.textContent = `${dois(i + 1)} de ${dois(L.length)}`));
  $$('[data-cat]', sec).forEach((el) => (el.textContent = CAT[it.cat] || it.cat));
  $$('[data-nome]', sec).forEach((el) => (el.textContent = it.nome));
  $$('[data-medida]', sec).forEach((el) => (el.innerHTML = `${fmt(it.w)} × ${fmt(it.h)}<small>cm</small>`));
  $$('[data-minis] button', sec).forEach((b) => b.classList.toggle('on', b.dataset.id === id));
  if (!anima || !pronto || slides[atual] !== sec) return;
  giro.monta([id]); giroT0 = performance.now() / 1000;
  const p = giro.pecas[0];
  if (!REDUZ) { p.scale.setScalar(0.0001); tween(0.55, (k) => p.scale.setScalar(Math.max(0.0001, k)), null, backOut); }
  enquadra(c, 0.9);
}

// itens: vitrine contínua, todas as peças na mesma escala
function montaVitrine(sec) {
  const el = $('.vitrine', sec); if (!el) return;
  const h = LISTA[marcaDe(sec) || 'b'].map((id) => { const it = ITENS[id]; return `<button class="vi" data-id="${id}" style="--w:${it.w};--h:${it.h}"><div class="im">${img(id, 'loading="lazy" draggable="false"')}</div><span><b>${it.nome}</b><i>${medida(id)}</i></span></button>`; }).join('');
  el.innerHTML = `<div class="trilho">${h}${h.replace(/<button /g, '<button tabindex="-1" aria-hidden="true" ')}</div>`;
}
function vitrine() {
  const sec = slides[atual], el = sec && $('.vitrine', sec); if (!el || !el.offsetParent) return;
  const alto = Math.max(...LISTA[marcaDe(sec) || 'b'].map((id) => ITENS[id].h));
  const k = Math.max(4, Math.min(13, innerWidth / 40, (el.clientHeight - 66 - 24) / alto));
  el.style.setProperty('--k', k.toFixed(2));
  const t = $('.trilho', el); if (!t) return;
  requestAnimationFrame(() => (t.style.animationDuration = `${(t.scrollWidth / 2 / 72).toFixed(1)}s`));
}
function abreZoom(id, sec) {
  const z = $('.zoom', sec), it = ITENS[id]; if (!z || !it) return;
  $('img', z).src = it.img; $('img', z).alt = it.nome;
  $('.cat', z).textContent = CAT[it.cat] || it.cat; $('b', z).textContent = it.nome; $('.med', z).textContent = medida(id);
  $('.vitrine', sec).classList.add('parado');
  z.hidden = false; requestAnimationFrame(() => z.classList.add('on'));
}
function fechaZoom() {
  $$('.zoom').forEach((z) => {
    if (z.hidden) return;
    z.classList.remove('on'); $('.vitrine', z.closest('.slide'))?.classList.remove('parado');
    setTimeout(() => { if (!z.classList.contains('on')) z.hidden = true; }, 350);
  });
}

// ---------- UI ----------
function montaUI() {
  // ordem das animações de entrada
  $$('.anim').forEach((a) => [...a.children].forEach((c, i) => c.style.setProperty('--i', i)));
  // capítulos
  // capítulos: o menu mostra cada nome uma vez e leva ao capítulo da marca em que se está (na capa, Brastemp)
  CAPS = slides.map((s, i) => (s.dataset.cap ? { n: s.dataset.cap, i, m: marcaDe(s) } : null)).filter(Boolean);
  const vaiCap = (n) => { const m = marcaDe(slides[atual]) || 'b'; const c = CAPS.find((x) => x.n === n && (!x.m || x.m === m)) || CAPS.find((x) => x.n === n); if (c) vai(c.i); };
  const nav = $('#caps');
  [...new Set(CAPS.map((c) => c.n))].forEach((n) => {
    const b = document.createElement('button'); b.textContent = n; b.dataset.n = n;
    b.onclick = () => vaiCap(n); nav.append(b);
  });
  $$('[data-vai]').forEach((b) => (b.onclick = () => vai(+b.dataset.vai - 1)));
  $$('[data-vai-cap]').forEach((b) => (b.onclick = () => vaiCap(b.dataset.vaiCap)));
  // topo: Brastemp | Consul leva à transição da marca
  $$('[data-ir]').forEach((b) => (b.onclick = () => { const t = slides.findIndex((s) => s.classList.contains('transicao') && marcaDe(s) === b.dataset.ir); if (t >= 0) vai(t); }));
  $('#next').onclick = () => vai(atual + 1);
  $('#prev').onclick = () => vai(atual - 1);
  $('#enquadra').onclick = () => { if (pronto && cfg(slides[atual]).tipo === '3d') enquadra(cfg(slides[atual])); };
  const tela = () => { const pr = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); pr?.catch?.(() => {}); };
  $('#tela').onclick = tela;
  addEventListener('keydown', (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(ev.key)) { ev.preventDefault(); vai(atual + 1); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(ev.key)) { ev.preventDefault(); vai(atual - 1); }
    else if (ev.key === 'Home') vai(0);
    else if (ev.key === 'End') vai(N - 1);
    else if (ev.key === 'f' || ev.key === 'F') tela();
    else if (ev.key === 'r' || ev.key === 'R') $('#enquadra').click();
    else if (ev.key === 'Escape') fechaZoom();
  });
  // deslizar o dedo sobre o texto troca de slide (sobre o 3D, gira a câmera)
  let tx = 0, ty = 0;
  $('#deck').addEventListener('touchstart', (ev) => { tx = ev.touches[0].clientX; ty = ev.touches[0].clientY; }, { passive: true });
  $('#deck').addEventListener('touchend', (ev) => {
    const dx = ev.changedTouches[0].clientX - tx, dy = ev.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) vai(atual + (dx < 0 ? 1 : -1));
  }, { passive: true });
  // itens: clique na peça abre maior e pausa a vitrine
  $$('.vitrine').forEach((el) => el.addEventListener('click', (ev) => { const b = ev.target.closest('.vi'); if (b) abreZoom(b.dataset.id, el.closest('.slide')); }));
  $$('.zoom').forEach((z) => z.addEventListener('click', fechaZoom));
  // peça a peça: miniaturas
  $$('[data-minis]').forEach((el) => el.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) mostraPeca(b.dataset.id, true, el.closest('.slide')); }));
  // cubo: clicar numa face gira até ela; clicar num lugar leva o cubo para lá (e para o ciclo)
  $$('[data-faces]').forEach((el) => el.addEventListener('click', (ev) => { const li = ev.target.closest('li'); if (li) escolheFace(+li.dataset.face); }));
  $$('[data-lugares]').forEach((el) => el.addEventListener('click', (ev) => {
    const li = ev.target.closest('li'); if (!li || !pronto) return;
    clearInterval(cuboGel.timer); clearTimeout(cuboGel.to); poeCubo(lugaresCubo().indexOf(li));
  }));
  addEventListener('resize', () => {
    layout(); vitrine();
    const sec = slides[atual]; if (!pronto || !sec || cfg(sec).tipo !== '3d') return;
    enquadra(cfg(sec), 0.001);
  });
  addEventListener('hashchange', () => { const n = parseInt(location.hash.slice(1), 10); if (n && n - 1 !== atual) vai(n - 1, false); });
}

// ---------- laço ----------
const relogio = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const now = performance.now(), tt = now / 1000;
  relogio.getDelta();
  for (const t of tweens) {
    let k = (now - t.t0) / (t.dur * 1000); if (k >= 1) k = 1;
    t.fn(t.curva(k)); if (k === 1) { tweens.delete(t); t.fim && t.fim(); }
  }
  if (!pronto) { if (ver3d) { controls.update(); renderer.render(scene, camera); } return; }
  const f = fridges[MARCA];
  f.portas.fr.g.rotation.y = f.portas.fr.a; f.portas.fz.g.rotation.y = f.portas.fz.a;
  const ofr = f.portas.fr.a / OPEN, ofz = f.portas.fz.a / OPEN;
  f.luzFr.intensity = 1.6 * Math.min(1, ofr * 3); f.luzFz.intensity = 0.9 * Math.min(1, ofz * 3);
  f.led.material.emissiveIntensity = 2.2 * Math.min(1, ofr * 3); f.ledFz.material.emissiveIntensity = 2.2 * Math.min(1, ofz * 3);
  const e = slides[atual] && cfg(slides[atual]);
  if (e && e.cena === 'cubo' && !REDUZ && !camTw && tt > cuboEst.prox) { cuboEst.prox = tt + 3.1; giraCubo(cuboEst.alvo + Math.PI / 2); }
  if (e && (e.cena === 'giro' || e.cena === 'estrutura')) {
    giro.pecas.forEach((p, i) => {
      if (e.cena === 'estrutura') { p.rotation.y = REDUZ ? -0.9 : tt * 0.55 + i * 1.2; return; }
      const c = 8.5, q = ((tt - giroT0 + i * 0.35) % c) / c; // segura a frente, gira 180°, segura o verso, volta
      const s = (a, b) => Math.min(1, Math.max(0, (q - a) / (b - a)));
      p.rotation.y = REDUZ ? 0 : Math.PI * (ease(s(0.42, 0.58)) - ease(s(0.86, 1.0)));
    });
    [...$('#labels').children].forEach((d) => {
      if (!d._p) return; d._p.getWorldPosition(vtmp); vtmp.y -= 0.012; vtmp.z += 0.06; vtmp.project(camera);
      d.style.left = `${(vtmp.x * 0.5 + 0.5) * innerWidth}px`; d.style.top = `${(-vtmp.y * 0.5 + 0.5) * innerHeight + 8}px`;
    });
  }
  controls.update();
  if (ver3d || now < fadeAte) renderer.render(scene, camera);
  cotas();
}

// ---------- carga ----------
async function inicia() {
  const carga = $('#carga');
  const lst = await (await fetch('itens.json?v=1')).json();
  lst.forEach((it) => (ITENS[it.id] = it));
  ITENS.CUBO = { id: 'CUBO', nome: 'Cubo giratório', marca: 'cubo', cat: 'cubo', w: CUBO.L * 100, h: CUBO.L * 100, img: 'cubo/f0.jpg' };
  layout();
  preencheHTML();
  montaUI();
  const h = parseInt(location.hash.slice(1), 10);
  vai(h ? h - 1 : 0, false);
  loop();

  // texturas e geladeira em segundo plano (a capa já aparece)
  const meus = lst.filter((it) => it.marca === 'brastemp' || it.marca === 'consul');
  const tl = new THREE.TextureLoader();
  const pega = (url) => new Promise((ok, erro) => tl.load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); ok(t); }, undefined, erro));
  let n = 0; const tot = meus.length + 4;
  const conta = () => { n++; carga.textContent = `Carregando o 3D · ${n} de ${tot}`; };
  await Promise.all([
    ...meus.map((it) => pega(it.img).then((t) => { TEX[it.id] = t; conta(); })),
    pega('marca/b_vinho.png').then((t) => { TEX.marcaB = t; conta(); }),
    pega('marca/consul.png').then((t) => { TEX.marcaC = t; conta(); }),
    ...['b', 'c'].map((m) => Promise.all(['f0', 'f1', 'f2', 'f3', 'topo', 'base'].map((f) => pega(`${CUBO_DIR[m]}/${f}.jpg`))).then((ts) => { (TEX.cubo ||= {})[m] = ts; conta(); })),
  ]);
  buildFridge('b'); buildFridge('c');
  // verificador: monta todos os slides de cada marca com as portas fechadas e confere larguras, alturas e interseções
  const nInter = verificaGeladeira('b') + verificaGeladeira('c');
  for (const k in fridges) fridges[k].g.visible = k === MARCA;
  preenche3D();
  pronto = true;
  carga.textContent = '3D pronto'; setTimeout(() => carga.classList.add('fim'), 900);
  document.body.classList.remove('carregando');
  const c = cfg(slides[atual]);
  if (c.tipo === '3d') aplica3d(c, false);
  else { camera.position.set(-3.2, 1.75, 6.6); controls.target.set(-0.14, 0.88, -0.1); }
  window.__deck = { relatorio, interseções: nInter, vai, fridges, camera, controls, verificaGeladeira, giro, cfg, slides, mostraPeca, LISTA, poeCubo, cuboEst };
  console.log(relatorio.length ? 'VERIFICADOR: ' + relatorio.join(' | ') : 'VERIFICADOR: 0 conflitos');
}
inicia().catch((err) => { $('#carga').textContent = 'Não foi possível carregar o 3D: ' + err.message; console.error(err); });
