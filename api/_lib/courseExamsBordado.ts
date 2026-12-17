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

export const EMBROIDERY_SECTION_EXAMS: ExamQuestion[][] = [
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

export const EMBROIDERY_FINAL_EXAM: ExamQuestion[] = [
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
