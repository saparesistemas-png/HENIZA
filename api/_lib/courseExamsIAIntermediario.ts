/**
 * Avaliações do curso livre intermediário de IA da HENIZA Tech —
 * gabarito só no servidor. 5 questões por seção, nota mínima 60;
 * prova final de 10 questões, nota mínima 60, libera o certificado
 * de conclusão (curso livre, sem diploma e sem reconhecimento do MEC).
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

export const IA_MID_SECTION_EXAMS: ExamQuestion[][] = [
  [
    q('im01', 'ia-int-1', 'Um prompt profissional é composto de?', 'Papel, contexto, tarefa, formato, restrições e exemplos', ['Só uma pergunta curta e torcida', 'Adjetivos elogiosos ao modelo', 'A maior quantidade de texto possível'], 'Cada peça evita que o modelo preencha o vazio com o genérico.'),
    q('im02', 'ia-int-1', 'Exemplos dentro do prompt servem principalmente para?', 'Mostrar o padrão de resposta em vez de só descrevê-lo', ['Deixar o prompt mais longo', 'Substituir a tarefa', 'Esconder as restrições'], 'Dois ou três pares de entrada e saída ensinam tom e formato.'),
    q('im03', 'ia-int-1', 'Restrição no prompt é a instrução que diz?', 'O que a resposta não pode fazer, como inventar preço ou prometer prazo', ['O tamanho da fonte', 'O nome do modelo', 'O horário da resposta'], 'Restrição protege o resultado do erro mais caro.'),
    q('im04', 'ia-int-2', 'Tarefa grande pedida de uma vez costuma sair rasa porque?', 'O modelo tenta fazer tudo ao mesmo tempo, sem etapas conferíveis', ['O modelo fica cansado', 'Falta de internet', 'O prompt ficou educado demais'], 'Decompor em etapas melhora cada parte e permite conferir.'),
    q('im05', 'ia-int-2', 'Autocrítica bem usada é pedir à IA que?', 'Revise a entrega contra critérios definidos por você e depois corrija', ['Elogie a própria resposta', 'Repita a resposta mais devagar', 'Troque de assunto'], 'Ela pega o erro óbvio, sem substituir a revisão humana.'),
  ],
  [
    q('im06', 'ia-int-3', 'Rubrica é?', 'A lista de critérios de qualidade com peso e nota', ['Um tipo de prompt', 'O nome de um modelo', 'Um formato de arquivo'], 'Com rubrica, qualidade vira medida comparável.'),
    q('im07', 'ia-int-3', 'Critério eliminatório reprovado significa que?', 'A resposta está reprovada, por mais bonita que esteja', ['A nota cai um pouco', 'Nada, se o tom estiver bom', 'Deve-se gerar de novo sem mudar nada'], 'Erro grave não se esconde numa média boa.'),
    q('im08', 'ia-int-4', 'Caso de teste guardado serve para?', 'Conferir se o sistema continua bom depois de cada mudança', ['Enfeitar a documentação', 'Substituir o usuário real para sempre', 'Aumentar o custo do projeto'], 'É a rede que pega a piora silenciosa, a regressão.'),
    q('im09', 'ia-int-4', 'Comparar duas versões com honestidade exige?', 'Mesma entrada, mesma rubrica e uma variável mudada por vez', ['Entradas diferentes para cada versão', 'Escolher a resposta mais longa', 'Mudar prompt e modelo juntos'], 'Sem método, não se sabe o que causou a melhora.'),
    q('im10', 'ia-int-4', 'Um bom conjunto de casos de teste inclui?', 'Caso comum, difícil, de borda e o que já deu errado antes', ['Só casos fáceis', 'Só o caso que o chefe pediu', 'Casos sem resultado esperado'], 'O conjunto mostra o comportamento típico e o risco.'),
  ],
  [
    q('im11', 'ia-int-5', 'Resposta errada com confiança nasce, na maioria dos projetos, de?', 'Dado errado, vencido ou contraditório na base', ['Má vontade do modelo', 'Falta de elogio no prompt', 'Tela pequena do celular'], 'Limpar a base costuma melhorar mais que trocar o modelo.'),
    q('im12', 'ia-int-5', 'Viés nos exemplos significa que?', 'O recorte guardado puxa a resposta para um tipo só de caso', ['O modelo tem opinião própria', 'O dado está duplicado', 'A resposta veio rápida demais'], 'Representatividade se confere olhando quem falta na base.'),
    q('im13', 'ia-int-5', 'Registrar origem e data de cada documento permite?', 'Confiar, atualizar e retirar o que venceu', ['Deixar a base mais pesada', 'Esconder o autor', 'Evitar qualquer teste'], 'Dado sem procedência é boato arquivado.'),
    q('im14', 'ia-int-6', 'Minimização de dados é?', 'Usar só o dado necessário para a tarefa', ['Apagar o projeto inteiro', 'Guardar tudo por via das dúvidas', 'Comprimir o arquivo'], 'Nome e telefone não precisam acompanhar o conteúdo técnico.'),
    q('im15', 'ia-int-6', 'Dado sintético usado em treino e teste deve ser?', 'Marcado como sintético, sem contaminar a base real', ['Misturado ao real sem aviso', 'Vendido como dado de cliente', 'Apagado antes de qualquer uso'], 'Ele cobre casos raros sem expor ninguém, com marcação clara.'),
  ],
  [
    q('im16', 'ia-int-7', 'RAG funciona em dois tempos, que são?', 'Buscar os trechos relacionados e gerar a resposta a partir deles', ['Treinar o modelo e depois apagar a base', 'Perguntar duas vezes a mesma coisa', 'Traduzir e resumir o documento'], 'O modelo lê os trechos recuperados na hora, não a base inteira.'),
    q('im17', 'ia-int-7', 'Busca semântica encontra o trecho certo mesmo com palavras diferentes porque?', 'Usa embeddings, a representação numérica do significado', ['Lê a mente do usuário', 'Ignora o documento', 'Só aceita pergunta curta'], 'Significado parecido fica perto na representação.'),
    q('im18', 'ia-int-7', 'Quando a base não contém a resposta, o sistema bem desenhado?', 'Admite que não sabe em vez de inventar', ['Inventa com confiança', 'Responde outra pergunta', 'Apaga a pergunta do usuário'], 'Resposta honesta vale mais que chute confiante.'),
    q('im19', 'ia-int-8', 'Cortar o documento em pedaços serve para?', 'A busca encontrar o trecho do assunto certo, com contexto', ['Deixar o arquivo menor por estética', 'Esconder partes do documento', 'Evitar metadados'], 'Pedaço bem cortado é o que a busca consegue recuperar.'),
    q('im20', 'ia-int-8', 'Metadados como título, origem, data e categoria permitem?', 'Filtrar por vigência, curso ou unidade e citar a fonte', ['Aumentar o tamanho da resposta', 'Dispensar a atualização da base', 'Trocar o modelo automaticamente'], 'Metadado é o que torna a fonte conferível.'),
  ],
  [
    q('im21', 'ia-int-9', 'Agente é o programa que coloca o modelo num ciclo de?', 'Planejar, agir com ferramentas, observar e corrigir', ['Responder uma vez e desligar', 'Traduzir texto sem parar', 'Guardar senhas da equipe'], 'É o salto da conversa para o trabalho encadeado.'),
    q('im22', 'ia-int-9', 'A descrição de uma ferramenta para o agente precisa dizer?', 'O que ela faz, o que recebe, o que devolve e quando não usar', ['Só o nome bonito dela', 'O preço do servidor', 'A opinião do programador'], 'Descrição vaga gera chamada errada.'),
    q('im23', 'ia-int-10', 'Enviar, cobrar, apagar e publicar são passos que, no desenho sério, pedem?', 'Aprovação humana até a confiança estar provada com números', ['Autonomia total desde o primeiro dia', 'Nenhum registro', 'Dois agentes ao mesmo tempo'], 'A máquina acelera; o humano responde pelo ato irreversível.'),
    q('im24', 'ia-int-10', 'Limite de passos e de gasto por tarefa protege contra?', 'Loop de chamadas que vira fatura surpresa', ['Resposta bem escrita', 'Usuário satisfeito', 'Documento atualizado'], 'Erro de raciocínio não pode virar mil chamadas pagas.'),
    q('im25', 'ia-int-10', 'Registro completo das ações do agente serve para?', 'Auditar, desfazer e aprender com o erro', ['Ocupar espaço no servidor', 'Impressionar o cliente', 'Substituir o botão de parar'], 'Sem registro, ninguém reconstrói o que aconteceu.'),
  ],
  [
    q('im26', 'ia-int-11', 'Numa chamada de API, a resposta geralmente vem em?', 'JSON, texto estruturado com campos nomeados, e um código de status', ['Foto da tela do servidor', 'Mensagem de voz', 'Papel impresso'], 'Requisição, JSON e status são o trio básico da API.'),
    q('im27', 'ia-int-11', 'A chave secreta de uma API deve morar?', 'Em cofre de segredos no servidor, fora do código e da tela', ['No código público, para facilitar', 'Na tela do usuário', 'Numa mensagem para a equipe inteira'], 'Quem tem a chave age em nome da conta, inclusive gastando.'),
    q('im28', 'ia-int-11', 'Se a chave secreta vazar, o certo é?', 'Revogar na hora e gerar outra', ['Esperar para ver se alguém usa', 'Trocar só o nome da chave', 'Publicar um aviso pedindo que não usem'], 'Chave exposta é a senha da conta e do cartão ao mesmo tempo.'),
    q('im29', 'ia-int-12', 'Idempotência garante que?', 'Executar duas vezes produz o mesmo efeito de executar uma', ['A automação nunca falha', 'O cliente paga duas vezes', 'A fila anda mais rápido'], 'Identificador único impede cobrança e envio duplicados.'),
    q('im30', 'ia-int-12', 'Ao atingir o limite de uso do serviço externo, o comportamento profissional é?', 'Esperar e repetir com espera crescente, respeitando a cota', ['Contornar o limite de qualquer jeito', 'Criar contas falsas para fugir da cota', 'Desligar o registro de erros'], 'Respeitar a regra do serviço protege a conta e o projeto.'),
  ],
  [
    q('im31', 'ia-int-13', 'Modelo aberto se diferencia do fechado porque?', 'Os pesos são publicados e ele roda na sua máquina ou servidor', ['Ele nunca erra', 'Ele dispensa qualquer manutenção', 'Ele só funciona sem internet para sempre'], 'Controle e privacidade sobem; a manutenção passa a ser sua.'),
    q('im32', 'ia-int-13', 'A escolha entre aberto e fechado deve ser feita?', 'Por tarefa, conforme dado, volume e qualidade mínima', ['Pela fama do modelo', 'Uma vez para todos os projetos', 'Pelo nome mais bonito'], 'Decisão igual para tudo costuma ser moda, não análise.'),
    q('im33', 'ia-int-14', 'Janela de contexto é?', 'Quanto texto o modelo enxerga de uma vez', ['A janela do navegador', 'O tamanho da tela do celular', 'O prazo de entrega do projeto'], 'Janela grande ajuda no documento longo, mas custa mais.'),
    q('im34', 'ia-int-14', 'Usar modelo menor nas tarefas simples e maior nas difíceis serve para?', 'Cortar custo sem cortar qualidade onde ela importa', ['Confundir a equipe', 'Gastar mais por precaução', 'Evitar qualquer teste'], 'Arquitetura madura mistura tamanhos por etapa.'),
    q('im35', 'ia-int-14', 'Modelo forte em inglês deve ser testado, antes da escolha, em?', 'Português brasileiro e no vocabulário real da sua operação', ['Só no anúncio do fabricante', 'Outro idioma qualquer', 'Perguntas de prova escolar'], 'Quem escolhe com a própria régua não compra promessa.'),
  ],
  [
    q('im36', 'ia-int-15', 'O custo mensal de um serviço de IA se estima multiplicando?', 'Custo por chamada, chamadas por usuário e usuários por mês', ['Só o preço anunciado do modelo', 'O tamanho da equipe', 'O número de telas do sistema'], 'A conta antes do lançamento separa preço sustentável de prejuízo.'),
    q('im37', 'ia-int-15', 'Cache economiza porque?', 'Guarda o resultado de pedido repetido para não pagar de novo', ['Apaga o histórico do usuário', 'Acelera a internet', 'Troca o modelo sozinho'], 'Pergunta frequente não precisa ser gerada a cada vez.'),
    q('im38', 'ia-int-15', 'Limite de uso por usuário e teto de gasto protegem contra?', 'Abuso, erro de loop e fatura surpresa', ['Resposta curta demais', 'Cliente satisfeito', 'Documento bem escrito'], 'Plano gratuito só existe com custo medido e limite desenhado.'),
    q('im39', 'ia-int-16', 'O limite prático para rodar modelo aberto é a VRAM porque?', 'O modelo precisa caber na memória da placa, junto com o contexto', ['A placa precisa ser bonita', 'A internet passa pela VRAM', 'O monitor usa a VRAM inteira'], 'Modelo maior que a VRAM não roda ou roda arrastando.'),
    q('im40', 'ia-int-16', 'Quantização é a compressão que?', 'Reduz a precisão para caber em placa menor, trocando um pouco de qualidade por viabilidade', ['Aumenta o modelo', 'Apaga metade dos documentos', 'Troca a GPU por CPU'], 'É o que permite modelo respeitável em máquina modesta.'),
  ],
  [
    q('im41', 'ia-int-17', 'As três noções da LGPD que sustentam o projeto são?', 'Finalidade, base legal ou consentimento e minimização', ['Preço, prazo e propaganda', 'Modelo, GPU e cache', 'Prompt, agente e API'], 'Dado pessoal só entra com propósito e só o necessário.'),
    q('im42', 'ia-int-17', 'Enviar dado pessoal para um serviço externo de IA é?', 'Tratamento de dado que precisa estar coberto pela finalidade informada', ['Ato sem consequência nenhuma', 'Permitido sempre que for rápido', 'Problema só do serviço externo'], 'O cliente autorizou o serviço, não qualquer uso dos dados dele.'),
    q('im43', 'ia-int-18', 'Injeção de prompt é?', 'Instrução maliciosa escondida no conteúdo tentando mandar na IA', ['Um tipo de vacina digital', 'Prompt muito bem escrito', 'Erro de digitação do usuário'], 'Conteúdo externo é dado, nunca ordem.'),
    q('im44', 'ia-int-18', 'Antes de a saída do modelo virar ação, o sistema deve?', 'Validar formato, valores e possível vazamento de dado', ['Confiar sem conferir', 'Enviar para o cliente e ver a reação', 'Apagar o registro'], 'O modelo propõe; o sistema dispõe.'),
    q('im45', 'ia-int-18', 'Guardrail completo inclui?', 'Barreira na entrada, validação na saída e registro do que foi bloqueado', ['Só uma frase no prompt pedindo cuidado', 'Só a boa vontade do modelo', 'Só um antivírus no servidor'], 'Segurança que nunca foi testada é só intenção.'),
  ],
  [
    q('im46', 'ia-int-19', 'Escopo honesto de projeto aplicado define?', 'O que entra, o que fica fora nesta versão e o critério de aceite', ['Todas as funções imagináveis de uma vez', 'Só o nome do projeto', 'O preço final sem teste'], 'Fora de escopo escrito protege a primeira entrega.'),
    q('im47', 'ia-int-19', 'Protótipo que prova alguma coisa é o que?', 'Atravessa o caminho principal inteiro, com entrada e saída reais', ['Mostra só telas bonitas', 'Funciona só na apresentação', 'Dispensa usuário de verdade'], 'O que prova é o usuário completando a tarefa.'),
    q('im48', 'ia-int-20', 'Antes de entregar, o projeto passa pelo crivo de?', 'Casos de teste, rubrica, custo medido, limites e guardrails', ['Só a opinião de quem construiu', 'Só a beleza da tela inicial', 'Nenhum crivo, entregar rápido basta'], 'Número registrado transforma impressão em decisão.'),
    q('im49', 'ia-int-20', 'Pacote de entrega profissional documenta?', 'Decisões e motivos, limites conhecidos e plano de contingência', ['Só a senha do servidor', 'Só o nome dos arquivos', 'Nada, quem fez sabe de cabeça'], 'Entregar é permitir que outra pessoa mantenha.'),
    q('im50', 'ia-int-20', 'Manutenção de projeto de IA inclui?', 'Revisar erros novos, atualizar a base e retestar a cada troca de modelo', ['Nunca mais tocar no sistema', 'Trocar de modelo sem testar', 'Apagar os casos de teste antigos'], 'Projeto entregue entra em operação, e operação se cuida.'),
  ],
];

export const IA_MID_FINAL_EXAM: ExamQuestion[] = [
  q('imf01', 'ia-int-1', 'A diferença entre pedido vago e prompt profissional é que o profissional traz?', 'Papel, contexto, tarefa, formato, restrições e exemplos', ['Mais elogios ao modelo', 'Texto mais longo sem estrutura', 'Pergunta repetida três vezes'], 'Estrutura é o que tira a resposta do genérico.'),
  q('imf02', 'ia-int-4', 'Qualidade com método se prova com?', 'Critérios, rubrica e casos de teste rodados a cada mudança', ['Uma resposta bonita mostrada uma vez', 'A opinião de quem vendeu a ferramenta', 'O tamanho do modelo'], 'Sem régua, cada mudança é aposta.'),
  q('imf03', 'ia-int-5', 'Antes de culpar o modelo pela resposta errada, audite?', 'A base: duplicado, vencido, contraditório e viés', ['A cor da tela', 'O horário da pergunta', 'O nome do projeto'], 'Dado errado gera resposta errada com confiança.'),
  q('imf04', 'ia-int-7', 'RAG bem desenhado responde?', 'A partir dos trechos recuperados, citando a fonte e admitindo quando não sabe', ['Do que o modelo decorou, sem fonte', 'Sempre com certeza absoluta', 'Só com sim ou não'], 'Fonte citada transforma resposta em algo conferível.'),
  q('imf05', 'ia-int-10', 'Agente profissional tem autonomia em camadas porque?', 'Passo irreversível pede aprovação humana e todo passo tem limite e registro', ['Autonomia total é sempre melhor', 'Registro atrapalha o trabalho', 'Limite é falta de ambição'], 'A máquina acelera; o humano responde pelo ato.'),
  q('imf06', 'ia-int-11', 'Segredo de API bem guardado fica?', 'Em cofre de segredos no servidor, fora do código, da tela e das mensagens', ['No código público para a equipe achar fácil', 'Na captura de tela do tutorial', 'No nome do arquivo'], 'Quem tem a chave age em nome da conta.'),
  q('imf07', 'ia-int-13', 'Aberto ou fechado se decide por?', 'Dado, volume, qualidade mínima, custo e dependência de cada tarefa', ['Moda do momento', 'Nome mais conhecido', 'Vontade de nunca testar'], 'A escolha certa muda de tarefa para tarefa.'),
  q('imf08', 'ia-int-15', 'Projeto que cabe no bolso nasce de?', 'Custo medido por chamada e por usuário, com cache, limite e teto de gasto', ['Lançar e descobrir na fatura', 'Plano gratuito sem limite', 'Modelo maior para tudo'], 'A conta se faz antes do lançamento.'),
  q('imf09', 'ia-int-18', 'Segurança e LGPD entram no projeto?', 'Desde o desenho: finalidade, minimização, guardrails e validação de saída', ['Depois do vazamento', 'Só quando o cliente reclama', 'Nunca, se o modelo for bom'], 'Conteúdo externo é dado, nunca ordem.'),
  q('imf10', 'ia-int-20', 'Do prompt ao projeto, a entrega completa reúne?', 'Escopo e critério de aceite, testes rodados, custo medido, limites ativos e manutenção planejada', ['Só a demonstração bonita', 'Só o prompt que funcionou uma vez', 'Promessa de emprego e renda para quem concluir'], 'É curso livre de qualificação: método, medida e responsabilidade, sem promessa indevida.'),
];
