/**
 * Avaliações do curso de música da Cult — gabarito só no servidor.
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

export const MUSIC_SECTION_EXAMS: ExamQuestion[][] = [
  [
    q('m01', 'musica-1', 'A escala maior serve principalmente para quê?', 'Ser a régua de notas do tom, base de melodia e harmonia', ['Enfeitar a partitura', 'Substituir o ritmo', 'Definir o preço da música'], 'Escala é a régua: dela nascem acorde e melodia do tom.'),
    q('m02', 'musica-1', 'Os graus 1, 3 e 5 da escala formam o quê?', 'O esqueleto do acorde maior', ['O compasso', 'A ponte da música', 'O refrão'], 'Tônica, terça e quinta formam a tríade maior.'),
    q('m03', 'musica-2', 'Groove é melhor descrito como?', 'Desvio humano do relógio com tempo firme e acento com intenção', ['Tocar tudo quantizado no grid', 'Tocar o mais rápido possível', 'Ignorar o compasso'], 'Groove é balanço humano sobre tempo firme.'),
    q('m04', 'musica-2', 'Síncope é?', 'Acento fora do tempo forte', ['Nota muito aguda', 'Silêncio no fim da música', 'Acorde com sétima'], 'Síncope desloca o acento e cria balanço.'),
    q('m05', 'musica-2', 'Som robótico no arranjo costuma vir de?', 'Loop quantizado, sem groove nem respiração', ['Banda tocando junta', 'Dinâmica entre seções', 'Virada de bateria'], 'Quantização total apaga o humano do arranjo.'),
  ],
  [
    q('m06', 'musica-3', 'Campo harmônico é?', 'A família de acordes que nasce da escala do tom', ['Qualquer acorde bonito', 'O nome do estúdio', 'A lista de instrumentos'], 'Do campo saem os acordes que conversam no tom.'),
    q('m07', 'musica-3', 'Quem decide se o acorde é maior ou menor?', 'A terça', ['A quinta', 'O baixo', 'O andamento'], 'Terça maior ou menor define o clima do acorde.'),
    q('m08', 'musica-4', 'A cadência V–I transmite o quê?', 'Tensão que resolve, sensação de chegada', ['Tédio', 'Erro de gravação', 'Mudança de gênero'], 'V pede resolução e I entrega a casa.'),
    q('m09', 'musica-4', 'Progressão boa é?', 'Acorde andando com função: repouso, caminho e tensão', ['Coleção de acordes bonitos', 'Sempre a mesma em toda música', 'Só acorde maior'], 'Função é o que faz a harmonia contar história.'),
    q('m10', 'musica-4', 'Blues usa tipicamente qual base harmônica?', 'I–IV–V com sétimas dominantes', ['Só I e vi', 'Acordes aleatórios', 'Nenhum acorde'], 'I–IV–V dominante é o sotaque do blues.'),
  ],
  [
    q('m11', 'musica-5', 'Motivo melódico memorável é?', 'Curto, rítmico, repetido com variação', ['Longo e cheio de saltos', 'Diferente a cada vez', 'Sem ritmo definido'], 'Repetição fixa, variação mantém vivo.'),
    q('m12', 'musica-5', 'Frase de pergunta e resposta serve para?', 'Criar expectativa e resolução na melodia', ['Encher a música', 'Trocar o tom', 'Acelerar o refrão'], 'Pergunta suspende, resposta resolve.'),
    q('m13', 'musica-6', 'O trabalho do pré-refrão é?', 'Levantar a expectativa para o refrão chegar maior', ['Repetir o verso igual', 'Encerrar a música', 'Esconder o hook'], 'Pré-refrão é a rampa do refrão.'),
    q('m14', 'musica-6', 'A ponte serve para?', 'Quebrar e renovar o refrão final', ['Repetir o verso', 'Diminuir a música', 'Trocar o cantor'], 'Ponte despida faz o final voltar grande.'),
    q('m15', 'musica-6', 'Seção sem trabalho definido deve?', 'Ser cortada ou ganhar função', ['Ficar para alongar', 'Repetir três vezes', 'Virar solo longo'], 'Forma é expectativa, não duração.'),
  ],
  [
    q('m16', 'musica-7', 'Tema de letra forte é?', 'Assunto com cena e ponto de vista', ['Palavra solta como "amor"', 'Lista de adjetivos', 'Frase de outro artista'], 'Cena vira verso; palavra solta não.'),
    q('m17', 'musica-7', 'Hook bom é?', 'Curto, concreto, repetível e cantável', ['Longo e abstrato', 'Difícil de falar', 'Escondido no fim'], 'Hook resume a música e volta no refrão.'),
    q('m18', 'musica-8', 'Métrica de letra é?', 'Palavra cabendo na melodia, sílaba forte no tempo forte', ['Número de versos', 'Tamanho da fonte', 'Quantidade de rimas'], 'Letra que não canta ainda não é letra.'),
    q('m19', 'musica-8', 'Revisão de letra se faz principalmente?', 'Cantando e marcando onde tropeça', ['Só olhando o texto', 'Contando palavras', 'Trocando tudo por rima'], 'Tropeço cantando denuncia métrica errada.'),
    q('m20', 'musica-8', 'Rima forçada é problema porque?', 'Entrega amadorismo e manda no sentido', ['É proibida', 'Acelera a música', 'Muda o tom'], 'Rima ajuda o sentido, não algema.'),
  ],
  [
    q('m21', 'musica-9', 'Arranjo profissional dá a cada instrumento?', 'Uma função clara na banda', ['O mesmo papel de todos', 'Volume máximo', 'Solo o tempo todo'], 'Função separa banda de embolado.'),
    q('m22', 'musica-9', 'Banda típica de blues soul inclui?', 'Guitarra limpa com bend, órgão e shuffle', ['Só synth genérico', 'Só violão e voz', 'Orquestra completa'], 'Cada gênero tem sua banda e sotaque.'),
    q('m23', 'musica-10', 'Dinâmica no arranjo é?', 'Variação de energia entre seções, com respiração', ['Volume igual sempre', 'Tudo alto no verso', 'Sem parada nunca'], 'Contraste faz o refrão explodir.'),
    q('m24', 'musica-10', 'Parada antes do refrão serve para?', 'Criar expectativa com silêncio curto', ['Descansar a banda', 'Errar o tempo', 'Diminuir a música'], 'Silêncio com intenção levanta a chegada.'),
    q('m25', 'musica-10', 'Curva de energia reta indica?', 'Arranjo plano, provavelmente robótico', ['Música perfeita', 'Refrão forte', 'Boa dinâmica'], 'Linha reta é a assinatura do loop.'),
  ],
  [
    q('m26', 'musica-11', 'Ficha de produção reúne?', 'Gênero, BPM, tom, estrutura, banda e direção de voz', ['Só o título', 'Só o preço', 'Só a capa'], 'Produtor decide antes de gerar.'),
    q('m27', 'musica-11', 'Letra vazia no motor de geração tende a gerar?', 'Instrumental, sem voz cantada', ['Refrão perfeito', 'Voz em português', 'Master pronta'], 'Sem letra, o motor não tem o que cantar.'),
    q('m28', 'musica-11', 'Marcação de seções na letra serve para?', 'O motor entender verso, pré, refrão e ponte', ['Enfeitar o texto', 'Aumentar o preço', 'Trocar o gênero'], 'Estrutura marcada guia a geração.'),
    q('m29', 'musica-12', 'Comparar tomadas exige?', 'Mesmo volume e critério anotado', ['Ouvir só a primeira', 'A mais alta vence', 'Decidir cansado'], 'Volume igual revela a diferença real.'),
    q('m30', 'musica-12', 'Na escolha da tomada, a análise objetiva?', 'Recomenda; o ouvido do produtor decide', ['Substitui o ouvido', 'É proibida', 'Escolhe pelo preço'], 'Nota recomenda, ouvido decide.'),
  ],
  [
    q('m31', 'musica-13', 'Interpretação vocal forte nasce de?', 'Respiração, dicção e intenção marcadas', ['Gritar o tempo todo', 'Imitar outro cantor', 'Melisma em toda frase'], 'Intenção emociona mais que volume.'),
    q('m32', 'musica-13', 'Dor na voz ao cantar indica?', 'Parar e revisar técnica', ['Continuar forçando', 'Subir o tom', 'Cantar mais alto'], 'Dor é sinal de técnica errada.'),
    q('m33', 'musica-14', 'Clonagem de voz é legítima quando?', 'Com consentimento de quem é dono da voz', ['Imitando famoso sem permissão', 'Escondendo o uso', 'Só se ninguém descobrir'], 'Consentimento vem antes da tecnologia.'),
    q('m34', 'musica-14', 'Gravação caseira limpa pede?', 'Silêncio, distância certa e nível sem estourar', ['Ganho no máximo', 'Eco de banheiro', 'Efeito escondendo a voz'], 'Ambiente e nível decidem a gravação.'),
    q('m35', 'musica-14', 'Amostra de voz própria de 30 segundos serve para?', 'Testar conversão e construir o timbre próprio', ['Vender a voz', 'Imitar artista', 'Substituir a letra'], 'Amostra própria é patrimônio com consentimento total.'),
  ],
  [
    q('m36', 'musica-15', 'Mix é principalmente?', 'Equilíbrio e espaço para cada elemento, voz na frente', ['Tudo alto ao mesmo tempo', 'Preset automático', 'Só subir a voz'], 'Contraste coloca a voz na frente.'),
    q('m37', 'musica-15', 'EQ bem usado começa por?', 'Cortar o que sobra e briga', ['Aumentar tudo', 'Zerar o grave sempre', 'Ignorar a referência'], 'Cortar abre espaço sem embolar.'),
    q('m38', 'musica-16', 'Padrão de loudness do streaming gira em torno de?', '-14 LUFS com teto de pico perto de -1 dB', ['0 LUFS estourando', '-30 LUFS bem baixo', 'Sem padrão nenhum'], 'Master mira o padrão sem esmagar.'),
    q('m39', 'musica-16', 'Limiter serve para?', 'Segurar o pico e chegar no loudness sem distorcer', ['Aumentar o eco', 'Trocar o tom', 'Apagar a voz'], 'Limiter é o teto que protege a master.'),
    q('m40', 'musica-16', 'Entrega profissional inclui?', 'Arquivo leve que abre no celular, nome e créditos certos', ['WAV gigante sem nome', 'Só o áudio solto', 'Capa de terceiro'], 'Entrega também é produto.'),
  ],
  [
    q('m41', 'musica-17', 'Camadas de direito numa música incluem?', 'Composição, interpretação, produção e gravação', ['Só o título', 'Só a capa', 'Só quem postou'], 'Cada camada tem dono e crédito.'),
    q('m42', 'musica-17', 'Uso de IA na música deve ser?', 'Declarado onde a plataforma pede', ['Escondido sempre', 'Negado', 'Trocado por outro nome'], 'Transparência protege o catálogo.'),
    q('m43', 'musica-18', 'Cover, sample ou voz imitada exigem?', 'Licença de quem detém o direito', ['Só boa intenção', 'Postar rápido', 'Trocar o título'], 'Sem licença, a música cai.'),
    q('m44', 'musica-18', 'Comprar play é?', 'Crescimento falso que derruba catálogo', ['Estratégia oficial', 'Obrigatório', 'Gratuito e seguro'], 'Play comprado pune o artista.'),
    q('m45', 'musica-18', 'Lançamento bem feito pede?', 'Preparo, data, créditos e divulgação planejada', ['Upload no silêncio', 'Sem capa', 'Sem metadados'], 'Lançamento é campanha, não upload.'),
  ],
  [
    q('m46', 'musica-19', 'Preço abaixo do mercado com saúde exige?', 'Conta de custo, tempo e margem fechando', ['Trabalhar de graça', 'Copiar o vizinho', 'Desconto sem conta'], 'Estratégia de preço não é prejuízo.'),
    q('m47', 'musica-19', 'Encomenda profissional combina antes?', 'Produto, prazo, revisões e entrega por escrito', ['Só o preço falado', 'Nada, confiança basta', 'Entrega quando der'], 'Combinado claro evita discussão.'),
    q('m48', 'musica-20', 'Audiência se constrói com?', 'Constância, bastidor verdadeiro e catálogo ligado', ['Viral comprado', 'Lançar e sumir', 'Só postar link'], 'Constância vence intensidade.'),
    q('m49', 'musica-20', 'Catálogo é patrimônio porque?', 'Cada obra apresenta a anterior a quem chegou agora', ['Ocupa espaço', 'Impede lançamento novo', 'Não rende nada'], 'Obra conversa com obra e vira escada.'),
    q('m50', 'musica-20', 'Calendário de 30 dias deve ter?', 'Lançamento, bastidores e convite claro para ouvir', ['Só silêncio', 'Só propaganda de preço', 'Postagem aleatória'], 'Plano transforma constância em hábito.'),
  ],
];

export const MUSIC_FINAL_EXAM: ExamQuestion[] = [
  q('mf01', 'musica-2', 'Arranjo robótico se combate principalmente com?', 'Groove, dinâmica, variação e respiração de banda', ['Mais volume', 'Mais instrumento igual', 'Loop mais longo'], 'Humano é groove e dinâmica, não quantidade.'),
  q('mf02', 'musica-4', 'Harmonia que emociona usa?', 'Repouso, caminho e tensão resolvendo', ['Só acorde maior', 'Acordes aleatórios', 'Nenhuma cadência'], 'Função harmônica conta a história.'),
  q('mf03', 'musica-7', 'Hook forte é?', 'Curto, concreto e cantável, resumindo a música', ['Longo e abstrato', 'Escondido no verso', 'Difícil de falar'], 'Hook é o que o público leva para casa.'),
  q('mf04', 'musica-8', 'Letra pronta para gravar é a que?', 'Canta sem tropeçar, com métrica e imagem', ['Só funciona lida', 'Tem rima forçada', 'Não cabe na melodia'], 'Revisão de letra é cantar.'),
  q('mf05', 'musica-11', 'Produzir no Sonora como produtor é?', 'Montar ficha, dirigir geração e escolher tomada com critério', ['Apertar gerar e aceitar a primeira', 'Pedido vago sem letra', 'Esconder a estrutura'], 'Ferramenta executa; produtor decide.'),
  q('mf06', 'musica-14', 'Voz clonada só entra com?', 'Consentimento de quem é dono da voz', ['Imitação de famoso', 'Segredo absoluto', 'Pressa'], 'Consentimento antes da tecnologia.'),
  q('mf07', 'musica-16', 'Master profissional mira?', '-14 LUFS, teto seguro e dinâmica viva', ['Estourar o pico', 'Volume baixo demais', 'Esmagar tudo'], 'Padrão sem esmagar é o acabamento certo.'),
  q('mf08', 'musica-17', 'Antes de publicar, a ficha de créditos deve?', 'Separar composição, voz, produção e declarar IA', ['Esconder colaboradores', 'Copiar crédito alheio', 'Ficar em branco'], 'Direito claro protege o catálogo.'),
  q('mf09', 'musica-19', 'Preço da Cult abaixo do mercado funciona quando?', 'A conta de custo e margem fecha com volume', ['É prejuízo disfarçado', 'Não tem conta', 'Copia o concorrente'], 'Barato com conta é estratégia.'),
  q('mf10', 'musica-20', 'Carreira musical se sustenta com?', 'Catálogo, constância e produto claro', ['Um viral só', 'Lançar e sumir', 'Play comprado'], 'Obra e audiência crescem juntas.'),
];
