/**
 * Avaliações da Universidade OficIA — gabarito SOMENTE no servidor.
 * Cada seção (módulo) tem prova de 5 questões; nota mínima 60 para
 * avançar. Prova final de 10 questões, nota mínima 60, libera o
 * certificado. Questão errada aponta a lição para revisar.
 * Curso livre de qualificação: sem promessa de diploma técnico/MEC.
 */
import crypto from 'crypto';
import { isPostgresEnabled, query, withClient } from './pg.js';
import { ensurePlatformSchema, requireWorkshopId } from './platformStore.js';
import { NEW_SECTION_EXAMS, NEW_FINAL_EXAM, type FinalGroup } from './courseExamsCompleto.js';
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
import { VIOLAO_SECTION_EXAMS, VIOLAO_FINAL_EXAM } from './courseExamsViolao.js';
import { VIOLAO_COURSE_ID } from './courseViolaoCult.js';
import { CAVAQUINHO_SECTION_EXAMS, CAVAQUINHO_FINAL_EXAM } from './courseExamsCavaquinho.js';
import { CAVAQUINHO_COURSE_ID } from './courseCavaquinhoCult.js';
import { PIANO_SECTION_EXAMS, PIANO_FINAL_EXAM } from './courseExamsPiano.js';
import { PIANO_COURSE_ID } from './coursePianoCult.js';
import { VIOLA_SECTION_EXAMS, VIOLA_FINAL_EXAM } from './courseExamsViola.js';
import { VIOLA_COURSE_ID } from './courseViolaCult.js';
import { comercialExam } from './courseComercial.js';
import { modernaExam } from './courseEletricaModerna.js';
import { sistemasOperacaoExam } from './courseSistemasOperacao.js';

export const PASS_SCORE = 60;
/** Versão do sistema/banco de provas gravada na tentativa e no
 *  certificado. Tentativas e certificados antigos (sem versão)
 *  continuam valendo: ninguém refaz prova por causa da troca. */
export const EXAM_VERSION = 'sessao-servidor-v3-sante-p0-2026-12-19';
export const EXAM_COOLDOWN_MS = 10 * 60 * 1000;
export const EXAM_COOLDOWN_FAILS = 2;

export type ExamQuestion = {
  id: string; lessonId: string; stem: string;
  options: string[]; correctIndex: number; explanation: string;
  finalGroup?: FinalGroup;
  /** Linha vermelha de segurança (P0 Santé): errar reprova a
   *  tentativa mesmo com nota geral >= 60. Segurança não compensa
   *  com acerto em outro tema. Nunca vai para o cliente. */
  redLine?: boolean;
};
export type ExamKind = 'section' | 'final';
export type ExamAttempt = {
  courseId: string; kind: ExamKind; sectionIndex: number;
  score: number; passed: boolean; createdAt: string;
  examVersion?: string | null;
};

export class ExamError extends Error {
  status: number; retryAfterSeconds?: number;
  constructor(status: number, message: string, retryAfterSeconds?: number) {
    super(message); this.status = status; this.retryAfterSeconds = retryAfterSeconds;
  }
}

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
export const MECHANIC_COURSE_ID = 'mecanica-eletrica-oficia';
const MECHANIC_SECTION_INDEXES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 16, 17];
export const GESTAO_COURSE_ID = 'gestao-operacao-oficia';
const GESTAO_SECTION_INDEXES = [0, 10, 11, 12, 13, 14, 15];

/** Bancos das seções novas da auditoria (15-21 questões; sorteia 5). */
type RawQ = { id: string; q: string; options: readonly string[]; answer: number; explain: string };
const convBank = (bank: RawQ[], lessonOf: (id: string) => string): ExamQuestion[] =>
  bank.map((x) => ({ id: x.id, lessonId: `curso:${lessonOf(x.id)}`, stem: x.q,
    options: [...x.options], correctIndex: x.answer, explanation: x.explain }));
const AUDIT_BANKS: Record<string, ExamQuestion[]> = {
  'comercial': convBank(comercialExam, (id) => `comercial-${Math.min(5, Math.ceil(Number(id.replace(/\D/g, '')) / 3) || 1)}`),
  // Mapa questão→lição da Elétrica moderna é irregular: a lição 5
  // (carga/dreno) tem 5 questões (q17–q21) e a 6 (TPMS) tem 3
  // (q22–q24). Dividir por 3 ou por 4 desloca a lição de revisão.
  'moderna': convBank(modernaExam, (id) => {
    const n = Number(id.replace(/\D/g, '')) || 1;
    const lesson = n <= 4 ? 1 : n <= 8 ? 2 : n <= 12 ? 3 : n <= 16 ? 4
      : n <= 21 ? 5 : n <= 24 ? 6 : n <= 28 ? 7 : 8;
    return `moderna-${lesson}`;
  }),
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
  if (courseId === VIOLAO_COURSE_ID) {
    return kind === 'final' ? VIOLAO_FINAL_EXAM : (VIOLAO_SECTION_EXAMS[sectionIndex] || []);
  }
  if (courseId === CAVAQUINHO_COURSE_ID) {
    return kind === 'final' ? CAVAQUINHO_FINAL_EXAM : (CAVAQUINHO_SECTION_EXAMS[sectionIndex] || []);
  }
  if (courseId === PIANO_COURSE_ID) {
    return kind === 'final' ? PIANO_FINAL_EXAM : (PIANO_SECTION_EXAMS[sectionIndex] || []);
  }
  if (courseId === VIOLA_COURSE_ID) {
    return kind === 'final' ? VIOLA_FINAL_EXAM : (VIOLA_SECTION_EXAMS[sectionIndex] || []);
  }
  if (courseId === MECHANIC_COURSE_ID) {
    // Final só técnica: sem questão comercial/jurídica.
    if (kind === 'final') return NEW_FINAL_EXAM.filter((x) => x.finalGroup !== 'comercial');
    const source = COMPLETE_SECTION_SOURCES[MECHANIC_SECTION_INDEXES[sectionIndex]];
    if (!source) return [];
    return AUDIT_BANKS[source] || NEW_SECTION_EXAMS[source] || SECTION_EXAMS[source] || [];
  }
  if (courseId === GESTAO_COURSE_ID) {
    // Gestão sem técnica: provas das seções de recepção, aprovação,
    // execução, entrega, vídeo, finanças/gestão e comercial. A final
    // sorteia só desse banco — nenhuma questão de mecânica/elétrica.
    const banks = GESTAO_SECTION_INDEXES.map((i) => {
      const source = COMPLETE_SECTION_SOURCES[i];
      return AUDIT_BANKS[source] || NEW_SECTION_EXAMS[source] || SECTION_EXAMS[source] || [];
    });
    if (kind === 'final') return banks.flat();
    return banks[sectionIndex] || [];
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

/**
 * Sorteio NO SERVIDOR, sem semente para o cliente: a sessão de prova
 * guarda o snapshot (questões e alternativas já embaralhadas) e a
 * correção usa só esse snapshot. Cliente não recebe seed, gabarito,
 * lição nem estrato — só id, enunciado e alternativas.
 */
function shuffled<T>(arr: readonly T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const shuffleOptions = (question: ExamQuestion): ExamQuestion => {
  const idx = shuffled(question.options.map((_, i) => i));
  return { ...question, options: idx.map((i) => question.options[i]),
    correctIndex: idx.indexOf(question.correctIndex) };
};

/**
 * Questões de uma tentativa nova. Seção: 5 do banco. Final: 10.
 * Cult (Onda 1), Art manual (Onda 3) e Tech IA (Onda 4): banco
 * 15/seção e 30 na final, sorteio estratificado (seção 2+2+1 das
 * duas lições; final uma por seção, cobrindo o curso inteiro).
 * Final do OficIA (curso completo) é estratificada a cada tentativa:
 * 6 integrativas antigas + 1 comercial/jurídico + 2 de elétrica
 * moderna (1 de segurança obrigatória) + 1 de sistemas/operação,
 * sorteadas do banco de 26 sem repetir questão na mesma prova.
 */
export function pickExamQuestions(
  courseId: string, kind: ExamKind, sectionIndex = 0
): ExamQuestion[] {
  const bank = examQuestions(courseId, kind, sectionIndex);
  let picked: ExamQuestion[];
  if (courseId === COMPLETE_COURSE_ID && kind === 'final') {
    const byGroup = (g: FinalGroup) => bank.filter((x) => x.finalGroup === g);
    const safety = shuffled(byGroup('moderna-seguranca')).slice(0, 1);
    const modernaRest = shuffled(bank.filter((x) =>
      (x.finalGroup === 'moderna' || x.finalGroup === 'moderna-seguranca')
      && !safety.some((y) => y.id === x.id))).slice(0, 1);
    picked = shuffled([
      ...shuffled(byGroup('integrativa')).slice(0, 6),
      ...shuffled(byGroup('comercial')).slice(0, 1),
      ...safety, ...modernaRest,
      ...shuffled(byGroup('sistemas')).slice(0, 1),
    ]);
  } else if ((courseId === PAINT_COURSE_ID || courseId === PHOTO_COURSE_ID) && kind === 'final') {
    // Onda 2 Art: final estratificada por seção — 1 questão sorteada
    // de cada seção (Pintura tem 12 seções: 10 delas por tentativa,
    // rodando; Fotografia tem 10: todas), do banco de 30+.
    // Lições novas fora da numeração sequencial mapeiam para a seção
    // onde moram (estudos comparados e vídeo).
    const SECTION_OF: Record<string, number> = {
      'curso:pintura-25': 6, 'curso:pintura-26': 7, 'curso:pintura-27': 8,
      'curso:fotografia-21': 3,
    };
    const sectionOf = (lessonId: string): number => {
      if (lessonId in SECTION_OF) return SECTION_OF[lessonId];
      const num = Number(lessonId.replace(/\D/g, '')) || 1;
      return Math.ceil(num / 2) - 1;
    };
    const bySection = new Map<number, ExamQuestion[]>();
    for (const question of bank) {
      const section = sectionOf(question.lessonId);
      bySection.set(section, [...(bySection.get(section) || []), question]);
    }
    const sections = shuffled([...bySection.keys()]).slice(0, 10);
    picked = shuffled(sections.map((section) => shuffled(bySection.get(section) || [])[0])
      .filter(Boolean));
  } else if (courseId === ESTETICA_COURSE_ID) {
    // Santé P0: banco de casos com sorteio e linhas vermelhas sempre
    // presentes na tentativa (seção: até 2; final: 3 de segurança).
    const take = kind === 'final' ? Math.min(10, bank.length) : Math.min(5, bank.length);
    const reds = shuffled(bank.filter((x) => x.redLine));
    const rest = shuffled(bank.filter((x) => !x.redLine));
    const redTake = Math.min(kind === 'final' ? 3 : 2, reds.length, take);
    picked = shuffled([...reds.slice(0, redTake), ...rest.slice(0, take - redTake)]);
  } else if (courseId === THEORY_COURSE_ID || courseId === MUSIC_COURSE_ID
    || courseId === EMBROIDERY_COURSE_ID || courseId === CROCHET_COURSE_ID
    || courseId === IA_BASIC_COURSE_ID || courseId === IA_MID_COURSE_ID
    || courseId === IA_ADV_COURSE_ID
    || courseId === VIOLAO_COURSE_ID || courseId === CAVAQUINHO_COURSE_ID
    || courseId === PIANO_COURSE_ID || courseId === VIOLA_COURSE_ID) {
    // Cult (Onda 1), Art manual (Onda 3) e Tech IA (Onda 4): banco
    // de cenário com sorteio estratificado.
    // Seção: 5 questões do banco de 15, sempre das duas lições (2+2+1).
    // Final: uma questão por seção do banco de 30 (10 nos cursos de
    // 10 seções; 12 nos instrumentos Cult) — cobre o curso inteiro
    // a cada tentativa, sem repetir questão.
    if (kind === 'section') {
      const byLesson = new Map<string, ExamQuestion[]>();
      for (const q of bank) byLesson.set(q.lessonId, [...(byLesson.get(q.lessonId) || []), q]);
      const groups = [...byLesson.values()].map((g) => shuffled(g));
      const base = groups.flatMap((g) => g.slice(0, 2));
      const rest = shuffled(groups.flatMap((g) => g.slice(2)));
      picked = shuffled([...base, ...rest.slice(0, Math.max(0, 5 - base.length))]).slice(0, 5);
    } else {
      const bySection = new Map<number, ExamQuestion[]>();
      for (const q of bank) {
        const num = Number(q.lessonId.replace(/\D/g, '')) || 1;
        const section = Math.floor((num - 1) / 2);
        bySection.set(section, [...(bySection.get(section) || []), q]);
      }
      picked = shuffled([...bySection.values()].map((g) => shuffled(g)[0]).filter(Boolean));
    }
  } else {
    const take = kind === 'final' ? Math.min(10, bank.length) : Math.min(5, bank.length);
    picked = shuffled(bank).slice(0, take);
  }
  return picked.map(shuffleOptions);
}

/** Questões do snapshot sem gabarito, lição, explicação ou estrato. */
export function publicQuestions(snapshot: ExamQuestion[]) {
  return snapshot.map(({ id, stem, options }) => ({ id, stem, options }));
}

export type GradeResult = {
  score: number; passed: boolean; correct: number; total: number;
  /** Errou questão de linha vermelha: reprova mesmo com nota >= 60. */
  redLineFailed?: boolean;
  /** Reprovado: só a lição para revisar, sem explicação (sem oráculo).
   *  Aprovado: explicação detalhada das que errou. */
  review: { lessonId: string; explanation?: string }[];
};

export function validAnswers(snapshot: ExamQuestion[], answers: unknown): answers is number[] {
  return Array.isArray(answers) && answers.length === snapshot.length
    && answers.every((a, i) => Number.isInteger(a) && a >= 0 && a < snapshot[i].options.length);
}

export function gradeSnapshot(snapshot: ExamQuestion[], answers: number[]): GradeResult {
  let correct = 0;
  const wrong: ExamQuestion[] = [];
  snapshot.forEach((question, i) => {
    if (answers[i] === question.correctIndex) correct += 1;
    else wrong.push(question);
  });
  const score = Math.round((correct / snapshot.length) * 100);
  const redLineFailed = wrong.some((question) => question.redLine);
  const passed = score >= PASS_SCORE && !redLineFailed;
  return { score, passed, correct, total: snapshot.length, redLineFailed,
    review: wrong.map((question) => passed
      ? { lessonId: question.lessonId, explanation: question.explanation }
      : { lessonId: question.lessonId }) };
}

/**
 * Espera de 10 minutos após 2 reprovações seguidas, contada da
 * ÚLTIMA reprovação (a lista vem da mais nova para a mais antiga).
 * Vale antes de começar E antes de enviar: sessão aberta antes da
 * espera não fura a espera na hora de submeter.
 */
export function cooldownInfo(
  attempts: ExamAttempt[], courseId: string, kind: ExamKind,
  sectionIndex: number, now = Date.now()
): { retryAfterSeconds: number; lastFailAt: string } | null {
  const mine = normalizeAttempts(attempts)
    .filter((a) => a.courseId === courseId && a.kind === kind && a.sectionIndex === sectionIndex)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  let consecutiveFails = 0;
  for (const a of mine) {
    if (a.passed) break;
    consecutiveFails += 1;
  }
  if (consecutiveFails < EXAM_COOLDOWN_FAILS || !mine.length || mine[0].passed) return null;
  const lastFailAt = mine[0].createdAt;
  const elapsed = now - new Date(lastFailAt).getTime();
  if (elapsed >= EXAM_COOLDOWN_MS) return null;
  return { retryAfterSeconds: Math.max(1, Math.ceil((EXAM_COOLDOWN_MS - elapsed) / 1000)), lastFailAt };
}

export const cooldownError = (info: { retryAfterSeconds: number }) => new ExamError(429,
  `Duas reprovações seguidas: revise as lições indicadas e tente de novo em ${Math.ceil(info.retryAfterSeconds / 60)} min. A prova sorteia questões novas a cada tentativa.`,
  info.retryAfterSeconds);

// --- Registro de tentativas/notas e sessões de prova ---
/**
 * Sessão de prova no servidor (integridade):
 * - ID aleatório, snapshot das questões/alternativas sorteadas;
 * - uma sessão ativa por aluno/curso/tipo/seção: começar de novo
 *   devolve a MESMA sessão (não dá para pescar sorteio mais fácil);
 * - uso único: submissão atômica consome a sessão e grava a
 *   tentativa na mesma transação; replay sequencial ou paralelo
 *   é recusado; sessão de outro aluno é recusada;
 * - migração só aditiva: tentativas, aprovações e certificados
 *   existentes continuam valendo, ninguém refaz prova.
 * Com Postgres configurado, falha de banco fecha a prova (503) em
 * vez de cair para memória e abrir brecha entre instâncias.
 */
type StoredSession = {
  id: string; email: string; workshopId: string; courseId: string;
  kind: ExamKind; sectionIndex: number; questions: ExamQuestion[];
  status: 'active' | 'submitted'; createdAt: string;
};
declare global {
  // eslint-disable-next-line no-var
  var __henizaExamAttempts: (ExamAttempt & { email: string; workshopId: string })[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaExamSessions: Map<string, StoredSession> | undefined;
  // eslint-disable-next-line no-var
  var __henizaExamSchema: boolean | undefined;
  // eslint-disable-next-line no-var
  var __henizaExamSchemaPromise: Promise<boolean> | undefined;
}
const mem = () => (global.__henizaExamAttempts ??= []);
const memSessions = () => (global.__henizaExamSessions ??= new Map());

async function ensureSchema(): Promise<boolean> {
  await ensurePlatformSchema();
  if (!isPostgresEnabled()) return false;
  if (global.__henizaExamSchema) return true;
  if (!global.__henizaExamSchemaPromise) {
    global.__henizaExamSchemaPromise = (async () => {
      const r = await query(`
        CREATE TABLE IF NOT EXISTS heniza_course_exams (
          id BIGSERIAL PRIMARY KEY,
          email TEXT NOT NULL, workshop_id TEXT NOT NULL,
          course_id TEXT NOT NULL, kind TEXT NOT NULL, section_index INT NOT NULL DEFAULT 0,
          score INT NOT NULL, passed BOOLEAN NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
        ALTER TABLE heniza_course_exams ADD COLUMN IF NOT EXISTS exam_version TEXT;
        ALTER TABLE heniza_course_exams ADD COLUMN IF NOT EXISTS session_id TEXT;
        CREATE INDEX IF NOT EXISTS idx_course_exams_email
          ON heniza_course_exams (email, course_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_course_exams_workshop
          ON heniza_course_exams (workshop_id, created_at DESC);
        CREATE TABLE IF NOT EXISTS heniza_course_exam_sessions (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL, workshop_id TEXT NOT NULL,
          course_id TEXT NOT NULL, kind TEXT NOT NULL, section_index INT NOT NULL DEFAULT 0,
          questions JSONB NOT NULL, exam_version TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'active',
          attempt_id BIGINT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          submitted_at TIMESTAMPTZ);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_exam_session_one_active
          ON heniza_course_exam_sessions (email, course_id, kind, section_index)
          WHERE status = 'active';
        CREATE INDEX IF NOT EXISTS idx_exam_session_email
          ON heniza_course_exam_sessions (email, created_at DESC);
      `);
      if (r) global.__henizaExamSchema = true;
      return Boolean(r);
    })().finally(() => { global.__henizaExamSchemaPromise = undefined; });
  }
  return global.__henizaExamSchemaPromise;
}

const normEmail = (email: string) => String(email || '').trim().toLowerCase().slice(0, 160);
const normSection = (kind: ExamKind, sectionIndex: number) =>
  kind === 'final' ? 0 : Math.max(0, Math.floor(sectionIndex) || 0);

export type ExamSessionStart = {
  sessionId: string; courseId: string; kind: ExamKind; sectionIndex: number;
  passScore: number; examVersion: string;
  questions: ReturnType<typeof publicQuestions>;
};
export type ExamSessionSubmit = GradeResult & { attempt: ExamAttempt };

const startPayload = (s: StoredSession): ExamSessionStart => ({
  sessionId: s.id, courseId: s.courseId, kind: s.kind, sectionIndex: s.sectionIndex,
  passScore: PASS_SCORE, examVersion: EXAM_VERSION, questions: publicQuestions(s.questions),
});

/** Cooldown a partir das tentativas já carregadas (inclui legadas mapeadas). */
function assertNoCooldown(attempts: ExamAttempt[], courseId: string, kind: ExamKind, sectionIndex: number) {
  const info = cooldownInfo(attempts, courseId, kind, sectionIndex);
  if (info) throw cooldownError(info);
}

export async function startExamSession(
  email: string, workshopId: string, courseId: string, kind: ExamKind, sectionIndex: number
): Promise<ExamSessionStart> {
  const e = normEmail(email);
  const wid = requireWorkshopId(workshopId);
  const section = normSection(kind, sectionIndex);
  if (!examQuestions(courseId, kind, section).length) {
    throw new ExamError(404, 'Avaliação não encontrada para este curso/seção.');
  }
  if (isPostgresEnabled()) {
    if (!(await ensureSchema())) {
      throw new ExamError(503, 'Avaliação indisponível agora. Tente de novo em alguns minutos.');
    }
    try {
      const out = await withClient(async (client) => {
        await client.query('BEGIN');
        try {
          // Serializa o "começar" do mesmo aluno/prova: duas abas ou
          // dois aparelhos recebem a mesma sessão ativa.
          await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',
            [`exam:${e}:${courseId}:${kind}:${section}`]);
          const recent = await client.query(
            `SELECT course_id,kind,section_index,score,passed,created_at,exam_version
             FROM heniza_course_exams WHERE email=$1 ORDER BY created_at DESC, id DESC LIMIT 300`, [e]);
          assertNoCooldown(recent.rows.map(rowToAttempt), courseId, kind, section);
          const active = await client.query(
            `SELECT id,email,workshop_id,course_id,kind,section_index,questions,status,created_at
             FROM heniza_course_exam_sessions
             WHERE email=$1 AND course_id=$2 AND kind=$3 AND section_index=$4 AND status='active'`,
            [e, courseId, kind, section]);
          if (active.rows[0]) {
            const existing = rowToSession(active.rows[0]);
            await client.query('COMMIT');
            return startPayload(existing);
          }
          const session: StoredSession = {
            id: crypto.randomUUID(), email: e, workshopId: wid, courseId, kind,
            sectionIndex: section, questions: pickExamQuestions(courseId, kind, section),
            status: 'active', createdAt: new Date().toISOString(),
          };
          await client.query(
            `INSERT INTO heniza_course_exam_sessions
               (id,email,workshop_id,course_id,kind,section_index,questions,exam_version)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
            [session.id, e, wid, courseId, kind, section,
             JSON.stringify(session.questions), EXAM_VERSION]);
          await client.query('COMMIT');
          return startPayload(session);
        } catch (err) {
          await client.query('ROLLBACK').catch(() => undefined);
          throw err;
        }
      });
      if (!out) throw new ExamError(503, 'Avaliação indisponível agora. Tente de novo em alguns minutos.');
      return out;
    } catch (err) {
      if (err instanceof ExamError) throw err;
      console.error('[exams] start falhou:', (err as Error)?.message);
      throw new ExamError(503, 'Avaliação indisponível agora. Tente de novo em alguns minutos.');
    }
  }
  // Modo memória (sem Postgres): trecho síncrono, sem await entre
  // conferir a sessão ativa e criar — não há corrida dentro do processo.
  assertNoCooldown(mem().filter((a) => a.email === e), courseId, kind, section);
  for (const s of memSessions().values()) {
    if (s.email === e && s.courseId === courseId && s.kind === kind
      && s.sectionIndex === section && s.status === 'active') return startPayload(s);
  }
  const session: StoredSession = {
    id: crypto.randomUUID(), email: e, workshopId: wid, courseId, kind,
    sectionIndex: section, questions: pickExamQuestions(courseId, kind, section),
    status: 'active', createdAt: new Date().toISOString(),
  };
  memSessions().set(session.id, session);
  return startPayload(session);
}

export async function submitExamSession(
  email: string, workshopId: string,
  input: { sessionId: string; courseId: string; kind: ExamKind; sectionIndex: number; answers: unknown }
): Promise<ExamSessionSubmit> {
  const e = normEmail(email);
  const wid = requireWorkshopId(workshopId);
  const section = normSection(input.kind, input.sectionIndex);
  const sessionId = String(input.sessionId || '').trim().slice(0, 80);
  if (!sessionId) {
    throw new ExamError(400, 'Sessão de prova não informada. Comece a avaliação de novo.');
  }
  if (isPostgresEnabled()) {
    if (!(await ensureSchema())) {
      throw new ExamError(503, 'Avaliação indisponível agora. Tente de novo em alguns minutos.');
    }
    try {
      const out = await withClient(async (client) => {
        await client.query('BEGIN');
        try {
          const found = await client.query(
            `SELECT id,email,workshop_id,course_id,kind,section_index,questions,status,created_at
             FROM heniza_course_exam_sessions WHERE id=$1 FOR UPDATE`, [sessionId]);
          const row = found.rows[0];
          if (!row) throw new ExamError(409, 'Sessão de prova não encontrada ou expirada. Comece a avaliação de novo.');
          const session = rowToSession(row);
          if (session.email !== e) {
            throw new ExamError(403, 'Esta sessão de prova não pertence ao seu login.');
          }
          if (session.courseId !== input.courseId || session.kind !== input.kind
            || session.sectionIndex !== section) {
            throw new ExamError(400, 'Sessão de prova não corresponde a esta avaliação.');
          }
          if (session.status !== 'active') {
            throw new ExamError(409, 'Esta prova já foi enviada. Comece uma nova tentativa.');
          }
          const recent = await client.query(
            `SELECT course_id,kind,section_index,score,passed,created_at,exam_version
             FROM heniza_course_exams WHERE email=$1 ORDER BY created_at DESC, id DESC LIMIT 300`, [e]);
          assertNoCooldown(recent.rows.map(rowToAttempt), session.courseId, session.kind, session.sectionIndex);
          if (!validAnswers(session.questions, input.answers)) {
            throw new ExamError(400, 'Respostas inválidas. Responda todas as questões.');
          }
          const grade = gradeSnapshot(session.questions, input.answers);
          const inserted = await client.query(
            `INSERT INTO heniza_course_exams
               (email,workshop_id,course_id,kind,section_index,score,passed,exam_version,session_id)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id,created_at`,
            [e, wid, session.courseId, session.kind, session.sectionIndex,
             grade.score, grade.passed, EXAM_VERSION, session.id]);
          await client.query(
            `UPDATE heniza_course_exam_sessions
             SET status='submitted', submitted_at=NOW(), attempt_id=$2 WHERE id=$1`,
            [session.id, inserted.rows[0].id]);
          await client.query('COMMIT');
          return { ...grade, attempt: {
            courseId: session.courseId, kind: session.kind, sectionIndex: session.sectionIndex,
            score: grade.score, passed: grade.passed, examVersion: EXAM_VERSION,
            createdAt: new Date(inserted.rows[0].created_at).toISOString(),
          } };
        } catch (err) {
          await client.query('ROLLBACK').catch(() => undefined);
          throw err;
        }
      });
      if (!out) throw new ExamError(503, 'Avaliação indisponível agora. Tente de novo em alguns minutos.');
      return out;
    } catch (err) {
      if (err instanceof ExamError) throw err;
      console.error('[exams] submit falhou:', (err as Error)?.message);
      throw new ExamError(503, 'Avaliação indisponível agora. Tente de novo em alguns minutos.');
    }
  }
  // Modo memória: conferir, corrigir e consumir sem nenhum await no
  // meio — replay paralelo no mesmo processo não passa duas vezes.
  const session = memSessions().get(sessionId);
  if (!session) throw new ExamError(409, 'Sessão de prova não encontrada ou expirada. Comece a avaliação de novo.');
  if (session.email !== e) throw new ExamError(403, 'Esta sessão de prova não pertence ao seu login.');
  if (session.courseId !== input.courseId || session.kind !== input.kind
    || session.sectionIndex !== section) {
    throw new ExamError(400, 'Sessão de prova não corresponde a esta avaliação.');
  }
  if (session.status !== 'active') {
    throw new ExamError(409, 'Esta prova já foi enviada. Comece uma nova tentativa.');
  }
  assertNoCooldown(mem().filter((a) => a.email === e), session.courseId, session.kind, session.sectionIndex);
  if (!validAnswers(session.questions, input.answers)) {
    throw new ExamError(400, 'Respostas inválidas. Responda todas as questões.');
  }
  const grade = gradeSnapshot(session.questions, input.answers);
  session.status = 'submitted';
  const attempt: ExamAttempt = {
    courseId: session.courseId, kind: session.kind, sectionIndex: session.sectionIndex,
    score: grade.score, passed: grade.passed, examVersion: EXAM_VERSION,
    createdAt: new Date().toISOString(),
  };
  mem().unshift({ ...attempt, email: e, workshopId: wid });
  return { ...grade, attempt };
}

function rowToAttempt(row: any): ExamAttempt {
  return {
    courseId: row.course_id, kind: row.kind, sectionIndex: row.section_index,
    score: row.score, passed: Boolean(row.passed),
    createdAt: new Date(row.created_at).toISOString(),
    examVersion: row.exam_version ?? null,
  };
}
function rowToSession(row: any): StoredSession {
  return {
    id: row.id, email: row.email, workshopId: row.workshop_id,
    courseId: row.course_id, kind: row.kind, sectionIndex: row.section_index,
    questions: (typeof row.questions === 'string' ? JSON.parse(row.questions) : row.questions) as ExamQuestion[],
    status: row.status, createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function listAttempts(email: string): Promise<ExamAttempt[]> {
  const e = normEmail(email);
  if (await ensureSchema()) {
    const r = await query(
      `SELECT course_id,kind,section_index,score,passed,created_at,exam_version
       FROM heniza_course_exams WHERE email=$1 ORDER BY created_at DESC, id DESC LIMIT 300`, [e]);
    if (r) return r.rows.map(rowToAttempt);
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
