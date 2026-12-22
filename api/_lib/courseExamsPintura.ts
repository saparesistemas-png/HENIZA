/**
 * Avaliações do curso de pintura da Art — gabarito só no servidor.
 * Banco de 15+ questões por seção (sorteia 5) e banco final de 30
 * estratificado por seção (sorteia 10, uma por seção), nota mínima
 * 60, certificado de conclusão só no fim (curso livre).
 */
import type { ExamQuestion } from './courseExams.js';

const q = (
  id: string, lessonId: string, stem: string, correct: string,
  wrong: [string, string, string], explanation: string
): ExamQuestion => {
  const opts = [correct, ...wrong];
  const rot = id.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 4;
  const options = [...opts.slice(rot), ...opts.slice(0, rot)];
  return { id, lessonId: `curso:${lessonId}`, stem, options,
    correctIndex: (4 - rot) % 4, explanation };
};

const PAINT_SECTION_BASE: ExamQuestion[][] = [
  [
    q('p01', 'pintura-1', 'Desenho de gesto serve principalmente para quê?', 'Capturar massa e movimento em poucos segundos, sem apagar', ['Detalhar cada fio do objeto', 'Substituir a pintura', 'Medir o papel'], 'Gesto é o esqueleto vivo antes do detalhe.'),
    q('p02', 'pintura-1', 'Quem desenha o símbolo guardado na cabeça, em vez da forma presente, tende a?', 'Repetir o mesmo desenho a vida inteira', ['Aprender a cada objeto', 'Acertar a proporção sempre', 'Pintar mais rápido'], 'Símbolo decorado não é observação.'),
    q('p03', 'pintura-2', 'Proporção no desenho é melhor entendida como?', 'Relação de tamanhos entre as partes', ['Tamanho absoluto em centímetros', 'Quantidade de detalhe', 'Espessura do lápis'], 'Medir relação com o lápis transforma palpite em conferência.'),
    q('p04', 'pintura-2', 'Desenhar o espaço negativo ajuda porque?', 'O vazio não tem símbolo decorado e corrige o objeto', ['Apaga o desenho', 'Economiza papel', 'Dispensa observação'], 'A forma do vazio denuncia o erro do objeto.'),
    q('p05', 'pintura-2', 'Na perspectiva simples, objetos mais distantes tendem a?', 'Ficar menores e mais altos no papel, rumo ao ponto de fuga', ['Ficar maiores e mais baixos', 'Mudar de cor obrigatoriamente', 'Sumir do desenho'], 'Convergência e escala criam a distância.'),
  ],
  [
    q('p06', 'pintura-3', 'Kit inicial de pintura com custo baixo deve priorizar?', 'Estudo possível hoje: papel, tinta barata, poucos pincéis e suporte preparado', ['A lista completa da loja de arte', 'Tela grande antes do estudo', 'Vinte bisnagas de uma vez'], 'Prática pede a compra certa, não o contrário.'),
    q('p07', 'pintura-3', 'Fundo em papelão ou MDF serve para?', 'Selar o suporte e impedir que ele sugue a tinta', ['Enfeitar a borda', 'Substituir a pintura', 'Aumentar o preço sozinho'], 'Suporte selado segura a cor e rende obra.'),
    q('p08', 'pintura-4', 'Solvente como aguarrás exige principalmente?', 'Ventilação real, pote fechado e distância de chama', ['Quarto fechado para não espalhar cheiro', 'Uso perto do fogão', 'Garrafa de bebida para guardar'], 'Solvente é inflamável e o vapor faz mal.'),
    q('p09', 'pintura-4', 'Pano com óleo ou verniz amontoado no lixo comum é perigoso porque?', 'Pode esquentar por oxidação e pegar fogo sozinho', ['Muda de cor', 'Atrai inseto apenas', 'Ocupa espaço'], 'Combustão espontânea é risco real de ateliê.'),
    q('p10', 'pintura-4', 'Com pigmentos que levam metais pesados, a regra básica é?', 'Ler o rótulo, usar luva, lavar as mãos e não comer pintando', ['Provar a tinta para conhecer', 'Lixar a seco sem máscara', 'Guardar perto da comida'], 'Branco de chumbo e cores de cádmio pedem respeito.'),
  ],
  [
    q('p11', 'pintura-5', 'Mistura de pigmento é subtrativa, o que significa que?', 'Juntar cores demais subtrai luz e escurece até o marrom', ['Juntar tudo clareia até o branco', 'Cor não mistura', 'Branco é obrigatório em tudo'], 'Na tinta, mistura apaga luz; por isso menos é mais.'),
    q('p12', 'pintura-5', 'Anotar a receita de cada mistura serve para?', 'Repetir a mesma cor amanhã e corrigir a que errou', ['Enfeitar o caderno', 'Gastar mais tinta', 'Esconder o método'], 'Cor repetível é cor profissional.'),
    q('p13', 'pintura-6', 'Misturar cores complementares produz?', 'Neutro colorido, útil para sombra viva sem preto puro', ['Branco puro', 'Cor mais saturada sempre', 'Transparência total'], 'Complementar neutraliza com vida.'),
    q('p14', 'pintura-6', 'Paleta limitada ajuda a pintura porque?', 'Todas as misturas conversam e a obra ganha unidade', ['Usa todas as cores da loja', 'Dispensa mistura', 'Apaga a sombra'], 'Poucas cores escolhidas viram família.'),
    q('p15', 'pintura-5', 'Cores quentes e frias numa paisagem costumam?', 'Quentes avançar e aquecer a luz; frias recuar e esfriar a sombra', ['Não fazer diferença', 'Só valer para aquarela', 'Proibir mistura'], 'Temperatura organiza emoção e espaço.'),
  ],
  [
    q('p16', 'pintura-7', 'Valor tonal é?', 'O quão clara ou escura a cor é, independente do matiz', ['O preço da tinta', 'A saturação máxima', 'O nome da cor'], 'Valor certo sustenta a forma mesmo em preto e branco.'),
    q('p17', 'pintura-7', 'Pintura chapada com cor bonita geralmente sofre de?', 'Valores errados, sem claro-escuro planejado', ['Cor demais', 'Papel grande demais', 'Assinatura pequena'], 'Trocar a cor não resolve; corrigir o valor resolve.'),
    q('p18', 'pintura-8', 'Sombra própria é?', 'O lado do objeto oposto à fonte de luz', ['A sombra no chão', 'O reflexo da mesa', 'O contorno desenhado'], 'Sombra projetada é a que cai na superfície.'),
    q('p19', 'pintura-8', 'Clarear a sombra para mostrar detalhe costuma?', 'Apagar o brilho da luz e achatar o volume', ['Melhorar sempre', 'Criar profundidade', 'Corrigir a proporção'], 'Sombra contida faz a luz brilhar.'),
    q('p20', 'pintura-8', 'Borda perdida na pintura serve para?', 'Fundir a forma ao fundo e guiar o olho ao ponto importante', ['Esconder erro de desenho sempre', 'Diminuir a obra', 'Trocar a cor'], 'Variar borda cria foco e respiro.'),
  ],
  [
    q('p21', 'pintura-9', 'Miniatura de composição serve para?', 'Testar arranjos de massa em minutos antes de pintar grande', ['Ser a obra final vendida', 'Detalhar cada folha', 'Gastar suporte caro'], 'Miniatura decide; tela grande executa.'),
    q('p22', 'pintura-9', 'Ponto focal forte nasce de?', 'Contraste, posição e detalhe concentrados num protagonista', ['Contraste igual em tudo', 'Assunto sempre no centro morto', 'Detalhe em cada canto'], 'Quando tudo grita, nada é ouvido.'),
    q('p23', 'pintura-10', 'Equilíbrio em composição é?', 'Pesos visuais compensados, sem precisar de simetria', ['Metades idênticas', 'Tudo do mesmo tamanho', 'Nenhuma massa escura'], 'Massa grande se compensa com acento pequeno.'),
    q('p24', 'pintura-10', 'Espaço de respiro numa pintura é?', 'Área quieta que faz o ponto focal soar mais alto', ['Desperdício de tela', 'Erro de corte', 'Falta de tinta'], 'Silêncio entre notas também é música; na pintura, também.'),
    q('p25', 'pintura-10', 'Corte fechado, com o assunto vazando pela borda, tende a criar?', 'Intimidade e força', ['Distância e solidão sempre', 'Erro de proporção', 'Falta de composição'], 'Corte é decisão de cinema aplicada à pintura.'),
  ],
  [
    q('p26', 'pintura-11', 'Pincelada controlada depende principalmente de?', 'Carga de tinta, pressão e ângulo do pincel', ['Preço do pincel', 'Tamanho da tela', 'Marca da tinta'], 'Três variáveis comandam o efeito.'),
    q('p27', 'pintura-11', 'Pincel quase seco arrastado sobre textura produz?', 'Pincelada quebrada, com o fundo aparecendo entre os grãos', ['Massa opaca perfeita', 'Fio fino contínuo', 'Velatura transparente'], 'É o efeito de pedra, casca e brilho de água.'),
    q('p28', 'pintura-12', 'Velatura é?', 'Camada fina transparente sobre camada seca, que aprofunda a cor', ['Tinta grossa com relevo', 'Fundo do suporte', 'Verniz final obrigatório'], 'Velatura funciona como vidro colorido.'),
    q('p29', 'pintura-12', 'Impasto bem usado costuma ficar?', 'Nas luzes e acentos, com hierarquia', ['Em tudo, com a mesma espessura', 'Só no fundo quieto', 'Sobre camada ainda mole'], 'Textura em tudo vira ruído.'),
    q('p30', 'pintura-11', 'Direção da pincelada acompanhando a curva do objeto ajuda a?', 'Modelar volume sem depender de contorno', ['Apagar a forma', 'Economizar tinta sempre', 'Trocar a cor'], 'Pincelada descreve forma.'),
  ],
  [
    q('p31', 'pintura-13', 'Na aquarela, o branco mais luminoso vem de?', 'Branco do papel reservado desde o início', ['Tinta branca opaca por cima', 'Borracha no fim', 'Verniz brilhante'], 'A luz da aquarela é o papel.'),
    q('p32', 'pintura-13', 'Molhado sobre molhado é indicado para?', 'Céu e fundo com bordas fundidas', ['Detalhe fino e definido', 'Assinatura', 'Correção de desenho'], 'Água espalha e funde a cor.'),
    q('p33', 'pintura-14', 'A ordem clássica de camadas na aquarela é?', 'Do claro para o escuro, esperando secar quando a borda importa', ['Do escuro para o claro', 'Detalhe primeiro', 'Tudo de uma vez sem esperar'], 'Claro transparente não cobre escuro.'),
    q('p34', 'pintura-14', 'Corrigir aquarela esfregando até o papel desfiar causa?', 'Superfície destruída que não recebe cor limpa', ['Brilho maior', 'Secagem mais rápida', 'Nenhum dano'], 'Levantar com pincel úmido é a correção certa.'),
    q('p35', 'pintura-13', 'Papel fino enrugando e empoçando indica?', 'Água demais para aquele papel sem prender as bordas', ['Tinta vencida sempre', 'Pincel grande demais apenas', 'Falta de verniz'], 'Papel grosso e fita nas bordas resolvem.'),
  ],
  [
    q('p36', 'pintura-15', 'Acrílica seca principalmente por?', 'Evaporação da água, em minutos', ['Oxidação lenta de meses', 'Congelamento', 'Absorção total do suporte'], 'Secagem rápida permite corrigir por cima.'),
    q('p37', 'pintura-15', 'Diluir acrílica com água em excesso causa?', 'Filme fraco, com risco de descolamento', ['Mais brilho permanente', 'Secagem instantânea perfeita', 'Cor mais forte'], 'Render tinta com água cobra depois.'),
    q('p38', 'pintura-16', 'Craquelado em acrílica costuma vir de?', 'Camada grossa secando por fora sobre camada ainda mole', ['Papel grosso', 'Paleta úmida', 'Assinatura no verso'], 'Espessura pede paciência entre camadas.'),
    q('p39', 'pintura-16', 'Tinta soltando do suporte sugere?', 'Gordura, poeira ou superfície lisa sem fundo', ['Cor errada', 'Pincel sintético', 'Obra grande demais'], 'Aderência nasce de suporte limpo e selado.'),
    q('p40', 'pintura-15', 'A cor da acrílica ao secar tende a?', 'Escurecer um pouco em relação à mistura molhada', ['Clarear sempre', 'Sumir', 'Virar transparente'], 'Teste a amostra seca antes da área grande.'),
  ],
  [
    q('p41', 'pintura-17', 'Tinta a óleo seca por?', 'Oxidação, ao longo de dias a meses conforme a espessura', ['Evaporação em minutos', 'Absorção imediata', 'Luz do sol apenas'], 'Lentidão é presente e compromisso do óleo.'),
    q('p42', 'pintura-17', 'A regra do gordo sobre magro significa?', 'Camadas seguintes com mais óleo que as anteriores', ['Camada magra sobre camada gorda', 'Tudo com a mesma mistura', 'Óleo só no verniz'], 'Inverter a ordem gera craquelado meses depois.'),
    q('p43', 'pintura-18', 'Limpar pincel de óleo com segurança e economia pede?', 'Pano primeiro, sabão depois e solvente mínimo com ventilação', ['Solvente aberto o tempo todo', 'Pia para descartar solvente', 'Garrafa de bebida para guardar'], 'Menos solvente, menos vapor e menos custo.'),
    q('p44', 'pintura-18', 'Destino certo do pano com óleo é?', 'Molhar e estender ao ar livre ou recipiente metálico fechado', ['Lixeira comum amontoado', 'Bolso do avental', 'Caixa de papelão'], 'Pano com óleo pode pegar fogo sozinho.'),
    q('p45', 'pintura-17', 'Prometer pintura a óleo pronta em dois dias é problema porque?', 'A cura completa leva muito mais que a secagem da superfície', ['Óleo não aceita encomenda', 'A cor muda de nome', 'O suporte encolhe'], 'Prazo de óleo se planeja em sessões e cura.'),
  ],
  [
    q('p46', 'pintura-19', 'Paisagem com profundidade se constrói por?', 'Massas de planos: céu claro, distância lavada e primeiro plano escuro', ['Folha por folha com detalhe igual', 'Contraste máximo em tudo', 'Verde único para a vegetação'], 'Ar entre planos é profundidade.'),
    q('p47', 'pintura-19', 'Pintando do natural, perseguir a luz que muda a cada pincelada resulta em?', 'Pintura com três horas diferentes misturadas', ['Mais verdade sempre', 'Secagem rápida', 'Composição automática'], 'Decida o efeito de luz e mantenha a decisão.'),
    q('p48', 'pintura-20', 'Natureza-morta é chamada de laboratório do pintor porque?', 'Treina desenho, valor, cor e textura com objetos de casa, sem custo', ['Dispensa observação', 'Só usa fruta cara', 'Não precisa de luz'], 'Janela, garrafa e pano já são escola.'),
    q('p49', 'pintura-20', 'Fotografar a montagem da natureza-morta serve para?', 'Remontar a mesma cena e luz na sessão seguinte', ['Substituir a pintura', 'Vender a foto como obra', 'Apagar a sombra'], 'Registro permite continuar amanhã.'),
    q('p50', 'pintura-19', 'A distância numa paisagem tende a ficar?', 'Azulada e lavada pelo véu atmosférico', ['Mais saturada que o primeiro plano', 'Preta pura', 'Sem valor nenhum'], 'O ar entre você e a montanha pinta junto.'),
  ],
  [
    q('p51', 'pintura-21', 'Os olhos, em geral, ficam em que altura da cabeça?', 'Perto da metade da altura total da cabeça', ['No terço superior, perto do cabelo', 'Logo acima da boca', 'Na altura do queixo'], 'Olho alto demais espreme a testa e envelhece.'),
    q('p52', 'pintura-21', 'Corpo convincente se constrói primeiro por?', 'Gesto, linha de ação e volumes simples', ['Detalhe de mão e pé', 'Contorno final direto', 'Roupa desenhada antes do corpo'], 'Massa e gesto antes do detalhe.'),
    q('p53', 'pintura-22', 'Cor de pele convincente nasce de?', 'Mistura observada de terras e primárias, com luz e sombra em temperaturas diferentes', ['Uma bisnaga única chamada pele', 'Preto nas sombras sempre', 'Branco em tudo'], 'Pele é mistura e luz, não cor pronta.'),
    q('p54', 'pintura-22', 'Retrato de pessoa identificável para expor e vender exige?', 'Consentimento combinado e registrado, com responsável se for menor', ['Só boa intenção', 'Publicar rápido antes de perguntar', 'Trocar o nome da obra'], 'Modelo é pessoa com direitos, não material.'),
    q('p55', 'pintura-22', 'Semelhança no retrato mora principalmente?', 'Nas relações entre olhos, nariz, boca e contorno', ['Num detalhe isolado perfeito', 'Na assinatura', 'Na moldura'], 'Relação certa sustenta o retrato.'),
  ],
  [
    q('p56', 'pintura-23', 'Ficha da obra deve registrar?', 'Título, técnica, suporte, tamanho e ano', ['Só o preço desejado', 'Nome de quem elogiou', 'Marca do pincel apenas'], 'Ficha prova autoria e organiza o catálogo próprio.'),
    q('p57', 'pintura-23', 'Fotografia fiel da pintura pede?', 'Luz difusa, câmera paralela e nada de flash direto', ['Flash direto para brilhar', 'Câmera torta para dar estilo', 'Cor saturada além da obra'], 'Foto que promete cor falsa gera devolução.'),
    q('p58', 'pintura-24', 'Preço de obra com saúde se constrói com?', 'Material, tempo, embalagem, taxas e margem na conta', ['Chute pelo tamanho', 'Cópia do preço do vizinho', 'Desconto sem conta'], 'Barato com conta é estratégia; prejuízo não.'),
    q('p59', 'pintura-24', 'Vender a obra física transfere automaticamente?', 'Não transfere o direito de reproduzir a imagem, que se combina em contrato', ['Todos os direitos, sempre', 'O direito de assinar outra obra', 'A autoria para o comprador'], 'Obra física e reprodução são coisas separadas.'),
    q('p60', 'pintura-24', 'Antes de inscrever obra em exposição, o passo certo é?', 'Ler o edital inteiro: prazo, tamanho, transporte, seguro e comissão', ['Enviar e descobrir depois', 'Ignorar a comissão', 'Prometer obra que não existe'], 'Edital lido evita prejuízo e frustração.'),
  ],
];

const PAINT_FINAL_BASE: ExamQuestion[] = [
  q('pf01', 'pintura-2', 'Desenho que sustenta pintura nasce de?', 'Olhar, gesto, proporção medida e espaço negativo', ['Símbolo decorado', 'Detalhe antes da massa', 'Cópia sem observação'], 'Ver antes de pintar é a base de tudo.'),
  q('pf02', 'pintura-4', 'Ateliê seguro com solvente e pigmento exige?', 'Ventilação, rótulo lido, mão lavada e descarte certo', ['Quarto fechado', 'Comida ao lado da paleta', 'Pano com óleo no lixo comum'], 'Segurança permite pintar por décadas.'),
  q('pf03', 'pintura-6', 'Cor com unidade e sombra viva vem de?', 'Paleta limitada e neutros por complementares', ['Todas as bisnagas juntas', 'Preto em toda sombra', 'Saturação máxima em tudo'], 'Família de cores conversa; preto puro mata.'),
  q('pf04', 'pintura-8', 'Volume convincente pede?', 'Valor planejado e uma fonte de luz coerente', ['Contorno duro em tudo', 'Sombra clareada para mostrar detalhe', 'Cada objeto com sua luz'], 'Luz única e sombra contida criam presença.'),
  q('pf05', 'pintura-9', 'Composição forte se decide?', 'Em miniatura de massas, com um ponto focal protagonista', ['Na tela grande, corrigindo sem parar', 'Com contraste igual em tudo', 'Copiando o corte da foto sem pensar'], 'Miniatura economiza horas de correção.'),
  q('pf06', 'pintura-13', 'Aquarela luminosa depende de?', 'Branco do papel reservado e camadas do claro ao escuro', ['Cobrir erro com camada grossa', 'Preto em toda sombra', 'Esfregar o papel'], 'A luz da aquarela é o papel protegido.'),
  q('pf07', 'pintura-16', 'Acrílica durável em suporte barato pede?', 'Fundo que sela, camadas moderadas e espera entre elas', ['Água em excesso para render', 'Verniz sobre camada mole', 'Suporte gorduroso sem preparo'], 'Estrutura sã evita craquelado e descolamento.'),
  q('pf08', 'pintura-17', 'Óleo sem craquelado respeita?', 'Gordo sobre magro e tempo de cura por oxidação', ['Magro sobre gordo', 'Entrega em dois dias', 'Verniz sobre óleo curando'], 'Ordem de camada decide o futuro da obra.'),
  q('pf09', 'pintura-22', 'Retrato profissional junta?', 'Massa e proporção, pele observada e consentimento do modelo', ['Feição antes da massa', 'Publicação sem autorização', 'Pele de bisnaga única'], 'Técnica e respeito andam juntos.'),
  q('pf10', 'pintura-24', 'Obra pronta para o mundo está?', 'Fichada, assinada, fotografada com fidelidade e precificada com conta', ['Sem título nem data', 'Com foto de flash e cor falsa', 'Com preço no chute e direito confuso'], 'Registro, foto e conta transformam pintura em patrimônio.'),
];

/**
 * Onda 2 (2026-12-22): banco ampliado para 15+ por seção e final
 * estratificada de 30, com questões de cenário de quem pinta de
 * verdade. Sorteio no servidor: 5 por seção, 10 na final.
 */
const PAINT_SECTION_EXTRA: ExamQuestion[][] = [
  [
    q('px101', 'pintura-1', 'Você desenha uma cadeira e ela sai igual ao desenho da infância, mesmo com a cadeira real na frente. O treino que ataca isso é?', 'Gesto de 60 segundos e contorno lento olhando o modelo', ['Comprar lápis mais macio', 'Desenhar a cadeira de memória mais vezes', 'Usar régua em todas as linhas'], 'Símbolo se troca por observação: gesto e contorno.'),
    q('px102', 'pintura-1', 'Num gesto de 60 segundos, o que você NÃO deve fazer?', 'Apagar e corrigir cada traço até ficar bonito', ['Olhar a massa geral do objeto', 'Manter o traço solto e contínuo', 'Refazer menor se sair duro'], 'Gesto errado se refaz; apagar mata o treino do olho.'),
    q('px103', 'pintura-1', 'Antes do detalhe, reduzir a cena a três massas serve para?', 'Decidir clara, escura e direção principal que sustentam a pintura de longe', ['Economizar papel', 'Escolher a moldura', 'Definir o preço da obra'], 'Massa grande é o que se enxerga de longe.'),
    q('px104', 'pintura-1', 'No contorno lento, a proporção de tempo olhando é?', 'Cerca de 80% para o modelo e só conferindo o papel', ['80% para o papel e 20% para o modelo', 'Metade exata, cronometrada', 'Só para o papel, de memória'], 'Mão obedece ao olho que está no modelo.'),
    q('px105', 'pintura-2', 'A garrafa mede uma unidade no lápis e a caixa mede duas. Isso significa que?', 'A caixa tem o dobro da altura da garrafa na cena observada', ['A caixa tem 2 cm', 'A garrafa está errada', 'É preciso trocar de papel'], 'Proporção é relação entre partes, não tamanho absoluto.'),
    q('px106', 'pintura-2', 'Ao medir com o lápis, o braço deve estar?', 'Esticado, sempre igual, com um olho fechado e polegar travado', ['Dobrado para não cansar', 'Apoiado na mesa', 'Mudando de distância a cada medida'], 'Unidade só vale se a distância do olho não mudar.'),
    q('px107', 'pintura-2', 'Desenhar o triângulo vazio entre garrafa e caixa ajuda porque?', 'O vazio não tem símbolo decorado e corrige a posição dos objetos', ['Gasta menos lápis', 'Dispensa medir proporção', 'Substitui a perspectiva'], 'Espaço negativo obriga o olho a ver de verdade.'),
    q('px108', 'pintura-2', 'Numa rua desenhada com um ponto de fuga, o horizonte fica?', 'Na altura do olho de quem desenha', ['Sempre no meio do papel', 'Na altura do telhado mais alto', 'Onde couber depois do desenho'], 'Horizonte é a linha do olho do observador.'),
    q('px109', 'pintura-2', 'A cena desenhada parece flutuar sobre a mesa. A conferência mais rápida é?', 'Afastar a folha a dois metros e olhar as relações de tamanho e contato', ['Detalhar mais os objetos', 'Trocar a cor do pano', 'Aumentar o papel'], 'Erro de proporção e contato aparece de longe.'),
    q('px110', 'pintura-1', 'Guardar gesto e contorno datados lado a lado serve para?', 'Provar o progresso do olho e da mão ao longo das semanas', ['Vender como obra pronta', 'Substituir a avaliação da seção', 'Enfeitar o caderno'], 'Comparação datada é prova de evolução.'),
  ],
  [
    q('px201', 'pintura-3', 'Você tem R$ 60 para começar a pintar. A compra mais inteligente é?', 'Cinco cores, papel, três pincéis sintéticos e suporte barato para preparar', ['Uma tela grande e uma bisnaga profissional', 'Vinte cores escolares de uma vez', 'Kit completo de óleo com solvente'], 'Poucas cores e suporte preparado rendem meses de estudo.'),
    q('px202', 'pintura-3', 'Papel de 90 g/m² em aquarela com muita água tende a?', 'Enrugar, empoçar e rasgar ao corrigir', ['Secar mais rápido e ficar liso', 'Dar brilho maior à cor', 'Funcionar igual ao de 300 g/m²'], 'Aquarela pede papel de 200 g/m² para cima.'),
    q('px203', 'pintura-3', 'Fundo em MDF ou papelão se aplica como?', 'Duas ou três camadas finas, cruzando a direção, secando entre elas', ['Uma camada grossa de uma vez', 'Só nas bordas', 'Depois da pintura pronta'], 'Camada fina e seca sela sem craquelar.'),
    q('px204', 'pintura-4', 'Dor de cabeça e enjoo pintando com aguarrás em quarto fechado indicam?', 'Parar, ventilar e sair do ambiente; solvente mínimo e pote fechado depois', ['Acostumar com o cheiro e continuar', 'Abrir mais solvente para diluir o vapor', 'Pintar mais rápido para terminar logo'], 'Sintoma de vapor é sinal de parar, não de acostumar.'),
    q('px205', 'pintura-4', 'Branco de chumbo e cores de cádmio pedem principalmente?', 'Rótulo lido, luva, mão lavada e nada de comida por perto', ['Uso livre, são tintas de artista', 'Mistura com comida para render', 'Lixar a seco para reaproveitar'], 'Metal pesado pede respeito e higiene.'),
    q('px206', 'pintura-4', 'Solvente usado, com pigmento assentado no pote, deve?', 'Ficar em pote fechado e rotulado, reaproveitar o líquido claro e descartar o resíduo como químico', ['Ir para a pia com bastante água', 'Ser guardado em garrafa de refrigerante', 'Ser jogado no ralo da rua'], 'Solvente nunca vai para pia, ralo nem garrafa de bebida.'),
    q('px207', 'pintura-4', 'Criança em casa e ateliê no canto da sala: a regra é?', 'Tinta e solvente guardados longe do alcance, pote fechado e rotulado', ['Deixar aberto para ventilar ao alcance dela', 'Guardar junto dos alimentos', 'Confiar que ela não mexe'], 'Segurança doméstica é parte do método.'),
    q('px208', 'pintura-3', 'Anotar o custo do kit e de cada suporte serve para?', 'Precificar a obra depois sem prejuízo e sem chute', ['Impressionar o cliente', 'Substituir a ficha da obra', 'Justificar preço alto sem conta'], 'Custo conhecido sustenta preço com conta.'),
    q('px209', 'pintura-3', 'Pincel sintético guardado de ponta para baixo no pote de água tende a?', 'Entortar a ponta e perder a forma', ['Ficar mais macio', 'Durar o dobro', 'Não sofrer nada'], 'Pincel se guarda deitado ou ponta para cima, limpo.'),
    q('px210', 'pintura-4', 'Lixar a seco uma pintura antiga de tinta desconhecida é?', 'Arriscado: pode levantar poeira de pigmento tóxico; evite ou proteja-se e informe-se', ['O jeito certo de reaproveitar suporte', 'Seguro se for rápido', 'Obrigatório antes de repintar'], 'Tinta antiga desconhecida não se lixa a seco.'),
  ],
  [
    q('px301', 'pintura-5', 'Seu verde sai sempre morto misturando azul ultramarino com amarelo. A causa provável é?', 'Viés do ultramarino puxando para violeta; um azul de viés verde dá verde mais vivo', ['Amarelo vencido', 'Papel errado', 'Falta de branco na mistura'], 'Viés da primária decide a mistura.'),
    q('px302', 'pintura-5', 'Mistura de tinta escurece ao juntar cores porque?', 'Pigmento mistura por subtração: cada cor subtrai luz refletida', ['A tinta é sempre escura', 'O branco do papel atrapalha', 'Mistura de cor clareia como na tela'], 'Na tinta, somar cor apaga luz; na tela, acende.'),
    q('px303', 'pintura-5', 'Luz de fim de tarde amarelada com sombra azulada é exemplo de?', 'Oposição de temperatura: luz quente e sombra fria observadas na natureza', ['Erro de mistura', 'Regra só da aquarela', 'Excesso de branco'], 'Temperatura oposta organiza luz e sombra.'),
    q('px304', 'pintura-6', 'A mistura virou lama marrom sem vida. O conserto certo é?', 'Recomeçar com menos cores e receita anotada, em amostra pequena', ['Acrescentar uma quarta e quinta cor', 'Colocar preto para assumir o escuro', 'Branco em tudo para clarear a lama'], 'Lama não se salva com mais cor; recomeça-se.'),
    q('px305', 'pintura-6', 'Um toque de complementar numa cor saturada demais faz o quê?', 'Tira o excesso de saturação sem escurecer demais', ['Clareia até o branco', 'Satura ainda mais', 'Apaga a cor inteira de uma vez'], 'Neutralizar é dosar a complementar.'),
    q('px306', 'pintura-6', 'Paleta limitada de quatro a seis cores gera principalmente?', 'Unidade: todas as misturas conversam e a obra ganha identidade', ['Pintura monocromática obrigatória', 'Economia de papel', 'Proibição de usar branco'], 'Família de cores conversa; identidade nasce daí.'),
    q('px307', 'pintura-5', 'Amostra de mistura deve ser julgada quando?', 'Depois de seca, na mesma luz, porque a cor muda ao secar', ['Molhada, que é a cor verdadeira', 'No dia seguinte com outra luz', 'Nunca: amostra é desperdício'], 'Cor seca é a cor que fica na obra.'),
    q('px308', 'pintura-6', 'Azul e laranja lado a lado tendem a?', 'Vibrar e acender um ao outro por serem complementares', ['Se apagar como quando misturados', 'Virar verde', 'Perder o valor tonal'], 'Complementar vibra ao lado e neutraliza misturada.'),
    q('px309', 'pintura-5', 'Receita de mistura anotada em partes permite?', 'Repetir a cor na encomenda seguinte e corrigir a que errou', ['Vender a receita como obra', 'Dispensar amostra', 'Misturar sem olhar'], 'Cor repetível é cor profissional.'),
    q('px310', 'pintura-6', 'Sombra com preto puro em toda a pintura costuma?', 'Matar a cor, esfriar tudo igual e achatar o volume', ['Dar profundidade máxima sempre', 'Economizar tinta sem custo visual', 'Substituir a complementar com vantagem'], 'Neutro colorido mantém a sombra viva.'),
  ],
  [
    q('px401', 'pintura-7', 'Amarelo vivo e azul-violeta vivo têm valores naturalmente?', 'Amarelo claro e azul-violeta escuro, mesmo os dois saturados', ['Iguais, porque os dois são vivos', 'Amarelo escuro e azul claro', 'Valor não existe em cor saturada'], 'Valor independe do matiz e da saturação.'),
    q('px402', 'pintura-7', 'A foto preto e branco do estudo mostra céu e terra no mesmo cinza. O problema é?', 'Valor: planos colados sem separação de claro-escuro', ['Cor errada do céu', 'Papel grande demais', 'Assinatura no lugar errado'], 'Se some em preto e branco, é valor, não cor.'),
    q('px403', 'pintura-7', 'Acrílica ao secar tende a?', 'Escurecer um pouco em relação à mistura molhada', ['Clarear muito como aquarela', 'Não mudar nada', 'Ficar transparente'], 'Amostra seca decide, não a mistura molhada.'),
    q('px404', 'pintura-8', 'Reflexo da mesa na parte escura da garrafa fica mais claro que a meia-tinta. O efeito é?', 'A garrafa parece furada; reflexo deve ficar abaixo da meia-tinta', ['Mais volume e brilho corretos', 'Luz mais forte e natural', 'Nenhum, reflexo manda na pintura'], 'Reflexo contido mantém o volume.'),
    q('px405', 'pintura-8', 'Sombra projetada longe do objeto tem borda?', 'Mais mole e clara, porque a luz se espalha com a distância', ['Mais dura e escura que perto', 'Igual em qualquer distância', 'Sem borda nenhuma'], 'Borda da sombra conta a distância.'),
    q('px406', 'pintura-8', 'Borda perdida serve para?', 'Fundir a sombra ao fundo e guiar o olho à borda dura importante', ['Esconder desenho errado sempre', 'Diminuir a obra', 'Trocar a cor da sombra'], 'Variar borda cria foco e respiro.'),
    q('px407', 'pintura-7', 'Escala de cinco valores com degraus colados indica?', 'Meios-tons sem separação; refazer o degrau que colou no vizinho', ['Escala perfeita e suave', 'Tinta demais no pincel', 'Papel errado'], 'Degrau separado é valor decidido.'),
    q('px408', 'pintura-8', 'Cada objeto da cena com sombra para um lado diferente causa?', 'Desconfiança do espectador: a cena desmonta sem luz coerente', ['Mais dinamismo sempre', 'Profundidade maior', 'Nenhum efeito se a cor for bonita'], 'Uma luz só sustenta a cena.'),
    q('px409', 'pintura-7', 'Clarear uma cor sem lavar com branco pode ser feito?', 'Com uma cor naturalmente mais clara, como amarelo, mantendo a vida', ['Só com branco, sem alternativa', 'Com preto diluído', 'Com verniz brilhante'], 'Valor e matiz se ajustam juntos.'),
    q('px410', 'pintura-8', 'O terminador na forma é?', 'A faixa onde a forma vira para longe da luz, entre meia-tinta e sombra', ['O contorno final da pintura', 'A assinatura no verso', 'A borda do suporte'], 'É onde a cor costuma ficar mais saturada.'),
  ],
  [
    q('px501', 'pintura-9', 'Miniatura de composição se faz principalmente com?', 'Massas de dois ou três valores, sem detalhe, do tamanho de caixa de fósforos', ['Desenho detalhado em escala menor', 'Todas as cores da paleta', 'Contorno caprichado de cada objeto'], 'Miniatura decide massa e corte, não detalhe.'),
    q('px502', 'pintura-9', 'Mostrar a miniatura por três segundos e perguntar onde o olho foi serve para?', 'Testar se o ponto focal guia o olhar sem explicação', ['Medir a velocidade de quem olha', 'Escolher a moldura', 'Definir o preço'], 'Olho guiado em três segundos é composição funcionando.'),
    q('px503', 'pintura-9', 'Virar a miniatura de cabeça para baixo testa?', 'Se as massas se equilibram sem apoio do assunto reconhecível', ['Se a assinatura fica legível', 'A qualidade do papel', 'A cor da moldura'], 'Estrutura boa se sustenta sem o assunto.'),
    q('px504', 'pintura-10', 'Massa escura grande à esquerda tombando a composição se compensa com?', 'Acento pequeno e saturado à direita, longe do centro', ['Outra massa igual à esquerda', 'Detalhe igual em todos os cantos', 'Apagar a massa escura'], 'Equilíbrio é gangorra de pesos diferentes.'),
    q('px505', 'pintura-10', 'Corte fechado com o assunto vazando pela borda cria?', 'Intimidade e força, como close de cinema', ['Distância e solidão sempre', 'Erro de proporção', 'Falta de composição'], 'Corte é decisão de sentimento.'),
    q('px506', 'pintura-10', 'Ritmo em composição é?', 'Repetição com variação que faz o olho passear pela obra', ['Repetição idêntica de janelas', 'Pincelada sempre na mesma direção', 'Simetria perfeita dos dois lados'], 'Variação transforma repetição em caminho.'),
    q('px507', 'pintura-9', 'Ponto focal forte se protege como?', 'Abaixando contraste, detalhe e saturação ao redor dele', ['Repetindo o mesmo contraste em tudo', 'Colocando outro protagonista igual ao lado', 'Centralizando tudo no meio'], 'Quando tudo grita, nada é ouvido.'),
    q('px508', 'pintura-10', 'Área quieta sem detalhe numa pintura é?', 'Respiro que faz o ponto focal soar mais alto', ['Desperdício de suporte', 'Erro de quem não terminou', 'Falta de tinta'], 'Silêncio entre notas também é composição.'),
    q('px509', 'pintura-9', 'Começar direto na tela grande sem miniatura costuma custar?', 'Horas de correção de composição com a pintura já investida', ['Nada, miniatura é perda de tempo', 'Só o preço do papel da miniatura', 'A assinatura da obra'], 'Dez minutos de miniatura economizam horas.'),
    q('px510', 'pintura-10', 'Horizonte exatamente no meio da paisagem tende a?', 'Dividir a obra em duas metades sem tensão, salvo intenção declarada', ['Ser sempre a melhor escolha', 'Criar profundidade máxima', 'Dispensar ponto focal'], 'Terço de céu ou de terra decide o assunto.'),
  ],
  [
    q('px601', 'pintura-11', 'Pincel cheio e deitado sobre a superfície deposita?', 'Massa larga e opaca de tinta', ['Fio fino contínuo', 'Pincelada quebrada de pincel seco', 'Velatura transparente'], 'Carga e ângulo mandam no efeito.'),
    q('px602', 'pintura-11', 'Modelar uma maçã sem contorno se faz com?', 'Pinceladas acompanhando a curva, variando carga e valor', ['Linha escura em volta de tudo', 'Pincelada horizontal varrendo a forma', 'Detalhe da casca primeiro'], 'Direção da pincelada descreve volume.'),
    q('px603', 'pintura-11', 'Começar a pintura com pincel fino demais condena a obra a?', 'Remendo miúdo e detalhe prematuro antes da massa', ['Acabamento profissional garantido', 'Secagem mais rápida', 'Economia de tinta sem custo'], 'Maior pincel que a área permite, primeiro.'),
    q('px604', 'pintura-12', 'Velatura sobre camada seca faz o quê com a cor?', 'Aprofunda e satura sem esconder o desenho de baixo', ['Clareia como branco opaco', 'Apaga a camada anterior', 'Cria relevo de impasto'], 'Velatura escurece; não clareia.'),
    q('px605', 'pintura-12', 'Impasto bem colocado costuma ficar?', 'Nas luzes e no ponto focal, com fundo liso e quieto', ['Em tudo, com a mesma espessura', 'Só no fundo quieto', 'Sobre camada ainda mole'], 'Hierarquia manda na textura.'),
    q('px606', 'pintura-12', 'Luz rasante de janela sobre o estudo revela?', 'Relevo do impasto projetando sombra e áreas lisas de velatura', ['A cor verdadeira sem erro', 'O preço da obra', 'A assinatura escondida'], 'Luz de lado mostra textura real.'),
    q('px607', 'pintura-11', 'Folha de testes de pincelada nomeada serve para?', 'Reconhecer e repetir cada efeito quando a superfície pedir', ['Vender como obra abstrata', 'Substituir a prática de pintar', 'Decorar a parede do ateliê'], 'Efeito nomeado vira ferramenta.'),
    q('px608', 'pintura-12', 'Textura real com areia ou papel colado sob a pintura pede?', 'Aderência e camada compatível, sem craquelar nem soltar depois', ['Verniz imediato por cima', 'Solvente em quantidade', 'Suporte sem fundo'], 'Textura também é estrutura que precisa durar.'),
    q('px609', 'pintura-11', 'Pincel quase seco arrastado sobre papel texturizado produz?', 'Pincelada quebrada com o fundo aparecendo entre os grãos', ['Massa opaca perfeita', 'Degradê suave de céu', 'Fio fino de assinatura'], 'É o efeito de pedra, casca e brilho de água.'),
    q('px610', 'pintura-12', 'Alisar toda pincelada até sumir a mão resulta em?', 'Superfície de plástico impresso, sem caligrafia do pintor', ['Acabamento de museu sempre', 'Mais textura aparente', 'Secagem instantânea'], 'Pincelada com intenção é assinatura da mão.'),
  ],
  [
    q('px701', 'pintura-13', 'O brilho da aquarela vem de?', 'Luz atravessando a cor transparente e voltando do branco do papel', ['Verniz brilhante por cima', 'Tinta branca opaca misturada', 'Papel metalizado'], 'Por isso o branco se reserva, não se pinta.'),
    q('px702', 'pintura-13', 'Céu com bordas fundidas e degradê suave pede?', 'Molhado sobre molhado, com a água trabalhando sem esfregar', ['Molhado sobre seco com borda dura', 'Pincel quase seco', 'Camada grossa opaca'], 'Água espalha e funde a cor.'),
    q('px703', 'pintura-14', 'A ordem de camadas na aquarela é?', 'Lavadas claras e grandes, meios-tons, escuros e detalhes por último', ['Detalhe primeiro, fundo depois', 'Escuro primeiro para garantir contraste', 'Tudo de uma vez sem esperar secar'], 'Claro transparente não cobre escuro.'),
    q('px704', 'pintura-14', 'Levantar cor seca esfregando até o papel desfiar causa?', 'Superfície destruída que nunca mais recebe cor limpa', ['Brilho maior na área', 'Secagem mais rápida', 'Nenhum dano se for com pincel macio'], 'Correção é pincel úmido e paciência.'),
    q('px705', 'pintura-25', 'No estudo comparado, a versão só de valor prova o quê?', 'Se a estrutura se lê em uma cor só, antes de a cor esconder o erro', ['Qual cor é a mais bonita', 'O preço final da obra', 'A qualidade do papel'], 'Valor sozinho prova a estrutura.'),
    q('px706', 'pintura-25', 'Versão de cor limitada com um quente e um frio ensina?', 'Luz e sombra em temperaturas opostas e neutros pela mistura dos dois', ['Que duas cores bastam para tudo sempre', 'A dispensar o branco do papel', 'A pintar sem desenho'], 'Temperatura se aprende com oposição controlada.'),
    q('px707', 'pintura-25', 'As três versões do estudo comparado precisam ter?', 'Mesmo motivo, mesmo desenho e mesmo tamanho, julgadas secas lado a lado', ['Tamanhos diferentes para variar', 'Desenho refeito livre em cada uma', 'Julgamento ainda molhadas'], 'Comparação justa exige tudo igual, menos a decisão testada.'),
    q('px708', 'pintura-13', 'Papel preso com fita na tábua antes de molhar evita?', 'Enrugamento que empoça a água e mancha a lavada', ['A cor de clarear ao secar', 'A necessidade de reserva de branco', 'O uso de dois potes de água'], 'Folha presa trabalha plana.'),
    q('px709', 'pintura-14', 'Fotografar entre camadas da aquarela ensina?', 'O ponto em que a pintura estava boa e o excesso começou', ['A vender a foto como obra', 'A dispensar a camada final', 'O preço do papel'], 'Parar na camada certa é a correção mais valiosa.'),
    q('px710', 'pintura-25', 'A versão completa de cor, no estudo comparado, deve herdar?', 'O mapa de valores da primeira e a temperatura da segunda', ['Nada das anteriores, recomeço livre', 'Só o desenho, sem valor nem temperatura', 'O branco pintado por cima'], 'Cor completa entra sobre estrutura provada.'),
  ],
  [
    q('px801', 'pintura-15', 'Acrílica em camada fina seca em cerca de?', '10 a 30 minutos, conforme calor e umidade', ['2 a 7 dias como óleo', 'Instantaneamente ao tocar o suporte', 'Uma semana por camada'], 'Secagem rápida permite corrigir por cima.'),
    q('px802', 'pintura-15', 'Diluir acrílica com água em excesso causa?', 'Filme fraco, com risco de craquelado e descolamento', ['Mais brilho permanente', 'Cor mais forte e durável', 'Secagem perfeita e instantânea'], 'Água só até fluir; além, medium.'),
    q('px803', 'pintura-16', 'Craquelado em acrílica costuma vir de?', 'Camada grossa secando por fora sobre camada ainda mole', ['Papel grosso demais', 'Paleta úmida', 'Assinatura no verso'], 'Espessura pede paciência entre camadas.'),
    q('px804', 'pintura-26', 'Underpainting monocromático serve para?', 'Resolver desenho e claro-escuro numa cor só antes de a cor distrair', ['Ser a obra final cinza', 'Economizar tinta colorida', 'Substituir o fundo do suporte'], 'Valor primeiro separa os problemas.'),
    q('px805', 'pintura-26', 'Sobre o underpainting seco, a cor entra melhor como?', 'Velatura nas sombras para aprofundar e camada opaca nas luzes', ['Cobertura opaca total apagando o mapa', 'Água pura para reativar a mancha', 'Preto em tudo para uniformizar'], 'Velar sombra e opacar luz mantém o mapa.'),
    q('px806', 'pintura-16', 'Verniz acrílico aplicado no dia seguinte à pintura pode?', 'Prender umidade, esbranquiçar e rachar o acabamento', ['Proteger perfeitamente sem espera', 'Clarear a cor de propósito', 'Substituir o fundo'], 'Dias de secagem antes do verniz.'),
    q('px807', 'pintura-15', 'Paleta úmida caseira serve para?', 'Manter a tinta trabalhável a sessão inteira sem virar película', ['Misturar cores sozinha', 'Secar a tinta mais rápido', 'Substituir o pote de água'], 'Tinta na paleta é dinheiro: não deixe secar.'),
    q('px808', 'pintura-16', 'Tinta soltando em folha de um suporte liso sugere?', 'Gordura, poeira ou superfície sem fundo e sem mordida', ['Cor errada da paleta', 'Pincel sintético', 'Obra grande demais'], 'Aderência nasce de suporte limpo e selado.'),
    q('px809', 'pintura-26', 'Comparar pintura direta em cor com underpainting revela?', 'Qual caminho corrige o seu erro: valor, temperatura ou pincelada', ['Qual método é proibido', 'O preço das duas versões', 'A marca da tinta usada'], 'Método bom é o que corrige o seu erro.'),
    q('px810', 'pintura-15', 'Corrigir desenho em acrílica pintando o fundo por cima exige?', 'Esperar a camada secar e redesenhar no lugar certo, sem rastro', ['Raspar a tinta seca com lâmina sempre', 'Solvente para apagar', 'Recomeçar o suporte do zero'], 'Acrílica perdoa erro de desenho.'),
  ],
  [
    q('px901', 'pintura-17', 'Superfície do óleo seca ao toque em dias significa que?', 'O interior ainda cura por semanas ou meses; verniz e entrega esperam', ['A obra está curada e pronta para verniz', 'Pode embalar e transportar sem cuidado', 'A camada seguinte magra já pode entrar'], 'Secagem de superfície não é cura completa.'),
    q('px902', 'pintura-17', 'Gordo sobre magro significa?', 'Camadas seguintes com mais óleo que as anteriores', ['Camada magra sobre camada gorda', 'Tudo com a mesma mistura', 'Óleo só no verniz final'], 'Inverter a ordem gera craquelado meses depois.'),
    q('px903', 'pintura-18', 'Pano com óleo amontoado na lixeira comum é perigoso porque?', 'Esquenta pela oxidação e pode pegar fogo sozinho, sem faísca', ['Muda de cor e mancha o chão', 'Atrai inseto apenas', 'Ocupa espaço na lixeira'], 'Combustão espontânea é risco real de ateliê.'),
    q('px904', 'pintura-27', 'Grisaille deve ser pintada em valor como?', 'Um pouco mais claro que o final, porque cada velatura escurece', ['No valor final exato', 'Mais escuro que o final', 'Sem valor, só contorno'], 'Valor de espera aguardando a cor.'),
    q('px905', 'pintura-27', 'Velatura a óleo sobre grisaille seca produz?', 'Sombra profunda e luz luminosa, com a luz atravessando a cor', ['Cobertura opaca igual à direta', 'Craquelado imediato', 'Apagamento do desenho'], 'É o princípio da luz interna da pintura clássica.'),
    q('px906', 'pintura-18', 'Limpar pincel de óleo com segurança e economia pede?', 'Pano primeiro, sabão depois e solvente mínimo com ventilação', ['Solvente aberto o tempo todo', 'Pia para descartar o solvente', 'Garrafa de bebida para guardar'], 'Menos solvente, menos vapor e menos custo.'),
    q('px907', 'pintura-17', 'Verniz final em óleo em camada normal espera, como referência clássica?', 'De 6 a 12 meses de cura', ['Dois dias de superfície seca', 'Uma semana', 'Não precisa esperar nunca'], 'Envernizar cedo prende a cura e racha.'),
    q('px908', 'pintura-18', 'Destino certo do pano com óleo é?', 'Molhar e estender ao ar livre ou recipiente metálico fechado', ['Lixeira comum amontoado', 'Bolso do avental', 'Caixa de papelão fechada'], 'Pano tratado no mesmo dia, nunca amontoado.'),
    q('px909', 'pintura-27', 'Comparar grisaille com pintura direta alla prima mostra?', 'Frescor de pincelada de um lado, profundidade de sombra do outro', ['Que um dos métodos é proibido', 'O preço das tintas', 'A marca do suporte'], 'Comparação ensina o ajuste de valor da velatura.'),
    q('px910', 'pintura-17', 'Prometer encomenda a óleo pronta em dois dias é problema porque?', 'Sessões e cura levam semanas; prazo honesto se conta em semanas', ['Óleo não aceita encomenda', 'A cor muda de nome ao secar', 'O suporte encolhe'], 'Prazo de óleo se planeja em sessões e cura.'),
  ],
  [
    q('px1001', 'pintura-19', 'Distância numa paisagem tende a ficar?', 'Azulada e lavada pelo véu do ar entre você e o longe', ['Mais saturada que o primeiro plano', 'Preta pura', 'Sem valor nenhum'], 'O ar pinta junto com você.'),
    q('px1002', 'pintura-19', 'Verde de bisnaga puro em toda a vegetação resulta em?', 'Verde de plástico, sem luz, sombra nem distância', ['Natureza convincente imediata', 'Profundidade máxima', 'Economia sem custo visual'], 'Vegetação é mistura variada, não cor pronta.'),
    q('px1003', 'pintura-20', 'Natureza-morta é laboratório do pintor porque?', 'Treina desenho, valor, cor e textura com objetos de casa, sem custo', ['Dispensa observação', 'Só usa fruta cara', 'Não precisa de luz decidida'], 'Janela, garrafa e pano já são escola.'),
    q('px1004', 'pintura-20', 'Fotografar a montagem antes de pintar serve para?', 'Remontar a mesma cena e luz na sessão seguinte', ['Substituir a pintura', 'Vender a foto como obra', 'Apagar a sombra projetada'], 'Registro permite continuar amanhã.'),
    q('px1005', 'pintura-19', 'Pintando do natural, perseguir a luz que muda a cada pincelada resulta em?', 'Pintura com três horas diferentes misturadas', ['Mais verdade sempre', 'Secagem mais rápida', 'Composição automática'], 'Decida o efeito de luz e mantenha a decisão.'),
    q('px1006', 'pintura-20', 'Vidro numa natureza-morta se pinta principalmente por?', 'O que está atrás dele e pelo brilho reservado, sem contorno duro em tudo', ['Cinza opaco uniforme', 'Preto puro nas bordas', 'Detalhe de cada reflexo menor'], 'Cada superfície pede uma pincelada.'),
    q('px1007', 'pintura-19', 'Escada de planos da paisagem é?', 'Céu claro, distância lavada, meio-termo e primeiro plano escuro e quente', ['Detalhe igual em todos os planos', 'Contraste máximo no fundo', 'Horizonte sempre no meio'], 'Planos separados por valor e temperatura dão profundidade.'),
    q('px1008', 'pintura-20', 'Objetos alinhados em fila, distâncias iguais, criam?', 'Arranjo de vitrine simétrica, sem protagonista', ['Composição profissional garantida', 'Profundidade máxima', 'Ritmo com variação'], 'Alturas e distâncias desiguais montam a cena.'),
    q('px1009', 'pintura-19', 'Repetir a mesma vista em outro horário ensina principalmente?', 'Temperatura e direção da luz comparadas no mesmo lugar', ['A trocar de tema', 'A dispensar miniatura', 'O preço da paisagem'], 'Mesmo lugar, luz oposta: lição de temperatura.'),
    q('px1010', 'pintura-20', 'Mudar só a luz de lado e repintar a mesma natureza-morta prova que?', 'Tema simples não é limite; olhar treinado multiplica o tema', ['Faltou tema novo', 'A primeira versão estava errada', 'Luz não muda pintura'], 'Mesmo arranjo, outra luz, outra pintura.'),
  ],
  [
    q('px1101', 'pintura-21', 'Os olhos ficam, em geral, em que altura da cabeça?', 'Perto da metade da altura total da cabeça', ['No terço superior, perto do cabelo', 'Logo acima da boca', 'Na altura do queixo'], 'Olho alto demais espreme a testa e envelhece.'),
    q('px1102', 'pintura-21', 'Corpo convincente se constrói primeiro por?', 'Gesto, linha de ação, caixa do tórax e da bacia', ['Detalhe de mão e pé', 'Contorno final direto', 'Roupa desenhada antes do corpo'], 'Massa e gesto antes do detalhe.'),
    q('px1103', 'pintura-22', 'Cor de pele convincente nasce de?', 'Mistura observada de terras e primárias, luz e sombra em temperaturas diferentes', ['Uma bisnaga única chamada pele', 'Preto nas sombras sempre', 'Branco em tudo para clarear'], 'Pele é mistura e luz, não cor pronta.'),
    q('px1104', 'pintura-22', 'Retrato de pessoa identificável para expor e vender exige?', 'Consentimento combinado e registrado, com responsável se for menor', ['Só boa intenção', 'Publicar rápido antes de perguntar', 'Trocar o nome da obra'], 'Modelo é pessoa com direitos, não material.'),
    q('px1105', 'pintura-22', 'Semelhança no retrato mora principalmente?', 'Nas relações entre olhos, nariz, boca e contorno', ['Num detalhe isolado perfeito', 'Na assinatura', 'Na moldura escolhida'], 'Relação certa sustenta o retrato.'),
    q('px1106', 'pintura-21', 'Luz lateral no estudo de cabeça serve para?', 'Modelar o volume com sombra própria e terminador visíveis', ['Achatar o rosto para detalhar', 'Esconder a proporção', 'Substituir o desenho da massa'], 'Volume se lê com luz de lado.'),
    q('px1107', 'pintura-22', 'Conferir o retrato no espelho ou de cabeça para baixo revela?', 'Erro de relação, sem o reconhecimento distraindo o olho', ['A cor verdadeira da pele', 'O preço da encomenda', 'A assinatura escondida'], 'Quebrar o reconhecimento mostra a relação.'),
    q('px1108', 'pintura-21', 'Proporção do corpo medida em cabeças é?', 'Régua de partida para conferir, não molde rígido da pessoa real', ['Lei que toda pessoa obedece igual', 'Medida só para criança', 'Substituto da observação'], 'Gente real varia; variação é semelhança.'),
    q('px1109', 'pintura-22', 'Sombra da pele com preto puro costuma?', 'Sujar e matar a cor; sombra de pele tem azul e verde discretos', ['Dar profundidade perfeita', 'Economizar tinta sem custo', 'Substituir a mistura observada'], 'Sombra colorida mantém a pele viva.'),
    q('px1110', 'pintura-21', 'Feição desenhada na primeira passagem, sem massa, gera?', 'Caricatura involuntária sobre estrutura errada', ['Retrato profissional rápido', 'Semelhança garantida', 'Economia de tempo sem custo'], 'Massa primeiro, feição depois.'),
  ],
  [
    q('px1201', 'pintura-23', 'Ficha da obra deve registrar?', 'Título, técnica, suporte, tamanho e ano', ['Só o preço desejado', 'Nome de quem elogiou', 'Marca do pincel apenas'], 'Ficha prova autoria e organiza o catálogo.'),
    q('px1202', 'pintura-23', 'Fotografia fiel da pintura pede?', 'Luz difusa, câmera paralela, sem flash direto e cor conferida com a obra', ['Flash direto para brilhar', 'Câmera torta para dar estilo', 'Cor saturada além da obra'], 'Foto que promete cor falsa gera devolução.'),
    q('px1203', 'pintura-24', 'Preço de obra com saúde se constrói com?', 'Material, tempo, embalagem, taxas e margem na conta', ['Chute pelo tamanho', 'Cópia do preço do vizinho', 'Desconto sem conta'], 'Barato com conta é estratégia; prejuízo não.'),
    q('px1204', 'pintura-24', 'Vender a obra física transfere automaticamente?', 'Não transfere o direito de reproduzir a imagem, que se combina em contrato', ['Todos os direitos, sempre', 'O direito de assinar outra obra', 'A autoria para o comprador'], 'Obra física e reprodução são coisas separadas.'),
    q('px1205', 'pintura-24', 'Antes de inscrever obra em exposição, o passo certo é?', 'Ler o edital inteiro: prazo, tamanho, transporte, seguro e comissão', ['Enviar e descobrir depois', 'Ignorar a comissão', 'Prometer obra que não existe'], 'Edital lido evita prejuízo e frustração.'),
    q('px1206', 'pintura-23', 'Foto de detalhe e foto com escala servem para?', 'Mostrar pincelada e tamanho real sem o cliente adivinhar', ['Enfeitar o anúncio', 'Substituir a foto inteira', 'Esconder defeito da obra'], 'Detalhe e escala respondem a dúvida de compra.'),
    q('px1207', 'pintura-24', 'Encomenda combinada por escrito registra?', 'Tema, tamanho, prazo realista, entrada, revisões e desistência', ['Só o nome do cliente', 'A cor da moldura apenas', 'Nada, confiança dispensa registro'], 'Combinado claro evita o "não era bem isso".'),
    q('px1208', 'pintura-23', 'Arquivo de foto e ficha em dois lugares protege contra?', 'Perder catálogo, prova de autoria e histórico no aparelho trocado', ['Cliente pedindo desconto', 'Moldura errada', 'Cor mudando ao secar'], 'Arquivo organizado é patrimônio do pintor.'),
    q('px1209', 'pintura-24', 'Pintar a partir de foto alheia sem licença pode?', 'Impedir a venda da sua pintura por direito de terceiro', ['Ser sempre livre se mudar a cor', 'Gerar direito autoral seu sobre a foto', 'Dispensar consentimento do retratado'], 'Referência própria ou autorizada protege o trabalho.'),
    q('px1210', 'pintura-24', 'Preço abaixo do mercado como estratégia exige?', 'Conta fechando: custo, tempo e margem cobertos mesmo barato', ['Vender perdendo em cada tela', 'Copiar o vizinho mais barato', 'Esconder o custo do cliente'], 'Estratégia de entrada não é prejuízo disfarçado.'),
  ],
];

const PAINT_FINAL_EXTRA: ExamQuestion[] = [
  q('pfx01', 'pintura-1', 'Desenho que sustenta pintura nasce de?', 'Olhar, gesto, proporção medida e espaço negativo', ['Símbolo decorado da infância', 'Detalhe antes da massa', 'Cópia sem observação'], 'Ver antes de pintar é a base de tudo.'),
  q('pfx02', 'pintura-2', 'Cena que flutua no papel se corrige primeiro com?', 'Medição de relação e desenho dos espaços negativos', ['Mais detalhe nos objetos', 'Papel maior', 'Cor mais forte no fundo'], 'Relação e vazio assentam a cena.'),
  q('pfx03', 'pintura-3', 'Kit inicial inteligente com pouco dinheiro é?', 'Cinco cores, suporte barato preparado e três pincéis sintéticos', ['Tela grande e tinta profissional', 'Vinte bisnagas de uma vez', 'Óleo completo com solvente'], 'Prática pede a compra certa.'),
  q('pfx04', 'pintura-4', 'Ateliê seguro com solvente e pigmento exige?', 'Ventilação, rótulo lido, mão lavada e descarte certo', ['Quarto fechado para conter o cheiro', 'Comida ao lado da paleta', 'Pano com óleo no lixo comum'], 'Segurança permite pintar por décadas.'),
  q('pfx05', 'pintura-5', 'Verde morto misturando primárias indica principalmente?', 'Viés errado das primárias para aquele verde', ['Papel vencido', 'Falta de preto', 'Excesso de receita anotada'], 'Viés decide a mistura.'),
  q('pfx06', 'pintura-6', 'Cor com unidade e sombra viva vem de?', 'Paleta limitada e neutros por complementares', ['Todas as bisnagas juntas', 'Preto em toda sombra', 'Saturação máxima em tudo'], 'Família de cores conversa; preto puro mata.'),
  q('pfx07', 'pintura-7', 'Pintura chapada com cor bonita se diagnostica com?', 'Foto preto e branco mostrando valores colados', ['Troca de todas as cores', 'Moldura maior', 'Mais detalhe no fundo'], 'Se some sem cor, é valor.'),
  q('pfx08', 'pintura-8', 'Volume convincente pede?', 'Valor planejado, luz única coerente e sombra contida', ['Contorno duro em tudo', 'Sombra clareada para mostrar detalhe', 'Cada objeto com sua luz'], 'Luz única e sombra contida criam presença.'),
  q('pfx09', 'pintura-9', 'Composição forte se decide?', 'Em miniatura de massas, com um ponto focal protagonista', ['Na tela grande, corrigindo sem parar', 'Com contraste igual em tudo', 'Copiando o corte da foto sem pensar'], 'Miniatura economiza horas de correção.'),
  q('pfx10', 'pintura-10', 'Equilíbrio sem simetria se faz com?', 'Massa grande compensada por acento pequeno e respiro quieto', ['Metades idênticas espelhadas', 'Detalhe igual em cada canto', 'Assunto sempre no centro morto'], 'Gangorra de pesos diferentes.'),
  q('pfx11', 'pintura-11', 'Pincelada que modela forma depende de?', 'Carga, pressão, ângulo e direção acompanhando a curva', ['Preço do pincel', 'Tamanho da tela', 'Marca da tinta'], 'Três variáveis e direção comandam o efeito.'),
  q('pfx12', 'pintura-12', 'Velatura e impasto bem combinados ficam?', 'Velatura aprofundando sombras, impasto levantando luzes e foco', ['Impasto em tudo, velatura para clarear', 'Velatura sobre camada mole', 'Textura só no fundo quieto'], 'Hierarquia de textura cria presença.'),
  q('pfx13', 'pintura-13', 'Aquarela luminosa depende de?', 'Branco do papel reservado e água sob controle', ['Cobrir erro com camada grossa', 'Preto em toda sombra', 'Esfregar o papel para corrigir'], 'A luz da aquarela é o papel protegido.'),
  q('pfx14', 'pintura-14', 'Correção em aquarela sem destruir o papel é?', 'Levantar com pincel úmido e paciência, sem esfregar', ['Cobrir com camada opaca grossa', 'Raspar até desfiar', 'Molhar a folha inteira de novo'], 'Papel destruído não recebe cor limpa.'),
  q('pfx15', 'pintura-25', 'Estudo comparado de valor e cor prova?', 'Estrutura em uma cor só, temperatura na limitada e cor completa herdando os dois', ['Que cor bonita dispensa valor', 'O preço da obra final', 'A qualidade da moldura'], 'Comparar versões ensina a decidir.'),
  q('pfx16', 'pintura-15', 'Acrílica durável e corrigível pede?', 'Amostra seca, paleta úmida e diluição sem excesso de água', ['Água em excesso para render', 'Pincel dormindo sujo', 'Camada nova sobre camada meio seca'], 'Método na paleta e filme são.'),
  q('pfx17', 'pintura-16', 'Suporte barato que dura precisa de?', 'Fundo que sela, camadas moderadas e espera entre elas', ['Papelão cru direto', 'Verniz no dia seguinte', 'Vidro sem preparo'], 'Estrutura sã evita craquelado e descolamento.'),
  q('pfx18', 'pintura-26', 'Underpainting monocromático resolve antes da cor?', 'Desenho e claro-escuro numa cor só, corrigível por cima', ['A cor final da obra', 'A moldura e o preço', 'A assinatura'], 'Valor primeiro separa os problemas.'),
  q('pfx19', 'pintura-17', 'Óleo sem craquelado respeita?', 'Gordo sobre magro e tempo de cura por oxidação', ['Magro sobre gordo', 'Entrega em dois dias', 'Verniz sobre óleo curando'], 'Ordem de camada decide o futuro da obra.'),
  q('pfx20', 'pintura-18', 'Pano com óleo no fim da sessão vai para?', 'Molhado e estendido ao ar livre ou recipiente metálico fechado', ['Lixeira comum amontoado', 'Bolso do avental', 'Caixa de papelão'], 'Combustão espontânea é risco real.'),
  q('pfx21', 'pintura-27', 'Grisaille para velatura se pinta?', 'Um pouco mais clara que o final, porque a velatura escurece', ['No valor final exato', 'Mais escura que o final', 'Só com contorno'], 'Valor de espera aguardando a cor.'),
  q('pfx22', 'pintura-19', 'Paisagem com profundidade se constrói por?', 'Massas de planos com valor e temperatura separados', ['Folha por folha com detalhe igual', 'Contraste máximo em tudo', 'Verde único para a vegetação'], 'Ar entre planos é profundidade.'),
  q('pfx23', 'pintura-20', 'Natureza-morta profissional começa com?', 'Montagem com protagonista, luz lateral e foto da cena', ['Detalhe de cada objeto', 'Fundo brigando com os objetos', 'Luz de teto chapada'], 'Montar bem é metade da pintura.'),
  q('pfx24', 'pintura-21', 'Cabeça bem construída começa com?', 'Massa, metade dos olhos marcada e luz lateral modelando', ['Olho detalhado primeiro', 'Cabelo fio a fio', 'Boca antes da estrutura'], 'Massa antes de feição.'),
  q('pfx25', 'pintura-22', 'Retrato profissional junta?', 'Relação certa, pele observada e consentimento do modelo', ['Feição antes da massa', 'Publicação sem autorização', 'Pele de bisnaga única'], 'Técnica e respeito andam juntos.'),
  q('pfx26', 'pintura-23', 'Obra pronta para o mundo está?', 'Fichada, assinada, fotografada com fidelidade e arquivada', ['Sem título nem data', 'Com foto de flash e cor falsa', 'Só na memória do pintor'], 'Registro e foto viram catálogo.'),
  q('pfx27', 'pintura-24', 'Preço e direito claros significam?', 'Conta aberta, reprodução separada da obra física e combinado escrito', ['Chute pelo tamanho e direito confuso', 'Desconto sem conta', 'Reprodução cedida sem perceber'], 'Pintura vira profissão com conta e contrato.'),
  q('pfx28', 'pintura-6', 'Mistura que virou lama se resolve?', 'Recomeçando com menos cores e receita anotada em amostra', ['Acrescentando mais cores', 'Preto para assumir', 'Branco em tudo'], 'Lama não se salva insistindo.'),
  q('pfx29', 'pintura-13', 'Papel de aquarela enrugando e empoçando indica?', 'Água demais para papel fino sem prender as bordas', ['Tinta vencida sempre', 'Pincel grande demais apenas', 'Falta de verniz'], 'Papel grosso e fita nas bordas resolvem.'),
  q('pfx30', 'pintura-24', 'Encomenda a óleo com prazo honesto se combina?', 'Sessões, cura em semanas, entrada e revisões por escrito', ['Entrega em dois dias', 'Sem entrada nem registro', 'Verniz imediato incluído'], 'Prazo de técnica se respeita no combinado.'),
];

export const PAINT_SECTION_EXAMS: ExamQuestion[][] =
  PAINT_SECTION_BASE.map((section, i) => [...section, ...(PAINT_SECTION_EXTRA[i] || [])]);
export const PAINT_FINAL_EXAM: ExamQuestion[] = [...PAINT_FINAL_BASE, ...PAINT_FINAL_EXTRA];
