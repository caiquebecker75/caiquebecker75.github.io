#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""MAR001 · MarGirius Aura · apresentação R02: quadros dos giros, fotos, vídeos e as telas de peça (padrão m6 da Bordon v3).
Lê sempre de render/R02 e de entrega/APRESENTACAO: depois de um render novo, é só rodar de novo.
Rodar da pasta apresentacao:  python3 fonte/mg.py [--html] [shop=carvalho|verde]  &&  python3 fonte/build.py
  --html  só refaz o HTML (não converte imagens)
  shop=verde (padrão, aprovado): finais de render/R02/SHOP quando o carvalho já tiver saído para SHOP_CARVALHO_*;
              antes disso, as provisórias de SHOP_TESTE_VERDE. shop=carvalho volta para a versão de carvalho."""
import os, sys, glob, json, shutil, io
import numpy as np
from PIL import Image, ImageFilter, ImageCms
Image.MAX_IMAGE_PIXELS = None
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))          # apresentacao/
R = os.path.dirname(A)                                                   # mar001/
O = os.path.join(R, 'render', 'R02'); AN = os.path.join(O, 'ANIM'); EV = os.path.join(R, 'entrega', 'APRESENTACAO')
JOB = os.path.join(R, 'job', '01. CRIAÇÃO')
M = os.path.join(A, 'assets', 'mg'); V = os.path.join(A, 'assets', 'video'); S = os.path.join(A, 'src')
os.makedirs(M, exist_ok=True); os.makedirs(V, exist_ok=True)
SO_HTML = '--html' in sys.argv
KV = dict(x.split('=', 1) for x in sys.argv[1:] if '=' in x)
SHOP_VAR = KV.get('shop', 'verde')


SRGB = ImageCms.createProfile('sRGB')


def abre(src):
    """abre em RGB convertendo do perfil ICC embutido para sRGB (relativa colorimétrica), como o KV no Photoshop.
    Sem isso o KV (Adobe RGB 1998) e as artes salvas com o perfil do monitor saem escuros e azulados na web."""
    im = Image.open(src); icc = im.info.get('icc_profile')
    im = im.convert('RGB')
    if icc:
        try:
            im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), SRGB,
                                           renderingIntent=ImageCms.Intent.RELATIVE_COLORIMETRIC, outputMode='RGB')
        except Exception as e: print('ICC', os.path.basename(src), e)
    return im


def novo(src, dst):
    return not (os.path.exists(dst) and os.path.getmtime(dst) > os.path.getmtime(src))


def fundo_borrado(im, W, H):
    """fundo de estúdio: a própria imagem em cover, desfocada (continua o cinza do render sem emenda)"""
    s = max(W / im.size[0], H / im.size[1]); c = im.resize((int(im.size[0] * s) + 1, int(im.size[1] * s) + 1), Image.LANCZOS)
    x0, y0 = (c.size[0] - W) // 2, (c.size[1] - H) // 2
    return c.crop((x0, y0, x0 + W, y0 + H)).filter(ImageFilter.GaussianBlur(40))


def enquadra(im, W, H, modo='auto'):
    """cover quando a imagem é mais larga que o quadro; contain sobre o fundo desfocado quando é mais alta"""
    ra, rq = im.size[0] / im.size[1], W / H
    if modo == 'cover' or (modo == 'auto' and ra >= rq):
        s = max(W / im.size[0], H / im.size[1]); c = im.resize((round(im.size[0] * s), round(im.size[1] * s)), Image.LANCZOS)
        x0, y0 = (c.size[0] - W) // 2, (c.size[1] - H) // 2
        return c.crop((x0, y0, x0 + W, y0 + H))
    bg = fundo_borrado(im, W, H); s = min(W / im.size[0], H / im.size[1])
    c = im.resize((round(im.size[0] * s), round(im.size[1] * s)), Image.LANCZOS)
    bg.paste(c, ((W - c.size[0]) // 2, (H - c.size[1]) // 2)); return bg


def foto(src, dst, W, H, q=84, prev=True):
    if not novo(src, dst): return
    im = enquadra(abre(src), W, H)
    im.save(dst, 'WEBP', quality=q, method=5)
    if prev: im.resize((240, round(240 * H / W)), Image.LANCZOS).save(dst.replace('.webp', '-p.webp'), 'WEBP', quality=78)


def quadros(pasta, k, letra, passo=1, vai_volta=False):
    """giro em PNG 16:9 → webp 900 × 720 (recorte central); 180° vira ida e volta para o loop não pular"""
    fs = sorted(glob.glob(os.path.join(pasta, 'f_*.png')))[::passo]
    if not fs: return 0
    seq = fs + (fs[-2:0:-1] if vai_volta else [])
    d = os.path.join(M, k); os.makedirs(d, exist_ok=True)
    for i, f in enumerate(seq):
        dst = os.path.join(d, '%s%03d.webp' % (letra, i))
        if not novo(f, dst): continue
        enquadra(Image.open(f).convert('RGB'), 900, 720, 'cover').save(dst, 'WEBP', quality=74, method=4)
    for f in glob.glob(os.path.join(d, '%s[0-9][0-9][0-9].webp' % letra)):      # sobra de uma rodada maior
        if int(os.path.basename(f)[1:4]) >= len(seq): os.remove(f)
    return len(seq)


def video(src, nome):
    if not os.path.exists(src): return None
    dst = os.path.join(V, nome)
    if novo(src, dst): shutil.copy2(src, dst)
    return 'assets/video/' + nome


def fotos_de(pasta, ordem, extra=True):
    """renders da pasta na ordem pedida (pelo código da câmera) e, depois, os novos que aparecerem"""
    fs = [f for f in sorted(glob.glob(os.path.join(O, pasta, '*.png'))) if 'PLANTA' not in f]
    out = []
    for c in ordem:
        out += [f for f in fs if ('-%s-' % c) in os.path.basename(f) and f not in out]
    if extra: out += [f for f in fs if f not in out and not any(('-%s-' % c) in os.path.basename(f) for c in ('G4',))]
    return out


def fotos_shop():
    """o espaço FINAL é o verde (decisão do Mauricio, 11/12 16h45). As finais saem em render/R02/SHOP; enquanto a pasta
    ainda tiver as de carvalho (antes de virar SHOP_CARVALHO_*), entram só as provisórias de SHOP_TESTE_VERDE."""
    ordem = ['S1', 'S6', 'S10', 'S5', 'S3', 'S11', 'S2', 'S4']
    if SHOP_VAR == 'carvalho': return fotos_de('SHOP', ordem)
    finais = glob.glob(os.path.join(O, 'SHOP_CARVALHO*')) and fotos_de('SHOP', ordem)
    if finais: return finais
    t = [f for f in fotos_de('SHOP_TESTE_VERDE', ordem)]
    return t


def fotos_gondola():
    fs = fotos_de('PECAS_LEVES', ['C1', 'C3', 'C4', 'C2'])
    return fs or fotos_de('PECAS_LEVES_PREVIA', ['C1', 'C3', 'C4', 'C2'])


# ---------------- peças, na ordem do briefing: balcão V1 e V2 e, crescendo, até o espaço ----------------
PECAS = [
 dict(k='essencial', n='01', parte=2, nome='Aura Essencial', em='toque e veja acender.', tag='Display de balcão · V1',
      grupo='Balcão V1 · Compacto, só amostras',
      txt='Um plinto baixo com a rampa a 22,6°, na altura das mãos. Os três heróis do KV estão instalados de verdade, cada um sobre um pad de superfície real (carvalho, off-white e travertino), como na parede de casa. O touch Carbon comanda a luz: cada botão acende o halo de um pad.',
      dl=[('Medida', '480 × 300 × 225 mm (L × P × A)'), ('Estrutura', 'MDF em laca verde-cinza #2b3b46 sobre base recuada de aço, com sombra de 12 mm'),
          ('Produtos', 'Branco Siena tecla larga com LED, Carbon Black touch 3 botões e Níquel 2 teclas + USB-C'),
          ('Luz', 'Fita LED 2700 K 24 V escondida sob cada pad, halo indireto que responde ao toque'),
          ('Arte', 'Assinatura do KV serigrafada na testeira e legenda de cada placa no tampo'), ('Onde', 'Balcão de loja de elétrica, home center e showroom')],
      giro=('balcao_giro', 2, True), toque=('ESSENCIAL-ACENDE-AO-TOQUE.mp4', 'Acende ao toque'), fotos=('ESSENCIAL', ['B1', 'B4', 'B5'])),
 dict(k='galeria', n='02', parte=2, nome='Aura Galeria', em='expõe, explica e abastece.', tag='Display de balcão · V2',
      grupo='Balcão V2 · Amostras e abastecimento',
      txt='O irmão maior. A coluna inclinada a 12° leva os três heróis, cada um no seu bloco de superfície com halo 3000 K. À esquerda, o painel com a arte do KV; à direita, a asa do chão ao topo com "aura" em letra caixa de alumínio. Embaixo, o abastecimento: o shopper experimenta em cima e leva a caixa embaixo.',
      dl=[('Medida', '462 × 260 × 570 mm'), ('Estrutura', 'MDF em laca verde-cinza, asa lateral com friso de LED na quina da frente'),
          ('Abastecimento', '3 pistas com 5 caixas 4x2 cada, uma por herói, com retenção em acrílico'),
          ('Luz', 'Halo 3000 K em cada bloco e LED sob o tampo, acionados pelo touch'),
          ('Arte', 'Painel do KV de 264 × 400 mm e guia das amostras serigrafado no tampo'), ('QR', 'Impresso na arte do painel: leva o shopper à linha Aura completa'),
          ('Onde', 'Balcão de home center e da revenda que vende a linha')],
      giro=('balcao_b_giro', 2, True), toque=('GALERIA-ACENDE-AO-TOQUE.mp4', 'Acende ao toque'), fotos=('GALERIA', ['B6', 'B7', 'B11', 'B8', 'B10'])),
 dict(k='coluna', n='03', parte=3, nome='Coluna galeria', em='sozinha ou em ilha.', tag='Display de chão',
      grupo='Chão · Exposição e abastecimento',
      txt='Uma coluna estreita, com só 225 mm de profundidade, que cabe em qualquer corredor. Em cima, o miolo em travertino com 12 placas Aura em tacos sobre trilhos de alumínio; embaixo, o nicho de abastecimento. As costas são lisas: encostada, funciona sozinha; duas costas com costas viram a ilha, com a marca dos dois lados.',
      dl=[('Medida', '550 × 225 × 1950 mm; ilha 550 × 450 mm'), ('Estrutura', 'Laca verde-cinza #2b3b46, rodapé de aço recuado e miolo removível'),
          ('Exposição', '12 placas Aura sobre travertino, filete de LED quente no topo'),
          ('Abastecimento', '45 caixas: 3 colunas, 5 andares, 3 de fundo'),
          ('Arte', 'Assinatura do KV na testeira; laterais limpas, só na cor'), ('Onde', 'Corredor de elétrica, cabeceira e entrada de loja')],
      giro=('piso_giro', 2, True), ilha=('piso_ilha_giro', 2, False), fotos=('PISO', ['G1', 'G2', 'G8', 'G3'])),
 dict(k='ponta', n='04', parte=3, nome='Ponta de gôndola', em='toque e acenda.', tag='Ponta de gôndola',
      grupo='Ponta · Autoportante',
      txt='Fica de pé sozinha na frente da cabeceira e não depende da gôndola de cada rede: funciona em qualquer loja, sem adaptação. No balcão de travertino, o console com touch e dimmer reais acende os grupos de LED. A TV de 32" roda o KV em loop e, embaixo, seis nichos iluminados guardam as caixas por família.',
      dl=[('Medida', '1200 × 500 × 2200 mm, com a testeira'), ('Estrutura', 'MDF em laca verde-cinza e rodapé de aço no mesmo tom; desmonta em corpo e testeira'),
          ('Interação', 'Touch 3 botões e dimmer ligados direto em 3 grupos de LED 24 V, sem hub e sem internet'),
          ('Mídia', 'TV profissional de 32" com o KV em loop por pendrive, acesso por trás'),
          ('Abastecimento', '6 nichos iluminados com caixas kraft por família e 11 produtos expostos'), ('Onde', 'Cabeceira de gôndola de home center, de 0,90 a 1,25 m')],
      toque=('PONTA-ACENDE-AO-TOQUE.mp4', 'Acende ao toque'), fotos=('PONTA', ['P1', 'P3', 'P4'])),
 dict(k='gondola', n='05', parte=3, nome='Peças leves de gôndola', em='a Aura em toda prateleira.', tag='Peças leves',
      grupo='Gôndola · Testeira, faixa em L e stopper',
      txt='Para a linha ser achada também na gôndola regular, três peças leves que se aplicam sem ferramenta. A testeira marca o topo da gôndola, a faixa em L deita a aba no topo da prateleira e solta as placas recortadas acima dela, e o stopper, recortado e com frente e verso diferentes, sai perpendicular da canaleta para parar o olhar de quem vem pelo corredor.',
      dl=[('Testeira', 'Peça única de 1990 × 385 mm em PS 3 mm, faca especial só na foto da direita'),
          ('Faixa em L', '970 × 123 mm por módulo, aba de 60 mm deitada no topo, placas recortadas saltando'),
          ('Stopper', '150 × 350 mm, recortado, frente e verso diferentes, preso na canaleta por clip'),
          ('Material', 'PS impresso e recortado; aplica sem ferramenta'), ('Onde', 'Gôndola de elétrica, ao lado da ponta Aura')],
      grupos=[('t', 'Testeira', ['T1', 'T2', 'T3']), ('f', 'Faixa em L', ['F1', 'F2', 'F3']), ('s', 'Stopper', ['S1', 'S2', 'S3'])],
      fotos=('PECAS_LEVES', None)),
 dict(k='maleta', n='06', parte=4, nome='Maleta de especificação', em='a Aura na mesa do arquiteto.', tag='Especificação',
      grupo='Especificação · Arquiteto e lojista',
      txt='Uma caixa-livro rígida, com luva e alça de couro. Abre como um livro: na base, três placas Aura sobre acrílico cristal e a ficha de superfície que corre por baixo, trocando a parede atrás da placa. Na tampa, o fichário com seis superfícies e, por dentro, a assinatura completa do KV.',
      dl=[('Medida', 'Fechada 440 × 420 × 75 mm; luva 446 × 432 × 86 mm'), ('Estrutura', 'Papelão Paraná 2,5 mm revestido em linho verde-cinza, miolo em MDF 6 mm'),
          ('Produtos', '3 placas Aura instaladas sobre acrílico cristal de 4 mm'),
          ('Superfícies', '6 fichas em PS 2 mm: off-white, travertino, carvalho, nogueira, grafite e terracota'),
          ('Acabamento', 'Assinatura em hot stamping prata na luva, alça e fita no verde da marca'), ('Uso', 'Visita a arquiteto, especificador e loja premium')],
      toque=('MALETA-AURA-R02-ABERTURA.mp4', 'Abertura'), fotos=('MALETA', ['M1', 'M2', 'M5'])),
 dict(k='shop', n='07', parte=5, nome='Shop in shop Casa Aura', em='a linha vivida como em casa.', tag='Shop in shop', largo=True,
      grupo='Shop in shop · 3,6 × 3,0 m',
      txt='O ponto de chegada: um canto de loja que se comporta como uma casa. A sala com o sofá virado para a TV, a bancada de especificação com as quatro superfícies, a galeria de parede com as placas em cima e o abastecimento embaixo e, no canto, o totem com o tablet "Casa Aura", que mostra tudo o que está ligado no espaço.',
      dl=[('Medida', '3600 × 3000 mm, altura livre de 2730 mm, piso elevado de 20 mm'), ('Testeira', 'Azul MarGirius #16213b, 600 mm, letra caixa retroiluminada e "Mais que elétrica. Humana."'),
          ('Fundo', 'Ripado com TV de 55" e aura em letra caixa; 4 superfícies com a Aura instalada'),
          ('Lateral', 'Galeria de parede de 1520 × 225 × 1950 mm: 36 placas e 135 caixas'),
          ('Experiência', 'Totem com tablet, cenas de luz, aparador com a maleta e o Aura Essencial'), ('Onde', 'Home center, revenda premium e showroom')],
      fotos=('SHOP', None)),
]


def converte():
    log = {}
    for P in PECAS:
        k = P['k']; d = os.path.join(M, k); os.makedirs(d, exist_ok=True); inf = {}
        if P.get('giro'): inf['giro'] = quadros(os.path.join(AN, P['giro'][0]), k, 'g', P['giro'][1], P['giro'][2])
        if P.get('ilha'): inf['ilha'] = quadros(os.path.join(AN, P['ilha'][0]), k, 'i', P['ilha'][1], P['ilha'][2])
        if P.get('toque'): inf['video'] = video(os.path.join(EV, P['toque'][0]), P['toque'][0])
        pasta, ordem = P['fotos']
        gr = []
        if P.get('grupos'):
            fs = []
            for g, nm, cods in P['grupos']:
                novos = [f for f in fotos_de(pasta, cods, extra=False) if f not in fs]
                fs += novos; gr += [g] * len(novos)
        else:
            fs = fotos_shop() if k == 'shop' else fotos_de(pasta, ordem)
        with open(os.path.join(d, 'grupos.json'), 'w') as fh: json.dump(gr, fh)
        W, H = (1600, 900) if P.get('largo') else (1200, 960)
        for f in glob.glob(os.path.join(d, 'f[0-9]*.webp')): os.remove(f)
        for i, f in enumerate(fs): foto(f, os.path.join(d, 'f%d.webp' % i), W, H)
        inf['fotos'] = [os.path.basename(f) for f in fs]
        log[k] = inf
    # planta do espaço, KV e capa
    p = os.path.join(O, 'SHOP', 'SHOP-S8-PLANTA.png')
    if os.path.exists(p): foto(p, os.path.join(M, 'planta.webp'), 1000, 875, prev=False)
    kv = os.path.join(JOB, 'KV', '75LAB-MARGIRIUS-KV-LINHA-AURA.psd')
    if os.path.exists(kv): foto(kv, os.path.join(M, 'kv.webp'), 1920, 1080, q=88, prev=False)
    capas = sorted(glob.glob(os.path.join(JOB, 'PEÇAS', 'ESTUDOS', '*CAPA*')) + glob.glob(os.path.join(JOB, 'PEÇAS', 'ESTUDOS', '*capa*')))
    capas = [c for c in capas if os.path.splitext(c)[1].lower() in ('.psd', '.png', '.jpg', '.jpeg', '.tif', '.tiff', '.webp')]
    log['capa'] = os.path.basename(capas[-1]) if capas else 'provisória (KV)'
    if capas: foto(capas[-1], os.path.join(M, 'capa.webp'), 1920, 1080, q=88, prev=False)
    elif os.path.exists(kv): foto(kv, os.path.join(M, 'capa.webp'), 1920, 1080, q=88, prev=False)
    print(json.dumps(log, ensure_ascii=False, indent=1))
    return log


def n_q(k, letra): return len(glob.glob(os.path.join(M, k, '%s[0-9][0-9][0-9].webp' % letra)))
def n_f(k): return len(glob.glob(os.path.join(M, k, 'f[0-9].webp')) + glob.glob(os.path.join(M, k, 'f[0-9][0-9].webp')))


def html_peca(P, total):
    k = P['k']; ng, ni, nf = n_q(k, 'g'), n_q(k, 'i'), n_f(k)
    vid = 'assets/video/' + P['toque'][0] if P.get('toque') and os.path.exists(os.path.join(V, P['toque'][0])) else ''
    modos = []
    if ng: modos.append(('giro', 'Giro', 'g', ng))
    if ni: modos.append(('ilha', 'Ilha 360', 'i', ni))
    if vid: modos.append(('video', P['toque'][1], '', 0))
    gj = os.path.join(M, k, 'grupos.json')
    gr = json.load(open(gj)) if P.get('grupos') and os.path.exists(gj) else []
    gr = gr[:nf] if len(gr) >= nf else []
    if nf and gr:
        for g, nm, cods in P['grupos']:
            if g in gr: modos.append(('fotos', nm, '', nf, g))
    elif nf: modos.append(('fotos', 'Fotos', '', nf))
    bts = ''.join('<button class="m6-bt%s" data-modo="%s"%s>%s</button>' % (' on' if i == 0 else '', md[0], ' data-grupo="%s"' % md[4] if len(md) > 4 else '', md[1]) for i, md in enumerate(modos))
    seqs = ''.join('<div class="m6-seq" data-modo="%s" data-base="assets/mg/%s/%s" data-n="%d" data-loop></div>' % (m, k, l, n) for m, nm, l, n, *_ in modos if l)
    ths = ''.join('<button class="m6-th%s"%s data-src="assets/mg/%s/f%d.webp"><img src="assets/mg/%s/f%d-p.webp" alt="" loading="lazy"></button>' % (' on' if i == 0 else '', ' data-grupo="%s"' % gr[i] if gr else '', k, i, k, i) for i in range(nf))
    v = '<video class="m6-vid" data-src="%s" muted playsinline loop preload="none"></video>' % vid if vid else ''
    dl = ''.join('<dt>%s</dt><dd>%s</dd>' % (a, b) for a, b in P['dl'])
    g0 = 'assets/mg/%s/g000.webp' % k if ng else ('assets/mg/%s/f0.webp' % k if nf else 'assets/mg/kv.webp')
    vazio = '' if modos else '<div class="mg-vazio"><b>Em produção</b><span>As artes chegaram e o 3D está renderizando.</span></div>'
    roteiro = '%s. %s %s' % (P['nome'], P['txt'], ' '.join('%s: %s.' % (a, b[0].lower() + b[1:]) for a, b in P['dl'][:3]))
    return f'''
  <!-- Peça {P['n']} · {P['nome']} (gerada por fonte/mg.py) -->
  <section class="tela ap ap3d mg-peca{' mg-largo' if P.get('largo') else ''}" data-tela="{k}" data-parte="{P['parte']}" data-titulo="{P['tag']} · {P['nome']}" data-capitulo="As peças">
    <div class="marcas"><div class="par"><img class="bd" src="assets/marca/MARGIRIUS_WORDMARK_BRANCO.svg" alt="MarGirius"><span class="x">×</span><img class="lab" src="assets/logos/logo-lime.png" alt="Logo 75 LAB"></div><span class="ap-tag">Peça {P['n']} de {total:02d} · {P['tag']}</span></div>
    <div class="m6-palco anima d1" data-palco>
      <img class="m6-img" src="{g0}" alt="{P['nome']} em 3D" draggable="false">
      {v}{seqs}
      <div class="m6-fotos">{ths}</div>
      <div class="m6-dica"><svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7M21 4v5h-5"/></svg>Arraste para girar</div>
      <div class="m6-modos">{bts}</div>{vazio}
      <div class="m6-carga"><i></i></div>
    </div>
    <div class="m6-info">
      <span class="m6-gr anima">{P['grupo']}</span>
      <h2 class="anima d1">{P['nome']}, <em>{P['em']}</em></h2>
      <p class="anima d2">{P['txt']}</p>
      <dl class="m6-dl anima d3">{dl}</dl>
    </div>
    <p class="fonte">3D em escala real, com os produtos Aura modelados pelas medidas oficiais e a cor da marca conferida no render. Medidas confirmadas no projeto executivo.</p>
    <aside class="roteiro" hidden>{roteiro}</aside>
  </section>
'''


def html_enxoval():
    """as sete peças lado a lado, do balcão ao espaço; cada uma leva para a sua tela"""
    cs = ''
    for P in PECAS:
        k = P['k']; im = 'assets/mg/%s/f0-p.webp' % k if n_f(k) else 'assets/mg/kv.webp'
        cs += '<button class="mg-ex" data-ir="%s"><img src="%s" alt="" loading="lazy"><span class="n">%s</span><b>%s</b><span>%s</span></button>' % (
            k, im.replace('-p.webp', '.webp') if n_f(k) else im, P['n'], P['nome'], P['tag'])
    return f'''
  <!-- enxoval: as sete peças, do balcão ao espaço (gerada por fonte/mg.py) -->
  <section class="tela ap mg-enx" data-tela="enxoval" data-parte="1" data-titulo="O enxoval Aura" data-capitulo="Abertura">
    <div class="marcas"><div class="par"><img class="bd" src="assets/marca/MARGIRIUS_WORDMARK_BRANCO.svg" alt="MarGirius"><span class="x">×</span><img class="lab" src="assets/logos/logo-lime.png" alt="Logo 75 LAB"></div><span class="ap-tag">O enxoval</span></div>
    <div class="mg-enx-topo">
      <span class="ap-eb anima">Sete peças, uma linguagem</span>
      <h2 class="anima d1">Do balcão <em>ao shop in shop.</em></h2>
      <p class="lead anima d2">Seguimos a ordem do briefing e crescemos de escala: começa no balcão, passa pelo chão e pela gôndola, chega na mesa do arquiteto e termina num espaço inteiro.</p>
    </div>
    <div class="mg-ex-g anima d3">{cs}</div>
    <aside class="roteiro" hidden>São sete peças com uma linguagem só. Começamos pelos dois displays de balcão, o Essencial e o Galeria, passamos pela coluna galeria de chão, pela ponta de gôndola e pelo enxoval de gôndola, chegamos na maleta de especificação e terminamos no shop-in-shop Casa Aura.</aside>
  </section>
'''


def html():
    t = len(PECAS)
    (open(os.path.join(S, 's05-enxoval.html'), 'w')).write(html_enxoval())
    for f in glob.glob(os.path.join(S, 's1[0-9]-peca-*.html')): os.remove(f)
    for i, P in enumerate(PECAS):
        open(os.path.join(S, 's1%d-peca-%s.html' % (i, P['k'])), 'w').write(html_peca(P, t))
    print('telas de peça:', t, '· shop =', SHOP_VAR)


if __name__ == '__main__':
    if not SO_HTML: converte()
    html()
