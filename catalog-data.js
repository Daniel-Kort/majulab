/**
 * MAJÚ LAB 3D - CATÁLOGO OFICIAL EXTRAÍDO DOS PDFS
 * Todos os 40 produtos importados dos catálogos oficiais em PDF,
 * organizados inicialmente na categoria geral e prontos para receber
 * novas categorias, temas, campanhas e descontos pelo painel admin.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'maju_products_catalog';
  const CATALOG_VERSION_KEY = 'maju_catalog_version';
  const CATALOG_VERSION = '2026-11-pdf-v3';

  const OFFICIAL_CATALOG = [
    {
      id: 101,
      sku: 'ML3D-CAT-01',
      title: 'Estrela Sensorial',
      category: 'sensorial',
      oldPrice: 0,
      price: 25.00,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Bicolor Rosa & Lilás',
      variants: 'Cores variadas sob consulta',
      dimensions: '',
      theme: 'estrela',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/estrela-sensorial.jpg',
      desc: 'Estrela geométrica em espiral com movimento tátil relaxante para estimulação e foco.'
    },
    {
      id: 102,
      sku: 'ML3D-CAT-02',
      title: 'Kit Macarrão',
      category: 'sensorial',
      oldPrice: 0,
      price: 150.00,
      badge: 'KIT',
      status: 'pronta_entrega',
      filament: 'PLA Multicores de fonte renovável',
      variants: 'Kit com caixinha, molho, macarrão, carne, tomate e garfo',
      dimensions: '',
      theme: 'cubo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/kit-macarrao-sensorial.jpg',
      desc: 'Kit lúdico completo de comidinha em impressão 3D com massa, molho, acompanhamentos e utensílios.'
    },
    {
      id: 103,
      sku: 'ML3D-CAT-03',
      title: 'Varinha Polvo',
      category: 'sensorial',
      oldPrice: 0,
      price: 19.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Azul, Branco, Laranja & Amarelo',
      variants: 'Cores personalizadas',
      dimensions: '',
      theme: 'circulo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/varinha-polvo.jpg',
      desc: 'Varinha em espiral com polvinho deslizante e estrela no topo para coordenação visual e motora.'
    },
    {
      id: 104,
      sku: 'ML3D-CAT-04',
      title: 'Bailarinas',
      category: 'sensorial',
      oldPrice: 0,
      price: 25.00,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Rosa / Lilás',
      variants: 'Rosa | Lilás',
      dimensions: '',
      theme: 'estrela',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/bailarinas.jpg',
      desc: 'Bailarinas articuladas com saia em anéis concêntricos retráteis em impressão 3D.'
    },
    {
      id: 105,
      sku: 'ML3D-CAT-05',
      title: 'Estrela Flexível',
      category: 'sensorial',
      oldPrice: 0,
      price: 29.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Lilás Articulado',
      variants: 'Lilás e outras cores',
      dimensions: '',
      theme: 'estrela',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/estrela-flexivel.jpg',
      desc: 'Estrela malhada totalmente articulada e flexível ao toque.'
    },
    {
      id: 106,
      sku: 'ML3D-CAT-06',
      title: 'Cubo Infinito',
      category: 'sensorial',
      oldPrice: 0,
      price: 14.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Arco-íris / Bicolor / Pink',
      variants: 'Arco-íris | Bicolor | Pink Metálico',
      dimensions: '',
      theme: 'cubo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/cubo-infinito.jpg',
      desc: 'Cubo infinito articulado em impressão 3D para concentração e estímulo tátil.'
    },
    {
      id: 107,
      sku: 'ML3D-CAT-07',
      title: 'Mini Estrela Giratória',
      category: 'sensorial',
      oldPrice: 0,
      price: 14.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Amarelo / Tiffany / Laranja',
      variants: 'Amarelo | Azul Tiffany | Laranja',
      dimensions: '',
      theme: 'estrela',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/mini-estrela-giratoria.jpg',
      desc: 'Mini estrela em espiral com haste giratória para movimento contínuo e coordenação fina.'
    },
    {
      id: 108,
      sku: 'ML3D-CAT-08',
      title: 'Dragão Articulado',
      category: 'sensorial',
      oldPrice: 0,
      price: 44.90,
      badge: 'DESTAQUE',
      status: 'pronta_entrega',
      filament: 'PLA Silk Bicolor Roxo & Vinho',
      variants: 'Acabamento bicolor silk',
      dimensions: '',
      theme: 'prisma',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/dragao-articulado.jpg',
      desc: 'Dragão 3D totalmente articulado com escamas detalhadas e movimento fluido.'
    },
    {
      id: 109,
      sku: 'ML3D-CAT-09',
      title: 'Cubo do Desafio',
      category: 'sensorial',
      oldPrice: 0,
      price: 14.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Amarelo & Azul Turquesa',
      variants: 'Bicolor Turquesa/Amarelo',
      dimensions: '',
      theme: 'cubo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/cubo-do-desafio.jpg',
      desc: 'Cubo geométrico dobrável e transformável para exploração espacial e coordenação.'
    },
    {
      id: 110,
      sku: 'ML3D-CAT-10',
      title: 'Desafio do Presente',
      category: 'educativo',
      oldPrice: 0,
      price: 35.00,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Multicores',
      variants: 'Tabuleiro + blocos + cartas de desafio',
      dimensions: '',
      theme: 'cubo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/desafio-do-presente.jpg',
      desc: 'Atividade lógica de sequenciamento e pareamento visual com blocos coloridos e cartelas.'
    },
    {
      id: 111,
      sku: 'ML3D-CAT-11',
      title: 'Quebra-Cabeça da Maçã',
      category: 'educativo',
      oldPrice: 0,
      price: 45.00,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Vermelho, Bege & Marrom',
      variants: 'Peça única desmontável em espiral',
      dimensions: '',
      theme: 'circulo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/quebra-cabeca-maca.jpg',
      desc: 'Quebra-cabeça 3D em formato de maçã com rosca interna e encaixe de camadas.'
    },
    {
      id: 112,
      sku: 'ML3D-CAT-12',
      title: 'Ligue 4',
      category: 'educativo',
      oldPrice: 0,
      price: 69.90,
      badge: 'DESTAQUE',
      status: 'pronta_entrega',
      filament: 'PLA Azul, Vermelho & Amarelo',
      variants: 'Tabuleiro dobrável com fichas vermelhas e amarelas',
      dimensions: '',
      theme: 'cubo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/ligue-4.jpg',
      desc: 'Clássico desafio de estratégia em 3D para trabalhar atenção, planejamento e raciocínio lógico.'
    },
    {
      id: 113,
      sku: 'ML3D-CAT-13',
      title: 'Contando Porcos',
      category: 'educativo',
      oldPrice: 0,
      price: 49.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Verde, Rosa & Marrom',
      variants: 'Tabuleiro + dado + porquinhos 3D',
      dimensions: '',
      theme: 'circulo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/jogo-contando-porcos.jpg',
      desc: 'Atividade de contagem e quantidades com porquinhos em 3D, tabuleiro e dado numérico.'
    },
    {
      id: 114,
      sku: 'ML3D-CAT-14',
      title: 'Dino Equilíbrio',
      category: 'educativo',
      oldPrice: 0,
      price: 34.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Multicores',
      variants: 'Base gangorra + conjunto de dinossauros',
      dimensions: '',
      theme: 'prisma',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/dino-equilibrio.jpg',
      desc: 'Conjunto de equilíbrio e coordenação motora fina com dinossauros coloridos sobre base gangorra.'
    },
    {
      id: 115,
      sku: 'ML3D-CAT-15',
      title: 'Direção e Cores',
      category: 'educativo',
      oldPrice: 0,
      price: 49.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Branco, Verde, Amarelo, Azul & Vermelho',
      variants: 'Tabuleiro 4x4 com peças giratórias de setas',
      dimensions: '',
      theme: 'cubo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/jogo-da-direcao.jpg',
      desc: 'Peça para trabalhar lateralidade, orientação espacial, direções e cores.'
    },
    {
      id: 116,
      sku: 'ML3D-CAT-16',
      title: 'Desafio das Garrafas',
      category: 'educativo',
      oldPrice: 0,
      price: 49.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Preto & Multicores',
      variants: 'Caixa fechada + 6 garrafinhas coloridas',
      dimensions: '',
      theme: 'cubo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/jogo-das-garrafas.jpg',
      desc: 'Desafio de memória e dedução lógica de cores com garrafinhas coloridas.'
    },
    {
      id: 117,
      sku: 'ML3D-CAT-17',
      title: 'Memória das Cenouras',
      category: 'educativo',
      oldPrice: 0,
      price: 59.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Bege, Laranja & Verde',
      variants: 'Base circular + cenouras + dado colorido',
      dimensions: '',
      theme: 'circulo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/memoria-das-cenouras.jpg',
      desc: 'Atividade de memória tátil e visual com cenouras encaixadas e dado de cores.'
    },
    {
      id: 118,
      sku: 'ML3D-CAT-18',
      title: 'Placa de Parafusos',
      category: 'educativo',
      oldPrice: 0,
      price: 49.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Multicores + Dourado',
      variants: 'Placa base + peças + parafusos + chave 3D',
      dimensions: '',
      theme: 'cubo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/placa-de-parafusos.jpg',
      desc: 'Atividade motora de rosquear e montar formas geométricas com chave de fenda e parafusos em 3D.'
    },
    {
      id: 119,
      sku: 'ML3D-CAT-19',
      title: 'Desafio das Cores',
      category: 'educativo',
      oldPrice: 0,
      price: 44.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Bege & Multicores',
      variants: 'Tabuleiro deslizante + gabarito de cores',
      dimensions: '',
      theme: 'cubo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/desafio-das-cores.jpg',
      desc: 'Tabuleiro deslizante para reproduzir sequências de cores estimulando planejamento e atenção.'
    },
    {
      id: 120,
      sku: 'ML3D-CAT-20',
      title: 'Poço do Castelo',
      category: 'educativo',
      oldPrice: 0,
      price: 69.90,
      badge: 'DESTAQUE',
      status: 'pronta_entrega',
      filament: 'PLA Madeira, Azul & Vermelho',
      variants: 'Castelo Medieval + esferas + lançadores (4+ anos)',
      dimensions: '',
      theme: 'prisma',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/poco-do-castelo.jpg',
      desc: 'Castelo de Medieval: atividade de estratégia, foco, coordenação motora fina e socialização com lançadores inclusos.'
    },
    {
      id: 121,
      sku: 'ML3D-CAT-21',
      title: 'Torre Parafuso',
      category: 'educativo',
      oldPrice: 0,
      price: 44.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Cinza & Blocos Multicores',
      variants: '3 eixos geométricos com porcas coloridas',
      dimensions: '',
      theme: 'prisma',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/torre-parafuso.jpg',
      desc: 'Torre com três formatos geométricos (círculo, quadrado e hexágono) para rosquear, empilhar e classificar cores.'
    },
    {
      id: 122,
      sku: 'ML3D-CAT-22',
      title: 'Feira das Frutas',
      category: 'educativo',
      oldPrice: 0,
      price: 79.90,
      badge: 'KIT',
      status: 'pronta_entrega',
      filament: 'PLA Branco & Frutas Coloridas',
      variants: 'Barraca Fruit Stand + roleta + pinça + caixote + frutas',
      dimensions: '',
      theme: 'cubo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/feira-das-frutas.jpg',
      desc: 'Conjunto completo Fruit Stand com pinça para trabalhar movimento de pinça, contagem, classificação e turnos.'
    },
    {
      id: 123,
      sku: 'ML3D-CAT-23',
      title: 'Soma dos Numerais',
      category: 'educativo',
      oldPrice: 0,
      price: 44.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Multicores',
      variants: 'Blocos proporcionais de 1 a 10 com estojo',
      dimensions: '',
      theme: 'cubo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/soma-dos-numerais.jpg',
      desc: 'Blocos numéricos proporcionais de 1 a 10 em 3D que permitem visualizar somas e equivalências pelo tamanho das peças.'
    },
    {
      id: 124,
      sku: 'ML3D-CAT-24',
      title: 'Mini Tabuleiro X e O',
      category: 'educativo',
      oldPrice: 0,
      price: 14.90,
      badge: 'CHAVEIRO',
      status: 'pronta_entrega',
      filament: 'PLA Azul / Verde Limão',
      variants: 'Azul | Verde Limão (modelo chaveiro)',
      dimensions: '',
      theme: 'cubo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/mini-jogo-da-velha.jpg',
      desc: 'Mini tabuleiro portátil X e O com argola de chaveiro e peças giratórias.'
    },
    {
      id: 125,
      sku: 'ML3D-CAT-25',
      title: 'Treino de Cadarço',
      category: 'terapeutico',
      oldPrice: 0,
      price: 35.00,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Vermelho & Branco + Cadarço',
      variants: 'Tênis 3D com cadarço',
      dimensions: '',
      theme: 'prisma',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/treino-de-cadarco.jpg',
      desc: 'Tênis em impressão 3D para treino de autonomia infantil, coordenação bimanual e amarração de cadarço.'
    },
    {
      id: 126,
      sku: 'ML3D-CAT-26',
      title: 'Dino Esqueleto',
      category: 'terapeutico',
      oldPrice: 0,
      price: 30.00,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Bicolor Azul & Roxo',
      variants: 'Esqueleto articulado 3D',
      dimensions: '',
      theme: 'prisma',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/dino-esqueleto.jpg',
      desc: 'Dinossauro esqueleto articulado ideal para estimulação tátil e imaginação.'
    },
    {
      id: 127,
      sku: 'ML3D-CAT-27',
      title: 'Ligue Alfabeto',
      category: 'terapeutico',
      oldPrice: 0,
      price: 44.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Branco, Azul, Verde, Amarelo & Laranja',
      variants: 'Tabuleiro de pinos + hastes + cartelas de letras',
      dimensions: '',
      theme: 'cubo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/ligue-alfabeto.jpg',
      desc: 'Peça para alfabetização tátil e formação de letras por encaixe em pinos.'
    },
    {
      id: 128,
      sku: 'ML3D-CAT-28',
      title: 'Hambúrguer',
      category: 'terapeutico',
      oldPrice: 0,
      price: 49.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Multicores',
      variants: 'Camadas empilháveis/rosqueáveis em 3D',
      dimensions: '',
      theme: 'circulo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/hamburguer.jpg',
      desc: 'Hambúrguer 3D desmontável com pão, alface, tomate, queijo e carne para coordenação motora e sequenciamento.'
    },
    {
      id: 129,
      sku: 'ML3D-CAT-29',
      title: 'Kit Rolinhos',
      category: 'terapeutico',
      oldPrice: 0,
      price: 29.90,
      badge: 'KIT',
      status: 'pronta_entrega',
      filament: 'PLA Azul, Vermelho & Amarelo',
      variants: 'Kit com 3 cilindros texturizados (letras/números/formas)',
      dimensions: '',
      theme: 'circulo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/kit-rolinhos.jpg',
      desc: 'Kit com 3 rolinhos carimbo em alto-relevo para massinha, estimulação tátil e grafomotricidade.'
    },
    {
      id: 130,
      sku: 'ML3D-CAT-30',
      title: 'Spinner Tabuada',
      category: 'terapeutico',
      oldPrice: 0,
      price: 69.90,
      badge: 'KIT',
      status: 'pronta_entrega',
      filament: 'PLA Preto & Discos Multicores',
      variants: 'Estojo completo com discos giratórios de multiplicação',
      dimensions: '',
      theme: 'circulo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/spinner-tabuada.jpg',
      desc: 'Conjunto com estojo e discos giratórios em 3D para fixação lúdica e tátil da tabuada.'
    },
    {
      id: 131,
      sku: 'ML3D-CAT-31',
      title: 'Kit Pinças',
      category: 'terapeutico',
      oldPrice: 0,
      price: 19.90,
      badge: 'KIT',
      status: 'pronta_entrega',
      filament: 'PLA Amarelo, Azul & Vermelho',
      variants: 'Kit com 3 pinças ergonômicas (inclui jacarezinho)',
      dimensions: '',
      theme: 'prisma',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/kit-pincas.jpg',
      desc: 'Trio de pinças ergonômicas em 3D para fortalecimento da musculatura da mão e pré-escrita.'
    },
    {
      id: 132,
      sku: 'ML3D-CAT-32',
      title: 'Kit Pinturinha',
      category: 'terapeutico',
      oldPrice: 0,
      price: 9.90,
      badge: 'PERSONALIZÁVEL',
      status: 'sob_encomenda',
      filament: 'PLA Branco & Preto',
      variants: 'Princesa e Carruagem | Príncipe e Cavalinho | Tema personalizado',
      dimensions: '',
      theme: 'cubo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/kit-pinturinha.jpg',
      desc: 'Kit criativo com peças em 3D para colorir, mini paleta de tintas e pincel. Personalizamos com o tema de sua preferência.'
    },
    {
      id: 133,
      sku: 'ML3D-CAT-33',
      title: 'Presépio Verdadeiro',
      category: 'natal',
      oldPrice: 0,
      price: 69.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Areia / Pérola & Verde Musgo',
      variants: 'Acompanha base canelada, Sagrada Família, árvore e vela LED',
      dimensions: '20 cm (comprimento) x 15 cm (altura)',
      theme: 'prisma',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/natal-presepio-verdadeiro.jpg',
      desc: 'Presépio em impressão 3D com base canelada, Sagrada Família, árvore com estrela e vela iluminada. Medidas: 20 cm x 15 cm.'
    },
    {
      id: 134,
      sku: 'ML3D-CAT-34',
      title: 'Presépio Ore e Confie',
      category: 'natal',
      oldPrice: 0,
      price: 79.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Verde Musgo, Branco & Dourado',
      variants: 'Bandeja canelada verde com letreiro ORE e confie, árvore e vela',
      dimensions: '20 cm (comprimento) x 15 cm (altura)',
      theme: 'prisma',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/natal-presepio-jesus.jpg',
      desc: 'Conjunto decorativo com bandeja canelada verde, letreiro "ORE e confie", imagem de Jesus, árvore e vela. Medidas: 20 cm x 15 cm.'
    },
    {
      id: 135,
      sku: 'ML3D-CAT-35',
      title: 'Cenário Decorativo Festivo',
      category: 'natal',
      oldPrice: 0,
      price: 69.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Vermelho, Verde & Branco',
      variants: 'Bandeja vermelha + boneco + árvore + floco de neve + letreiro',
      dimensions: '',
      theme: 'prisma',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/natal-feliz-natal.jpg',
      desc: 'Cenário decorativo em 3D com bandeja canelada vermelha, árvore, floco de neve e letreiro em relevo.'
    },
    {
      id: 136,
      sku: 'ML3D-CAT-36',
      title: 'Bandeja Fé - Ore e Confie (Jesus)',
      category: 'natal',
      oldPrice: 0,
      price: 59.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Branco & Marrom Café',
      variants: 'Bandeja branca + letreiro ORE e confie + Jesus na cadeira de balanço',
      dimensions: '',
      theme: 'cubo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/natal-de-fe-jesus.jpg',
      desc: 'Peça afetiva com bandeja canelada branca, placa "ORE e confie" e imagem de Jesus sentado na cadeira de balanço.'
    },
    {
      id: 137,
      sku: 'ML3D-CAT-37',
      title: 'Bandeja Fé - Ore e Confie (Nossa Senhora)',
      category: 'natal',
      oldPrice: 0,
      price: 59.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Branco, Marrom & Azul',
      variants: 'Bandeja branca + letreiro ORE e confie + Nossa Senhora + vela',
      dimensions: '',
      theme: 'cubo',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/natal-de-fe-nossa-senhora.jpg',
      desc: 'Peça afetiva com bandeja canelada branca, placa "ORE e confie", imagem de Nossa Senhora e vela decorativa canelada.'
    },
    {
      id: 138,
      sku: 'ML3D-CAT-38',
      title: 'Conjunto Decorativo com Vela e Árvore',
      category: 'natal',
      oldPrice: 0,
      price: 69.90,
      badge: '3D',
      status: 'pronta_entrega',
      filament: 'PLA Marrom Café & Verde Floresta',
      variants: 'Bandeja marrom + árvore + vela + Jesus na cadeira de balanço',
      dimensions: '',
      theme: 'prisma',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/natal-sobre-jesus.jpg',
      desc: 'Conjunto decorativo com bandeja canelada marrom, árvore em camadas, vela luminosa e Jesus na cadeira de balanço.'
    },
    {
      id: 139,
      sku: 'ML3D-CAT-39',
      title: 'Árvore da Família Personalizada',
      category: 'natal',
      oldPrice: 0,
      price: 89.90,
      badge: 'PERSONALIZÁVEL',
      status: 'sob_encomenda',
      filament: 'PLA Branco, Verde, Vermelho & Areia',
      variants: 'Personalizada com os nomes da sua família',
      dimensions: '',
      theme: 'prisma',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/natal-arvore-da-familia.jpg',
      desc: 'Árvore da Família personalizada em 3D com os nomes desejados, acompanhada da Sagrada Família e porta-vela.'
    },
    {
      id: 140,
      sku: 'ML3D-CAT-40',
      title: 'Presépio Completo com Arco',
      category: 'natal',
      oldPrice: 0,
      price: 99.90,
      badge: 'PREMIUM',
      status: 'pronta_entrega',
      filament: 'PLA Areia / Madeira Clara',
      variants: 'Presépio completo com arco, estrela, Sagrada Família, Reis Magos e animais',
      dimensions: '',
      theme: 'prisma',
      image: 'https://nyujlmquuasqngjzyeoa.supabase.co/storage/v1/object/public/product-images/natal-presepio-de-natal.jpg',
      desc: 'Presépio completo em base canelada dupla com arco decorado, estrela, Sagrada Família, Três Reis Magos, ovelhas e burrinho.'
    }
  ];

  function getCatalog() {
    const saved = global.localStorage.getItem(STORAGE_KEY);
    const savedVersion = global.localStorage.getItem(CATALOG_VERSION_KEY);

    if (saved && savedVersion === CATALOG_VERSION) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {
        // fallback para seed oficial
      }
    }

    const seeded = OFFICIAL_CATALOG.map(item => Object.assign({}, item));
    saveCatalog(seeded);
    return seeded;
  }

  function saveCatalog(items) {
    global.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    global.localStorage.setItem(CATALOG_VERSION_KEY, CATALOG_VERSION);
  }

  function resetCatalog() {
    const seeded = OFFICIAL_CATALOG.map(item => Object.assign({}, item));
    saveCatalog(seeded);
    return seeded;
  }

  function getSupabaseApi() {
    return global.MAJU_SUPABASE && global.MAJU_SUPABASE.isEnabled() ? global.MAJU_SUPABASE : null;
  }

  async function syncFromSupabase(autoSeedIfEmpty = false) {
    const sb = getSupabaseApi();
    if (!sb) return getCatalog();

    const remote = await sb.fetchProducts();
    if (!Array.isArray(remote)) return getCatalog();

    if (remote.length === 0) {
      if (autoSeedIfEmpty && !global.localStorage.getItem('maju_sb_products_seeded')) {
        const seeded = OFFICIAL_CATALOG.map(item => Object.assign({}, item));
        const res = await sb.replaceAllProducts(seeded);
        if (res.ok) {
          global.localStorage.setItem('maju_sb_products_seeded', '1');
          saveCatalog(seeded);
          return seeded;
        }
      }
      if (global.localStorage.getItem('maju_sb_products_seeded')) {
        saveCatalog([]);
        return [];
      }
      return getCatalog();
    }

    global.localStorage.setItem('maju_sb_products_seeded', '1');
    saveCatalog(remote);
    return remote;
  }

  async function saveProductRemote(product) {
    const sb = getSupabaseApi();
    if (!sb) return { ok: true, product };
    const res = await sb.upsertProduct(product);
    if (res.ok) {
      global.localStorage.setItem('maju_sb_products_seeded', '1');
    }
    return res;
  }

  async function deleteProductRemote(id) {
    const sb = getSupabaseApi();
    if (!sb) return { ok: true };
    return await sb.deleteProduct(id);
  }

  async function resetCatalogRemote() {
    const seeded = resetCatalog();
    const sb = getSupabaseApi();
    if (!sb) return { ok: true, products: seeded };
    const res = await sb.replaceAllProducts(seeded);
    if (!res.ok) return res;
    global.localStorage.setItem('maju_sb_products_seeded', '1');
    return { ok: true, products: seeded };
  }

  global.MAJU_CATALOG_DATA = {
    STORAGE_KEY,
    CATALOG_VERSION,
    OFFICIAL_CATALOG,
    getCatalog,
    saveCatalog,
    resetCatalog,
    syncFromSupabase,
    saveProductRemote,
    deleteProductRemote,
    resetCatalogRemote
  };
})(window);
