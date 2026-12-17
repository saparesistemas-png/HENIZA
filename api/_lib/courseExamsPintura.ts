/**
 * Avaliações do curso de pintura da Art — gabarito só no servidor.
 * 5 questões por seção, nota mínima 60; prova final de 10 questões,
 * nota mínima 60, libera o certificado de conclusão (curso livre).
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

export const PAINT_SECTION_EXAMS: ExamQuestion[][] = [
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

export const PAINT_FINAL_EXAM: ExamQuestion[] = [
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
