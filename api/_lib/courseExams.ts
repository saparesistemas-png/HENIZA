/**
 * Avaliações da Universidade OficIA — gabarito SOMENTE no servidor.
 * Cada seção (módulo) tem prova de 5 questões; nota mínima 60 para
 * avançar. Prova final de 10 questões, nota mínima 60, libera o
 * certificado. Questão errada aponta a lição para revisar.
 * Curso livre de qualificação: sem promessa de diploma técnico/MEC.
 */
import { isPostgresEnabled, query } from './pg.js';
import { ensurePlatformSchema, requireWorkshopId } from './platformStore.js';
import { NEW_SECTION_EXAMS, NEW_FINAL_EXAM } from './courseExamsCompleto.js';
import { MUSIC_SECTION_EXAMS, MUSIC_FINAL_EXAM } from './courseExamsMusica.js';
import { MUSIC_COURSE_ID } from './courseMusicaCult.js';
import { PAINT_SECTION_EXAMS, PAINT_FINAL_EXAM } from './courseExamsPintura.js';
import { PAINT_COURSE_ID } from './coursePinturaArt.js';
import { PHOTO_SECTION_EXAMS, PHOTO_FINAL_EXAM } from './courseExamsFotografia.js';
import { PHOTO_COURSE_ID } from './courseFotografiaArt.js';
import { THEORY_SECTION_EXAMS, THEORY_FINAL_EXAM } from './courseExamsTeoria.js';
import { THEORY_COURSE_ID } from './courseTeoriaCult.js';
import { EMBROIDERY_SECTION_EXAMS, EMBROIDERY_FINAL_EXAM } from './courseExamsBordado.js';
import { EMBROIDERY_COURSE_ID } from './courseBordadoArt.js';
import { CROCHET_SECTION_EXAMS, CROCHET_FINAL_EXAM } from './courseExamsCroche.js';
import { CROCHET_COURSE_ID } from './courseCrocheArt.js';
import { IA_BASIC_SECTION_EXAMS, IA_BASIC_FINAL_EXAM } from './courseExamsIAIniciante.js';
import { IA_BASIC_COURSE_ID } from './courseIAInicianteTech.js';
import { IA_MID_SECTION_EXAMS, IA_MID_FINAL_EXAM } from './courseExamsIAIntermediario.js';
import { IA_MID_COURSE_ID } from './courseIAIntermediarioTech.js';
import { IA_ADV_SECTION_EXAMS, IA_ADV_FINAL_EXAM } from './courseExamsIAAvancado.js';
import { IA_ADV_COURSE_ID } from './courseIAAvancadoTech.js';
import { ESTETICA_SECTION_EXAMS, ESTETICA_FINAL_EXAM } from './courseExamsEstetica.js';
import { ESTETICA_COURSE_ID } from './courseEsteticaSante.js';
import { comercialExam } from './courseComercial.js';
import { modernaExam } from './courseEletricaModerna.js';
import { sistemasOperacaoExam } from './courseSistemasOperacao.js';

export const PASS_SCORE = 60;

export type ExamQuestion = {
  id: string; lessonId: string; stem: string;
  options: string[]; correctIndex: number; explanation: string;
};
export type ExamKind = 'section' | 'final';
export type ExamAttempt = {
  courseId: string; kind: ExamKind; sectionIndex: number;
  score: number; passed: boolean; createdAt: string;
};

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

/** Prova por seção: chave `${courseId}:${sectionIndex}` — 5 questões. */
export const SECTION_EXAMS: Record<string, ExamQuestion[]> = {
  'eletrica-injecao-scanner:0': [
    q('e01', 'eletrica-1', 'Como se mede queda de tensão de forma que prove o defeito?',
      'Com o circuito trabalhando, entre a bateria e o componente',
      ['Com o circuito desligado, medindo continuidade', 'Só na bateria, com motor desligado', 'Pelo código de falha do scanner'],
      'Queda de tensão só aparece com corrente passando: circuito trabalhando, ponta na bateria e ponta no componente.'),
    q('e02', 'eletrica-1', 'Diferença grande de tensão entre bateria e alimentação do componente indica o quê?',
      'Resistência no caminho: cabo, fusível, relé ou conector',
      ['Componente necessariamente queimado', 'Bateria nova demais', 'Scanner descalibrado'],
      'Resistência no caminho rouba tensão antes de chegar ao componente.'),
    q('e03', 'eletrica-1', 'No lado da massa, o que se repete para fechar o diagnóstico?',
      'A mesma medição de queda de tensão entre componente e negativo da bateria',
      ['Trocar o cabo massa direto', 'Apagar o código e testar na rua', 'Medir só a tensão da bateria'],
      'Massa ruim imita defeito de componente; mede-se o retorno também.'),
    q('e04', 'eletrica-2', 'Conector oxidado ou pino recuado costuma imitar qual defeito?',
      'Sensor morto ou sinal intermitente',
      ['Motor fundido', 'Freio sem fluido', 'Embreagem patinando'],
      'Contato ruim corta ou oscila o sinal como se o sensor tivesse morrido.'),
    q('e05', 'eletrica-1', 'No esquema de carga, B+ do alternador marca 14,2V e a bateria 12,1V com motor ligado. Conclusão?',
      'Queda de tensão no cabo/conexão entre alternador e bateria',
      ['Alternador morto, troca direta', 'Bateria nova demais', 'Regulador carregando demais'],
      'Alternador gera, mas a tensão se perde no caminho: cabo, terminal ou massa.'),
  ],
  'eletrica-injecao-scanner:1': [
    q('e06', 'eletrica-3', 'Um código de falha (DTC) aponta principalmente o quê?',
      'O circuito ou a condição fora do esperado, não a peça culpada',
      ['A peça exata para trocar', 'O preço do serviço', 'O cliente que causou o defeito'],
      'DTC é ponto de partida do teste, não sentença de troca.'),
    q('e07', 'eletrica-3', 'Para que serve o freeze frame (dados congelados)?',
      'Mostrar as condições do motor quando o defeito foi registrado',
      ['Apagar o código automaticamente', 'Congelar o scanner', 'Medir a bateria'],
      'Ele diz rotação, temperatura e carga no momento da falha.'),
    q('e08', 'eletrica-3', 'Por que reproduzir a condição do defeito antes de testar?',
      'Sem a condição (frio, quente, carga), o teste não prova nada',
      ['Para gastar combustível', 'Para o cliente ver o carro ligado', 'Não é necessário nunca'],
      'Defeito intermitente só se prova na condição em que aparece.'),
    q('e09', 'eletrica-4', 'No esquema de injeção, sem sinal do sensor de rotação girando a partida, o que acontece?',
      'ECU não comanda bobina nem bico: sem faísca e sem pulso',
      ['Motor pega normal, só acende a luz', 'Só a ventoinha para', 'Bomba compensa e pega'],
      'Sem rotação, a ECU não sabe que o motor gira: teste sensor, alimentação, massa e chicote.'),
    q('e10', 'eletrica-4', 'Onde se confere o valor de referência de um sensor?',
      'No manual do modelo ou base técnica do sistema',
      ['Na memória de outro carro', 'No palpite do mecânico mais velho', 'Na caixa da peça nova'],
      'Referência varia por modelo; manual antes de condenar.'),
  ],
  'eletrica-injecao-scanner:2': [
    q('e11', 'eletrica-5', 'Qual a ordem certa antes da peça cara?',
      'Fusível, relé, conector, massa, chicote e alimentação',
      ['Trocar a peça e depois testar', 'Orçar tudo e deixar o cliente escolher', 'Apagar código e entregar'],
      'Causa barata primeiro resolve muito caso e protege o cliente.'),
    q('e12', 'eletrica-5', 'Registrar o que foi descartado serve para quê no orçamento?',
      'Provar que nenhuma etapa barata foi pulada',
      ['Encher o papel', 'Aumentar o preço', 'Esconder o defeito'],
      'Descarte registrado é argumento honesto de confiança.'),
    q('e13', 'eletrica-6', 'Ao fechar o caso, o registro mais importante é qual?',
      'A causa confirmada e o que realmente resolveu',
      ['A primeira suspeita', 'O código apagado', 'A peça mais cara trocada'],
      'É a causa real que alimenta a memória e as lições.'),
    q('e14', 'eletrica-6', 'Se o carro voltar com o mesmo defeito, o que fazer no sistema?',
      'Marcar o retorno para pesar no próximo diagnóstico',
      ['Esconder para não manchar o placar', 'Trocar outra peça sem testar', 'Cobrar de novo sem registrar'],
      'Retorno registrado mostra onde o método falhou.'),
    q('e15', 'eletrica-6', 'A memória da oficina aprende a partir de quê?',
      'Casos fechados com causa real, custo e tempo',
      ['Palpites de orçamento', 'Códigos apagados', 'Peças vendidas'],
      'Sem fechamento honesto, não há aprendizado.'),
  ],
  'freios:0': [
    q('f01', 'freios-1', 'Antes de desmontar o freio, o que vem primeiro?',
      'Com o carro parado: entrevista do sintoma, pedal, nível e vazamento — teste de rua só depois, com pedal firme e sem vazamento',
      ['Trocar pastilha direto', 'Sangrar o sistema', 'Trocar o fluido'],
      'Freio se lê primeiro parado: pedal, nível e vazamento. Rua só com pedal firme provado e sem vazamento.'),
    q('f02', 'freios-1', 'A prova para o cliente na troca de pastilha/disco é qual?',
      'Medição da espessura comparada ao mínimo do manual, com foto',
      ['A palavra do balcão', 'A pastilha nova na caixa', 'O ruído sozinho'],
      'Medição × mínimo do manual é prova; ruído sozinho não é.'),
    q('f03', 'freios-2', 'Nível de fluido baixo pode significar o quê?',
      'Desgaste de pastilha ou vazamento — é preciso descobrir qual',
      ['Sempre só completar e entregar', 'Bateria fraca', 'Pneu murcho'],
      'Completar sem descobrir a causa esconde vazamento.'),
    q('f04', 'freios-2', 'Vazamento em freio: qual a conduta?',
      'Carro não sai sem resolver ou sem registro formal de recusa',
      ['Completar o fluido e liberar', 'Avisar só verbalmente', 'Esperar a próxima revisão'],
      'Freio é segurança: resolve ou registra a recusa.'),
    q('f05', 'freios-1', 'Vibração no pedal/volante ao frear sugere investigar o quê?',
      'Disco empenado ou variação de espessura, medindo antes de trocar',
      ['Alternador', 'Correia dentada', 'Amortecedor traseiro sempre'],
      'Vibração pede medição do disco, não troca no palpite.'),
  ],
  'freios:1': [
    q('f06', 'freios-3', 'O que decide se o freio volta silencioso após a troca?',
      'Limpeza do cubo, pinos lubrificados, torque e assentamento',
      ['Só a marca da pastilha', 'Apertar a roda o máximo possível', 'Não testar depois'],
      'Montagem cuidadosa evita ruído e retorno.'),
    q('f07', 'freios-3', 'Freio traseiro com EPB ou êmbolo rosqueado: como recolher o êmbolo?',
      'Modo de serviço pelo scanner no EPB e giro com ferramenta própria no rosqueado, abrindo o sangrador para o fluido velho sair',
      ['Forçar o êmbolo na marreta', 'Desligar a bateria por um dia', 'Nada, é igual ao comum'],
      'Forçar reto destrói atuador/pinça; sangrador aberto evita empurrar fluido contaminado para o ABS.'),
    q('f08', 'freios-4', 'No esquema do freio hidráulico, pedal esponjoso depois do serviço indica principalmente o quê?',
      'Ar no circuito: ar comprime, fluido não — sangria conforme o manual',
      ['Pastilha nova demais', 'Disco brilhante', 'Fluido na cor certa'],
      'Ar no caminho pedal → cilindro mestre → pinça rouba a firmeza do pedal.'),
    q('f09', 'freios-4', 'Como termina um serviço de freio bem feito?',
      'Teste de pedal e de rua em local seguro, com resultado registrado',
      ['Entrega direto ao cliente testar', 'Só olhar o nível do fluido', 'Apagar a luz do painel'],
      'Teste registrado fecha o serviço com prova.'),
    q('f10', 'freios-5', 'Peça velha de freio deve ir para onde?',
      'Etiquetada e fotografada: devolvida ou descarte correto registrado',
      ['Lixo comum sem registro', 'Fica escondida na oficina', 'Volta para o carro'],
      'Destino registrado é parte da confiança e da logística reversa.'),
  ],
  'suspensao-direcao:0': [
    q('s01', 'susp-1', 'Ruído de suspensão: primeiro passo é qual?',
      'Reproduzir e anotar a condição exata (lombada, curva, esterço)',
      ['Trocar amortecedor', 'Alinhar direto', 'Trocar os quatro pneus'],
      'A condição do ruído conta onde procurar.'),
    q('s02', 'susp-1', 'No elevador, a inspeção é feita como?',
      'Componente a componente: buchas, pivôs, terminais, bieletas, coxins',
      ['Olhando de longe', 'Só no amortecedor', 'Batendo em tudo com martelo'],
      'Inspeção metódica acha o culpado sem trocar o conjunto.'),
    q('s03', 'susp-2', 'Folga se condena com o quê?',
      'Demonstração: movimento visível, vídeo ou medição',
      ['Achismo', 'Idade do carro', 'Preço da peça'],
      'Sem demonstração, é troca sem necessidade.'),
    q('s04', 'susp-2', 'Comparar com o outro lado serve para quê?',
      'Separar folga real de movimento normal do conjunto',
      ['Vender duas peças sempre', 'Gastar tempo', 'Nada'],
      'O lado bom é referência do lado suspeito.'),
    q('s05', 'susp-1', 'Ruído só ao esterçar parado sugere olhar primeiro o quê?',
      'Coxim/rolamento do amortecedor e terminais de direção',
      ['Pastilha de freio', 'Correia do alternador', 'Escapamento'],
      'Esterço parado carrega coxim e direção, não a suspensão em curso.'),
  ],
  'suspensao-direcao:1': [
    q('s06', 'susp-1', 'No esquema de suspensão/direção, ruído só ao esterçar parado aponta primeiro para onde?',
      'Coxim/rolamento do amortecedor e terminais de direção',
      ['Pastilha de freio', 'Correia de acessórios', 'Bieleta em lombada'],
      'Esterço parado carrega coxim e direção; bieleta aparece em lombada.'),
    q('s07', 'susp-3', 'Por que trocar amortecedor em pares?',
      'Para manter equilíbrio de comportamento dos dois lados',
      ['Para vender mais', 'Porque a caixa vem com dois', 'Não precisa nunca'],
      'Um lado novo e outro cansado desequilibra o carro.'),
    q('s08', 'susp-4', 'Assistência de direção pesada: separar o quê primeiro?',
      'Parte mecânica de assistência hidráulica/elétrica',
      ['Motor de câmbio', 'Freio de suspensão', 'Nada, troca a caixa'],
      'Separar sistemas evita condenar a caixa à toa.'),
    q('s09', 'susp-4', 'Em direção elétrica, antes de condenar a caixa entra o quê?',
      'Código de falha, alimentação e massa',
      ['Troca de pneus', 'Alinhamento', 'Fluido de freio'],
      'Elétrica ruim imita caixa morta.'),
    q('s10', 'susp-5', 'Depois de mexer em suspensão/direção, a entrega inclui o quê?',
      'Geometria conferida, volante centrado e antes/depois registrado',
      ['Só a nota do serviço', 'Lavagem do carro', 'Nada além da troca'],
      'Alinhamento faz parte do serviço, não é favor.'),
  ],
  'prova-peca-confianca:0': [
    q('p01', 'prova-1', 'Toda peça do orçamento nasce como?',
      'Suspeita, até ter prova',
      ['Condenada', 'Aprovada', 'Garantida'],
      'Suspeita vira condenada só com medição, foto ou teste.'),
    q('p02', 'prova-1', 'Sem prova, o orçamento honesto diz o quê?',
      'Se não confirmar, não troca',
      ['Troca e vê se resolve', 'O cliente que decida no escuro', 'É defeito oculto, confia'],
      'Incerteza declarada gera confiança.'),
    q('p03', 'prova-2', 'Causas baratas primeiro inclui o quê?',
      'Conector, massa, fusível, relé, chicote e alimentação',
      ['Motor novo', 'Caixa de direção', 'Módulo de injeção'],
      'O barato descartado com registro protege os dois lados.'),
    q('p04', 'prova-3', 'Peça trocada ganha o quê ao sair do carro?',
      'Etiqueta, foto e destino registrado',
      ['Um banho e volta pra prateleira', 'Nada', 'Um preço novo'],
      'Etiqueta é rastreio até a baixa na logística reversa.'),
    q('p05', 'prova-3', 'Crédito de casco estimado pode ser prometido ao cliente?',
      'Não: só abate depois de confirmado na entrega ao fornecedor',
      ['Sim, sempre', 'Sim, se for oficina grande', 'Só verbalmente'],
      'Estimado não é promessa; confirmado abate com transparência.'),
  ],
  'prova-peca-confianca:1': [
    q('p06', 'prova-4', 'No link do cliente, o que ele precisa ver para aprovar sem ligar?',
      'Achados, prova, peças e mão de obra separados, total e prazo',
      ['Só o total', 'Um texto técnico longo', 'A foto da oficina'],
      'Prova + preço separado = aprovação no celular.'),
    q('p07', 'prova-4', 'A linguagem com o cliente deve ser como?',
      'Simples: o que o carro tem, o que foi medido, o que acontece se não fizer',
      ['Jargão para impressionar', 'Só códigos de falha', 'Ameaça de quebra imediata sempre'],
      'Clareza aprova; jargão gera desconfiança.'),
    q('p08', 'prova-5', 'O placar de acerto da oficina mede o quê?',
      'Peças condenadas com prova e prova que resolveu',
      ['Quantidade de peças vendidas', 'Tempo de almoço', 'Seguidores nas redes'],
      'Placar bom vende; placar ruim mostra onde treinar.'),
    q('p09', 'prova-5', 'Retorno de garantia registrado serve para quê?',
      'Pesar no placar e no próximo diagnóstico',
      ['Esconder do cliente', 'Cobrar de novo', 'Nada'],
      'Retorno honesto melhora o método.'),
    q('p10', 'prova-4', 'Pix no link do cliente: como é a baixa?',
      'Cliente envia comprovante e a oficina confirma o recebimento',
      ['Automática sem conferência', 'Não precisa pagar', 'Só em dinheiro vivo'],
      'Baixa manual confirmada, sem promessa de integração bancária.'),
  ],
  'recepcao-atendimento-video:0': [
    q('r01', 'recep-1', 'Recepção rápida registra o quê na entrada?',
      'Placa/dados, KM, combustível, estado geral, avarias e fotos guiadas',
      ['Só o nome do cliente', 'Só a placa', 'Nada, começa o serviço'],
      'Foto de entrada protege oficina e cliente.'),
    q('r02', 'recep-1', 'Foto de avaria anterior serve para quê?',
      'Provar o que já estava no carro, com data',
      ['Postar nas redes', 'Enfeitar a OS', 'Nada'],
      'Registro com data evita discussão na entrega.'),
    q('r03', 'recep-2', 'Relato bom do cliente inclui o quê?',
      'Condição do defeito: quando acontece, desde quando, o que já trocou',
      ['Só "tá fazendo barulho"', 'A opinião do vizinho', 'O preço que ele quer pagar'],
      'Triagem boa começa no relato da recepção.'),
    q('r04', 'recep-2', 'Resumo confirmado pelo cliente no WhatsApp gera o quê?',
      'Aceite registrado da entrada e do relato',
      ['Desconto automático', 'Garantia vitalícia', 'Nada'],
      'Aceite registrado evita discussão depois.'),
    q('r05', 'recep-1', 'Placa fotografada/digitada busca o quê?',
      'Dados do carro para preencher a entrada, sempre conferíveis',
      ['Dados pessoais do dono', 'Multas para cobrar', 'Senha do cliente'],
      'Consulta traz dados do veículo, não do dono.'),
  ],
  'recepcao-atendimento-video:1': [
    q('r06', 'recep-3', 'Antes de gravar vídeo do serviço, o que vem primeiro?',
      'Consentimento do cliente para mostrar o carro',
      ['Escolher a música', 'Lavar o carro', 'Postar e depois pedir'],
      'Sem autorização: sem placa, nome ou rosto.'),
    q('r07', 'recep-3', 'Mesmo com autorização, a placa fica como?',
      'Escondida por padrão',
      ['Em destaque', 'Lida em voz alta', 'Na legenda'],
      'Privacidade é parte da confiança.'),
    q('r08', 'recep-4', 'Roteiro de vídeo que vende mostra principalmente o quê?',
      'A prova: medição, folga ou peça no fim, em frases curtas',
      ['A fachada da oficina', 'O mecânico dançando', 'Peça nova na caixa'],
      'Marketing que nasce do serviço provado.'),
    q('r09', 'recep-4', 'Estrutura do roteiro de 30–60s é qual?',
      'Gancho, sintoma, prova, peça condenada, peça velha e chamada',
      ['Preço, preço e preço', 'História da oficina', 'Só o resultado final'],
      'Roteiro curto e completo prende e prova.'),
    q('r10', 'recep-5', 'Publicar no TikTok/Instagram pelo sistema é como?',
      'Botão abre a rede e o arquivo sobe no app, sem postagem automática prometida',
      ['Posta sozinho sem conta', 'Não pode publicar', 'Só por e-mail'],
      'Honestidade: o sistema prepara, o app publica.'),
  ],
};

/** Prova final por curso — 10 questões abrangentes, mínima 60. */
export const FINAL_EXAMS: Record<string, ExamQuestion[]> = {
  'eletrica-injecao-scanner': [
    q('ef01', 'eletrica-1', 'No esquema de carga, luz de bateria acesa e 12,1V na bateria com motor ligado: primeiro teste?', 'Medir B+ do alternador e queda de tensão no positivo e na massa', ['Trocar alternador direto', 'Trocar bateria direto', 'Apagar código'], 'Meça os pontos do esquema antes de condenar alternador ou bateria.'),
    q('ef02', 'eletrica-2', 'Defeito muda ao movimentar o chicote: suspeita principal?', 'Conector/chicote com contato intermitente', ['Sensor necessariamente morto', 'Combustível ruim', 'Pneu desalinhado'], 'Movimento que muda o defeito aponta contato.'),
    q('ef03', 'eletrica-3', 'DTC de circuito aberto significa trocar o sensor?', 'Não: testar alimentação, massa e sinal do circuito', ['Sim, sempre', 'Só se for barato', 'Apagar e entregar'], 'Código aponta circuito, não peça.'),
    q('ef04', 'eletrica-3', 'Freeze frame mostrou defeito só quente: o teste deve ser?', 'Com motor na temperatura/condição registrada', ['Frio, de manhã', 'Com scanner desligado', 'Sem reproduzir'], 'Condição reproduzida é condição provada.'),
    q('ef05', 'eletrica-4', 'No esquema de injeção, sensor de temperatura lê −40°C fixo no scanner: conclusão?', 'Circuito aberto é o clássico: conferir conector, fio e sensor antes da ECU', ['Motor realmente a −40°C', 'ECU condenada direto', 'Normal, entrega assim'], 'Leitura absurda travada denuncia circuito, não a temperatura real.'),
    q('ef06', 'eletrica-5', 'Ordem econômica e honesta de diagnóstico?', 'Causas baratas primeiro, registradas', ['Peça cara primeiro', 'Tudo de uma vez', 'Só o que o cliente pediu'], 'Barato descartado protege cliente e oficina.'),
    q('ef07', 'eletrica-6', 'Fechamento que alimenta a memória é qual?', 'Causa real + solução + custo/tempo', ['Primeira suspeita', 'Código apagado', 'Peça vendida'], 'Aprendizado nasce do fechamento honesto.'),
    q('ef08', 'eletrica-1', 'Massa do motor ruim pode causar o quê?', 'Sintomas elétricos variados imitando vários defeitos', ['Só barulho', 'Nada', 'Freio baixo'], 'Massa é metade do circuito.'),
    q('ef09', 'eletrica-4', 'Atuador se testa por quê?', 'Comando enviado e resposta do componente', ['Cor do fio', 'Preço', 'Idade'], 'Comando sem resposta, com alimentação boa, é prova.'),
    q('ef10', 'eletrica-2', 'Prova da peça elétrica completa é?', 'Medição × esperado, foto ou teste com resultado registrado', ['Opinião', 'Código sozinho', 'Pressa'], 'Sem registro, não há prova.'),
  ],
  'freios': [
    q('ff01', 'freios-1', 'Ruído ao frear: conduta inicial?', 'Parado primeiro: pedal, nível, vazamento e inspeção/medição de pastilha/disco; rua só com pedal firme e sem vazamento', ['Troca direta', 'Sangria direta', 'Ignorar'], 'Parado, inspeciona e mede antes da troca; teste de rua não é o primeiro passo com sintoma de freio.'),
    q('ff02', 'freios-1', 'Pastilha no mínimo do manual: prova é?', 'Foto da medição comparada ao mínimo', ['Palavra do balcão', 'Caixa nova', 'Ruído'], 'Medição fotografada aprova sem discussão.'),
    q('ff03', 'freios-2', 'Fluido baixo sem vazamento visível pode ser?', 'Desgaste de pastilha deslocando fluido', ['Bateria', 'Alternador', 'Nada, completa e entrega sem olhar'], 'Descobrir a causa antes de completar.'),
    q('ff04', 'freios-2', 'Mangueira de freio ressecada/trincada: conduta?', 'Trocar e registrar; segurança não espera', ['Fita isolante', 'Observar por meses', 'Completar fluido'], 'Item de segurança não se adia.'),
    q('ff05', 'freios-3', 'Pino deslizante travado causa o quê?', 'Desgaste irregular e ruído/retorno', ['Melhor frenagem', 'Nada', 'Pedal mais firme sempre'], 'Pino livre é parte do serviço.'),
    q('ff06', 'freios-3', 'Torque de roda errado pode causar?', 'Vibração e dano ao conjunto', ['Nada', 'Freio melhor', 'Economia'], 'Torque conforme manual fecha a montagem.'),
    q('ff07', 'freios-4', 'No esquema hidráulico, pedal que afunda devagar parado sob pressão, sem poça no chão: suspeita?', 'Vazamento interno do cilindro mestre ou no circuito — isolar conforme manual', ['Ar apenas, sangra e entrega', 'Pastilha nova', 'Cliente exigente'], 'Pedal afundando parado é pressão escapando: cilindro mestre entra na suspeita com prova.'),
    q('ff08', 'freios-4', 'ABS pode exigir na sangria o quê?', 'Atuação pelo scanner conforme manual', ['Martelo', 'Desligar bateria um dia', 'Nada nunca'], 'Procedimento do modelo manda.'),
    q('ff09', 'freios-5', 'Destino da pastilha velha?', 'Etiqueta, foto e destino registrado', ['Lixo sem registro', 'Esconder', 'Reinstalar'], 'Rastreio até a baixa.'),
    q('ff10', 'freios-5', 'Entrega provada de freio inclui?', 'Teste de pedal/rua registrado e medição antiga × nova', ['Só a nota', 'Só lavagem', 'Nada'], 'Prova na entrega gera confiança.'),
  ],
  'suspensao-direcao': [
    q('sf01', 'susp-1', 'Ruído em lombada, some em pista lisa: registrar o quê?', 'A condição exata para reproduzir no elevador/rua', ['Trocar tudo', 'Alinhar', 'Ignorar'], 'Condição é pista do componente.'),
    q('sf02', 'susp-2', 'Folga em pivô se prova como?', 'Movimento demonstrado em vídeo/medição', ['Achismo', 'Idade', 'Preço'], 'Demonstração condena; chute não.'),
    q('sf03', 'susp-1', 'Inspeção completa olha o quê?', 'Buchas, pivôs, terminais, bieletas, coxins e amortecedores', ['Só amortecedor', 'Só pneus', 'Só alinhamento'], 'Componente a componente acha o culpado.'),
    q('sf04', 'susp-3', 'Amortecedor vazando e coxim trincado: orçamento honesto?', 'Conjunto avaliado, troca em pares quando indicado', ['Só o lado que vaza sempre', 'Nada, é normal', 'Só alinhamento'], 'Conjunto e pares equilibram o carro.'),
    q('sf05', 'susp-4', 'Direção elétrica pesada com código: antes da caixa?', 'Alimentação, massa e código de falha', ['Trocar caixa', 'Trocar pneus', 'Sangrar freio'], 'Elétrica imita caixa morta.'),
    q('sf06', 'susp-4', 'No esquema de direção, folga no volante se isola como?', 'Um gira o volante e o outro observa coluna, caixa e terminais por etapa', ['Trocando a caixa direto', 'Alinhando primeiro', 'Trocando os pneus'], 'Folga total é soma das juntas: isolar ponto a ponto acha o culpado.'),
    q('sf07', 'susp-5', 'Volante torto após troca de terminal: falta o quê?', 'Geometria/alinhamento conferido', ['Lavagem', 'Troca de óleo', 'Nada'], 'Entrega inclui geometria.'),
    q('sf08', 'susp-2', 'Comparar lados ajuda a quê?', 'Separar folga real de movimento normal', ['Vender par sempre', 'Gastar tempo', 'Nada'], 'Lado bom é referência.'),
    q('sf09', 'susp-3', 'Teste de balanço sozinho é suficiente?', 'Não: vazamento, rua e coxins entram', ['Sim', 'Só em carro novo', 'Só com cliente olhando'], 'Avaliação completa evita retorno.'),
    q('sf10', 'susp-5', 'Antes/depois do alinhamento serve para quê?', 'Provar a entrega ao cliente', ['Enfeitar papel', 'Aumentar preço', 'Nada'], 'Prova registrada é confiança.'),
  ],
  'prova-peca-confianca': [
    q('pf01', 'prova-1', 'Peça suspeita vira condenada quando?', 'Com medição, foto do dano ou teste registrado', ['Quando é cara', 'Quando o cliente tem pressa', 'Quando há estoque'], 'Prova é o critério.'),
    q('pf02', 'prova-2', 'Checklist de causas baratas protege quem?', 'Cliente e oficina, com descarte registrado', ['Só a autopeças', 'Ninguém', 'Só o balcão'], 'Registro é escudo dos dois lados.'),
    q('pf03', 'prova-3', 'Etiqueta da peça velha serve para quê?', 'Rastrear até devolução, crédito ou descarte', ['Enfeitar', 'Aumentar preço', 'Nada'], 'Rastreio até a baixa.'),
    q('pf04', 'prova-3', 'Crédito de casco confirmado do cliente faz o quê?', 'Abate do total com transparência', ['Fica escondido', 'Vira gorjeta', 'Some'], 'Transparência é o produto.'),
    q('pf05', 'prova-4', 'Cliente aprova no celular vendo o quê?', 'Prova, peças/mão de obra separados, total e prazo', ['Só total', 'Jargão', 'Foto da fachada'], 'Clareza aprova.'),
    q('pf06', 'prova-4', 'Texto honesto de incerteza é qual?', 'Se não confirmar, não troca', ['Confia que resolve', 'É defeito oculto', 'Troca e vê'], 'Incerteza declarada gera confiança.'),
    q('pf07', 'prova-5', 'Placar de acerto baixo indica o quê?', 'Onde treinar a equipe', ['Esconder números', 'Vender mais peça', 'Demitir cliente'], 'Placar é mapa de treino.'),
    q('pf08', 'prova-5', 'Retorno registrado melhora o quê?', 'Próximo diagnóstico e o método', ['Nada', 'Só o placar para pior', 'O preço'], 'Retorno honesto ensina.'),
    q('pf09', 'prova-4', 'Comprovante de Pix no fluxo: baixa é?', 'Manual, confirmada pela oficina', ['Automática sem conferir', 'Desnecessária', 'Só em espécie'], 'Sem promessa de integração bancária.'),
    q('pf10', 'prova-1', 'Oficina que prova vende o quê, no fundo?', 'Confiança verificável', ['Peça mais cara', 'Pressa', 'Mistério'], 'Confiança é o diferencial.'),
  ],
  'recepcao-atendimento-video': [
    q('rf01', 'recep-1', 'Entrada completa em minutos inclui?', 'Placa/dados, KM, combustível, avarias e fotos', ['Só nome', 'Só placa', 'Nada'], 'Checklist com fotos protege todos.'),
    q('rf02', 'recep-2', 'Relato com condição do defeito ajuda quem?', 'Triagem e diagnóstico, sem retrabalho', ['Só o balcão', 'Ninguém', 'A autopeças'], 'Boa entrada, bom diagnóstico.'),
    q('rf03', 'recep-2', 'Aceite do resumo pelo cliente evita o quê?', 'Discussão sobre relato e estado de entrada', ['Pagamento', 'Serviço', 'Garantia'], 'Registro com aceite fecha a entrada.'),
    q('rf04', 'recep-3', 'Sem consentimento, vídeo pode mostrar?', 'Serviço sem placa, nome ou rosto', ['Placa em destaque', 'Cliente falando', 'Documento do carro'], 'Privacidade primeiro.'),
    q('rf05', 'recep-4', 'Gancho bom de vídeo é?', 'Sintoma real que o dono reconhece', ['Preço gritado', 'Logo animado longo', 'Música alta'], 'Reconhecimento prende a atenção.'),
    q('rf06', 'recep-4', 'Prova no vídeo aparece como?', 'Medição/folga/peça velha na tela', ['Opinião', 'Caixa nova', 'Fachada'], 'Prova visual vende confiança.'),
    q('rf07', 'recep-5', 'Legenda pronta inclui?', 'Modelo, defeito, cidade e chamada', ['Placa do cliente', 'CPF', 'Preço de custo'], 'Legenda vende sem expor ninguém.'),
    q('rf08', 'recep-5', 'Publicação honesta pelo sistema é?', 'Preparar e abrir a rede; subir no app', ['Postar sozinho', 'Comprar seguidores', 'Spam'], 'Sem promessa falsa.'),
    q('rf09', 'recep-1', 'Foto guiada de entrada protege contra?', 'Cobrança por avaria que já existia', ['Multa', 'Roubo', 'Nada'], 'Data e foto são prova.'),
    q('rf10', 'recep-3', 'Placa escondida por padrão é por quê?', 'Privacidade e confiança do cliente', ['Vergonha do carro', 'Regra da rede social só', 'Nada'], 'Confiança também é marketing.'),
  ],
};

/**
 * Curso completo único (diagnostico-automotivo-essencial): cada seção
 * reaproveita a prova do curso independente antigo correspondente,
 * para a nota já tirada continuar valendo no módulo novo.
 * Índice = ordem dos módulos em COMPLETE_COURSE (courseCatalog.ts).
 */
export const COMPLETE_COURSE_ID = 'diagnostico-automotivo-essencial';

/** Bancos das seções novas da auditoria (15-21 questões; sorteia 5). */
type RawQ = { id: string; q: string; options: readonly string[]; answer: number; explain: string };
const convBank = (bank: RawQ[], lessonOf: (id: string) => string): ExamQuestion[] =>
  bank.map((x) => ({ id: x.id, lessonId: `curso:${lessonOf(x.id)}`, stem: x.q,
    options: [...x.options], correctIndex: x.answer, explanation: x.explain }));
const AUDIT_BANKS: Record<string, ExamQuestion[]> = {
  'comercial': convBank(comercialExam, (id) => `comercial-${Math.min(5, Math.ceil(Number(id.replace(/\D/g, '')) / 3) || 1)}`),
  'moderna': convBank(modernaExam, (id) => `moderna-${Math.min(8, Math.ceil(Number(id.replace(/\D/g, '')) / 3) || 1)}`),
  'sistemas': convBank(sistemasOperacaoExam, (id) => `sistemas-${Math.min(7, Math.ceil(Number(id.replace(/\D/g, '')) / 3) || 1)}`),
};

const COMPLETE_SECTION_SOURCES: (string)[] = [
  'recepcao-atendimento-video:0', // 0 Recepção e atendimento
  'triagem',                       // 1 Triagem e diagnóstico (novo)
  'eletrica-injecao-scanner:0',    // 2 Elétrica base
  'eletrica-injecao-scanner:1',    // 3 Scanner e injeção
  'freios:0',                      // 4 Freios diagnóstico
  'freios:1',                      // 5 Freios serviço
  'suspensao-direcao:0',           // 6 Suspensão encontrar
  'suspensao-direcao:1',           // 7 Suspensão troca
  'motor-cambio',                  // 8 Motor e câmbio (novo)
  'prova-peca-confianca:0',        // 9 Prova da peça
  'prova-peca-confianca:1',        // 10 Aprovação do cliente
  'execucao',                      // 11 Execução e logística reversa (novo)
  'eletrica-injecao-scanner:2',    // 12 Entrega e fechar o caso
  'recepcao-atendimento-video:1',  // 13 Vídeo e marketing
  'gestao',                        // 14 Administração, finanças e gestão (novo)
  'comercial',                     // 15 Comercial e jurídico (auditoria)
  'moderna',                       // 16 Elétrica moderna e injeção flex (auditoria)
  'sistemas',                      // 17 Sistemas e operação (auditoria)
];

export function examQuestions(courseId: string, kind: ExamKind, sectionIndex = 0): ExamQuestion[] {
  if (courseId === MUSIC_COURSE_ID) {
    return kind === 'final' ? MUSIC_FINAL_EXAM : (MUSIC_SECTION_EXAMS[sectionIndex] || []);
  }
  if (courseId === PAINT_COURSE_ID) {
    return kind === 'final' ? PAINT_FINAL_EXAM : (PAINT_SECTION_EXAMS[sectionIndex] || []);
  }
  if (courseId === PHOTO_COURSE_ID) {
    return kind === 'final' ? PHOTO_FINAL_EXAM : (PHOTO_SECTION_EXAMS[sectionIndex] || []);
  }
  if (courseId === THEORY_COURSE_ID) {
    return kind === 'final' ? THEORY_FINAL_EXAM : (THEORY_SECTION_EXAMS[sectionIndex] || []);
  }
  if (courseId === EMBROIDERY_COURSE_ID) {
    return kind === 'final' ? EMBROIDERY_FINAL_EXAM : (EMBROIDERY_SECTION_EXAMS[sectionIndex] || []);
  }
  if (courseId === CROCHET_COURSE_ID) {
    return kind === 'final' ? CROCHET_FINAL_EXAM : (CROCHET_SECTION_EXAMS[sectionIndex] || []);
  }
  if (courseId === IA_BASIC_COURSE_ID) {
    return kind === 'final' ? IA_BASIC_FINAL_EXAM : (IA_BASIC_SECTION_EXAMS[sectionIndex] || []);
  }
  if (courseId === IA_MID_COURSE_ID) {
    return kind === 'final' ? IA_MID_FINAL_EXAM : (IA_MID_SECTION_EXAMS[sectionIndex] || []);
  }
  if (courseId === IA_ADV_COURSE_ID) {
    return kind === 'final' ? IA_ADV_FINAL_EXAM : (IA_ADV_SECTION_EXAMS[sectionIndex] || []);
  }
  if (courseId === ESTETICA_COURSE_ID) {
    return kind === 'final' ? ESTETICA_FINAL_EXAM : (ESTETICA_SECTION_EXAMS[sectionIndex] || []);
  }
  if (courseId === COMPLETE_COURSE_ID) {
    if (kind === 'final') return NEW_FINAL_EXAM;
    const source = COMPLETE_SECTION_SOURCES[sectionIndex];
    if (!source) return [];
    return AUDIT_BANKS[source] || NEW_SECTION_EXAMS[source] || SECTION_EXAMS[source] || [];
  }
  return kind === 'final'
    ? (FINAL_EXAMS[courseId] || [])
    : (SECTION_EXAMS[`${courseId}:${sectionIndex}`] || []);
}

/** Sorteio determinístico por semente: banco maior que a prova sorteia
 *  questões; ordem e alternativas embaralham a cada tentativa. */
function seededPick(questions: ExamQuestion[], kind: ExamKind, seed: number): ExamQuestion[] {
  let h = (seed >>> 0) || 1;
  const rnd = () => { h = (h * 1103515245 + 12345) >>> 0; return h / 4294967296; };
  const arr = [...questions];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const take = kind === 'final' ? Math.min(10, arr.length) : Math.min(5, arr.length);
  return arr.slice(0, take).map((q) => {
    const idx = q.options.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    return { ...q, options: idx.map((i) => q.options[i]), correctIndex: idx.indexOf(q.correctIndex) };
  });
}

/** Questões sem gabarito para o front. */
export function publicQuestions(courseId: string, kind: ExamKind, sectionIndex = 0, seed = 0) {
  const qs = seed ? seededPick(examQuestions(courseId, kind, sectionIndex), kind, seed)
    : examQuestions(courseId, kind, sectionIndex);
  return qs.map(({ id, stem, options }) => ({ id, stem, options }));
}

export type GradeResult = {
  score: number; passed: boolean; correct: number; total: number;
  review: { lessonId: string; explanation: string }[];
};

export function gradeExam(
  courseId: string, kind: ExamKind, sectionIndex: number, answers: unknown, seed = 0
): GradeResult | null {
  const questions = seed ? seededPick(examQuestions(courseId, kind, sectionIndex), kind, seed)
    : examQuestions(courseId, kind, sectionIndex);
  if (!questions.length || !Array.isArray(answers)) return null;
  let correct = 0;
  const review: GradeResult['review'] = [];
  questions.forEach((question, i) => {
    if (Number(answers[i]) === question.correctIndex) correct += 1;
    else review.push({ lessonId: question.lessonId, explanation: question.explanation });
  });
  const score = Math.round((correct / questions.length) * 100);
  return { score, passed: score >= PASS_SCORE, correct, total: questions.length, review };
}

// --- Registro de tentativas/notas ---
declare global {
  // eslint-disable-next-line no-var
  var __henizaExamAttempts: (ExamAttempt & { email: string; workshopId: string })[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaExamSchema: boolean | undefined;
}
const mem = () => (global.__henizaExamAttempts ??= []);

async function ensureSchema(): Promise<boolean> {
  await ensurePlatformSchema();
  if (!isPostgresEnabled()) return false;
  if (global.__henizaExamSchema) return true;
  const r = await query(`
    CREATE TABLE IF NOT EXISTS heniza_course_exams (
      id BIGSERIAL PRIMARY KEY,
      email TEXT NOT NULL, workshop_id TEXT NOT NULL,
      course_id TEXT NOT NULL, kind TEXT NOT NULL, section_index INT NOT NULL DEFAULT 0,
      score INT NOT NULL, passed BOOLEAN NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
    CREATE INDEX IF NOT EXISTS idx_course_exams_email
      ON heniza_course_exams (email, course_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_course_exams_workshop
      ON heniza_course_exams (workshop_id, created_at DESC);
  `);
  if (r) global.__henizaExamSchema = true;
  return Boolean(r);
}

export async function recordAttempt(
  email: string, workshopId: string, attempt: Omit<ExamAttempt, 'createdAt'>
): Promise<ExamAttempt> {
  const e = String(email || '').trim().toLowerCase().slice(0, 160);
  const wid = requireWorkshopId(workshopId);
  const createdAt = new Date().toISOString();
  const full: ExamAttempt = { ...attempt, createdAt };
  if (await ensureSchema()) {
    const r = await query(
      `INSERT INTO heniza_course_exams (email,workshop_id,course_id,kind,section_index,score,passed)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING created_at`,
      [e, wid, attempt.courseId, attempt.kind, attempt.sectionIndex, attempt.score, attempt.passed]);
    if (r?.rows[0]) return { ...full, createdAt: new Date(r.rows[0].created_at).toISOString() };
  }
  mem().unshift({ ...full, email: e, workshopId: wid });
  return full;
}

export async function listAttempts(email: string): Promise<ExamAttempt[]> {
  const e = String(email || '').trim().toLowerCase();
  if (await ensureSchema()) {
    const r = await query(
      `SELECT course_id,kind,section_index,score,passed,created_at
       FROM heniza_course_exams WHERE email=$1 ORDER BY created_at DESC LIMIT 300`, [e]);
    if (r) return r.rows.map((row: any) => ({
      courseId: row.course_id, kind: row.kind, sectionIndex: row.section_index,
      score: row.score, passed: Boolean(row.passed),
      createdAt: new Date(row.created_at).toISOString(),
    }));
  }
  return mem().filter((a) => a.email === e)
    .map(({ email: _e, workshopId: _w, ...a }) => a);
}

/** Agregado de avaliações: gestor só a oficina dele; admin a rede. */
export async function examAggregate(workshopId: string | null) {
  if (await ensureSchema()) {
    const r = await query(
      workshopId
        ? `SELECT COUNT(*)::int attempts, COUNT(*) FILTER (WHERE passed)::int passed,
             COALESCE(ROUND(AVG(score)),0)::int avg_score,
             COUNT(*) FILTER (WHERE kind='final' AND passed)::int finals_passed
           FROM heniza_course_exams WHERE workshop_id=$1`
        : `SELECT COUNT(*)::int attempts, COUNT(*) FILTER (WHERE passed)::int passed,
             COALESCE(ROUND(AVG(score)),0)::int avg_score,
             COUNT(*) FILTER (WHERE kind='final' AND passed)::int finals_passed
           FROM heniza_course_exams`,
      workshopId ? [workshopId] : []);
    if (r?.rows[0]) return { attempts: r.rows[0].attempts, passed: r.rows[0].passed,
      avgScore: r.rows[0].avg_score, finalsPassed: r.rows[0].finals_passed };
  }
  const rows = mem().filter((a) => !workshopId || a.workshopId === workshopId);
  return { attempts: rows.length, passed: rows.filter((a) => a.passed).length,
    avgScore: rows.length ? Math.round(rows.reduce((s, a) => s + a.score, 0) / rows.length) : 0,
    finalsPassed: rows.filter((a) => a.kind === 'final' && a.passed).length };
}

/**
 * Mapeia tentativas dos cursos independentes antigos para o curso
 * completo: nota de seção antiga vale no módulo correspondente.
 * Tentativas novas já nascem com o id do curso completo.
 */
export function normalizeAttempts(attempts: ExamAttempt[]): ExamAttempt[] {
  return attempts.map((a) => {
    if (a.courseId === COMPLETE_COURSE_ID || a.kind !== 'section') return a;
    const idx = COMPLETE_SECTION_SOURCES.indexOf(`${a.courseId}:${a.sectionIndex}`);
    return idx >= 0 ? { ...a, courseId: COMPLETE_COURSE_ID, sectionIndex: idx } : a;
  });
}

export const sectionPassed = (attempts: ExamAttempt[], courseId: string, sectionIndex: number) =>
  normalizeAttempts(attempts).some((a) => a.courseId === courseId && a.kind === 'section'
    && a.sectionIndex === sectionIndex && a.passed);
export const finalPassed = (attempts: ExamAttempt[], courseId: string) =>
  attempts.some((a) => a.courseId === courseId && a.kind === 'final' && a.passed);
