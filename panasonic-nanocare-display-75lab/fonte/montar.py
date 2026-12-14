# -*- coding: utf-8 -*-
"""PAN003 · monta a apresentação do display de balcão Panasonic nanocare sobre o deck da agência
(base: bombril-carnaval-75lab, que vem do bombril-cadeirinha-75lab; telas institucionais da 75 LAB em fonte/inst.html).
Gera index.html (abre direto no navegador) e artifact.html (página para publicar como Artifact).
Uso: python3 fonte/montar.py <index.html de referência com os ícones do deck>"""
import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
REF = open(sys.argv[1], encoding='utf-8').read()
ICONES = REF[REF.index('<svg width="0" height="0"'):REF.index('</svg>') + 6]
TEM = lambda p: os.path.exists(os.path.join(ROOT, 'assets', p))
CAPS = [('01', 'A ideia'), ('02', 'O display'), ('03', 'As versões'), ('04', 'Do 3D à loja'), ('05', 'Por que a 75 LAB')]
NC = len(CAPS)
def trilha(at): return '<div class="trilha-cap anima d4" data-atual="%s">%s</div>' % (at, ''.join('<span data-c="%s">%s<b>%s</b></span>' % (n, n, t) for n, t in CAPS))
def cap(n, tit, lead, itens):
    return '''<section id="cap-%s" class="tela s-cap" data-tema="lime" data-titulo="Capítulo %s · %s" data-cap="(%s) %s" data-capitulo="%s">
    <span class="num-cap sangra">%s</span>
    <div class="texto"><span class="eyebrow anima"><b>Capítulo %s</b> de %02d</span><h2 class="anima d1">%s</h2><p class="lead anima d2">%s</p></div>
    <ol class="dentro anima d3">%s</ol>%s</section>''' % (n, n, tit, n, tit, n, n, n, NC, tit, lead, ''.join('<li><i>%02d</i>%s</li>' % (i + 1, t) for i, t in enumerate(itens)), trilha(n))
def fig(src, leg): return '<figure class="amplia" data-amplia="assets/img/%s.webp" data-legenda="%s" data-cursor="Ampliar"><img src="assets/img/%s.webp" alt="%s" loading="lazy"></figure>' % (src, leg, src, leg)
def core(id_, capn, tit, eyebrow, h2, lead, abas, ficha, tema='escuro'):
    """abas: [(rótulo, imagem ou ('vid', arquivo, poster), legenda)]"""
    bts = ''.join('<button data-aba="%d" class="%s" data-cursor="Ver"><i>%02d</i><b>%s</b></button>' % (i, 'on' if i == 0 else '', i + 1, a[0]) for i, a in enumerate(abas))
    pns = ''
    for i, (rot, src, leg) in enumerate(abas):
        if isinstance(src, tuple): m = '<figure><video src="assets/vid/%s.mp4" poster="assets/img/%s.webp" muted loop playsinline preload="metadata" aria-label="%s"></video></figure>' % (src[1], src[2], rot)
        else: m = fig(src, rot)
        pns += '<div data-painel="%d" class="%s">%s<p>%s</p></div>' % (i, 'on' if i == 0 else '', m, leg)
    fc = ''.join('<dt>%s</dt><dd>%s</dd>' % f for f in ficha)
    return '''<section id="%s" class="tela s-core n" data-tema="%s" data-titulo="%s" data-cap="%s">
    <div class="caixa"><div class="gr-core">
      <div class="txt-core"><span class="eyebrow anima">%s</span><h2 class="anima">%s</h2><p class="lead anima d1">%s</p>
        <div class="abas-b vers anima d2">%s</div>
        <dl class="ficha-core anima d3">%s</dl></div>
      <div class="paineis foto-core anima dir d1">%s</div>
    </div></div></section>''' % (id_, tema, tit, capn, eyebrow, h2, lead, bts, fc, pns)
T = []
# ---------------------------------------------------------------- capa
MQ = ''.join('<span>%s</span>' % t for t in ['Panasonic nanocare', 'Tecnologia em evidência', 'Atrair', 'Explicar', 'Converter', 'Uma experiência de marca no balcão'] * 3)
T.append('''<section id="capa" class="tela s-capa ativa" data-tema="foto" data-titulo="Capa" data-cap="">
    <div class="foto sangra" role="img" aria-label="Display de balcão Panasonic nanocare aceso"></div><div class="veu sangra"></div>
    <div class="texto">
      <span class="eyebrow anima"><b>(Display de balcão)</b> Panasonic nanocare · EH-NA6A</span>
      <h1 class="anima d1">Tecnologia<br>em <span class="brilha">evidência</span></h1>
      <p class="lead anima d2">Uma experiência de marca que traduz a tecnologia nanocare no ponto de venda<br>Criação e produção 75 LAB</p>
      <div class="acoes anima d3"><button class="botao cheio seta" data-ir="desafio" data-cursor="Ir">Começar</button><button class="botao seta" data-ir="impacto" data-cursor="Ver">Ver o display aceso</button></div>
    </div>
    <span class="rot sangra anima d4">75 LAB · Panasonic · Display de balcão · Nov/26</span>
    <div class="marquee sangra"><div>%s</div></div>
  </section>''' % MQ)
# ---------------------------------------------------------------- 01 · a ideia
T.append(cap('01', 'A ideia', 'Mais do que expor o secador: fazer a tecnologia nanocare aparecer no balcão.', ['O desafio', 'Tecnologia traduzida em design', 'Pensado para a jornada de compra']))
T.append('''<section id="desafio" class="tela v2-split n" data-tema="escuro" data-titulo="O desafio" data-cap="(01) A ideia">
  <div class="caixa"><div class="cn-kv">
    <div><span class="eyebrow anima"><b>O desafio</b> um expositor que venda tecnologia</span>
      <h2 class="anima">Não é um expositor de produto. <span class="t-lime">É uma experiência de marca.</span></h2>
      <p class="lead anima d1">Desenvolvemos uma solução de exposição que combina atratividade, sofisticação e comunicação tecnológica. Ela valoriza o secador e seus diferenciais no ponto de venda.</p>
      <ul class="cn-pontos anima d2">
        <li><b>Atrair</b>Formas orgânicas e iluminação em LED criam um ponto de atração no balcão.</li>
        <li><b>Explicar</b>Tela e chamadas contam, em poucos segundos, o que a tecnologia nanoe™ faz pelo cabelo.</li>
        <li><b>Converter</b>Produto e acessórios ficam à mão, organizados para ajudar na decisão de compra.</li>
      </ul></div>
    %s
  </div></div></section>''' % fig('premium-frente', 'Display Panasonic nanocare, versão Premium'))
T.append('''<section id="traducao" class="tela v2-split n" data-tema="claro" data-titulo="Tecnologia traduzida em design" data-cap="(01) A ideia">
  <div class="caixa"><span class="eyebrow anima"><b>Tecnologia traduzida em design</b></span><h2 class="anima">Quatro elementos <span class="onda t-teal">contam a nanocare.</span></h2>
    <div class="cn-4 anima d1">
      <div><div class="cn-fig"><img src="assets/img/el-circulos.webp" alt="Dois discos de acrílico" loading="lazy"></div><h3>Círculos</h3><p>Dois discos de acrílico formam o palco do secador. A forma redonda vem das partículas da tecnologia nanoe™.</p></div>
      <div><div class="cn-fig"><img src="assets/img/el-transparencia.webp" alt="Camadas de acrílico cristal" loading="lazy"></div><h3>Transparência</h3><p>Acrílico cristal em camadas. A peça fica leve e deixa o produto e a mensagem em primeiro plano.</p></div>
      <div><div class="cn-fig"><img src="assets/img/el-particulas.webp" alt="Partículas saindo da saída nanoe" loading="lazy"></div><h3>Partículas de água</h3><p>As partículas gravadas no acrílico nascem exatamente da saída nanoe do secador, como se ele estivesse ligado.</p></div>
      <div><div class="cn-fig"><img src="assets/img/el-luz.webp" alt="Halo de LED azul" loading="lazy"></div><h3>Luz</h3><p>LED azul nas bordas do acrílico e em volta da peça. A luz é o que chama o olhar a metros de distância.</p></div>
    </div></div></section>''')
T.append('''<section id="jornada" class="tela v2-split n" data-tema="escuro" data-titulo="A jornada de compra" data-cap="(01) A ideia">
  <div class="caixa"><span class="eyebrow anima"><b>Jornada de compra</b> uma função para cada parte da peça</span>
    <h2 class="anima">Da curiosidade <span class="t-lime">à decisão.</span></h2>
    <div class="pn-jornada anima d1">
      <div><i>01</i><h3>Atrair</h3><p>A luz azul e o volume da peça destacam o balcão de longe.</p><em>LED · formas orgânicas</em></div>
      <div><i>02</i><h3>Despertar</h3><p>O secador elevado, com as partículas saindo dele, provoca a pergunta: o que é nanocare?</p><em>Produto protagonista</em></div>
      <div><i>03</i><h3>Informar</h3><p>A tela demonstra a tecnologia e as chamadas do tampo explicam cada benefício.</p><em>Tela 7" · chamadas</em></div>
      <div><i>04</i><h3>Decidir</h3><p>Os três bicos, cada um no seu nicho, mostram a versatilidade e fecham a escolha.</p><em>Acessórios à mão</em></div>
    </div></div></section>''')
# ---------------------------------------------------------------- 02 · o display
T.append(cap('02', 'O display', 'Cada parte da peça foi desenhada com uma função de venda.', ['Impacto visual', 'Produto como protagonista', 'Comunicação dinâmica e educativa', 'Valorização dos acessórios', 'Percepção premium']))
T.append(core('impacto', '(02) O display', 'Impacto visual', 'Impacto visual', 'Aceso, vira <span class="t-lime">ponto de atração.</span>',
    'Design contemporâneo, com formas orgânicas e iluminação em LED. O halo azul contorna a peça, as bordas do acrílico acendem e o nome nanocare brilha no centro.',
    [('De frente', 'premium-frente', 'Halo azul em todo o contorno, acrílicos com a borda iluminada e o nome nanocare aceso.'),
     ('Giro de 180°', ('vid', 'giro', 'premium-3q-dir'), 'A peça vista de um lado ao outro, com o secador elevado no centro da cena.'),
     ('De lado', 'premium-3q-esq', 'A luz contorna a parede e o tampo e destaca a peça no balcão.')],
    [('Luz', 'LED azul em todo o contorno'), ('Marca', 'logo Panasonic vazado e aceso'), ('Energia', 'uma fonte de 12 V na tomada do balcão')]))
T.append(core('protagonista', '(02) O display', 'Produto como protagonista', 'Produto como protagonista', 'O secador elevado, <span class="t-lime">no centro da cena.</span>',
    'Posicionamento elevado e centralizado. O secador fica suspenso à frente do acrílico, na altura do olhar, e as partículas saem exatamente da saída nanoe.',
    [('Giro de 180°', ('vid', 'giro', 'premium-3q-dir'), 'A peça vista de um lado ao outro.'),
     ('Três quartos', 'premium-3q-dir', 'O secador apoiado em dois suportes de acrílico, com o bico direcionador encaixado.'),
     ('De perto', 'premium-acrilico', 'As partículas gravadas nascem da saída nanoe, no topo do secador.')],
    [('Produto', 'secador nanocare EH-NA6A em tamanho real'), ('Apoio', 'dois suportes de acrílico cristal'), ('Peça', '40 × 40,5 × 43,5 cm')]))
T.append(core('comunicacao', '(02) O display', 'Comunicação dinâmica e educativa', 'Comunicação dinâmica e educativa', 'Tela e chamadas <span class="t-lime">explicam a tecnologia.</span>',
    'Uma tela dedicada apresenta benefícios, diferenciais e demonstrações do produto. No tampo, chamadas curtas ensinam o que cada bico faz e o que a nanoe™ entrega.',
    [('Tela de 7"', 'premium-tela', 'Tela de 7 polegadas em pé, com vídeo em repetição.'),
     ('Chamadas do tampo', 'premium-tampo', 'Benefícios e o nome de cada bico, impressos no tampo.')],
    [('Tela', '7 polegadas, vídeo por cartão de memória'), ('Chamadas', 'hidrata e protege · 2x mais macios'), ('Selo', 'Japan Quality na frente da base')]))
T.append(core('acessorios', '(02) O display', 'Valorização dos acessórios', 'Valorização dos acessórios', 'Cada bico no seu lugar, <span class="t-lime">iluminado.</span>',
    'Exposição individualizada e organizada. Três nichos iluminados recebem o difusor, o direcionador e o bico de secagem rápida, cada um com o nome ao lado.',
    [('Os três nichos', 'premium-bicos', 'Difusor, direcionador e secagem rápida, cada um num nicho com luz.'),
     ('Vista esquerda', 'premium-3q-esq', 'Os bicos ficam na frente, ao alcance da mão.')],
    [('Nichos', '3, com fundo iluminado'), ('Encaixe', 'pelo mesmo encaixe do secador'), ('Leitura', 'nome de cada bico impresso ao lado')]))
T.append(core('premium', '(02) O display', 'Percepção premium', 'Percepção premium', 'Luz, volume e acabamento <span class="t-lime">de quem inova.</span>',
    'Azul leitoso brilhante, acrílico cristal em duas camadas e LED escondido. Iluminação, volumetria e acabamentos reforçam a inovação e a qualidade da marca.',
    [('O halo de LED', 'premium-led', 'A fita de LED fica escondida atrás da chapa clara. Só a luz aparece.'),
     ('Acrílico aceso', 'premium-acrilico', 'A luz entra pela base das chapas e acende as bordas e a gravação. As partículas nascem da saída nanoe do secador.'),
     ('Os três bicos', 'premium-bicos', 'Difusor, direcionador e secagem rápida, cada um num nicho iluminado com o nome ao lado.'),
     ('Por trás', 'premium-traseira', 'Tampa de acesso, chave liga e desliga e entrada da fonte.')],
    [('Caixa', 'acrílico azul leitoso brilhante'), ('Frente', 'chapa clara, cor Bege do guia de exposição'), ('Acrílicos', 'cristal de 6 mm, em duas camadas')]))
# ---------------------------------------------------------------- 03 · as versões
T.append(cap('03', 'As versões', 'A mesma presença em três níveis de investimento.', ['Premium', 'Medium', 'LowCost', 'Lado a lado']))
T.append(core('versoes', '(03) As versões', 'Três versões', 'Três versões da mesma peça', 'Três investimentos, <span class="t-teal">a mesma presença.</span>',
    'A estrutura não muda. O que muda é a quantidade de tecnologia embarcada: luz e tela na Premium, só tela na Medium, só impressão na LowCost.',
    [('Premium', 'premium-frente', 'LED em todo o contorno, acrílicos acesos e tela de 7 polegadas.'),
     ('Medium', 'medium-frente', 'Sem LED. A arte do acrílico é impressa em azul e a tela é a única luz da peça.'),
     ('LowCost', 'lowcost-frente', 'Sem LED e sem tela. No lugar da tela, o benefício vai impresso em azul.')],
    [('Estrutura', 'igual nas três versões'), ('Medidas', '40 × 40,5 × 43,5 cm (L × P × A)'), ('Cotação', '10, 50, 100 e 200 unidades de cada')], tema='claro'))
T.append('''<section id="comparativo" class="tela v2-split n" data-tema="claro" data-titulo="Lado a lado" data-cap="(03) As versões">
  <div class="caixa"><span class="eyebrow anima"><b>Lado a lado</b></span><h2 class="anima">O que <span class="onda t-teal">cada versão entrega.</span></h2>
    <table class="pn-tab anima d1">
      <thead><tr><th scope="col">Versão</th><th scope="col">Iluminação</th><th scope="col">Tela</th><th scope="col">Arte do acrílico</th><th scope="col">Logo Panasonic</th><th scope="col">Energia</th></tr></thead>
      <tbody>
        <tr><th scope="row">Premium</th><td><b>LED azul</b> no contorno, nos acrílicos e nos nichos</td><td><b>7 polegadas</b>, com vídeo</td><td>Gravada a laser e acesa</td><td>Vazado e aceso</td><td>Fonte de 12 V</td></tr>
        <tr><th scope="row">Medium</th><td class="nao">Sem LED</td><td><b>7 polegadas</b>, com vídeo</td><td>Impressa em azul</td><td>Branco, sem luz</td><td>Fonte para a tela</td></tr>
        <tr><th scope="row">LowCost</th><td class="nao">Sem LED</td><td class="nao">Sem tela: benefício impresso</td><td>Impressa em azul</td><td>Branco, sem luz</td><td class="nao">Não usa</td></tr>
      </tbody></table>
    <div class="pn-trio anima d2">
      <div>%s</div><div>%s</div><div>%s</div>
    </div></div></section>''' % (fig('premium-3q-esq', 'Versão Premium'), fig('medium-3q-esq', 'Versão Medium'), fig('lowcost-3q-esq', 'Versão LowCost')))
# ---------------------------------------------------------------- 04 · do 3D à loja
T.append(cap('04', 'Do 3D à loja', 'A peça já nasce pensada para ser fabricada, ligada e reposta.', ['Como é construída', 'Proteção antifurto', 'Próximos passos']))
T.append('''<section id="construcao" class="tela v2-split n" data-tema="escuro" data-titulo="Como é construída" data-cap="(04) Do 3D à loja">
  <div class="caixa"><div class="cn-kv inv">
    %s
    <div><span class="eyebrow anima"><b>Construção</b> desenhada para produzir</span>
      <h2 class="anima">Simples por dentro, <span class="t-lime">marcante por fora.</span></h2>
      <ul class="cn-pontos anima d1">
        <li><b>Secador firme</b>Dois suportes de acrílico abraçam o corpo do secador. Cada um é preso por um parafuso que atravessa os acrílicos e leva o peso para a caixa do fundo.</li>
        <li><b>Luz escondida</b>A fita de LED fica num vão de 7 mm atrás da chapa clara. Os acrílicos acendem por perfis de alumínio dentro da base.</li>
        <li><b>Uma tomada só</b>Uma fonte de 12 V alimenta tudo. A chave e a entrada ficam atrás, com tampa de acesso para manutenção.</li>
      </ul></div>
  </div></div></section>''' % fig('sem-secador-suportes', 'Os suportes do secador, sem o produto'))
# revisão de dezembro de 2026: antifurto por cabo de aço retrátil (secador e três bicos) e pezinhos de borracha na base
T.append(core('antifurto', '(04) Do 3D à loja', 'Proteção antifurto', 'Proteção antifurto', 'Pode pegar e testar. <span class="t-lime">Só não dá para levar.</span>',
    'O secador e os três bicos ficam presos ao display por cabos de aço retráteis, como nas bancadas de celular. Para levar uma peça, seria preciso carregar o display inteiro.',
    [('Tira e põe', ('vid', 'antifurto', 'antifurto-poster'), 'O cabo de aço acompanha o secador e os bicos e recolhe sozinho na volta. No vídeo ele está mais grosso que o real, só para aparecer.'),
     ('Laço no secador', 'antifurto-laco', 'Um laço de aço abraça o alto da pega e é travado por um bloco com parafuso. Mesmo com o fio de força cortado, o secador continua preso.'),
     ('Por dentro da base', 'antifurto-raiox', 'Um carretel com mola para cada peça, parafusado por dentro da base. Por fora aparece só um cabo fino.'),
     ('Pezinhos de borracha', 'antifurto-pes', 'Quatro pés de borracha apoiam o display. Ele não arrasta e não precisa ser parafusado no balcão.')],
    [('Peças presas', 'secador e os três bicos'), ('Cabo', 'aço retrátil, com carretel de mola'), ('Base', '4 pés de borracha, sem furar o balcão')]))
T.append('''<section id="passos" class="tela v2-split n" data-tema="claro" data-titulo="Próximos passos" data-cap="(04) Do 3D à loja">
  <div class="caixa"><span class="eyebrow anima"><b>Próximos passos</b></span><h2 class="anima">Da aprovação <span class="onda t-teal">ao balcão.</span></h2>
    <div class="v2-nums anima d1" style="grid-template-columns:repeat(4,1fr)">
      <div class="lime"><b>01</b><span>Escolha da versão</span><i>Premium, Medium ou LowCost, ou uma combinação por perfil de loja.</i></div>
      <div><b>02</b><span>Projeto executivo</span><i>Desenhos de fabricação, fixações, elétrica e lista de materiais.</i></div>
      <div><b>03</b><span>Cotação</span><i>Preços para 10, 50, 100 e 200 unidades de cada versão.</i></div>
      <div><b>04</b><span>Protótipo</span><i>Uma peça montada com o produto real, para ajuste fino antes do lote.</i></div>
    </div>
    <p class="v2-leg anima d2">As medidas do secador e dos bicos vieram das fotos e da ficha oficial. Com o produto em mãos, conferimos cada encaixe antes de fechar o executivo.</p></div></section>''')
T.append('''<section id="fim" class="tela s-capa fim" data-tema="foto" data-titulo="Fechamento" data-cap="">
    <div class="foto sangra" role="img" aria-label="Display Panasonic nanocare aceso"></div><div class="veu sangra"></div>
    <div class="texto"><span class="eyebrow anima"><b>(Fechamento)</b> Panasonic nanocare</span>
      <h1 class="anima d1">Tecnologia<br>que se <span class="brilha">vê</span></h1>
      <p class="lead anima d2">Um display que atrai, explica e ajuda a decidir<br>Do 3D ao balcão com a 75 LAB</p>
      <div class="acoes anima d3"><button class="botao cheio" data-ir="capa" data-cursor="Voltar">Voltar ao início</button><button class="botao seta" data-ir="versoes" data-cursor="Ver">Rever as versões</button></div></div>
    <div class="marquee sangra"><div>%s</div></div>
  </section>''' % MQ)
T.append(cap('05', 'Por que a 75 LAB', 'Quem somos e as provas de que a operação acontece.', ['Propósito e imprensa', 'Diferencial', 'Vantagens competitivas', 'Nossos números', 'Clientes', 'Cases de ponto de venda', 'Depoimentos em vídeo']))
def inst(arq):
    s = open(os.path.join(HERE, arq), encoding='utf-8').read()
    s = s.replace('Carnaval%20Bombril%202027', 'display%20Panasonic%20nanocare').replace('Bombril · Carnaval 2027 · concorrência de trade marketing · novembro de 2026', 'Panasonic nanocare · display de balcão · novembro de 2026')
    s = s.replace('(06) Por que a 75 LAB', '(05) Por que a 75 LAB')
    return ['<section ' + x for x in s.split('<section ')[1:]]
T += inst('inst.html')
ORDEM = ['capa', 'cap-01', 'desafio', 'traducao', 'jornada', 'cap-02', 'impacto', 'protagonista', 'comunicacao', 'acessorios', 'premium', 'cap-03', 'versoes', 'comparativo', 'cap-04', 'construcao', 'antifurto', 'passos', 'fim', 'cap-05', 'proposito', 'diferencial', 'vantagens', 'numeros', 'clientes', 'cases-pdv', 'depoimento', 'contato']
ID = lambda t: re.search(r'<section id="([^"]+)"', t).group(1)
assert sorted(ID(t) for t in T) == sorted(ORDEM), sorted(set(ID(t) for t in T) ^ set(ORDEM))
T.sort(key=lambda t: ORDEM.index(ID(t)))
def chrome(n): return '''  <header id="topo">
    <div class="marcas"><img class="alp m-escuro" src="assets/marcas/panasonic-branco.png" alt="Panasonic" style="height:26px"><img class="alp m-claro" src="assets/marcas/panasonic-azul.png" alt="Panasonic" style="height:26px"><span class="x">×</span><img class="lab m-escuro" src="assets/75lab-lime.png" alt="75 LAB"><img class="lab m-claro" src="assets/75lab-black.png" alt="75 LAB"></div>
    <div class="dir"><span class="cap" id="capTxt"></span><button id="btnSumario" data-sumario data-cursor="Abrir"><span><i></i><i></i><i></i></span>Sumário</button></div>
  </header>
  <footer id="rodape"><span class="assin">75 LAB · Panasonic nanocare · Display de balcão</span>
    <div class="nav"><button id="ant" aria-label="Tela anterior" data-cursor="Voltar">←</button><span id="cont">01 / %02d</span><button id="prox" aria-label="Próxima tela" data-cursor="Seguir">→</button></div></footer>
  <div id="prog"><i></i></div>
  <div id="wipe" class="wipeDuo"><img src="assets/75lab-black.png" alt="75 LAB"><i>×</i><img class="b" src="assets/marcas/panasonic-azul.png" alt="Panasonic" style="height:34px"></div>
  <nav id="sumario" aria-label="Sumário"><button class="botao mini fechar" data-cursor="Fechar">Fechar ✕</button><h2>Sumário · <span>Panasonic nanocare</span></h2><ol id="sumLista"></ol></nav>
  <div class="grao"></div>''' % n
POS = '''<div id="caixa" role="dialog" aria-label="Imagem ampliada"><button class="fechar" data-cursor="Fechar">Fechar ✕</button><img id="cxImg" alt=""><p id="cxTxt"></p></div>
<div id="cursor"></div><div id="anel"><span id="anelTxt"></span></div>
<div id="gire"><img src="assets/75lab-lime.png" alt="75 LAB"><div class="tel"></div><h3>Gire o celular</h3><p>A apresentação foi desenhada na horizontal. Deitado, o celular mostra a tela inteira.</p><button class="botao mini" id="verAssim">Ver assim mesmo</button></div>'''
HEAD = '''<title>Display Panasonic nanocare</title>
<meta name="description" content="Apresentação da 75 LAB para a Panasonic: display de balcão do secador nanocare, em três versões.">
<meta name="robots" content="noindex">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700;900&family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/deck.css"><link rel="stylesheet" href="assets/telas-base.css"><link rel="stylesheet" href="assets/v2.css"><link rel="stylesheet" href="assets/panasonic.css">'''
def corpo(TT): return ICONES + '\n<div id="wrap"><div id="stage" class="t-foto capa">\n' + '\n'.join(TT) + '\n' + chrome(len(TT)) + '\n</div></div>\n' + POS + '\n<script src="assets/deck.js"></script>\n<script src="assets/panasonic.js"></script>\n'
# Artifact: os depoimentos em vídeo só entram se os arquivos estiverem na pasta (a página não pode buscar vídeo de outro site)
IA = [t for t in inst('inst_art.html') if ID(t) != 'depoimento' or TEM('75lab/video/boticario.mp4')]
TA = [t for t in T if ID(t) in ORDEM[:ORDEM.index('cap-05') + 1]] + IA
# versão enxuta (02/12/2026): sem as capas de capítulo e sem as telas que repetiam conteúdo; em 14/12/2026 entrou a tela do antifurto
ENXUTA = ['capa', 'desafio', 'impacto', 'comunicacao', 'premium', 'versoes', 'comparativo', 'construcao', 'antifurto', 'passos', 'diferencial', 'numeros', 'clientes', 'contato']
TA = [t for t in TA if ID(t) in ENXUTA]
assert [ID(t) for t in TA] == ENXUTA, [ID(t) for t in TA]
if not TEM('75lab/video/boticario.mp4'): TA = [t.replace('<li><i>07</i>Depoimentos em vídeo</li>', '') if ID(t) == 'cap-05' else t for t in TA]
art = '<meta charset="utf-8">\n' + HEAD + '\n<style>html,body{height:100%;background:#030B22}</style>\n' + corpo(TA)
for bad in ('Bombril', 'Carnaval'): assert bad not in art, bad
open(os.path.join(ROOT, 'artifact.html'), 'w', encoding='utf-8').write(art)
# site: mesma lista de telas do Artifact (os vídeos de depoimento não estão nesta pasta)
full = '<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<link rel="icon" href="assets/75lab-lime.png">\n' + HEAD + '\n</head>\n<body>\n' + corpo(TA) + '</body>\n</html>\n'
for bad in ('Bombril', 'bombril', 'Carnaval', 'Cadeirinha', 'Assaí', 'Ypê', 'Panco', 'lantejoula'): assert bad not in full, bad
open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(full)
print(len(TA), 'telas no site e no Artifact,', len(full), 'bytes')
