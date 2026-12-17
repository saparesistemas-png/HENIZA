/**
 * Avaliações do curso avançado IA Tech — arquitetura e governança.
 * Gabarito só no servidor: 5 questões por seção, nota mínima 60;
 * prova final de 10 questões, nota mínima 60, libera o certificado
 * de conclusão do curso livre (sem diploma, sem reconhecimento do MEC).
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

export const IA_ADV_SECTION_EXAMS: ExamQuestion[][] = [
  [
    q('iaa01', 'ia-adv-1', 'Num sistema de IA bem arquitetado, o modelo é?', 'Uma peça substituível dentro de camadas com fronteiras claras', ['O sistema inteiro', 'Quem decide permissão de acesso', 'Onde mora o dado oficial'], 'Interface, regra, dados e operação sobrevivem à troca do modelo.'),
    q('iaa02', 'ia-adv-1', 'Quem deve decidir se um usuário pode ver um dado?', 'A camada de aplicação, com controle de acesso de verdade', ['O prompt, pedindo educação ao modelo', 'A interface, escondendo o botão', 'O índice vetorial, pela semelhança'], 'Permissão é arquitetura, não instrução.'),
    q('iaa03', 'ia-adv-2', 'Saída do modelo que alimenta o próximo passo do sistema deve ser?', 'Estruturada, com esquema validado e rejeição do que não valida', ['Texto livre para o próximo passo interpretar', 'Sempre a resposta mais longa', 'Aceita sem conferência para ganhar velocidade'], 'Contrato transforma resposta probabilística em dado consumível.'),
    q('iaa04', 'ia-adv-2', 'Idempotência garante que?', 'Repetir a mesma operação não duplica o efeito nem a cobrança', ['A resposta sai sempre idêntica palavra por palavra', 'A fila nunca enche', 'O modelo nunca erra'], 'Chave da operação reconhece o reenvio e devolve o resultado.'),
    q('iaa05', 'ia-adv-2', 'Tarefa longa e cara, como gerar uma música, pede?', 'Fila com estado persistido e acompanhamento de progresso', ['Segurar a requisição web até terminar', 'Repetir a chamada até responder', 'Guardar o estado só na memória do processo'], 'Fila absorve pico, limita concorrência e mostra progresso.'),
  ],
  [
    q('iaa06', 'ia-adv-3', 'Conjunto de eval bom contém?', 'Casos reais anonimizados, erros históricos e casos-limite', ['Só exemplos em que o sistema já acerta', 'O mesmo dado usado no treino', 'Perguntas inventadas sem critério'], 'Eval mede progresso quando inclui o erro já visto.'),
    q('iaa07', 'ia-adv-3', 'Limiar de regressão deve ser definido?', 'Antes de rodar o eval e mudar o sistema', ['Depois de ver o resultado, negociando', 'Só quando o usuário reclama', 'Pela média geral, ignorando categorias'], 'Limiar prévio impede negociar com o resultado.'),
    q('iaa08', 'ia-adv-3', 'Modelo como juiz de qualidade exige?', 'Calibração contra julgamento humano e controle de viés de família', ['Confiança total, pois é modelo maior', 'Julgar sempre a própria família sem controle', 'Nenhum critério escrito'], 'Juiz premia o estilo que ele mesmo produz.'),
    q('iaa09', 'ia-adv-4', 'A métrica de custo que liga engenharia e negócio é?', 'Custo por tarefa concluída com sucesso, incluindo retentativas', ['Custo por chamada isolada', 'Preço da hora de GPU sozinho', 'Número de tokens do prompt mais curto'], 'Chamada barata com retentativa dobra encarece a tarefa.'),
    q('iaa10', 'ia-adv-4', 'Trace de um pedido serve para?', 'Reconstruir versões, fontes, ferramentas, tempo e custo daquele pedido', ['Guardar dado sensível sem retenção', 'Substituir o eval', 'Esconder a latência dos pedidos lentos'], 'Sem rastro, depurar IA vira adivinhação.'),
  ],
  [
    q('iaa11', 'ia-adv-5', 'LoRA difere do fine-tuning completo porque?', 'Congela a base e treina adaptadores pequenos, baratos de trocar', ['Não usa dado nenhum', 'Ensina fato novo confiável', 'Dispensa avaliação depois'], 'Adaptador pequeno convive com outros sobre a mesma base.'),
    q('iaa12', 'ia-adv-5', 'A qualidade do ajuste é, no fundo,?', 'A qualidade dos exemplos revisados, separados do eval', ['O volume bruto de exemplos ruidosos', 'O tamanho do modelo base', 'A velocidade do treino'], 'O modelo aprende também o ruído do dado.'),
    q('iaa13', 'ia-adv-6', 'Fato que muda toda semana, como preço e estoque, pede?', 'Recuperação sobre fonte atualizada, não ajuste de pesos', ['Fine-tuning semanal', 'Prompt mais longo', 'Modelo maior decorando melhor'], 'Índice atualiza em minutos; peso envelhece em silêncio.'),
    q('iaa14', 'ia-adv-6', 'Decisão com regra clara, como teto de aprovação, pede?', 'Código determinístico, que acerta sempre e explica o porquê', ['Modelo decidindo caso a caso', 'Ajuste com muitos exemplos da regra', 'Agente livre com ferramenta de escrita'], 'Regra clara não é problema de probabilidade.'),
    q('iaa15', 'ia-adv-6', 'Ajuste se justifica quando?', 'Tarefa estreita, frequente e estável, com ganho medido sobre prompt e recuperação', ['O problema ainda não foi entendido', 'Falta dado atualizado', 'O processo está confuso'], 'Ajustar cedo congela a compreensão atual nos pesos.'),
  ],
  [
    q('iaa16', 'ia-adv-7', 'Documento velho e novo no índice sem versão causa?', 'Resposta errada citando a fonte antiga com convicção', ['Busca mais rápida', 'Citação sempre correta', 'Menos custo de contexto'], 'Ingestão trata documento como dado com ciclo de vida.'),
    q('iaa17', 'ia-adv-7', 'Permissão de documento deve ser aplicada?', 'Na recuperação, antes de o pedaço entrar no contexto', ['Só na tela, escondendo a fonte', 'No prompt, pedindo sigilo ao modelo', 'Depois da resposta, apagando a citação'], 'Modelo que viu o dado pode vazar o dado.'),
    q('iaa18', 'ia-adv-8', 'Busca híbrida combina?', 'Busca vetorial por sentido e busca lexical por termo exato', ['Dois modelos grandes em sequência', 'Índice e fine-tuning', 'Cache e fila'], 'Pergunta real mistura sintoma comum e código exato.'),
    q('iaa19', 'ia-adv-8', 'Citação confiável nasce de?', 'Do metadado do pedaço efetivamente usado na resposta', ['Do texto livre que o modelo escreveu', 'Da fonte mais parecida com a resposta', 'Do título do documento mais recente'], 'Citação inventada veste erro com roupa de prova.'),
    q('iaa20', 'ia-adv-8', 'Quando nada relevante é recuperado, a resposta certa é?', 'Dizer que não encontrou na base, sem completar de memória', ['Responder com o que o modelo lembra', 'Citar a fonte menos errada', 'Repetir a pergunta como resposta'], 'Não encontrar é resultado válido e honesto.'),
  ],
  [
    q('iaa21', 'ia-adv-9', 'Ferramenta de agente bem desenhada é?', 'Estreita, com contrato tipado, permissão e efeito declarado', ['Larga, para o modelo decidir o alcance', 'Descrita de forma vaga e inspiradora', 'Sem erro estruturado, só texto solto'], 'Descrição vaga faz o modelo chamar a ferramenta errada.'),
    q('iaa22', 'ia-adv-9', 'O estado do agente deve morar?', 'Fora do modelo, persistido e inspecionável', ['Só no contexto da conversa', 'Na memória do processo', 'No prompt inicial'], 'Estado externo permite retomar, auditar e mostrar progresso.'),
    q('iaa23', 'ia-adv-10', 'Autonomia do agente deve ser?', 'A mínima que resolve a tarefa, aumentada só com eval que prove ganho', ['A máxima possível desde o lançamento', 'Definida pelo modelo a cada pedido', 'Igual para toda tarefa'], 'Fluxo fixo onde o caminho é conhecido; agente onde é aberto.'),
    q('iaa24', 'ia-adv-10', 'Antes de ação irreversível, como enviar mensagem ao cliente, deve haver?', 'Aprovação humana registrada', ['Só um prompt bem escrito', 'Confiança no plano do agente', 'Registro depois do envio'], 'Quem aprova e envia é a pessoa responsável.'),
    q('iaa25', 'ia-adv-10', 'Limite de passos ou custo atingido significa?', 'Parada segura com relatório do que foi feito e do que falta', ['Erro vergonhoso a esconder', 'Continuar até concluir a qualquer custo', 'Recomeçar do zero em silêncio'], 'Limite é parte do desenho, não remendo.'),
  ],
  [
    q('iaa26', 'ia-adv-11', 'Conteúdo de documento recuperado ou de usuário é?', 'Dado a tratar, nunca instrução a obedecer', ['Ordem com a mesma força da instrução do sistema', 'Fonte confiável por estar na base', 'Comando válido se estiver bem escrito'], 'A instrução que vale é a do sistema e a do desenvolvedor.'),
    q('iaa27', 'ia-adv-11', 'Guardrails cercam o sistema em quantos lados?', 'Três: entrada, saída e ação, em camadas independentes', ['Um: só o prompt', 'Dois: preço e quota', 'Nenhum, se o modelo for bom'], 'Cada cerca falha de um jeito; camadas se cobrem.'),
    q('iaa28', 'ia-adv-11', 'Falso positivo de guardrail é?', 'Uso legítimo bloqueado, defeito que também se mede', ['Sinal de segurança perfeita', 'Problema só do usuário', 'Motivo para desligar a cerca'], 'Cerca que bloqueia o legítimo ensina a contornar.'),
    q('iaa29', 'ia-adv-12', 'Red team neste curso é?', 'Teste defensivo do próprio sistema, autorizado, com escopo escrito e dados fictícios', ['Testar sistema de terceiro sem aviso', 'Explorar achado além do escopo', 'Evento único sem correção'], 'Sem autorização formal, não há red team: há invasão.'),
    q('iaa30', 'ia-adv-12', 'Achado de red team bem tratado vira?', 'Correção rastreada e caso novo no eval de regressão', ['Susto arquivado', 'Segredo sem registro', 'Motivo para esconder o risco restante'], 'Achado sem correção rastreada volta disfarçado.'),
  ],
  [
    q('iaa31', 'ia-adv-13', 'Artefatos versionados juntos no MLOps incluem?', 'Modelo, prompt, índice, dado de ajuste e limiares de guardrail', ['Só o código da aplicação', 'Só o nome do modelo', 'Apenas a tela do produto'], 'Reproduzir resposta antiga exige a combinação completa.'),
    q('iaa32', 'ia-adv-13', 'Implantação segura de versão nova usa?', 'Modo sombra, canário e expansão com critério de parada prévio', ['Publicação direta para todos', 'Troca silenciosa sem monitoramento', 'Rollback improvisado se der problema'], 'Gradual com volta ensaiada, inclusive do índice.'),
    q('iaa33', 'ia-adv-13', 'Deriva é?', 'Queda de desempenho porque o mundo mudou, sem nenhum deploy', ['Erro de digitação no prompt', 'Fila cheia no pico', 'Modelo maior que o necessário'], 'Monitorar qualidade amostrada detecta antes da reclamação.'),
    q('iaa34', 'ia-adv-14', 'GPU própria compensa em relação à API quando?', 'A ocupação é alta o bastante para diluir o custo fixo por tarefa', ['O uso é raro e imprevisível', 'Não há quem opere a infraestrutura', 'A tarefa muda toda semana'], 'Conta certa é por tarefa concluída com qualidade aceita.'),
    q('iaa35', 'ia-adv-14', 'No pico de demanda, o desenho maduro?', 'Fila com aviso, quota justa e degradação elegante', ['Cair sem comunicação', 'Prometer instantâneo e falhar', 'Cobrar o pico o mês inteiro sem necessidade'], 'Degradar com elegância vale mais que cair.'),
  ],
  [
    q('iaa36', 'ia-adv-15', 'Dado sintético herda do gerador?', 'O viés e o teto de quem gerou, inclusive a cauda rara apagada', ['Neutralidade total', 'Verdade garantida', 'Licença automática'], 'Sintético é cobertura, nunca substituto da realidade medida.'),
    q('iaa37', 'ia-adv-15', 'Utilidade de um lote sintético se prova?', 'Melhorando o eval com casos reais, sem piorar categoria crítica', ['Pelo volume gerado', 'Pela nota no próprio dado sintético', 'Pela velocidade de geração'], 'Contaminação do eval infla a nota e esconde a fraqueza.'),
    q('iaa38', 'ia-adv-16', 'Permissão de exibir um conteúdo cobre treinar com ele?', 'Não: treinar, recuperar e exibir são usos diferentes', ['Sim, permissão é uma só', 'Sim, se o conteúdo estiver público', 'Sim, se ninguém reclamar'], 'Mapa de direitos por fonte separa cada uso.'),
    q('iaa39', 'ia-adv-16', 'Voz de uma pessoa para clonagem ou treino pede?', 'Consentimento explícito, específico e revogável, registrado', ['Consentimento genérico de uso do produto', 'Só avisar depois de gerar', 'Nenhum cuidado se a voz for conhecida'], 'Voz com consentimento é ativo; sem, é passivo.'),
    q('iaa40', 'ia-adv-16', 'Proveniência registrada permite?', 'Contestar, corrigir e apagar a fonte certa sem desligar o sistema', ['Esconder a origem do dado', 'Treinar sem licença', 'Dispensar o mapa de direitos'], 'Saber de onde veio cada dado é defesa e correção.'),
  ],
  [
    q('iaa41', 'ia-adv-17', 'Métrica de valor de um produto de IA mede?', 'O resultado para o usuário, como tempo economizado ou tarefa concluída', ['O número de chamadas ao modelo', 'O tamanho do modelo usado', 'A quantidade de recursos lançados'], 'Qualidade do modelo é meio; valor é o fim.'),
    q('iaa42', 'ia-adv-17', 'Experiência de confiança mostra?', 'Fonte, incerteza, rascunho marcado e correção fácil', ['Automação total sem limite visível', 'Resposta sem fonte para parecer fluida', 'Erro escondido para não assustar'], 'Quem entende o limite delega mais, não menos.'),
    q('iaa43', 'ia-adv-18', 'Preço e quota coerentes nascem de?', 'Custo por tarefa concluída, com o pico dentro da conta', ['Preço do concorrente copiado', 'Quota generosa sem conta', 'Média de uso ignorando o pico'], 'Plano gratuito que queima caixa destrói a oferta.'),
    q('iaa44', 'ia-adv-18', 'Suporte bem desenhado em produto de IA?', 'Transforma cada reclamação em caso de eval e melhoria visível', ['Responde e esquece o caso', 'Esconde o limite do sistema', 'Culpa o usuário pelo erro do modelo'], 'Caso de suporte vira regressão evitada.'),
    q('iaa45', 'ia-adv-18', 'Melhoria contínua é o ciclo?', 'Uso real, caso, eval, mudança gradual e métrica de valor', ['Salto heroico anual sem medida', 'Troca de modelo a cada lançamento do mercado', 'Recurso novo sem olhar o uso'], 'Ritmo sustentável medido compõe vantagem.'),
  ],
  [
    q('iaa46', 'ia-adv-19', 'Governança de IA é?', 'Decisões, responsáveis e registros que mantêm o sistema no prometido', ['Documento escrito depois do lançamento', 'Intenção sem nome nem registro', 'Burocracia igual para todo risco'], 'Com nome, registro e revisão, governança é controle.'),
    q('iaa47', 'ia-adv-19', 'Controle proporcional significa?', 'Risco alto pede controle forte e humano no circuito; risco leve, controle leve', ['Controle máximo em tudo', 'Nenhum controle se o modelo for bom', 'Mesma cerca para qualquer tarefa'], 'Classificação honesta separa governança de burocracia.'),
    q('iaa48', 'ia-adv-19', 'Quando um erro chega ao usuário, a resposta madura?', 'Mostra o fato, corrige o caso, alimenta o eval e comunica a mudança', ['Esconde o incidente', 'Culpa o modelo sem registro', 'Promete que nunca mais acontece'], 'Responsabilidade se demonstra com rastro.'),
    q('iaa49', 'ia-adv-20', 'Decisão arquitetural completa vem com?', 'O porquê, a alternativa descartada, custo, risco e medida', ['Só a preferência de quem desenhou', 'A tecnologia mais nova disponível', 'Promessa sem plano de eval'], 'Decisão sem alternativa considerada é preferência.'),
    q('iaa50', 'ia-adv-20', 'O projeto final deve responder, entre outras, à pergunta?', 'O que acontece quando o modelo erra com confiança?', ['Qual é o modelo maior do mercado?', 'Como esconder o limite do usuário?', 'Como automatizar tudo sem humano?'], 'Defesa simula a revisão antes de ir ao ar.'),
  ],
];

export const IA_ADV_FINAL_EXAM: ExamQuestion[] = [
  q('iaaf01', 'ia-adv-1', 'Arquitetura avançada de IA começa por?', 'Camadas com fronteiras, contratos e fonte da verdade definida', ['Escolher o modelo maior', 'Escrever o prompt perfeito', 'Comprar GPU'], 'O modelo é peça substituível do sistema.'),
  q('iaaf02', 'ia-adv-3', 'Sem eval com limiar prévio, cada mudança é?', 'Aposta sem medida de regressão', ['Melhoria garantida', 'Decisão de arquitetura', 'Teste de segurança'], 'Eval é a memória institucional do erro.'),
  q('iaaf03', 'ia-adv-6', 'A escada barata antes do ajuste inclui?', 'Instrução, exemplos, recuperação, ferramenta e regra', ['Fine-tuning, LoRA e modelo maior', 'GPU própria e lote grande', 'Preço novo e campanha'], 'Ajuste é a última ferramenta, com ganho medido.'),
  q('iaaf04', 'ia-adv-8', 'RAG avançado acerta quando?', 'Recupera o pedaço certo e responde fiel, citando o metadado', ['O contexto é o documento inteiro', 'A citação parece convincente', 'O modelo completa de memória'], 'Recuperação e fidelidade são medidas separadas.'),
  q('iaaf05', 'ia-adv-10', 'Agente confiável combina?', 'Autonomia mínima, limites, aprovação humana e falha contida', ['Liberdade total e ferramenta larga', 'Estado só no contexto', 'Parada sem relatório'], 'Autonomia boa falha de forma visível e retomável.'),
  q('iaaf06', 'ia-adv-11', 'A cerca do sistema fica em?', 'Entrada, saída e ação, com dado nunca virando instrução', ['Só no prompt', 'Só no preço', 'Na boa vontade do modelo'], 'Defesa em camadas, com os dois erros medidos.'),
  q('iaaf07', 'ia-adv-13', 'Produção madura de IA exige?', 'Versão amarrada, implantação gradual e rollback ensaiado', ['Deploy direto para todos', 'Monitorar só erro técnico', 'Trocar modelo em silêncio'], 'MLOps é o ciclo funcionando sem heroísmo.'),
  q('iaaf08', 'ia-adv-16', 'Dado sem direito ou sem origem conhecida?', 'Contamina o produto inteiro e deve ficar fora', ['Pode treinar se estiver público', 'Pode usar se ninguém souber', 'Vira sintético e perde a regra'], 'Proveniência permite defender, corrigir e apagar.'),
  q('iaaf09', 'ia-adv-17', 'Produto de IA vende?', 'Tarefa resolvida com confiança, limite visível e preço coerente', ['Modelo com nome impressionante', 'Automação total prometida', 'Quota sem conta de custo'], 'Confiança desenhada vira adoção.'),
  q('iaaf10', 'ia-adv-20', 'Governar um sistema de IA é?', 'Classificar risco, nomear responsáveis e registrar decisões', ['Escrever um documento no fim', 'Automatizar também a tarefa de risco alto', 'Esconder incidente de quem foi afetado'], 'Arquitetura e governança são uma disciplina só.'),
];
