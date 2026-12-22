/**
 * Avaliações do curso de bordado da Art — gabarito só no servidor.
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

const EMBROIDERY_SECTION_BASE: ExamQuestion[][] = [
  [
    q('b01', 'bordado-1', 'Para começar barato e com tecido que segura o ponto, a escolha mais segura é?', 'Algodão de trama regular, testado em retalho', ['Malha fina que estica, sem teste', 'Tecido duro e fechado que entorta a agulha', 'Kit caro antes de qualquer teste'], 'Trama regular e teste em retalho dizem se o tecido serve.'),
    q('b02', 'bordado-1', 'A meada de seis fios separáveis serve para?', 'Variar a espessura do ponto usando mais ou menos fios', ['Bordar sempre com os seis fios', 'Substituir a agulha', 'Marcar o risco no tecido'], 'Dois ou três fios para contorno, mais fios para preenchimento.'),
    q('b03', 'bordado-1', 'Agulha grossa demais para a trama causa o quê?', 'Furo visível ao redor do ponto', ['Ponto mais bonito', 'Linha mais barata', 'Tecido mais firme'], 'Agulha certa atravessa sem rasgar nem furar a trama.'),
    q('b04', 'bordado-2', 'Tecido bem montado no bastidor fica como?', 'Firme como pele de tambor, sem distorcer a trama', ['Frouxo, para o ponto firmar depois', 'Esticado ao máximo, puxando um canto só', 'Encostado na borda do aro'], 'Tensão firme sem repuxar mantém o tamanho do desenho.'),
    q('b05', 'bordado-2', 'Posto de trabalho correto no bordado inclui?', 'Luz boa, costas apoiadas, pausas e agulha guardada com segurança', ['Luz fraca e pescoço dobrado por horas', 'Agulha solta no sofá entre pausas', 'Tesoura aberta na borda da mesa'], 'Postura, luz e pausa são parte da técnica e da segurança.'),
  ],
  [
    q('b06', 'bordado-3', 'Antes de riscar a peça boa, a regra é?', 'Testar o método no retalho: riscar, bordar, lavar e passar', ['Riscar direto com caneta comum', 'Usar carbono de papel comum', 'Confiar que toda marca sai'], 'Só o teste aprovado autoriza riscar a peça boa.'),
    q('b07', 'bordado-3', 'Em tecido escuro, a transferência mais indicada é?', 'Carbono para tecido ou giz de alfaiate testado', ['Luz de janela atrás do tecido', 'Caneta comum forte', 'Lápis apertado até rasgar'], 'Tecido escuro pede marca clara própria para tecido.'),
    q('b08', 'bordado-3', 'Risco bem feito tem linha como?', 'Fina e leve, só com o contorno necessário', ['Grossa, com todo detalhe miúdo', 'Forte, para não apagar nunca', 'Dupla, para reforçar'], 'Linha fina mostra o caminho da agulha sem aparecer ao lado do ponto.'),
    q('b09', 'bordado-4', 'Para vender peça bordada, o risco deve ser?', 'Original seu ou usado com direito comercial comprovado', ['Copiado de gráfico de terceiro', 'Personagem famoso bordado à mão', 'Logotipo de marca conhecida'], 'Bordar à mão não transfere o direito do desenho alheio.'),
    q('b10', 'bordado-4', 'Desenho bordável é o que tem?', 'Contorno simples e detalhe com espaço para o ponto', ['Detalhe menor que a largura do ponto', 'Traço confuso e cheio de miudeza', 'Tamanho sempre enorme'], 'Detalhe que o ponto não alcança vira borrão de linha.'),
  ],
  [
    q('b11', 'bordado-5', 'Alinhavo bem feito se reconhece por?', 'Ponto e espaço regulares, sem franzir sem querer', ['Pontos de tamanhos bem diferentes', 'Linha apertada repuxando o tecido', 'Nó aparente na frente'], 'Regularidade transforma alinhavo em acabamento.'),
    q('b12', 'bordado-5', 'O ponto atrás forma linha contínua porque?', 'A agulha volta sempre ao fim do ponto anterior', ['A linha é apertada com força', 'Os pontos são bem longos', 'O tecido está frouxo'], 'Voltar ao ponto anterior fecha a linha sem buraco.'),
    q('b13', 'bordado-5', 'Em curva, o ponto atrás deve ser?', 'Mais curto, para acompanhar a curva', ['Mais longo, para andar rápido', 'Sempre do mesmo tamanho da reta', 'Apertado até repuxar'], 'Ponto longo quebra a curva em retas.'),
    q('b14', 'bordado-6', 'No ponto haste, o efeito de cordão se mantém quando?', 'A linha fica sempre do mesmo lado da agulha', ['A linha muda de lado a cada ponto', 'O ponto é bem longo e frouxo', 'A tensão repuxa o tecido'], 'Lado constante mantém inclinação e cordão regulares.'),
    q('b15', 'bordado-6', 'Pétala de margarida com relevo pede?', 'Alça só encostada, sem achatar na fixação', ['Alça esmagada contra o tecido', 'Fixação longe da ponta da alça', 'Alças de tamanhos bem diferentes'], 'Pétala achatada perde o relevo da margarida.'),
  ],
  [
    q('b16', 'bordado-7', 'Ponto cheio funciona melhor em?', 'Forma pequena, como pétala e folha estreita', ['Área enorme da peça inteira', 'Borda de pano de uso', 'Grade de ponto cruz'], 'Área grande em cheio pesa, gasta linha e repuxa o tecido.'),
    q('b17', 'bordado-7', 'A direção do ponto cheio deve?', 'Seguir o comprimento e a forma da parte bordada', ['Ser sempre reta, ignorando a forma', 'Cruzar de qualquer jeito sobre buracos', 'Mudar a cada ponto sem critério'], 'Direção acompanhando a forma cria movimento e volume.'),
    q('b18', 'bordado-7', 'Nó francês firme exige?', 'Segurar o enrolado com o dedo até a agulha passar', ['Muitas voltas até virar bolota', 'Voltar no mesmo buraco de saída', 'Puxar rápido sem segurar'], 'Segurar o enrolado assenta o nó no lugar certo.'),
    q('b19', 'bordado-8', 'Festonê regular depende de?', 'Mesma distância da borda e mesmo espaço entre pontos', ['Pontos cada vez mais longe da borda', 'Linha bem apertada ondulando a borda', 'Tesoura de papel no corte do tecido'], 'Regularidade mantém a borda plana e acabada.'),
    q('b20', 'bordado-8', 'Aplicação que não enruga na lavagem pede?', 'Testar e lavar os dois tecidos juntos antes', ['Colar sem costurar o contorno', 'Recortar sem margem e sem teste', 'Usar tecido que encolhe diferente do fundo'], 'Encolhimento diferente enruga a peça na primeira lavagem.'),
  ],
  [
    q('b21', 'bordado-9', 'Composição com leitura boa tem?', 'Ponto focal, respiro e equilíbrio', ['Todo espaço vazio preenchido', 'Motivos todos do mesmo tamanho disputando', 'Desenho encostado nas bordas'], 'O vazio ao redor também faz parte do desenho.'),
    q('b22', 'bordado-9', 'Testar a composição de longe serve para?', 'Ver se o motivo se lê e se algum canto pesa demais', ['Escolher a cor da linha', 'Medir a metragem', 'Apertar o bastidor'], 'De longe, peso mal distribuído aparece.'),
    q('b23', 'bordado-10', 'Textura bem combinada usa?', 'Duas ou três texturas com papel definido', ['Todas as texturas ao mesmo tempo', 'Uma textura só em tudo, sempre', 'Relevo escondendo o desenho'], 'Fundo quieto e motivo com relevo criam contraste.'),
    q('b24', 'bordado-10', 'Área grande de preenchimento pede?', 'Ponto espaçado, com tempo e linha estimados antes', ['Ponto cheio pesado sem medir', 'Fio grosso até estourar o contorno', 'Preencher sem olhar o relógio'], 'Preenchimento espaçado protege tempo, linha e tecido.'),
    q('b25', 'bordado-10', 'Mostruário de texturas próprio serve para?', 'Cliente escolher acabamento sem amostra nova a cada vez', ['Copiar o trabalho de outra bordadeira', 'Substituir a peça entregue', 'Esconder o preço'], 'Mostruário seu mostra seu acabamento com verdade.'),
  ],
  [
    q('b26', 'bordado-11', 'Ponto cruz se começa com segurança por onde?', 'Pelo centro do gráfico e do tecido, com margem conferida', ['Pelo canto, sem medir', 'Pela borda do tecido', 'Pela cor mais difícil, em qualquer lugar'], 'Começar pelo centro faz o desenho caber com margem igual.'),
    q('b27', 'bordado-11', 'Erro de uma casa na contagem deve ser?', 'Desmanchado assim que percebido', ['Ignorado, porque some no fim', 'Compensado apertando os pontos seguintes', 'Escondido com forro'], 'Uma casa desloca o desenho inteiro.'),
    q('b28', 'bordado-11', 'Gráfico de ponto cruz para vender segue qual regra?', 'Gráfico seu, de domínio público conferido ou com licença comercial', ['Qualquer gráfico achado na internet', 'Gráfico de revista copiado à mão', 'Desenho de outra bordadeira sem permissão'], 'Direito do gráfico vale igual ao direito do risco.'),
    q('b29', 'bordado-12', 'Superfície de ponto cruz uniforme exige?', 'Todas as cruzes com a mesma perna por cima', ['Perna trocada a cada fileira', 'X bem apertado repuxando a grade', 'Nó grande atrás de cada cor'], 'Perna trocada muda o brilho e parece mancha.'),
    q('b30', 'bordado-12', 'Avesso limpo no ponto cruz evita principalmente?', 'Linha atravessando por trás de área clara vazia', ['Arremate por baixo dos pontos', 'Conferir o avesso durante o trabalho', 'Tensão encostada sem repuxar'], 'Travessia em área clara aparece por transparência na frente.'),
  ],
  [
    q('b31', 'bordado-13', 'Paleta que lê melhor costuma ter?', 'Três a cinco cores, com destaque em dose pequena', ['A caixa inteira de meadas', 'Todas as cores gritando juntas', 'Destaque do tamanho da cor principal'], 'Paleta curta destaca o motivo e custa menos.'),
    q('b32', 'bordado-13', 'Cor se escolhe com segurança como?', 'Testando as meadas sobre o tecido, na luz de uso', ['Olhando só a caixa de linhas', 'Pela foto com filtro de outra pessoa', 'Sem anotar código nenhum'], 'Fundo claro ou escuro muda a força da cor.'),
    q('b33', 'bordado-14', 'Degradê sem listra dura pede?', 'Fileira de transição misturando fios dos tons vizinhos', ['Troca brusca de tom', 'Tons de famílias diferentes sem teste', 'Fio grosso estourando o contorno'], 'Transição misturada cria sombra e volume.'),
    q('b34', 'bordado-14', 'Número de fios maior na agulha deixa o ponto?', 'Mais fechado e com mais relevo', ['Mais leve e transparente', 'Sem cor nenhuma', 'Impossível de lavar'], 'Menos fios deixam o tecido aparecer e a cor mais leve.'),
    q('b35', 'bordado-14', 'Metragem de linha se garante como?', 'Estimando num trecho medido, com margem, e comprando de uma vez', ['Comprando aos poucos, de lotes diferentes', 'Chutando no fim da peça', 'Sem contar arremate nem erro'], 'Linha que falta no meio custa tempo e tom diferente.'),
  ],
  [
    q('b36', 'bordado-15', 'Avesso limpo significa?', 'Sem fio solto, nó aparente ou travessia em área clara', ['Forro escondendo qualquer erro da frente', 'Nó grande segurando tudo', 'Linha atravessando o tecido inteiro'], 'Avesso cuidado é prova de capricho e de arremate firme.'),
    q('b37', 'bordado-15', 'Lavar peça bordada pede?', 'Água fria ou morna, sabão neutro, sem esfregar nem torcer', ['Água quente e torcida forte', 'Esfregar o ponto até clarear', 'Sol direto para secar rápido'], 'Mão leve protege ponto, cor e tecido.'),
    q('b38', 'bordado-15', 'Passar bordado com ponto alto se faz?', 'Pelo avesso, com pano de proteção, sem arrastar o ferro', ['Direto sobre o nó, com ferro pesado', 'Com a peça ainda úmida e torta', 'Arrastando até achatar a margarida'], 'Ferro direto achata relevo e pode marcar a peça.'),
    q('b39', 'bordado-16', 'Ao fechar no bastidor de exposição, a ordem certa é?', 'Centralizar, conferir de longe e só então cortar o excesso', ['Cortar o excesso antes de montar', 'Colar sobre o bordado para firmar', 'Apertar sem olhar o centro'], 'Cortar antes de centralizar perde a margem.'),
    q('b40', 'bordado-16', 'Antes de embalar a peça acabada, confira?', 'Ponta solta, alfinete e agulha esquecida', ['Só a frente da peça', 'Se o risco ainda aparece bonito', 'Se o forro solta tinta'], 'Segurança de entrega faz parte do acabamento.'),
  ],
  [
    q('b41', 'bordado-17', 'Peça vendável repetível é a que tem?', 'Formato testado, tempo medido e ficha de padrão escrita', ['Catálogo enorme logo no começo', 'Foto copiada de outra bordadeira', 'Promessa de reposição de peça única'], 'Padrão escrito permite repetir igual à foto.'),
    q('b42', 'bordado-17', 'Ficha da peça registra o quê?', 'Tamanho, posição do motivo, paleta, fios e fechamento', ['Só o preço final', 'Só o nome da cliente', 'Nada, memória basta'], 'Sem ficha, a segunda peça sai diferente da primeira.'),
    q('b43', 'bordado-18', 'Foto fiel de peça bordada mostra?', 'Cor, tamanho e acabamento reais, sem filtro que engana', ['Cor saturada por filtro', 'Defeito apagado na edição', 'Tamanho escondido sem medida'], 'Foto que promete o que a peça não é gera devolução.'),
    q('b44', 'bordado-18', 'A melhor luz barata para fotografar bordado é?', 'Luz do dia perto de janela, sem sol direto', ['Lâmpada amarela de teto', 'Sol forte estourando o tecido claro', 'Flash direto no ponto alto'], 'Luz difusa mostra ponto e cor com verdade.'),
    q('b45', 'bordado-18', 'Além da frente, a foto de venda deve mostrar?', 'Avesso ou forro, fechamento, detalhe e referência de tamanho', ['Só o fundo da casa', 'Documento e endereço ao fundo', 'Outra peça de outra pessoa'], 'Acabamento fotografado com verdade é argumento de venda.'),
  ],
  [
    q('b46', 'bordado-19', 'Preço de bordado com conta aberta soma?', 'Material, tempo de mão, custo fixo e margem', ['Só o material gasto', 'Só o preço da concorrente', 'Material menos desconto sem conta'], 'Hora valendo zero é prejuízo com agenda cheia.'),
    q('b47', 'bordado-19', 'Se o preço com conta não cabe no formato, o ajuste honesto é?', 'Mudar o produto: motivo menor ou fechamento mais simples', ['Apagar suas horas da conta', 'Trabalhar de graça para fechar', 'Copiar preço alheio sem conta'], 'Produto se ajusta; tempo de mão não some da conta.'),
    q('b48', 'bordado-20', 'Encomenda profissional combina antes do primeiro ponto?', 'Motivo, tamanho, cores, preço, prazo, revisão e entrega por escrito', ['Só o preço falado de memória', 'Prazo impossível para não perder a venda', 'Revisão infinita sem limite'], 'Combinado claro protege cliente e bordadeira.'),
    q('b49', 'bordado-20', 'Mudança pedida no meio da encomenda é?', 'Novo combinado, com novo preço e prazo aprovados antes', ['Obrigação gratuita de desmanchar tudo', 'Motivo para entregar atrasado sem avisar', 'Troca feita sem aprovação'], 'Mudança aprovada antes evita retrabalho sem pagamento.'),
    q('b50', 'bordado-20', 'Direito sobre o risco na venda significa?', 'Vender só desenho original ou com licença comercial guardada', ['Copiar gráfico de terceiro bordando à mão', 'Usar personagem e logotipo sem permissão', 'Anunciar com foto alheia'], 'Seu caderno de motivos é patrimônio e proteção.'),
  ],
];

const EMBROIDERY_FINAL_BASE: ExamQuestion[] = [
  q('bf01', 'bordado-2', 'Peça que entorta ao sair do bastidor provavelmente sofreu o quê?', 'Tecido esticado além da trama ou puxado de um canto só', ['Ponto atrás bem feito', 'Paleta curta demais', 'Foto fiel demais'], 'Tensão de tambor, sem distorcer, mantém o desenho.'),
  q('bf02', 'bordado-4', 'Antes de vender, o risco da peça precisa ser?', 'Original seu ou com direito comercial comprovado e guardado', ['Copiado de gráfico de terceiro', 'Personagem famoso feito à mão', 'Foto de outra bordadeira'], 'Direito do desenho protege venda e reputação.'),
  q('bf03', 'bordado-6', 'Caule em haste e flor em margarida bem feitos pedem?', 'Linha sempre do mesmo lado e alça só encostada, sem achatar', ['Tensão repuxando o tecido', 'Pétalas esmagadas na fixação', 'Pontos longos e irregulares'], 'Regularidade e relevo fazem o motivo ser reconhecido.'),
  q('bf04', 'bordado-9', 'Peça cheia e confusa se corrige primeiro como?', 'Tirando elemento, dando respiro e reforçando o ponto focal', ['Acrescentando mais motivos', 'Preenchendo todo vazio', 'Trocando todas as cores'], 'Composição é foco e respiro, não quantidade.'),
  q('bf05', 'bordado-12', 'Ponto cruz profissional se reconhece por?', 'Mesma perna por cima e avesso sem travessia em área clara', ['Nó grande atrás de cada cor', 'X apertado repuxando a grade', 'Brilho manchado de perna trocada'], 'Uniformidade na frente e limpeza atrás andam juntas.'),
  q('bf06', 'bordado-14', 'Linha faltando no meio da peça se evita com?', 'Estimativa em trecho medido, margem e compra de uma vez', ['Compra aos poucos de lotes diferentes', 'Chute sem medir nada', 'Fio grosso em forma pequena'], 'Conta de metragem protege tom, prazo e custo.'),
  q('bf07', 'bordado-15', 'Acabamento que sustenta a venda inclui?', 'Avesso limpo, lavagem leve e ferro pelo avesso com proteção', ['Risco visível na entrega', 'Fio solto atrás escondido', 'Ferro direto achatando o relevo'], 'Cliente compara a peça entregue com a foto da venda.'),
  q('bf08', 'bordado-18', 'Foto de venda honesta é a que?', 'Mostra cor, tamanho e acabamento iguais aos da peça', ['Usa filtro que satura e apaga defeito', 'Esconde avesso e medida', 'Copia a foto de outra bordadeira'], 'Foto fiel vende sem gerar devolução.'),
  q('bf09', 'bordado-19', 'Preço saudável de bordado nasce de?', 'Material, tempo medido, custo fixo e margem na conta', ['Só material, com hora valendo zero', 'Desconto sem conta', 'Preço copiado sem a sua conta'], 'Conta fechada sustenta o trabalho no mês seguinte.'),
  q('bf10', 'bordado-20', 'Encomenda bem fechada combina por escrito?', 'Motivo, preço, prazo, revisão e entrega, antes do primeiro ponto', ['Só confiança, sem combinado', 'Prazo impossível e revisão infinita', 'Mudança gratuita no meio do caminho'], 'Combinado claro transforma encomenda em cliente que volta.'),
];

const EMBROIDERY_SECTION_EXTRA: ExamQuestion[][] = [
  [
    q('bx101', 'bordado-1', 'Seu contorno delicado está grosso e estourando o desenho. A causa provável é?', 'Seis fios da meada onde o ponto pede dois ou três', ['Tecido claro demais', 'Bastidor grande demais', 'Luz boa demais'], 'Fio na medida do ponto: contorno pede poucos fios.'),
    q('bx102', 'bordado-1', 'O tecido estica como malha ao puxar de leve. Para bordar nele, você?', 'Usa entretela de reforço ou troca por trama regular', ['Aperta mais o bastidor até firmar', 'Usa agulha mais grossa', 'Borda sem bastidor'], 'Tecido que estica deforma o desenho sem reforço.'),
    q('bx103', 'bordado-1', 'Agulha número 5 a 7 com dois ou três fios é indicada porque?', 'Olho comporta a meada sem desfiar e a ponta não fura a trama', ['É a mais cara da loja', 'Serve para qualquer tecido sem teste', 'Dispensa bastidor'], 'Agulha certa atravessa sem rasgar nem furar.'),
    q('bx104', 'bordado-2', 'Ao sair do bastidor, o círculo virou oval. O que aconteceu?', 'Tecido esticado além da trama, puxado de um canto só', ['Ponto atrás bem feito', 'Paleta curta demais', 'Risco fino demais'], 'Tensão de tambor sem distorcer mantém o tamanho.'),
    q('bx105', 'bordado-2', 'A trama do tecido montado está entortando em diagonal. Isso indica?', 'Esticamento além da trama: solte e remonte com a mão espalmada', ['Tensão perfeita de tambor', 'Tecido de qualidade superior', 'Centro bem marcado'], 'Trama quadrada é o sinal da tensão certa.'),
    q('bx106', 'bordado-1', 'Depois de lavar o retalho, a cor da linha manchou o tecido. A decisão certa é?', 'Trocar a linha e repetir o teste antes da peça boa', ['Bordar a peça e torcer para não manchar', 'Lavar a peça pronta com água quente', 'Esconder a mancha com forro'], 'Solidez se prova no retalho, não na peça entregue.'),
    q('bx107', 'bordado-2', 'O desenho ficou encostado na borda do aro, sem respiro. O problema é?', 'Mão sem apoio, margem curta e acabamento difícil', ['Motivo grande demais para vender', 'Parafuso no lugar errado', 'Tecido claro demais'], 'Respiro e margem fazem parte da montagem.'),
    q('bx108', 'bordado-1', 'Guardar a agulha espetada no tecido da peça durante a pausa é?', 'Risco: agulha vai para almofadinha ou caixinha fechada', ['O jeito mais prático e seguro', 'Bom para marcar onde parou', 'Indiferente para a peça'], 'Agulha solta fura mão, sofá e a própria peça.'),
    q('bx109', 'bordado-2', 'Você vai guardar a peça bordada por duas semanas. O bastidor deve?', 'Ser afrouxado ou retirado para não marcar a trama', ['Ficar bem apertado para não deformar', 'Ser apertado ainda mais', 'Ficar com o parafuso embaixo'], 'Aro apertado por dias marca e deforma o tecido.'),
    q('bx110', 'bordado-1', 'Kit mínimo que ensina de verdade sem gastar é?', 'Retalho de trama regular, meada, agulha certa, tesoura e bastidor simples', ['Kit completo de vitrine antes do primeiro ponto', 'Só linha cara importada', 'Tecido de malha fina e agulha grossa'], 'Material barato certo vence kit caro errado.'),
  ],
  [
    q('bx201', 'bordado-3', 'Em tecido escuro, a marca de transferência some no manuseio. Você?', 'Troca o método e retesta no retalho antes da peça boa', ['Risca mais forte com caneta comum', 'Borda de memória sem risco', 'Usa carbono de papel comum'], 'Método fraco se troca no teste, não na peça.'),
    q('bx202', 'bordado-3', 'A caneta que apaga com calor voltou a aparecer no frio. A lição é?', 'Testar riscar, bordar, lavar e passar no retalho antes', ['Nunca mais usar caneta nenhuma', 'Passar ferro mais quente na peça pronta', 'Esconder com bordado por cima'], 'Só o teste completo aprova o método.'),
    q('bx203', 'bordado-4', 'Detalhe do desenho menor que a largura do ponto vai virar?', 'Borrão de linha ilegível na peça pronta', ['Detalhe fino e elegante', 'Textura rica', 'Ponto focal'], 'Detalhe precisa caber um ponto dentro.'),
    q('bx204', 'bordado-4', 'Cliente pede personagem famoso bordado para vender na feira. Você?', 'Recusa o personagem e oferece desenho original seu', ['Borda porque é feito à mão', 'Muda só a cor do personagem', 'Copia sem assinar'], 'Bordar à mão não transfere direito do desenho alheio.'),
    q('bx205', 'bordado-3', 'O risco ficou grosso e aparece ao lado do ponto. A correção é?', 'Riscar linha fina e leve, só com o contorno necessário', ['Bordar com fio mais grosso para cobrir', 'Apertar a linha até esconder', 'Lavar com água quente'], 'Linha fina mostra o caminho sem sobrar ao lado.'),
    q('bx206', 'bordado-4', 'Esboço datado guardado no caderno serve para?', 'Provar autoria do risco e repetir o motivo em encomenda', ['Enfeitar o caderno', 'Substituir a ficha da peça', 'Dispensar o teste no retalho'], 'Autoria registrada protege venda e reputação.'),
    q('bx207', 'bordado-3', 'Faltou um trecho do risco no meio do desenho. O certo é?', 'Completar o trecho agora, antes de bordar', ['Chutar o caminho no meio do bordado', 'Apagar o resto do risco', 'Mudar o motivo sem avisar'], 'Trecho sem risco vira chute no meio do trabalho.'),
    q('bx208', 'bordado-4', 'Olho de 2 mm no desenho bordável se resolve com?', 'Um nó francês no lugar do círculo miúdo', ['Círculo bordado em ponto cheio', 'Mais detalhe ao redor', 'Fio de seis fios'], 'Simplificar é trocar detalhe ilegível por ponto legível.'),
    q('bx209', 'bordado-3', 'Transferir com luz de janela funciona melhor em?', 'Tecido claro, com desenho atrás e cópia de linha fina', ['Tecido preto e grosso', 'Qualquer tecido sem teste', 'Malha que estica'], 'Tecido escuro pede carbono de tecido ou giz testado.'),
    q('bx210', 'bordado-4', 'Motivo que se lê de longe tem?', 'Formas grandes claras e detalhe com espaço para o ponto', ['Dez detalhes miúdos disputando', 'Traço confuso e cheio', 'Tamanho sempre enorme'], 'Leitura de longe é prova do desenho bordável.'),
  ],
  [
    q('bx301', 'bordado-5', 'A linha do contorno ficou com buracos entre os pontos. Por quê?', 'A agulha não voltou ao fim do ponto anterior', ['O tecido é claro demais', 'A meada tem fios demais', 'O bastidor é grande'], 'Voltar ao ponto anterior fecha a linha contínua.'),
    q('bx302', 'bordado-5', 'Curva do contorno quebrou em retas visíveis. A correção é?', 'Encurtar o ponto para cerca de 2 mm na curva', ['Alongar o ponto para andar rápido', 'Apertar a linha com força', 'Trocar para alinhavo'], 'Ponto curto acompanha a curva sem quebrar.'),
    q('bx303', 'bordado-6', 'O caule em haste destorceu no meio, com um degrau. A causa é?', 'Linha mudou de lado da agulha naquele ponto', ['Fio verde demais', 'Caule curvo demais', 'Centro da flor marcado'], 'Lado constante mantém o cordão da haste.'),
    q('bx304', 'bordado-6', 'Pétalas de margarida de tamanhos diferentes indicam?', 'Alça sem medida, puxada sem conferir pelo risco', ['Centro bem marcado', 'Relevo bem feito', 'Fio na medida'], 'Meça a alça pelo risco antes de fixar.'),
    q('bx305', 'bordado-5', 'Alinhavo regular se reconhece por?', 'Ponto e espaço do mesmo tamanho, tecido sem franzir', ['Pontos bem diferentes entre si', 'Linha apertada repuxando', 'Nó aparente na frente'], 'Regularidade transforma alinhavo em acabamento.'),
    q('bx306', 'bordado-6', 'Fixação da margarida longe da ponta da alça causa?', 'Pétala solta que levanta e perde a forma', ['Mais relevo e firmeza', 'Flor maior e bonita', 'Centro mais firme'], 'Fixação é na ponta, com pontinho por cima da alça.'),
    q('bx307', 'bordado-5', 'Letra bordada ilegível com ponto longo nas voltas se corrige?', 'Encurtando o ponto nas curvas e soltando a tensão', ['Bordando por cima com mais linha', 'Apertando até firmar', 'Trocando a cor da letra'], 'Curva de letra pede ponto curto e tensão encostada.'),
    q('bx308', 'bordado-6', 'Folha em margarida alongada difere da pétala porque?', 'Alça mais longa e larga, sozinha, sem centro de flor', ['Usa outro tipo de agulha', 'Não tem fixação', 'É feita sem alça'], 'Mesmo ponto, medida e arranjo diferentes.'),
    q('bx309', 'bordado-5', 'Arremate com nó aparente na frente deve ser substituído por?', 'Passar a linha por baixo dos pontos do avesso', ['Nó maior e mais firme', 'Cola sobre o nó', 'Cortar rente sem arrematar'], 'Arremate invisível não marca a frente nem o avesso.'),
    q('bx310', 'bordado-6', 'Haste repuxando o tecido ao redor do caule indica?', 'Tensão forte demais para a curva do caule', ['Cordão bem formado', 'Ponto curto demais', 'Linha do lado certo'], 'Firmeza vem do caminho da agulha, não da força.'),
  ],
  [
    q('bx401', 'bordado-7', 'Pétala em ponto cheio com buraco de tecido aparecendo pede?', 'Voltar com ponto de cobertura no mesmo sentido, encostando os pontos', ['Cruzar linha por cima de qualquer jeito', 'Apertar os pontos seguintes', 'Trocar a cor da pétala'], 'Buraco se fecha com ponto encostado na direção da forma.'),
    q('bx402', 'bordado-7', 'Nó francês de quatro voltas enrosca e solta na lavagem. O ajuste é?', 'Uma ou duas voltas, segurando o enrolado até a agulha passar', ['Mais voltas para firmar', 'Voltar no mesmo buraco de saída', 'Puxar rápido sem segurar'], 'Nó nasce do enrolado assentado, não da força.'),
    q('bx403', 'bordado-8', 'Borda em festonê ondulando denuncia?', 'Distância da borda ou espaço entre pontos variando', ['Regularidade bem feita', 'Tesoura certa', 'Aplicação bem presa'], 'Duas medidas regulares mantêm a borda plana.'),
    q('bx404', 'bordado-8', 'Aplicação enrugou na primeira lavagem porque?', 'Tecidos encolhem diferente e não foram testados juntos', ['Festonê regular demais', 'Margem dobrada', 'Contorno bem costurado'], 'Teste e lavagem dos dois tecidos antes de montar.'),
    q('bx405', 'bordado-7', 'Preencher área grande inteira em ponto cheio causa?', 'Peso, gasto de linha e repuxo do tecido ao redor', ['Acabamento mais profissional sempre', 'Economia de tempo', 'Leitura melhor de longe'], 'Forma pequena pede cheio; área grande, ponto espaçado.'),
    q('bx406', 'bordado-7', 'Direção do ponto cheio seguindo o comprimento da pétala cria?', 'Movimento e volume como nervuras da folha', ['Degrau na superfície', 'Buraco no meio', 'Repuxo ao redor'], 'Direção acompanhando a forma dá vida ao cheio.'),
    q('bx407', 'bordado-8', 'Cortar tecido com tesoura de linha e vice-versa resulta em?', 'As duas tesouras cegas e corte mastigado', ['Corte mais rápido', 'Borda mais limpa', 'Economia de ferramenta'], 'Cada tesoura no seu material, guardada fechada.'),
    q('bx408', 'bordado-8', 'Ponta da aplicação levantada onde o dedo enrosca indica?', 'Contorno frouxo ou margem curta sem prender', ['Aplicação bem assentada', 'Festonê regular', 'Teste de lavagem feito'], 'Volta inteira presa bem na dobra, sem ponta solta.'),
    q('bx409', 'bordado-7', 'Contornar a forma antes do ponto cheio serve para?', 'Guiar a agulha e esconder entrada e saída dos pontos', ['Gastar mais linha', 'Deixar a borda serrilhada', 'Substituir o preenchimento'], 'Contorno prévio deixa a borda do cheio limpa.'),
    q('bx410', 'bordado-8', 'Colar aplicação sem costurar o contorno para vender é?', 'Risco: solta na lavagem e no uso, costure a volta inteira', ['Acabamento profissional rápido', 'Igual a costurar', 'Melhor que festonê'], 'Aplicação vendável é presa com ponto, não só cola.'),
  ],
  [
    q('bx501', 'bordado-9', 'Peça cheia que cansa o olhar se corrige primeiro como?', 'Tirando elemento e dando respiro ao ponto focal', ['Acrescentando mais motivos', 'Preenchendo todo vazio', 'Trocando todas as cores'], 'Composição é foco e respiro, não quantidade.'),
    q('bx502', 'bordado-9', 'Virar a peça de cabeça para baixo no teste serve para?', 'Enxergar peso mal distribuído sem o assunto conhecido', ['Escolher a cor da linha', 'Medir a metragem', 'Apertar o bastidor'], 'Equilíbrio de massas aparece sem o motivo distrair.'),
    q('bx503', 'bordado-10', 'Fundo de 100 cm² em ponto cheio, sem medir, pode custar?', 'Mais de dez horas e várias meadas não cobradas', ['Quase nada, cheio rende rápido', 'Só o preço do tecido', 'Menos que alinhavo'], 'Meça 1 cm² e multiplique pela área antes.'),
    q('bx504', 'bordado-10', 'Texturas misturadas todas ao mesmo tempo viram?', 'Ruído onde nenhum relevo se lê', ['Riqueza garantida', 'Ponto focal claro', 'Respiro da peça'], 'Duas ou três texturas com papel definido.'),
    q('bx505', 'bordado-9', 'Motivo de 8 cm encostado no aro de 20 cm perde?', 'Respiro: parece apertado e sem ar ao redor', ['Cor e contraste', 'Tensão do tecido', 'Centro marcado'], 'Respiro é parte do desenho, não falta de bordado.'),
    q('bx506', 'bordado-10', 'Luz de lado sobre o mostruário de texturas mostra?', 'Relevo de cada ponto separado sem precisar de cor nova', ['A cor verdadeira sem erro', 'O preço da peça', 'A metragem da linha'], 'Relevo se lê com luz rasante de janela.'),
    q('bx507', 'bordado-9', 'A três metros a peça vira ruído. O problema é?', 'Composição: tamanho, contraste ou quantidade de elementos', ['Ponto mal feito de perto', 'Tecido claro demais', 'Bastidor pequeno demais'], 'Leitura de longe se corrige no risco, não bordando mais.'),
    q('bx508', 'bordado-10', 'Relevo alto em peça de uso e lavagem frequente pede?', 'Teste no retalho lavado antes de usar na peça', ['Nó maior para durar', 'Cola por trás do relevo', 'Fio mais grosso sempre'], 'Textura também precisa aguentar o uso real.'),
    q('bx509', 'bordado-9', 'Número ímpar de elementos e repetição com variação criam?', 'Movimento e ritmo sem inventar motivo novo a cada espaço', ['Simetria dura', 'Confusão garantida', 'Falta de foco sempre'], 'Ritmo é repetição variada guiando o olho.'),
    q('bx510', 'bordado-10', 'Mostruário próprio de texturas ajuda a vender porque?', 'Cliente escolhe acabamento sem amostra nova a cada encomenda', ['Substitui a peça entregue', 'Esconde o preço', 'Copia o trabalho alheio'], 'Mostruário seu prova seu acabamento com verdade.'),
  ],
  [
    q('bx601', 'bordado-11', 'Erro de uma casa na contagem do ponto cruz deve ser?', 'Desmanchado assim que percebido, antes de seguir', ['Ignorado porque some no fim', 'Compensado apertando os pontos', 'Escondido com forro'], 'Uma casa desloca o desenho inteiro.'),
    q('bx602', 'bordado-11', 'Começar pelo centro do gráfico e do tecido garante?', 'Motivo cabendo com margem igual dos quatro lados', ['Contagem sem erro sozinha', 'Cor certa da meada', 'Avesso limpo automático'], 'Centro marcado é a referência da grade.'),
    q('bx603', 'bordado-12', 'Brilho manchado na superfície do ponto cruz denuncia?', 'Perna da cruz trocada no meio da fileira', ['Cor errada da meada', 'Grade contável demais', 'Centro bem marcado'], 'Mesma perna por cima em todos os X.'),
    q('bx604', 'bordado-12', 'Linha atravessando atrás de área clara aparece?', 'Na frente, por transparência contra a luz', ['Só no avesso, sem problema', 'Depois de lavar, some', 'Como textura rica'], 'Conduza por baixo dos pontos ou arremate e recomece.'),
    q('bx605', 'bordado-11', 'Agulha de ponta fina furando o fio da grade causa?', 'Casa deformada e ponto fora do lugar da grade', ['Ponto mais bonito', 'Contagem mais fácil', 'Avesso mais limpo'], 'Ponta rombuda entra no buraco da trama sem furar o fio.'),
    q('bx606', 'bordado-12', 'Meias cruzes na ida e fechamento na volta mantêm?', 'Tensão, ritmo e brilho iguais na fileira inteira', ['Contagem errada', 'Avesso sujo', 'Grade entortada'], 'Ritmo ida e volta uniformiza a superfície.'),
    q('bx607', 'bordado-11', 'Contar em grupos de dez com alfinete serve para?', 'Não se perder na grade nem no gráfico', ['Bordar mais rápido sem conferir', 'Substituir o centro marcado', 'Escolher a cor seguinte'], 'Marca a cada dez casas é memória externa da contagem.'),
    q('bx608', 'bordado-12', 'X apertado demais na grade causa?', 'Casa entortada e tecido repuxado ao redor', ['Superfície mais uniforme', 'Avesso mais limpo', 'Brilho mais bonito'], 'Tensão só encostada, como em todo bordado.'),
    q('bx609', 'bordado-11', 'Gráfico desenhado por você em papel quadriculado é?', 'Repertório próprio que pode vender sem depender de gráfico alheio', ['Cópia disfarçada', 'Proibido de vender', 'Inferior sempre ao comprado'], 'Gráfico seu é patrimônio e proteção de venda.'),
    q('bx610', 'bordado-12', 'Nó grande atrás de cada troca de cor no ponto cruz cria?', 'Volume que marca na frente e incomoda no uso', ['Avesso profissional', 'Superfície uniforme', 'Contagem certa'], 'Arremate por baixo dos pontos, sem nó aparente.'),
  ],
  [
    q('bx701', 'bordado-13', 'Flor some no tecido cru mesmo com cor bonita. Falta?', 'Contraste de valor entre linha e fundo', ['Mais cores na paleta', 'Destaque maior', 'Fio mais grosso'], 'Foto em preto e branco revela o valor que falta.'),
    q('bx702', 'bordado-13', 'Paleta de três a cinco cores com destaque pequeno lê melhor porque?', 'Hierarquia clara: principal, apoio, destaque e neutro descansando', ['Usa a caixa inteira de meadas', 'Todas as cores gritam juntas', 'Dispensa teste no tecido'], 'Paleta curta destaca o motivo e custa menos.'),
    q('bx703', 'bordado-14', 'Degradê com listra dura entre dois tons se corrige com?', 'Fileira de transição misturando fios dos tons vizinhos', ['Troca ainda mais brusca', 'Fio grosso estourando o contorno', 'Mais um tom distante'], 'Transição misturada apaga o degrau e cria sombra.'),
    q('bx704', 'bordado-14', 'Mesma cor com dois fios e com seis fios muda?', 'Dois deixam cor leve com tecido aparecendo; seis fecham e levantam relevo', ['Nada, fio é fio', 'Só o preço da meada', 'A cor vira outra família'], 'Número de fios é degradê barato com uma meada só.'),
    q('bx705', 'bordado-13', 'Anotar código e lote de cada meada na ficha serve para?', 'Repetir a paleta na encomenda e repor a mesma cor', ['Enfeitar a ficha', 'Dispensar o teste no tecido', 'Esconder o custo'], 'Paleta registrada não depende da memória.'),
    q('bx706', 'bordado-14', 'Linha faltando no meio da peça se evita com?', 'Estimativa em trecho medido, margem e compra de uma vez do mesmo lote', ['Compra aos poucos de lotes diferentes', 'Chute sem medir', 'Fio grosso em forma pequena'], 'Conta de metragem protege tom, prazo e custo.'),
    q('bx707', 'bordado-13', 'Cor escolhida só pela tela do celular, sem testar no tecido, arrisca?', 'Tom e contraste diferentes na peça real', ['Acerto garantido', 'Economia de meada', 'Paleta mais curta'], 'Fundo claro ou escuro muda a força da cor.'),
    q('bx708', 'bordado-14', 'Margem de 20% na estimativa de metragem cobre?', 'Arremate, erro e variação do preenchimento', ['Troca de lote', 'Preço da peça', 'Tempo de bordado'], 'Margem vira resto aproveitável, não prejuízo.'),
    q('bx709', 'bordado-13', 'Neutro entre cores fortes na paleta faz o quê?', 'Descansa o olho e faz o destaque aparecer', ['Apaga o motivo', 'Gasta mais linha', 'Quebra a harmonia sempre'], 'Destaque funciona porque o resto é quieto.'),
    q('bx710', 'bordado-14', 'Misturar lote diferente da mesma cor em área grande aparece?', 'Como faixa de tom diferente, pior depois da lavagem', ['Nunca, cor é cor', 'Só no avesso', 'Como degradê bonito sempre'], 'Mesmo lote para a peça inteira, comprado de uma vez.'),
  ],
  [
    q('bx801', 'bordado-15', 'Avesso contra a luz mostrando sombra de linha em área clara indica?', 'Travessia atrás de área vazia que aparece na frente', ['Avesso limpo aprovado', 'Tensão perfeita', 'Risco bem transferido'], 'Conduza por baixo dos pontos ou arremate e recomece.'),
    q('bx802', 'bordado-15', 'Ferro direto sobre nó francês e margarida causa?', 'Relevo achatado que não volta', ['Brilho profissional', 'Secagem mais rápida sem dano', 'Avesso mais limpo'], 'Ferro pelo avesso, com pano de proteção, sem arrastar.'),
    q('bx803', 'bordado-16', 'Cortar o excesso de tecido antes de centralizar no aro resulta em?', 'Margem perdida e motivo fora do centro sem conserto', ['Fechamento mais rápido e certo', 'Respiro igual garantido', 'Avesso mais limpo'], 'Ordem certa: centralizar, conferir, apertar, cortar.'),
    q('bx804', 'bordado-16', 'Vidro encostando no relevo dentro da moldura pode?', 'Prender umidade e marcar tecido e linha', ['Proteger melhor sempre', 'Aumentar o relevo', 'Dispensar fundo firme'], 'Relevo pede distância do vidro e fundo limpo.'),
    q('bx805', 'bordado-15', 'Torcer a peça bordada molhada para secar rápido deforma?', 'Ponto, tecido e forma do motivo', ['Nada, é o jeito certo', 'Só a cor da linha', 'Só o avesso'], 'Aperte a água com a peça aberta, sem torcer.'),
    q('bx806', 'bordado-16', 'Forro que solta tinta mancha a peça por trás. A prevenção é?', 'Lavar o forro antes de costurar na peça', ['Costurar mais apertado', 'Usar forro escuro sempre', 'Colar em vez de costurar'], 'Forro lavado antes protege a peça de uso.'),
    q('bx807', 'bordado-15', 'Três passadas de inspeção antes de lavar são?', 'Avesso contra a luz, frente de longe e toque procurando ponta', ['Foto, preço e etiqueta', 'Risco, ponto e cor', 'Lavagem, ferro e moldura'], 'Inspeção na bancada pega o defeito antes da cliente.'),
    q('bx808', 'bordado-16', 'Margem franzida atrás do bastidor com alinhavo forma?', 'Saquinho limpo sem cola sobre o bordado', ['Volume que marca a frente', 'Fechamento provisório ruim', 'Motivo fora do centro'], 'Franzido atrás fecha o bastidor de exposição com limpeza.'),
    q('bx809', 'bordado-15', 'Secar peça bordada no sol direto causa?', 'Desbotamento da cor e ressecamento do fio', ['Secagem perfeita e rápida', 'Relevo mais alto', 'Avesso mais limpo'], 'Sombra e apoio aberto protegem cor e fibra.'),
    q('bx810', 'bordado-16', 'Antes de embalar, a conferência final procura?', 'Ponta solta, alfinete e agulha esquecida na peça', ['Só a frente bonita', 'Preço na etiqueta', 'Foto publicada'], 'Segurança de entrega faz parte do acabamento.'),
  ],
  [
    q('bx901', 'bordado-17', 'Motivo leva três horas e o formato só comporta preço de uma. O ajuste é?', 'Simplificar o produto: menor, espaçado ou fechamento simples', ['Apagar suas horas da conta', 'Trabalhar mais rápido sem qualidade', 'Copiar preço alheio'], 'Produto se ajusta; tempo de mão não some da conta.'),
    q('bx902', 'bordado-17', 'Segunda peça diferente da foto denuncia falta de?', 'Ficha de padrão com tamanho, paleta, fios e fechamento', ['Talento para bordar', 'Material caro', 'Catálogo grande'], 'Ficha escrita permite repetir igual à foto.'),
    q('bx903', 'bordado-18', 'Foto com filtro saturado gerando devolução se corrige?', 'Refazendo a foto em luz de janela, comparando com a peça', ['Mudando a peça para igualar o filtro', 'Escondendo o avesso', 'Baixando o preço'], 'Foto fiel vende sem gerar devolução.'),
    q('bx904', 'bordado-18', 'Quatro vistas que decidem a compra são?', 'Frente inteira, detalhe do ponto, avesso e referência de tamanho', ['Só frente bonita repetida', 'Fundo da casa e documento', 'Foto de outra bordadeira'], 'Acabamento fotografado com verdade é argumento de venda.'),
    q('bx905', 'bordado-17', 'Catálogo com dez formatos pela metade vende menos que?', 'Um ou dois formatos testados, repetíveis e bem fotografados', ['Nenhum formato', 'Peça única sem foto', 'Cópia do catálogo alheio'], 'Formato provado sustenta preço e prazo.'),
    q('bx906', 'bordado-18', 'Sol direto estourando o tecido claro na foto pede?', 'Luz difusa de janela, sem sol direto na peça', ['Filtro mais forte', 'Flash direto no ponto', 'Lâmpada amarela de teto'], 'Luz difusa mostra ponto e cor com verdade.'),
    q('bx907', 'bordado-17', 'Tempo real da peça de teste cronometrado serve para?', 'Precificar e prometer prazo que a mão cumpre', ['Enfeitar a ficha', 'Dispensar a conta de material', 'Copiar a concorrente'], 'Tempo medido é o número que entra na conta.'),
    q('bx908', 'bordado-18', 'Guardar fotos originais da peça entregue serve como?', 'Registro do que foi enviado, em caso de discussão', ['Substituto da peça', 'Foto para outro anúncio alheio', 'Prova de autoria do risco'], 'Registro de entrega protege os dois lados.'),
    q('bx909', 'bordado-17', 'Anunciar reposição de peça única como repetível é?', 'Promessa falsa: declare peça única com verdade', ['Estratégia de venda aceitável', 'Igual a formato provado', 'Problema só de foto'], 'Anuncie só o que você repete ou declare única.'),
    q('bx910', 'bordado-18', 'Celular paralelo à peça, sem inclinar, evita?', 'Peça torta e tamanho distorcido na foto', ['Cor fiel', 'Detalhe do ponto', 'Fundo neutro'], 'Foto reta mostra a peça como ela é.'),
  ],
  [
    q('bxa01', 'bordado-19', 'Conta de preço em quatro linhas soma?', 'Material, tempo pela sua hora, custo fixo e margem', ['Só material e desconto', 'Só preço da concorrente', 'Material menos suas horas'], 'Hora valendo zero é prejuízo com agenda cheia.'),
    q('bxa02', 'bordado-19', 'Desconto sem conta para fechar no impulso sai de onde?', 'Do seu tempo e da sua margem, sem você perceber', ['Do material já pago', 'Do custo fixo apenas', 'De lugar nenhum'], 'Desconto consciente sabe quanto cede e por quê.'),
    q('bxa03', 'bordado-20', 'Mudança de cor e tamanho no meio da encomenda é?', 'Novo combinado com novo preço e prazo aprovados antes', ['Obrigação gratuita de desmanchar', 'Motivo para atrasar sem avisar', 'Troca feita sem aprovação'], 'Mudança aprovada antes evita retrabalho sem pagamento.'),
    q('bxa04', 'bordado-20', 'Entrada na encomenda protege principalmente de?', 'Desistência depois do material comprado e da agenda reservada', ['Cliente exigente', 'Foto mal tirada', 'Risco copiado'], 'Entrada reserva material e agenda com justiça.'),
    q('bxa05', 'bordado-19', 'Registro de preço, tempo e material de cada peça mostra?', 'Qual formato realmente dá retorno e qual só ocupa a mão', ['A cor mais bonita', 'O nome das clientes', 'A metragem da linha'], 'Histórico próprio decide formato e preço futuro.'),
    q('bxa06', 'bordado-20', 'Revisão infinita sem limite no combinado vira?', 'Retrabalho sem pagamento e prazo estourado', ['Cliente mais feliz sempre', 'Peça mais bonita garantida', 'Preço mais alto automático'], 'Revisão incluída tem limite claro no contrato curto.'),
    q('bxa07', 'bordado-19', 'Preço abaixo do mercado pode ser estratégia quando?', 'A conta fecha e você sabe quanto está cedendo e por quê', ['Você ignora suas horas', 'Copia o vizinho sem conta', 'Agenda está cheia de prejuízo'], 'Estratégia consciente não é trabalhar de graça.'),
    q('bxa08', 'bordado-20', 'Foto da peça pronta aprovada antes da entrega protege?', 'Cliente e bordadeira de discussão sobre o que foi feito', ['Só a bordadeira', 'Só o preço', 'O risco original'], 'Aprovação registrada fecha a encomenda com clareza.'),
    q('bxa09', 'bordado-19', 'Tempo desejado em vez do tempo medido na conta causa?', 'Preço menor que o trabalho real, prejuízo escondido', ['Margem maior', 'Prazo mais folgado', 'Produto melhor'], 'Tempo medido na peça de teste é o número da conta.'),
    q('bxa10', 'bordado-20', 'Caderno de motivos datado, fichas e fotos originais formam?', 'Patrimônio que permite cobrar pelo seu trabalho sem desenho alheio', ['Arquivo sem uso', 'Substituto do preço', 'Cópia de gráfico de terceiro'], 'Repertório próprio sustenta preço e reputação.'),
  ],
];

const EMBROIDERY_FINAL_EXTRA: ExamQuestion[] = [
  q('bfx01', 'bordado-1', 'Contorno grosso estourando o desenho com seis fios se corrige?', 'Separando dois ou três fios da meada para o contorno', ['Apertando mais a linha', 'Trocando o tecido por malha', 'Usando agulha mais grossa'], 'Fio na medida do ponto mantém o desenho legível.'),
  q('bfx02', 'bordado-2', 'Trama entortando em diagonal no bastidor indica?', 'Esticamento além da trama: remontar com tensão de tambor', ['Montagem perfeita', 'Centro bem marcado', 'Margem generosa'], 'Trama quadrada é o sinal da tensão certa.'),
  q('bfx03', 'bordado-3', 'Método de transferência só entra na peça boa depois de?', 'Teste no retalho: riscar, bordar, lavar e passar aprovado', ['Comprar o produto mais caro', 'Riscar a peça e torcer', 'Usar caneta comum forte'], 'Só o teste aprovado autoriza riscar a peça boa.'),
  q('bfx04', 'bordado-4', 'Desenho bordável e vendável é?', 'Original seu, simples, com detalhe que cabe um ponto dentro', ['Personagem famoso feito à mão', 'Gráfico copiado mudando a cor', 'Detalhe miúdo ilegível'], 'Originalidade é repertório e proteção de venda.'),
  q('bfx05', 'bordado-5', 'Diagrama do ponto atrás fecha a linha porque?', 'A agulha sobe adiante e volta descendo no ponto anterior', ['A linha é apertada com força', 'O ponto é bem longo', 'O tecido está frouxo'], 'A volta ao ponto anterior elimina o buraco.'),
  q('bfx06', 'bordado-6', 'Caule em cordão e pétala com relevo pedem?', 'Linha sempre do mesmo lado na haste e alça só encostada', ['Tensão repuxando o tecido', 'Pétala esmagada na fixação', 'Ponto longo e irregular'], 'Regularidade e relevo fazem o motivo ser reconhecido.'),
  q('bfx07', 'bordado-7', 'Pétala cheia sem buraco e nó que não solta pedem?', 'Ponto encostado seguindo a forma e enrolado segurado até o fim', ['Cruzar linha sobre o buraco', 'Quatro voltas no nó', 'Voltar no mesmo buraco'], 'Superfície e relevo nascem de caminho, não de força.'),
  q('bfx08', 'bordado-8', 'Borda plana em festonê e aplicação que não enruga pedem?', 'Distância e espaço medidos e tecidos testados lavados juntos', ['Cola sem costura', 'Tesoura trocada', 'Margem cortada sem dobra'], 'Regularidade e teste de lavagem sustentam o acabamento.'),
  q('bfx09', 'bordado-9', 'Peça que se lê a três metros tem?', 'Ponto focal claro, respiro e equilíbrio de massas', ['Todo vazio preenchido', 'Motivos iguais disputando', 'Desenho encostado no aro'], 'Composição é caminho do olho, não quantidade.'),
  q('bfx10', 'bordado-10', 'Preenchimento de área grande se decide medindo?', 'Tempo e linha de 1 cm² no retalho, multiplicados pela área', ['Só a cor do fundo', 'O tamanho do bastidor', 'A opinião sem amostra'], 'Conta de área protege tempo, linha e preço.'),
  q('bfx11', 'bordado-11', 'Ponto cruz seguro começa por?', 'Centro do gráfico e do tecido, contando em grupos de dez', ['Canto sem medir margem', 'Cor mais difícil em qualquer lugar', 'Borda do tecido'], 'Centro e contagem fazem o desenho caber.'),
  q('bfx12', 'bordado-12', 'Superfície uniforme e avesso limpo no ponto cruz pedem?', 'Mesma perna por cima e nenhuma travessia em área clara', ['Nó grande atrás de cada cor', 'X apertado repuxando a grade', 'Perna trocada a cada fileira'], 'Frente e avesso contam a mesma história de capricho.'),
  q('bfx13', 'bordado-13', 'Paleta que lê bem sobre o tecido tem?', 'Três a cinco cores testadas no tecido, destaque em dose pequena', ['Caixa inteira de meadas', 'Todas as cores gritando', 'Cor escolhida só pela tela'], 'Contraste de valor e hierarquia fazem o motivo aparecer.'),
  q('bfx14', 'bordado-14', 'Degradê sem listra e linha que não falta pedem?', 'Transição misturada e metragem estimada com margem, mesmo lote', ['Troca brusca de tom', 'Compra aos poucos de lotes diferentes', 'Seis fios em forma pequena'], 'Transição e conta protegem sombra, tom e prazo.'),
  q('bfx15', 'bordado-15', 'Acabamento que sustenta a venda inclui?', 'Inspeção em três passadas, lavagem leve e ferro pelo avesso', ['Risco visível na entrega', 'Fio solto escondido', 'Ferro direto no relevo'], 'Cliente compara a peça entregue com a foto.'),
  q('bfx16', 'bordado-16', 'Fechamento certo em bastidor segue a ordem?', 'Centralizar, conferir de longe, apertar e só então cortar', ['Cortar antes de montar', 'Colar sobre o bordado', 'Apertar sem olhar o centro'], 'Ordem certa evita perder margem e centro.'),
  q('bfx17', 'bordado-17', 'Produto repetível se prova com?', 'Tempo cronometrado, ficha completa e segunda peça igual à foto', ['Catálogo enorme sem teste', 'Foto copiada de outra bordadeira', 'Promessa de reposição de peça única'], 'Padrão escrito transforma treino em produto.'),
  q('bfx18', 'bordado-18', 'Foto honesta de peça bordada mostra?', 'Cor, tamanho, detalhe e avesso iguais aos da peça real', ['Filtro que satura e apaga defeito', 'Tamanho escondido sem medida', 'Foto de outra pessoa'], 'Foto fiel vende sem gerar devolução.'),
  q('bfx19', 'bordado-19', 'Preço saudável de bordado nasce de?', 'Material, tempo medido, custo fixo e margem em conta aberta', ['Só material com hora zero', 'Desconto sem conta', 'Preço copiado sem a sua conta'], 'Conta fechada sustenta o trabalho no mês seguinte.'),
  q('bfx20', 'bordado-20', 'Encomenda bem fechada combina por escrito?', 'Motivo, preço, entrada, prazo, revisão e entrega antes do primeiro ponto', ['Só confiança sem combinado', 'Prazo impossível e revisão infinita', 'Mudança gratuita no meio'], 'Combinado claro transforma encomenda em cliente que volta.'),
];

export const EMBROIDERY_SECTION_EXAMS: ExamQuestion[][] =
  EMBROIDERY_SECTION_BASE.map((section, i) => [...section, ...(EMBROIDERY_SECTION_EXTRA[i] || [])]);
export const EMBROIDERY_FINAL_EXAM: ExamQuestion[] = [...EMBROIDERY_FINAL_BASE, ...EMBROIDERY_FINAL_EXTRA];
