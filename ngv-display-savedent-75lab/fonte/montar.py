# -*- coding: utf-8 -*-
"""NGV002 · Display Savedent · monta a apresentação sobre o deck da agência (motor da Bombril Carnaval).
Lê os renders aprovados (~/modo_savedent/prev), as folhas dos executivos e gera index.html.
Uso: python3 fonte/montar.py"""
import os, re, json, time, glob
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
MODO = os.path.expanduser('~/modo_savedent')
REF = open(os.path.expanduser('~/Documents/GitHub/site75/bombril-carnaval-75lab/index.html'), encoding='utf-8').read()
ICONES = REF[REF.index('<svg width="0" height="0"'):REF.index('</svg>', REF.index('<svg width="0" height="0"')) + 6]
LK = json.load(open(os.path.join(HERE, 'links.json')))
VERSAO = time.strftime('%Y%m%d%H%M%S')
AR = 'https://projetos.75lab.com.br/ar/ngv-display-savedent/'

# ---------------------------------------------------------------- imagens (webp)
IMG = os.path.join(ROOT, 'assets', 'img'); EXE = os.path.join(ROOT, 'assets', 'exec')


def webp(src, dst, w=1100, q=82):
    if not os.path.exists(src): raise SystemExit('falta ' + src)
    im = Image.open(src).convert('RGB'); im.thumbnail((w, w * 2), Image.LANCZOS); im.save(dst, quality=q)


R1 = os.path.join(MODO, 'prev', 'd1r06', 'D1-R06-%s.png'); R2 = os.path.join(MODO, 'prev', 'd2r05', 'D2-R05-%s.png')
V1 = ['1', '2', 'frente', '1-g180', '0', 'close-ganc', 'close-fix', 'close-base']
V2 = ['1', '2', 'frente', '1-g180', 'close-aba', 'close-trav', 'close-crem', 'demo', 'demo-lat-g-80', 'demo-test']
for k in V1: webp(R1 % k, os.path.join(IMG, 'o1-%s.webp' % k))
for k in V2: webp(R2 % k, os.path.join(IMG, 'o2-%s.webp' % k))
# painéis das telas das opções: no formato do quadro (1,34 : 1), sem faixa cinza ao lado do render.
# vista inteira = estende o estúdio pelas bordas (só fundo); close = recorte na altura do assunto.
import numpy as np
PAIN = 1.34
ANCORA = {'0': 0.18, 'close-ganc': 0.45, 'close-fix': 0.5, 'close-base': 0.6, 'close-aba': 0.28, 'close-trav': 0.38, 'close-crem': 0.45}


def painel(src, dst, k):
    a = np.asarray(Image.open(src).convert('RGB')).astype(float); H, W = a.shape[:2]
    if k in ANCORA:
        h = int(W / PAIN); y0 = int(min(max(0, ANCORA[k] * H - h / 2), H - h)); a = a[y0:y0 + h]
    else:
        CW = int(H * PAIN); l = (CW - W) // 2
        a = np.concatenate([np.repeat(a[:, :1], l, 1), a, np.repeat(a[:, -1:], CW - W - l, 1)], 1)
    im = Image.fromarray(a.clip(0, 255).astype('uint8')); im.thumbnail((1400, 1400), Image.LANCZOS); im.save(dst, quality=82)


for k in V1: painel(R1 % k, os.path.join(IMG, 'p1-%s.webp' % k), k)
for k in V2: painel(R2 % k, os.path.join(IMG, 'p2-%s.webp' % k), k)
# capa: as duas opções lado a lado (faixas inteiras dos renders, emenda suave), no formato da foto da capa (1,244 : 1)
a = np.asarray(Image.open(R1 % '1').convert('RGB')).astype(float); b = np.asarray(Image.open(R2 % '2').convert('RGB')).astype(float)
H, W = a.shape[:2]
la, lb = a[:, int(W * 0.20):int(W * 0.80)], b[:, int(W * 0.20):int(W * 0.80)]
ov = 120; w = la.shape[1]
mid = la[:, w - ov:] * np.linspace(1, 0, ov)[None, :, None] + lb[:, :ov] * np.linspace(0, 1, ov)[None, :, None]
tira = np.concatenate([la[:, :w - ov], mid, lb[:, ov:]], axis=1)
CW = int(H * 1.244); lado = max(0, (CW - tira.shape[1]) // 2)
esq = np.repeat(tira[:, :1], lado, axis=1); dir_ = np.repeat(tira[:, -1:], CW - tira.shape[1] - lado, axis=1)
cap = Image.fromarray(np.concatenate([esq, tira, dir_], axis=1).clip(0, 255).astype('uint8'))
cap.thumbnail((1800, 1800), Image.LANCZOS); cap.save(os.path.join(IMG, 'capa.webp'), quality=84)
# folhas dos executivos
import fitz
FOLHAS = {}
for v, pdf in (('o1', LK['pdf1']), ('o2', LK['pdf2'])):
    d = fitz.open(pdf); FOLHAS[v] = []
    for i, p in enumerate(d):
        f = '%s-folha-%02d.webp' % (v, i + 1)
        pix = p.get_pixmap(dpi=110); im = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
        im.save(os.path.join(EXE, f), quality=86)
        assunto = re.search(r'ASSUNTO: ([^\n]+)', p.get_text()); FOLHAS[v].append((f, assunto.group(1).strip() if assunto else 'Folha %d' % (i + 1)))


def fig(src, leg, pasta='img'):
    return '<figure class="amplia" data-amplia="assets/%s/%s" data-legenda="%s" data-cursor="Ampliar"><img src="assets/%s/%s" alt="%s" loading="lazy"></figure>' % (pasta, src, leg, pasta, src, leg)


def core(id_, tit, eyebrow, h2, lead, abas, ficha, tema):
    bts = ''.join('<button data-aba="%d" class="%s" data-cursor="Ver"><i>%02d</i><b>%s</b></button>' % (i, 'on' if i == 0 else '', i + 1, a[0]) for i, a in enumerate(abas))
    pns = ''.join('<div data-painel="%d" class="%s">%s<p>%s</p></div>' % (i, 'on' if i == 0 else '', fig(src.replace('o1-', 'p1-').replace('o2-', 'p2-'), rot), leg) for i, (rot, src, leg) in enumerate(abas))
    fc = ''.join('<dt>%s</dt><dd>%s</dd>' % f for f in ficha)
    bx = ''
    return '''<section id="%s" class="tela s-core n" data-tema="%s" data-titulo="%s" data-cap="%s">
    <div class="caixa"><div class="gr-core">
      <div class="txt-core"><span class="eyebrow anima">%s</span><h2 class="anima">%s</h2><p class="lead anima d1">%s</p>
        <div class="abas-b vers anima d2">%s</div>
        <dl class="ficha-core anima d3">%s</dl>%s</div>
      <div class="paineis foto-core anima dir d1">%s</div>
    </div></div></section>''' % (id_, tema, tit, tit, eyebrow, h2, lead, bts, fc, bx, pns)


T = []
MQ = ''.join('<span>%s</span>' % t for t in ['Opção 1 · Reprodução', 'Opção 2 · Melhorias', 'AR em tamanho real', 'Regulável e cambiável', 'Savedent · NGV'] * 3)
T.append('''<section id="capa" class="tela s-capa ativa" data-tema="escuro" data-titulo="Capa" data-cap="">
    <div class="foto sangra" role="img" aria-label="As duas opções do display Savedent"></div><div class="veu sangra"></div>
    <div class="texto">
      <span class="eyebrow anima"><b>(NGV002)</b> NGV · Savedent</span>
      <h1 class="anima d1">Display<br><span>Savedent</span></h1>
      <p class="lead anima d2">Display de piso · duas opções · 3D e realidade aumentada</p>
      <div class="acoes anima d3"><button class="botao cheio seta" data-ir="opcoes" data-cursor="Ir">Começar</button></div>
    </div>
    <span class="rot sangra anima d4">75 LAB · NGV · Nov/26</span>
    <div class="marquee sangra"><div>%s</div></div>
  </section>''' % MQ)

T.append('''<section id="opcoes" class="tela v2-split n" data-tema="escuro" data-titulo="As duas opções" data-cap="(01) As duas opções">
  <div class="caixa"><span class="eyebrow anima"><b>Display de piso</b> Savedent</span>
    <h2 class="anima">Duas opções, <span class="t-lime">a mesma medida.</span></h2>
    <div class="sv-duas anima d1">
      <div class="sv-op">%s<div><h3><small>Opção 1</small>Reprodução</h3><p>Igual ao display que está na loja hoje, com as artes novas.</p>
        <ul><li>Metalon 20 × 20 preto com PS 1 mm impresso colado</li><li>4 gancheiras fixas de arame, 3 ganchos por nível, régua de preço em PVC cristal</li><li>Base em tubo 3/4" curvado em U no chão, frente projetada</li><li>Comunicação fixa nas laterais e na testeira; aberto atrás e em cima</li></ul></div></div>
      <div class="sv-op dois">%s<div><h3><small>Opção 2</small>Melhorias</h3><p>Mesmo tamanho, com ajuste de altura, de largura e comunicação que troca.</p>
        <ul><li>Cremalheira atrás: níveis de 25 em 25 mm</li><li>4 travessas com 3 ganchos de 20 cm que deslizam</li><li>Porta-etiqueta individual em cada gancho</li><li>Comunicação em PS 3 mm cambiável, presa por aba contínua; a própria comunicação fecha as laterais</li></ul></div></div>
    </div>
    <div class="sv-comum anima d2"><span><b>358 × 1.528 × 240 mm</b> · 299 com a base</span><span><b>Mesma base</b> e mesmo tamanho nas duas</span><span><b>Artes</b> novas da Savedent</span></div>
  </div></section>''' % (fig('o1-1.webp', 'Opção 1 · Reprodução'), fig('o2-1.webp', 'Opção 2 · Melhorias')))

T.append(core('opcao-1', 'Opção 1 · Reprodução', '<b>Opção 1</b> Reprodução', 'Igual ao <span class="t-verde">atual.</span>',
              'Reprodução fiel do display que está na loja, com as artes novas. Estrutura, base e gancheiras seguem o desenho original e a foto.',
              [('Vista 1', 'o1-1.webp', 'Frente e lateral esquerda'), ('Vista 2', 'o1-2.webp', 'Frente e lateral direita'), ('Frente', 'o1-frente.webp', 'Vista de frente'),
               ('Costas', 'o1-1-g180.webp', 'Costas: aberto atrás e em cima, como o desenho original'), ('Testeira', 'o1-0.webp', 'Testeira e lateral em PS 1 mm colado no metalon'),
               ('Ganchos', 'o1-close-ganc.webp', '3 ganchos de arame Ø4,5 atravessando a régua de preço em PVC cristal'),
               ('Fixação', 'o1-close-fix.webp', 'Gancheira presa no montante de trás em 2 pontos por lado'), ('Base', 'o1-close-base.webp', 'Base em tubo 3/4" curvado só no plano do chão, sapatas sob as colunas')],
              [('Medidas', '358 × 1.528 × 240 mm (299 com a base)'), ('Estrutura', 'Metalon 20 × 20 preto · base tubo 3/4" em U'), ('Gancheiras', '4 níveis fixos · 12 ganchos · régua PVC cristal'),
               ('Comunicação', 'PS 1 mm impresso colado nas laterais e na testeira · aberto atrás e em cima')], 'claro'))

T.append(core('opcao-2', 'Opção 2 · Melhorias', '<b>Opção 2</b> Melhorias', 'Regulável e <span class="t-verde">cambiável.</span>',
              'Mesmas medidas externas e mesma base. A estrutura ganha cremalheira, travessas com ganchos deslizantes e comunicação que troca sem ferramenta. Nas laterais, a própria comunicação fecha o display.',
              [('Vista 1', 'o2-1.webp', 'Frente e lateral esquerda'), ('Vista 2', 'o2-2.webp', 'Frente e lateral direita'), ('Frente', 'o2-frente.webp', 'Vista de frente'),
               ('Costas', 'o2-1-g180.webp', 'Costas: aberto atrás e em cima; só uma travessa em cima entre as cremalheiras'), ('Aba', 'o2-close-aba.webp', 'Perfil de comunicação com aba contínua de 11 mm segurando o PS de 3 mm'),
               ('Ganchos', 'o2-close-trav.webp', 'Ganchos duplos de 20 cm correndo na travessa, com porta-etiqueta encaixado na ponta'),
               ('Engate', 'o2-close-crem.webp', 'Travessa engatada na cremalheira pelas garras'), ('Ajustes', 'o2-demo.webp', 'Comunicação saindo, travessa mudando de altura e ganchos deslizando')],
              [('Medidas', '358 × 1.528 × 240 mm (299 com a base)'), ('Estrutura', '2 montantes + 2 cremalheiras 20 × 20 · rasgos 4 × 12 a cada 25 mm'),
               ('Gancheiras', '4 travessas reguláveis · 12 ganchos duplos deslizantes · porta-etiqueta 40 × 24'),
               ('Comunicação', 'PS 3 mm cambiável, preso por aba contínua · laterais vazadas, fechadas pelo próprio PS')], 'claro'))

T.append('''<section id="melhorias" class="tela v2-split n" data-tema="escuro" data-titulo="O que a opção 2 resolve" data-cap="(02) Opção 2">
  <div class="caixa"><span class="eyebrow anima"><b>Opção 2</b> Melhorias</span>
    <h2 class="anima">O display se ajusta <span class="t-lime">ao produto e à campanha.</span></h2>
    <div class="sv-quatro anima d1">
      <div>%s<i>01</i><b>Altura</b><p>Cremalheira atrás com rasgos a cada 25 mm. A travessa encaixa pelas garras e muda de nível sem ferramenta.</p></div>
      <div>%s<i>02</i><b>Largura e preço</b><p>Ganchos de 20 cm correm na travessa e cada um leva o próprio porta-etiqueta em PVC cristal, encaixado na ponta.</p></div>
      <div>%s<i>03</i><b>Aba contínua</b><p>O PS de 3 mm fica preso nas bordas por uma aba de 11 mm, sem cola. Nas laterais ele mesmo fecha o display; sem comunicação, a lateral fica vazada.</p></div>
      <div>%s<i>04</i><b>Troca rápida</b><p>Na lateral o PS sai por trás; na testeira, por cima. A comunicação troca com o display no lugar.</p></div>
    </div></div></section>''' % (fig('o2-close-crem.webp', 'Altura regulável'), fig('o2-close-trav.webp', 'Ganchos deslizantes com porta-etiqueta'),
                                   fig('o2-close-aba.webp', 'Perfil com aba'), fig('o2-demo-test.webp', 'PS da testeira saindo por cima')))

T.append('''<section id="troca" class="tela s-troca n" data-tema="claro" data-titulo="A opção 2 em movimento" data-cap="(02) Opção 2">
  <div class="caixa"><div class="gr-troca">
    <div class="txt"><span class="eyebrow anima"><b>3D</b> avance para ver cada movimento</span>
      <h2 class="anima">Troca e ajuste <span class="t-verde">em movimento.</span></h2>
      <ol class="passos anima d1">
        <li><button data-passo="0" class="on" data-cursor="Ver"><i>01</i>Display completo</button></li>
        <li><button data-passo="1" data-cursor="Ver"><i>02</i>Comunicação da testeira</button></li>
        <li><button data-passo="2" data-cursor="Ver"><i>03</i>Comunicação das laterais</button></li>
        <li><button data-passo="3" data-cursor="Ver"><i>04</i>Altura da travessa</button></li>
        <li><button data-passo="4" data-cursor="Ver"><i>05</i>Ganchos deslizantes</button></li>
      </ol>
      <p id="trocaTxt" class="anima d2"></p></div>
    <div class="palco3d anima dir d1" data-cursor="Girar"><span class="dica">Arraste para girar · role para aproximar</span></div>
  </div></div></section>''')

T.append('''<section id="ar" class="tela v2-split n" data-tema="escuro" data-titulo="Realidade aumentada" data-cap="(03) AR">
  <div class="caixa"><span class="eyebrow anima"><b>AR</b> em tamanho real</span>
    <h2 class="anima">Os dois displays <span class="t-lime">na loja, pelo celular.</span></h2>
    <div class="sv-ar anima d1">
      <div><model-viewer src="assets/modelo/opcao-1.glb" alt="Opção 1 em 3D" camera-controls auto-rotate rotation-per-second="14deg" camera-orbit="30deg 80deg auto" interaction-prompt="none" shadow-intensity="1" environment-image="neutral" exposure="1" loading="lazy" data-cursor="Girar"></model-viewer>
        <div class="lado"><small>Opção 1</small><b>Reprodução</b><div class="qr" data-qr="%s?modelo=opcao-1"></div><a class="botao mini" href="%s?modelo=opcao-1" target="_blank" rel="noopener">Abrir o AR</a></div></div>
      <div><model-viewer src="assets/modelo/opcao-2.glb" alt="Opção 2 em 3D" camera-controls auto-rotate rotation-per-second="14deg" camera-orbit="30deg 80deg auto" interaction-prompt="none" shadow-intensity="1" environment-image="neutral" exposure="1" loading="lazy" data-cursor="Girar"></model-viewer>
        <div class="lado"><small>Opção 2</small><b>Melhorias</b><div class="qr" data-qr="%s?modelo=opcao-2"></div><a class="botao mini" href="%s?modelo=opcao-2" target="_blank" rel="noopener">Abrir o AR</a></div></div>
    </div>
    <p class="v2-leg anima d2">Aponte a câmera do celular para o código: o display abre em tamanho real no chão da loja (iPhone e Android, sem aplicativo).</p>
  </div></section>''' % (AR, AR, AR, AR))


def folhas(v):
    return ''.join(fig(f, '%02d · %s' % (i + 1, a), 'exec') for i, (f, a) in enumerate(FOLHAS[v]))


T.append('''<section id="proximos" class="tela v2-split n" data-tema="escuro" data-titulo="Próximos passos" data-cap="(04) Próximos passos">
  <div class="caixa"><span class="eyebrow anima"><b>Próximos</b> passos</span>
    <h2 class="anima">Da aprovação <span class="t-lime">ao lote.</span></h2>
    <ol class="sv-passos anima d1">
      <li><i>01</i><b>Escolha</b>NGV aprova a opção (ou as duas, para comparar o preço).</li>
      <li><i>02</i><b>Orçamento</b>Orçamento da opção escolhida para o lote de 200 unidades, com prazo de protótipo e de produção.</li>
      <li><i>03</i><b>Protótipo</b>Uma peça pintada e impressa para conferir medida, encaixe e cor antes do lote.</li>
      <li><i>04</i><b>Artes finais</b>Fechamento das artes na medida do PS de cada opção e produção.</li>
    </ol>
  </div></section>''')

T.append('''<section id="fim" class="tela s-capa fim" data-tema="escuro" data-titulo="Fechamento" data-cap="">
    <div class="foto sangra" role="img" aria-label="Display Savedent"></div><div class="veu sangra"></div>
    <div class="texto"><span class="eyebrow anima"><b>(NGV002)</b> Display Savedent</span>
      <h1 class="anima d1">Obrigado</h1>
      <p class="lead anima d2">75 LAB · display de piso Savedent · novembro de 2026</p>
      <div class="acoes anima d3"><button class="botao cheio" data-ir="capa" data-cursor="Voltar">Voltar ao início</button><button class="botao seta" data-ir="troca" data-cursor="Ver">Rever o 3D</button></div></div>
    <div class="marquee sangra"><div>%s</div></div>
  </section>''' % MQ)

T.append('''<section id="executivo" class="tela v2-split n" data-tema="claro" data-titulo="Anexo · executivo para cotação" data-cap="Anexo">
  <div class="caixa"><span class="eyebrow anima"><b>Anexo</b> para o time de cotação</span>
    <h2 class="anima">Executivo <span class="t-verde">dos dois displays.</span></h2>
    <p class="lead anima d1" style="max-width:1150px">Para facilitar a cotação: folhas A3 com vistas cotadas, lista de peças com material e medida, memorial descritivo e arquivos de corte, na pasta do projeto.</p>
    <div class="sv-exec anima d2">
      <div><h3>Opção 1<small>%d folhas</small></h3><div class="sv-folhas">%s</div>
        <div class="sv-links"><a class="cheio" href="%s" target="_blank" rel="noopener">PDF do executivo</a></div></div>
      <div><h3>Opção 2<small>%d folhas</small></h3><div class="sv-folhas">%s</div>
        <div class="sv-links"><a class="cheio" href="%s" target="_blank" rel="noopener">PDF do executivo</a></div></div>
    </div>
    <div class="sv-links anima d3" style="margin-top:14px"><a href="%s" target="_blank" rel="noopener">Pasta do projeto com os executivos</a></div>
  </div></section>''' % (len(FOLHAS['o1']), folhas('o1'), LK['exec1'], len(FOLHAS['o2']), folhas('o2'), LK['exec2'], LK['pasta']))

CHROME = '''  <header id="topo">
    <div class="marcas"><img class="alp m-escuro" src="assets/savedent-branco.png" alt="Savedent"><img class="alp m-claro" src="assets/savedent-verde.png" alt="Savedent"><span class="x">×</span><img class="lab m-escuro" src="assets/75lab-lime.png" alt="75 LAB"><img class="lab m-claro" src="assets/75lab-black.png" alt="75 LAB"></div>
    <div class="dir"><span class="cap" id="capTxt"></span><button id="btnSumario" data-sumario data-cursor="Abrir"><span><i></i><i></i><i></i></span>Sumário</button></div>
  </header>
  <footer id="rodape"><span class="assin">75 LAB · NGV · Display Savedent</span>
    <div class="nav"><button id="ant" aria-label="Tela anterior" data-cursor="Voltar">←</button><span id="cont">01 / %02d</span><button id="prox" aria-label="Próxima tela" data-cursor="Seguir">→</button></div></footer>
  <div id="prog"><i></i></div>
  <div id="wipe" class="wipeDuo"><img src="assets/75lab-black.png" alt="75 LAB"><i>×</i><img class="b" src="assets/savedent-verde.png" alt="Savedent"></div>
  <nav id="sumario" aria-label="Sumário"><button class="botao mini fechar" data-cursor="Fechar">Fechar ✕</button><h2>Sumário · <span>Display Savedent</span></h2><ol id="sumLista"></ol></nav>
  <div class="grao"></div>''' % len(T)
POS = '''<div id="caixa" role="dialog" aria-label="Imagem ampliada"><button class="fechar" data-cursor="Fechar">Fechar ✕</button><img id="cxImg" alt=""><p id="cxTxt"></p></div>
<div id="cursor"></div><div id="anel"><span id="anelTxt"></span></div>
<div id="gire"><img src="assets/75lab-lime.png" alt="75 LAB"><div class="tel"></div><h3>Gire o celular</h3><p>A apresentação foi desenhada na horizontal. Deitado, o celular mostra a tela inteira.</p><button class="botao mini" id="verAssim">Ver assim mesmo</button></div>'''
HEAD = '''<title>Display Savedent · NGV × 75 LAB</title>
<meta name="description" content="Display de piso Savedent: opção 1 (reprodução do atual) e opção 2 (com melhorias), em 3D e realidade aumentada.">
<meta name="robots" content="noindex">
<meta property="og:title" content="Display Savedent · NGV × 75 LAB">
<meta property="og:description" content="Duas opções de display de piso Savedent em 3D e realidade aumentada.">
<meta property="og:image" content="https://projetos.75lab.com.br/ngv-display-savedent-75lab/assets/img/capa.webp">
<meta name="versao" id="versaoDeck" content="%s">
<script>
(function(){var v=document.getElementById('versaoDeck').content;
fetch('versao.txt?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.text():''}).then(function(n){n=(n||'').trim();
if(n&&n!==v&&new URLSearchParams(location.search).get('v')!==n){var q=new URLSearchParams(location.search);q.set('v',n);location.replace(location.pathname+'?'+q.toString()+location.hash);}}).catch(function(){});})();
</script>
<link rel="icon" href="assets/75lab-lime.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700;900&family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/deck.css?v=%s"><link rel="stylesheet" href="assets/bombril.css?v=%s"><link rel="stylesheet" href="assets/v2.css?v=%s"><link rel="stylesheet" href="assets/savedent.css?v=%s">
<script type="importmap">{"imports":{"three":"https://unpkg.com/three@0.170.0/build/three.module.js","three/addons/":"https://unpkg.com/three@0.170.0/examples/jsm/"}}</script>
<script type="module" src="assets/vendor/model-viewer.min.js"></script>
<script src="assets/vendor/qrcode.min.js"></script>''' % ((VERSAO,) * 5)
QR = '''<script>
document.querySelectorAll('[data-qr]').forEach(function(el){var q=qrcode(0,'M');q.addData(el.dataset.qr);q.make();el.innerHTML=q.createSvgTag({cellSize:6,margin:0,scalable:true});});
document.querySelectorAll('.s-capa .foto').forEach(function(f){f.style.backgroundImage='url(assets/img/capa.webp?v=%s)';f.style.backgroundPosition='50%% 30%%';});
</script>''' % VERSAO
BODY = ICONES + '\n<div id="wrap"><div id="stage" class="t-foto capa">\n' + '\n'.join(T) + '\n' + CHROME + '\n</div></div>\n' + POS + \
    '\n<script src="assets/deck.js?v=%s"></script>\n<script src="assets/telas.js?v=%s"></script>\n<script type="module" src="assets/savedent3d.js?v=%s"></script>\n' % (VERSAO, VERSAO, VERSAO) + QR + '\n'
full = '<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' + HEAD + '\n</head>\n<body>\n' + BODY + '</body>\n</html>\n'
for bad in ('Bombril', 'Carnaval', 'Ypê', 'Panco', 'cadeirinha', 'R$', 'Códice', 'Codice', 'NEOBAND', 'DXF'):
    assert bad not in full, bad
open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(full)
open(os.path.join(ROOT, 'versao.txt'), 'w').write(VERSAO + '\n')
print(len(T), 'telas ·', len(full) // 1024, 'KB ·', VERSAO)
