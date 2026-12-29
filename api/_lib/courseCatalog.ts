/**
 * Catálogo de cursos livres da HENIZA EDUCA (AVA).
 * Curso livre: certificado de conclusão das avaliações online,
 * NÃO é diploma técnico e NÃO tem reconhecimento do MEC.
 * Conteúdo-base geral; especificação de modelo se confere no manual.
 */
import crypto from 'crypto';
import { isPostgresEnabled, query } from './pg.js';
import { ensurePlatformSchema } from './platformStore.js';
import type { EscolaProgressItem } from './escolaProgressStore.js';
import { LESSON_DEEP, type LessonDeep } from './courseDeep.js';
import { schematicsForLesson, type CourseSchematic } from './courseSchematics.js';
import { SECTION_INTROS, type SectionIntro } from './courseIntros.js';
import { MUSIC_COURSE, MUSIC_COURSE_ID } from './courseMusicaCult.js';
import { PAINT_COURSE, PAINT_COURSE_ID } from './coursePinturaArt.js';
import { PHOTO_COURSE, PHOTO_COURSE_ID } from './courseFotografiaArt.js';
import { THEORY_COURSE, THEORY_COURSE_ID } from './courseTeoriaCult.js';
import { EMBROIDERY_COURSE, EMBROIDERY_COURSE_ID } from './courseBordadoArt.js';
import { CROCHET_COURSE, CROCHET_COURSE_ID } from './courseCrocheArt.js';
import { IA_BASIC_COURSE, IA_BASIC_COURSE_ID } from './courseIAInicianteTech.js';
import { IA_MID_COURSE, IA_MID_COURSE_ID } from './courseIAIntermediarioTech.js';
import { IA_ADV_COURSE, IA_ADV_COURSE_ID } from './courseIAAvancadoTech.js';
import { ESTETICA_COURSE, ESTETICA_COURSE_ID } from './courseEsteticaSante.js';
import { VIOLAO_COURSE, VIOLAO_COURSE_ID } from './courseViolaoCult.js';
import { CAVAQUINHO_COURSE, CAVAQUINHO_COURSE_ID } from './courseCavaquinhoCult.js';
import { PIANO_COURSE, PIANO_COURSE_ID } from './coursePianoCult.js';
import { VIOLA_COURSE, VIOLA_COURSE_ID } from './courseViolaCult.js';
import { comercialLessons } from './courseComercial.js';
import { modernaLessons } from './courseEletricaModerna.js';
import { sistemasOperacaoLessons } from './courseSistemasOperacao.js';

export { MUSIC_COURSE, MUSIC_COURSE_ID, PAINT_COURSE, PAINT_COURSE_ID, PHOTO_COURSE, PHOTO_COURSE_ID, THEORY_COURSE, THEORY_COURSE_ID, EMBROIDERY_COURSE, EMBROIDERY_COURSE_ID, CROCHET_COURSE, CROCHET_COURSE_ID, IA_BASIC_COURSE, IA_BASIC_COURSE_ID, IA_MID_COURSE, IA_MID_COURSE_ID, IA_ADV_COURSE, IA_ADV_COURSE_ID, ESTETICA_COURSE, ESTETICA_COURSE_ID, VIOLAO_COURSE, VIOLAO_COURSE_ID , CAVAQUINHO_COURSE, CAVAQUINHO_COURSE_ID , PIANO_COURSE, PIANO_COURSE_ID , VIOLA_COURSE, VIOLA_COURSE_ID };

export type { CourseSchematic };

export type { LessonDeep };
export type { SectionIntro };

export type CourseLesson = { id: string; title: string; minutes: number; body: string[]; checklist: string[];
  difficulty?: string; tip?: string; scene?: string; deep?: LessonDeep;
  /** Chave livre do modelo 3D registrado no front (Lesson3D). */
  model3d?: string;
  readingMinutes?: number; practiceMinutes?: number;
  schematics?: CourseSchematic[]; schematicMinutes?: number; sceneMinutes?: number;
  model3dMinutes?: number };
export type CourseModule = { title: string; intro?: SectionIntro; introMinutes?: number; lessons: CourseLesson[] };
export type CoursePracticeArtifact = { id: string; title: string; task: string };
/**
 * Conteúdo atualizável (2026-12-22): cursos recebem atualizações
 * durante os 12 meses de acesso de quem comprou, sem quebrar o
 * acesso (matrícula é por course_id) nem o progresso (lições por
 * id estável). Edição pela administradora via overrides no banco
 * (updateCourse) e novas versões publicadas no código.
 */
export const COURSE_CONTENT_VERSION = '2026-12-23';

export type FreeCourse = {
  id: string; title: string; subtitle?: string; system: string; objective: string; audience: string;
  /** Fontes datadas declaradas e nota honesta de revisão (P0 Santé). */
  sources?: string[]; reviewNote?: string;
  /** Prática mínima conferida que condiciona o certificado novo. */
  practiceArtifacts?: CoursePracticeArtifact[];
  /** Alocação honesta de prova na carga online, quando difere do padrão. */
  examMinutes?: { section: number; final: number };
  hours: number; totalMinutes?: number; onlineMinutes?: number;
  recommendedPracticeMinutes?: number; recommendedPracticeHours?: number;
  category?: string; prerequisite: string; published: boolean; modules: CourseModule[];
};

const L = (id: string, title: string, minutes: number, body: string[], checklist: string[]): CourseLesson =>
  ({ id: `curso:${id}`, title, minutes, body, checklist });

/**
 * Cursos independentes antigos: fora da vitrine desde a reestruturação
 * em curso completo único. As lições são reaproveitadas pelos mesmos
 * IDs (progresso do aluno preservado) e os certificados já emitidos
 * continuam verificáveis. Nada é apagado.
 */
export const LEGACY_COURSES: FreeCourse[] = [
  {
    id: 'eletrica-injecao-scanner', title: 'Diagnóstico Automotivo Essencial',
    system: 'Elétrica e injeção', hours: 12, published: true,
    objective: 'Ler código de falha sem trocar peça no palpite: medir alimentação, massa e sinal antes de condenar componente.',
    audience: 'Mecânico e eletricista de oficina, ajudante em evolução',
    prerequisite: 'Noção de multímetro e segurança com bateria',
    modules: [
      { title: 'Base elétrica que decide diagnóstico', lessons: [
        L('eletrica-1', 'Tensão, massa e queda de tensão', 90,
          ['A maioria dos defeitos elétricos mora em alimentação e massa, não no componente acusado pelo scanner. Meça tensão na bateria em repouso e com motor ligado e compare com o manual do modelo.',
           'Queda de tensão se mede com o circuito trabalhando: ponta no positivo da bateria e ponta na alimentação do componente; diferença grande indica cabo, fusível, relé ou conector com resistência. Repita no lado da massa.'],
          ['Medir bateria em repouso e carregando', 'Medir queda de tensão no positivo e na massa', 'Anotar valores medidos × esperado do manual']),
        L('eletrica-2', 'Conector, chicote e prova antes da peça', 90,
          ['Conector oxidado, pino recuado e chicote roçando imitam sensor morto. Inspecione, movimente o chicote com o motor funcionando e observe se o defeito muda.',
           'Só condene componente com medição fora do esperado, foto do dano ou teste descrito com resultado — a prova da peça do OficIA.'],
          ['Inspecionar conectores do circuito', 'Teste de movimentação do chicote', 'Registrar a prova antes de orçar']),
      ]},
      { title: 'Scanner com método', lessons: [
        L('eletrica-3', 'Código de falha não é sentença', 90,
          ['DTC aponta o circuito ou a condição, não a peça culpada. Leia código, dados congelados (freeze frame) e parâmetros ao vivo antes de apagar qualquer coisa.',
           'Anote em que condição o defeito aparece: frio, quente, carga, rotação. Sem reproduzir a condição, o teste não prova nada.'],
          ['Salvar código e freeze frame', 'Reproduzir a condição do defeito', 'Comparar parâmetro ao vivo com o manual']),
        L('eletrica-4', 'Sensores e atuadores: medir o sinal', 120,
          ['Sensor se testa pelo sinal que entrega: alimentação, massa e variação coerente com a grandeza medida. Atuador se testa pelo comando e pela resposta.',
           'Valores de referência variam por modelo e sistema — confira sempre o manual ou a base técnica antes de condenar.'],
          ['Conferir alimentação e massa do sensor', 'Observar variação do sinal', 'Testar atuador por comando quando houver']),
      ]},
      { title: 'Fechar o caso e aprender', lessons: [
        L('eletrica-5', 'Causas baratas primeiro', 60,
          ['Antes da peça cara: fusível, relé, conector, massa, chicote e alimentação. Essa ordem resolve boa parte dos casos e protege o cliente de troca sem necessidade.',
           'Se a causa barata não resolveu, o registro do que foi descartado vira argumento honesto no orçamento.'],
          ['Checklist de causas baratas completo', 'Registrar o que foi descartado']),
        L('eletrica-6', 'Fechar caso: o que era de verdade', 60,
          ['Ao terminar, registre a causa confirmada, o que resolveu, custo e tempo reais. É esse fechamento que alimenta a memória da oficina e as lições da HENIZA EDUCA.',
           'Se o carro voltar, marque o retorno: retorno registrado pesa no próximo diagnóstico e mostra onde o método falhou.'],
          ['Registrar causa real e solução', 'Marcar retorno se houver']),
      ]},
    ],
  },
  {
    id: 'freios', title: 'Freios: diagnóstico, troca e prova',
    system: 'Freios', hours: 8, published: true,
    objective: 'Diagnosticar ruído, vibração e pedal baixo, trocar componentes com segurança e provar o serviço ao cliente.',
    audience: 'Mecânico de oficina e ajudante',
    prerequisite: 'Segurança em elevação e rodas',
    modules: [
      { title: 'Diagnóstico do sistema', lessons: [
        L('freios-1', 'Sintoma por sintoma', 90,
          ['Ruído ao frear, vibração no pedal/volante, carro puxando e pedal baixo apontam caminhos diferentes. Teste de rua seguro e inspeção visual vêm antes da desmontagem.',
           'Meça espessura de pastilha e disco e compare com o mínimo do manual; foto da medição é a prova para o cliente.'],
          ['Teste de rua e sintoma registrado', 'Medir pastilha e disco', 'Foto da medição']),
        L('freios-2', 'Fluido, mangueiras e vazamento', 60,
          ['Fluido velho absorve umidade e baixa o ponto de ebulição; nível baixo pode ser desgaste de pastilha ou vazamento — descubra qual antes de completar.',
           'Inspecione mangueiras, tubos, cilindros e pinças. Vazamento em freio não espera: carro não sai sem resolver ou sem registro formal de recusa.'],
          ['Testar/registrar estado do fluido', 'Inspecionar vazamentos']),
      ]},
      { title: 'Serviço bem feito', lessons: [
        L('freios-3', 'Troca de pastilha e disco', 120,
          ['Limpeza do cubo, lubrificação correta dos pinos deslizantes, torque de roda e assentamento inicial decidem se o freio volta silencioso.',
           'Confira o procedimento do modelo: alguns sistemas com freio de estacionamento eletrônico exigem modo de serviço pelo scanner.'],
          ['Limpar cubo e pinos', 'Torque conferido', 'Assentamento orientado ao cliente']),
        L('freios-4', 'Sangria e pedal firme', 90,
          ['Ar no sistema deixa pedal esponjoso. Sangria segue a ordem e o método do manual; em sistemas ABS, alguns procedimentos pedem atuação pelo scanner.',
           'Termine com teste de pedal e de rua em local seguro, registrando o resultado.'],
          ['Sangria conforme manual', 'Teste de pedal e rua registrado']),
        L('freios-5', 'Prova do freio: medição antiga × nova', 60,
          ['Pastilha e disco velhos etiquetados, foto e destino registrado: devolvidos ao cliente ou descarte correto pela logística reversa.',
           'Mostre a medição antiga × nova no link do cliente — é isso que transforma troca em confiança.'],
          ['Peça velha etiquetada e fotografada', 'Destino registrado']),
      ]},
    ],
  },
  {
    id: 'suspensao-direcao', title: 'Suspensão e direção: ruído, folga e alinhamento',
    system: 'Suspensão e direção', hours: 8, published: true,
    objective: 'Encontrar a origem de ruído e folga sem trocar o conjunto inteiro, e entregar o carro alinhado e provado.',
    audience: 'Mecânico de oficina e alinhador',
    prerequisite: 'Segurança em elevação',
    modules: [
      { title: 'Encontrar o defeito', lessons: [
        L('susp-1', 'Ruído: reproduzir antes de levantar', 90,
          ['Ruído em lombada, em curva ou ao esterçar contam histórias diferentes. Reproduza com o cliente ou em teste de rua e anote a condição exata.',
           'Com o carro no elevador, alavanca e inspeção visual por componente: buchas, pivôs, terminais, bieletas, coxins e amortecedores.'],
          ['Condição do ruído registrada', 'Inspeção componente a componente']),
        L('susp-2', 'Folga com medição, não com chute', 90,
          ['Folga se demonstra: movimento visível, vídeo curto ou medição. Componente condenado sem demonstração é troca sem necessidade.',
           'Compare lados e confira o limite do manual quando existir.'],
          ['Demonstrar a folga em foto/vídeo', 'Comparar com o outro lado']),
      ]},
      { title: 'Troca e entrega', lessons: [
        L('susp-3', 'Amortecedor, mola e coxim', 120,
          ['Amortecedor se avalia por vazamento, comportamento no teste de rua e estado dos coxins/batentes — não só pelo teste de balanço.',
           'Troca em pares e conferência dos componentes associados evitam retorno; siga torque e procedimento do manual.'],
          ['Avaliar conjunto completo', 'Torque conforme manual']),
        L('susp-4', 'Direção: caixa, terminal e bomba/assistência', 90,
          ['Folga no volante, ruído ao esterçar e assistência pesada pedem separar parte mecânica de assistência hidráulica/elétrica.',
           'Em direção elétrica, código de falha e alimentação/massa entram no diagnóstico antes de condenar a caixa.'],
          ['Separar mecânica de assistência', 'Ler códigos se houver']),
        L('susp-5', 'Alinhamento e prova de entrega', 90,
          ['Depois de mexer em suspensão/direção, geometria conferida e volante centrado fazem parte do serviço, não são favor.',
           'Entregue com antes/depois do alinhamento e teste de rua registrado.'],
          ['Geometria conferida', 'Antes/depois registrado']),
      ]},
    ],
  },
  {
    id: 'prova-peca-confianca', title: 'Prova da peça e confiança do cliente',
    system: 'Confiança e processo', hours: 6, published: true,
    objective: 'Condenar peça só com medição, foto ou teste — e mostrar isso ao cliente para aprovar sem desconfiança.',
    audience: 'Mecânico, balcão e gestor de oficina',
    prerequisite: 'Nenhum',
    modules: [
      { title: 'O método', lessons: [
        L('prova-1', 'Suspeita não é condenada', 60,
          ['Toda peça do orçamento nasce suspeita. Vira condenada com prova quando há medição fora do esperado, foto do dano ou teste descrito com resultado.',
           'Sem prova, o orçamento honesto diz: se não confirmar, não troca.'],
          ['Classificar cada peça: suspeita ou condenada', 'Anexar a prova']),
        L('prova-2', 'Causas baratas primeiro', 60,
          ['Conector, massa, fusível, relé, chicote e alimentação antes da peça cara. Descartar o barato com registro protege cliente e oficina.',
           'O checklist descartado aparece para o cliente: é a prova de que ninguém pulou etapa.'],
          ['Checklist de causas baratas', 'Registrar descartes']),
        L('prova-3', 'Peça velha etiquetada e destino', 60,
          ['Peça trocada ganha etiqueta, foto e destino: devolvida, casco para fornecedor com crédito, coletor/reciclador ou descarte com aceite.',
           'Crédito de casco confirmado abate do cliente com transparência; estimado não se promete.'],
          ['Etiqueta e foto da peça velha', 'Destino e crédito registrados']),
      ]},
      { title: 'Cliente aprovando sem ligar', lessons: [
        L('prova-4', 'Link do cliente: aprovar com prova', 90,
          ['O cliente vê achados, prova, peças e mão de obra separados, total e prazo — e aprova no celular, com Pix e comprovante no mesmo fluxo.',
           'Texto simples, sem jargão: o que o carro tem, o que foi medido, o que acontece se não fizer.'],
          ['Link gerado com prova anexada', 'Aprovação registrada']),
        L('prova-5', 'Placar de acerto da oficina', 60,
          ['Peças condenadas com prova e prova que resolveu viram placar. Placar bom é argumento de venda; placar ruim é mapa de onde treinar.',
           'Retorno de garantia registrado pesa no placar e no próximo diagnóstico.'],
          ['Fechar caso com resultado', 'Revisar placar com a equipe']),
      ]},
    ],
  },
  {
    id: 'recepcao-atendimento-video', title: 'Recepção, atendimento e vídeo que vende',
    system: 'Atendimento e redes', hours: 6, published: true,
    objective: 'Receber o carro em minutos com checklist e fotos, e transformar serviço provado em vídeo para as redes.',
    audience: 'Recepção, balcão e mecânico que grava conteúdo',
    prerequisite: 'Nenhum',
    modules: [
      { title: 'Recepção rápida', lessons: [
        L('recep-1', 'Entrada em 1 minuto: placa, KM e fotos', 60,
          ['Placa digitada ou fotografada busca os dados do carro; KM, combustível, estado geral e avarias anteriores entram no checklist com fotos guiadas.',
           'Foto de entrada protege oficina e cliente: o que já estava lá fica registrado com data.'],
          ['Placa e dados conferidos', 'Fotos guiadas completas']),
        L('recep-2', 'Relato do cliente sem perder detalhe', 60,
          ['Relato ditado ou escrito com a condição do defeito: quando acontece, desde quando, o que já foi trocado. Triagem boa começa na recepção.',
           'Cliente confirma o resumo pelo WhatsApp: aceite registrado evita discussão na entrega.'],
          ['Relato com condição do defeito', 'Resumo confirmado pelo cliente']),
      ]},
      { title: 'Vídeo do serviço', lessons: [
        L('recep-3', 'Consentimento e privacidade', 45,
          ['Antes de gravar: cliente autorizou mostrar o carro? Sem autorização, nada de placa, nome ou rosto — roteiro e legenda escondem.',
           'Com autorização, placa continua escondida por padrão. Privacidade é parte da confiança.'],
          ['Consentimento registrado', 'Placa fora do vídeo']),
        L('recep-4', 'Roteiro de 30–60 segundos', 90,
          ['Gancho, sintoma, medição/prova, peça condenada, peça velha e chamada da oficina. Frases curtas de bancada, teleprompter no celular.',
           'Vídeo bom mostra a prova: o multímetro, a folga, a pastilha no fim. É marketing que nasce do serviço.'],
          ['Roteiro gerado do caso', 'Gravação com a prova na tela']),
        L('recep-5', 'Legenda, hashtags e publicar', 60,
          ['Legenda pronta com modelo, defeito e cidade; botões para TikTok, Instagram e demais redes — subir o arquivo no app, sem promessa de postar sozinho.',
           'Responda comentários com o mesmo método: prove antes de trocar.'],
          ['Legenda copiada', 'Publicado nas redes escolhidas']),
      ]},
    ],
  },
];

export const FREE_COURSES: FreeCourse[] = LEGACY_COURSES;

const legacyLesson = (id: string): CourseLesson => {
  for (const c of LEGACY_COURSES) for (const m of c.modules)
    for (const l of m.lessons) if (l.id === `curso:${id}`) return l;
  throw new Error(`Lição antiga não encontrada: ${id}`);
};
const legacyModule = (courseId: string, index: number, title?: string): CourseModule => {
  const mod = LEGACY_COURSES.find((c) => c.id === courseId)?.modules[index];
  if (!mod) throw new Error(`Módulo antigo não encontrado: ${courseId}:${index}`);
  return { title: title || mod.title, lessons: mod.lessons };
};

/**
 * UM curso completo só, da recepção à entrega, com administração,
 * finanças e gestão — decisão do Natanael (2026-12-13). Módulos na
 * ordem da operação da oficina. Lições antigas entram pelos mesmos
 * IDs; notas de seção antigas são mapeadas em courseExams.ts.
 */
export const COMPLETE_COURSE_ID = 'diagnostico-automotivo-essencial';
export const COMPLETE_COURSE: FreeCourse = {
  id: COMPLETE_COURSE_ID, title: 'OficIA | Gestão & Operação',
  subtitle: 'Curso livre complementar para sua empresa mecânica',
  system: 'Método e processo de oficina', hours: 0, published: true,
  category: 'Curso livre complementar de aperfeiçoamento profissional em método e processo de oficina',
  objective: 'Aperfeiçoar quem já trabalha ou está entrando na oficina no método HENIZA: receber, diagnosticar com prova, executar, entregar e entender o dinheiro da oficina, na ordem real do serviço e sem trocar peça no palpite. Não é formação completa de mecânico: elétrica moderna, injeção e motor/câmbio entram como noções e método, não como domínio de todos os sistemas.',
  audience: 'Mecânico, eletricista, recepção, balcão e gestor de oficina',
  prerequisite: 'Nenhum para começar; noção de multímetro ajuda nos módulos de elétrica',
  modules: [
    legacyModule('recepcao-atendimento-video', 0, 'Recepção e atendimento: entrada que protege'),
    { title: 'Triagem e diagnóstico: do relato ao plano de teste', lessons: [
      L('triagem-1', 'Triagem: do relato ao plano de teste', 60,
        ['Triagem é transformar o relato do cliente em plano de teste: sintoma, condição em que aparece, o que já foi trocado e qual teste prova a causa sem desmontar o carro inteiro.',
         'Quem tria bem economiza bancada: separa o que é segurança (freio, direção), o que imobiliza o carro e o que pode agendar.'],
        ['Relato com condição do defeito', 'Plano de teste escrito antes de desmontar', 'Prioridade definida: segurança, imobilizado ou agendável']),
      L('triagem-2', 'Prioridade, prazo e orçamento de diagnóstico', 60,
        ['Diagnóstico também é serviço: tempo de teste se orça, se aprova e se registra. Prometer prazo sem triagem é o caminho do atraso e da discussão.',
         'Orçamento de diagnóstico claro diz o que será testado, quanto custa o teste e o que acontece com esse valor se o serviço for aprovado.'],
        ['Prazo prometido só depois da triagem', 'Valor do diagnóstico combinado antes', 'Cliente sabe o próximo passo e quando recebe resposta']),
    ]},
    legacyModule('eletrica-injecao-scanner', 0, 'Elétrica: base que decide diagnóstico'),
    legacyModule('eletrica-injecao-scanner', 1, 'Scanner e injeção com método'),
    legacyModule('freios', 0, 'Freios: diagnóstico do sistema'),
    legacyModule('freios', 1, 'Freios: serviço bem feito e prova'),
    legacyModule('suspensao-direcao', 0, 'Suspensão e direção: encontrar o defeito'),
    legacyModule('suspensao-direcao', 1, 'Suspensão e direção: troca e entrega'),
    { title: 'Motor e câmbio: noções essenciais sem condenar no palpite', lessons: [
      L('motor-1', 'Motor: compressão, vazamento, ruído e fumaça', 90,
        ['Motor se diagnostica antes de abrir: compressão e vazamento de cilindro, cor da fumaça, ruído localizado e histórico de óleo e temperatura contam onde está o problema.',
         'Retífica sem teste é a troca sem necessidade mais cara da oficina. Meça, compare cilindros e registre antes de orçar abertura.'],
        ['Compressão medida e comparada entre cilindros', 'Fumaça e ruído descritos com condição', 'Decisão de abrir só com prova registrada']),
      L('motor-2', 'Motor: lubrificação, arrefecimento e sincronismo', 90,
        ['Pressão de óleo, temperatura e ponto de sincronismo decidem a vida do motor. Luz de óleo e fervura não são detalhe: são parada obrigatória de diagnóstico.',
         'Correia e sincronismo seguem o procedimento e o prazo do manual do modelo; dente fora do ponto imita defeito de injeção.'],
        ['Pressão de óleo medida, não só a luz', 'Sistema de arrefecimento testado sob pressão', 'Sincronismo conferido pelo procedimento do manual']),
      L('cambio-1', 'Câmbio manual e embreagem', 60,
        ['Embreagem patinando, pedal duro, marcha arranhando e ruído em neutro apontam caminhos diferentes: disco, platô, atuador, sincronizado ou rolamento.',
         'Teste simples separa embreagem de câmbio antes de baixar a caixa: comportamento em marcha alta sob carga e ruído com pedal apertado ou solto.'],
        ['Sintoma separado: embreagem ou caixa', 'Teste registrado antes de baixar o câmbio']),
      L('cambio-2', 'Câmbio automático e CVT: fluido, pressão e solenoides', 90,
        ['Automático se diagnostica por fluido, código de falha, pressão e adaptação antes de condenar a caixa. Fluido errado ou vencido imita defeito interno.',
         'Troca de fluido segue especificação e procedimento do manual; solenoide e chicote se testam antes de abrir o câmbio.'],
        ['Fluido conferido: tipo, nível e estado', 'Códigos e adaptações lidos no scanner', 'Caixa só condenada com teste registrado']),
    ]},
    legacyModule('prova-peca-confianca', 0, 'Prova da peça: condenar só com prova'),
    legacyModule('prova-peca-confianca', 1, 'Aprovação do cliente sem desconfiança'),
    { title: 'Execução e logística reversa: serviço e destino da peça velha', lessons: [
      L('exec-1', 'Execução por setores e controle de qualidade', 60,
        ['Serviço aprovado anda por setores: cada etapa acionada pela anterior, com responsável, prazo e conferência. Carro parado sem dono é atraso anunciado.',
         'Qualidade se confere antes da entrega: torque, nível, teste de rua, luzes do painel e o que foi prometido no orçamento.'],
        ['Cada carro com setor e responsável visíveis', 'Conferência final registrada antes da entrega']),
      L('exec-2', 'Logística reversa: destino e crédito da peça velha', 60,
        ['Peça velha tem destino certo por tipo: bateria, pneu, óleo, casco remanufaturável, catalisador, eletrônico e sucata não vão para o lixo comum.',
         'Casco com crédito confirmado abate do cliente com transparência; coleta registrada com comprovante fecha o ciclo da prova da peça.'],
        ['Peça velha classificada e na fila de coleta', 'Fornecedor/coletor escolhido pelo tipo', 'Baixa com comprovante e crédito confirmado']),
    ]},
    { title: 'Entrega, pós-venda e fechar o caso', lessons: [
      // eletrica-5 ('Causas baratas primeiro') saiu daqui: duplicava
      // prova-2, na seção Prova da peça. Progresso antigo é mapeado
      // para prova-2 em escolaProgressStore.
      legacyLesson('eletrica-6'),
      L('entrega-1', 'Entrega, garantia e pós-venda', 60,
        ['Entrega é conferência com o cliente: o que foi feito, peça velha ou destino dela, garantia combinada e o que observar nos primeiros dias.',
         'Pós-venda simples traz o cliente de volta: mensagem de conferência, retorno registrado e revisão lembrada na hora certa.'],
        ['Entrega conferida item a item', 'Garantia explicada e registrada', 'Pós-venda agendado']),
    ]},
    legacyModule('recepcao-atendimento-video', 1, 'Vídeo e marketing: prova que vende'),
    { title: 'Administração, finanças e gestão da oficina', lessons: [
      L('gestao-1', 'Precificação: mão de obra, peça e margem', 90,
        ['Preço de serviço nasce de custo: hora da oficina, tempo do serviço, peça, imposto e margem. Preço copiado do vizinho pode vender prejuízo com agenda cheia.',
         'Margem se calcula sobre o preço de venda, não sobre o custo — confundir os dois é o erro que quebra oficina movimentada.'],
        ['Hora da oficina calculada', 'Margem aplicada sobre o preço', 'Orçamento separa peça e mão de obra']),
      L('gestao-2', 'Fluxo de caixa, custo fixo e ponto de equilíbrio', 90,
        ['Oficina quebra por caixa, não por falta de serviço: peça comprada à vista e cliente pagando depois apertam o mês mesmo com pátio cheio.',
         'Ponto de equilíbrio é quanto a oficina precisa faturar para pagar custo fixo e variável; abaixo dele, cada dia aberto perde dinheiro.'],
        ['Custo fixo mensal somado', 'Ponto de equilíbrio calculado', 'Entradas e saídas previstas por semana']),
      L('gestao-3', 'Estoque, indicadores, equipe e marketing', 90,
        ['Estoque parado é dinheiro dormindo: peça de giro alto fica, peça rara se pede com prazo combinado. Garantia e retorno medidos mostram onde o processo falha.',
         'Equipe se forma com método e placar: prova da peça, retorno, prazo cumprido e vídeo do serviço provado trazendo cliente que já confia.'],
        ['Estoque mínimo das peças de giro definido', 'Indicadores revisados com a equipe', 'Retorno de garantia registrado e tratado']),
    ]},
    // Seções novas da auditoria dos doutores (17/12/2026), ao final para
    // preservar índices, progresso e provas das seções existentes.
    { title: 'Comercial e jurídico: garantia, agenda e negociação', lessons: comercialLessons.map((l) => L(l.id, l.title, l.minutes, l.body, l.checklist)) },
    { title: 'Elétrica moderna e injeção flex: a frota de hoje', lessons: modernaLessons.map((l) => L(l.id, l.title, l.minutes, l.body, l.checklist)) },
    { title: 'Sistemas e operação: freio completo, motor, câmbio e equipe', lessons: sistemasOperacaoLessons.map((l) => L(l.id, l.title, l.minutes, l.body, l.checklist)) },
  ],
};

// Perspectiva de aprendizado na abertura de cada seção (AVA + apostila).
COMPLETE_COURSE.modules = COMPLETE_COURSE.modules.map((m, i) => ({ ...m, intro: SECTION_INTROS[i] }));

/**
 * Trilha só Mecânica e Elétrica (pedido do Tael, 2026-12-28): as seções
 * técnicas do curso completo, sem recepção, finanças e gestão. Mesmas
 * lições (mesmos IDs, progresso aproveitado), certificado próprio com
 * título e carga só do que foi cursado. Quem já está na trilha completa
 * não perde nada: o acesso dela inclui esta.
 */
export const MECHANIC_COURSE_ID = 'mecanica-eletrica-oficia';
export const MECHANIC_SECTION_INDEXES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 16, 17];
export const MECHANIC_COURSE: FreeCourse = {
  id: MECHANIC_COURSE_ID, title: 'OficIA | Mecânica - Elétrica & Tecnologias aplicadas',
  subtitle: 'Só a parte técnica: diagnóstico, elétrica, freios, suspensão, motor e câmbio',
  system: 'Mecânica e elétrica automotiva', hours: 0, published: true,
  category: 'Curso livre complementar de aperfeiçoamento profissional em mecânica e elétrica automotiva',
  objective: 'Aperfeiçoar o mecânico e o eletricista na parte técnica da oficina: triagem e diagnóstico com prova, elétrica e scanner, freios, suspensão e direção, motor e câmbio, prova da peça, elétrica moderna e sistemas completos. Sem recepção, finanças e gestão — quem quiser o método inteiro faz o OficIA | Gestão & Operação, da recepção à entrega. Não é formação completa de mecânico nem diploma técnico.',
  audience: 'Mecânico e eletricista de oficina',
  prerequisite: 'Nenhum para começar; noção de multímetro ajuda nos módulos de elétrica',
  modules: MECHANIC_SECTION_INDEXES.map((i) => COMPLETE_COURSE.modules[i]),
};

/**
 * Trilha Gestão sem a parte técnica (pedido do Tael, 2026-12-28):
 * as outras trilhas do completo sem mecânica e elétrica — recepção,
 * aprovação, execução, entrega, vídeo, finanças, gestão e comercial.
 * É o complemento exato da trilha técnica: juntas, as duas somam o
 * curso completo, sem seção repetida. Mesmas lições e IDs, certificado
 * próprio com título e carga só do que foi cursado.
 */
export const GESTAO_COURSE_ID = 'gestao-operacao-oficia';
export const GESTAO_SECTION_INDEXES = [0, 10, 11, 12, 13, 14, 15];
export const GESTAO_COURSE: FreeCourse = {
  id: GESTAO_COURSE_ID, title: 'OficIA | Gestão & Operação — sem a parte técnica',
  subtitle: 'Recepção, finanças e gestão da oficina, sem mecânica e elétrica',
  system: 'Gestão e operação de oficina', hours: 0, published: true,
  category: 'Curso livre complementar de aperfeiçoamento profissional em gestão e operação de oficina',
  objective: 'Aperfeiçoar recepção, balcão e gestão da oficina: entrada que protege, aprovação do cliente com prova, execução por setores, entrega e pós-venda, vídeo que vende, precificação, caixa, estoque, equipe e comercial/jurídico. Sem a parte técnica de mecânica e elétrica — quem quiser o método inteiro faz o OficIA | Gestão & Operação completo. Não é diploma técnico.',
  audience: 'Recepção, consultor, balcão, dono e gestor de oficina',
  prerequisite: 'Nenhum para começar',
  modules: GESTAO_SECTION_INDEXES.map((i) => COMPLETE_COURSE.modules[i]),
};

export const courseLessonIds = (c: FreeCourse) => c.modules.flatMap((m) => m.lessons.map((l) => l.id));
export const allCourseLessonIds = () => new Set([
  ...courseLessonIds(COMPLETE_COURSE),
  ...courseLessonIds(MUSIC_COURSE),
  ...courseLessonIds(PAINT_COURSE),
  ...courseLessonIds(PHOTO_COURSE),
  ...courseLessonIds(THEORY_COURSE),
  ...courseLessonIds(EMBROIDERY_COURSE),
  ...courseLessonIds(CROCHET_COURSE),
  ...courseLessonIds(IA_BASIC_COURSE),
  ...courseLessonIds(IA_MID_COURSE),
  ...courseLessonIds(IA_ADV_COURSE),
  ...courseLessonIds(ESTETICA_COURSE),
  ...courseLessonIds(VIOLAO_COURSE),
  ...courseLessonIds(CAVAQUINHO_COURSE),
  ...courseLessonIds(PIANO_COURSE),
  ...courseLessonIds(VIOLA_COURSE),
]);

/** Dificuldade comum + dica de bancada + cena do diagrama interativo, por lição. */
/**
 * Extras por lição: dificuldade/dica, cena fotográfica e/ou modelo 3D.
 * `model3d` é chave livre do registro do motor 3D (src/components/Lesson3D.tsx):
 * registrar o modelo lá e apontar a chave aqui basta para a seção ganhar
 * 3D animado no AVA — sem código de tela novo. Modelo não registrado não
 * aparece (regra: não mostrar função que não funciona).
 */
export type LessonExtra = { difficulty?: string; tip?: string; scene?: string; model3d?: string };
export const LESSON_EXTRA: Record<string, LessonExtra> = {
  'curso:eletrica-1': { scene: 'motor', difficulty: 'Medir só na bateria e achar que está tudo bem; a queda mora no caminho.', tip: 'Ponta no borne, não no terminal solto: borne sujo também é resistência.' },
  'curso:eletrica-2': { scene: 'motor', difficulty: 'Conector que parece encaixado mas está com pino recuado.', tip: 'Puxe fio a fio com leveza: fio que sai denuncia o pino.' },
  'curso:eletrica-3': { scene: 'scanner', difficulty: 'Apagar o código antes de salvar freeze frame e condição.', tip: 'Foto da tela do scanner antes de qualquer apagamento.' },
  'curso:eletrica-4': { scene: 'scanner', difficulty: 'Condenar sensor sem conferir alimentação e massa dele.', tip: 'Sem 5V/12V e massa bons, nenhum sensor trabalha direito.' },
  'curso:eletrica-5': { scene: 'motor', difficulty: 'Pular o barato por pressa e orçar a peça cara.', tip: 'Checklist de causas baratas leva minutos e salva o orçamento.' },
  'curso:eletrica-6': { scene: 'motor', difficulty: 'Fechar caso sem registrar a causa real.', tip: 'Trinta segundos de registro viram lição para a rede inteira.' },
  'curso:freios-1': { scene: 'freio', model3d: 'freio', difficulty: 'Trocar pastilha sem medir disco e sem foto.', tip: 'Paquímetro na foto, ao lado da pastilha: prova visual imediata.' },
  'curso:freios-2': { scene: 'freio', difficulty: 'Completar fluido sem descobrir por que baixou.', tip: 'Nível baixo é sintoma, não diagnóstico.' },
  'curso:freios-3': { scene: 'freio', difficulty: 'Cubo sujo e pino seco: freio volta fazendo ruído.', tip: 'Limpeza e lubrificação certa valem tanto quanto a peça nova.' },
  'curso:freios-4': { scene: 'freio', difficulty: 'Sangria fora da ordem do manual deixa ar escondido.', tip: 'Pedal firme se prova no teste, não na esperança.' },
  'curso:freios-5': { scene: 'freio', difficulty: 'Jogar a peça velha fora sem etiqueta nem destino.', tip: 'Etiqueta na hora da retirada, não no fim do dia.' },
  'curso:susp-1': { scene: 'suspensao', model3d: 'suspensao', difficulty: 'Procurar ruído sem reproduzir a condição dele.', tip: 'Cliente no banco do passageiro ajuda a confirmar o barulho.' },
  'curso:susp-2': { scene: 'suspensao', difficulty: 'Condenar por folga que ninguém demonstrou.', tip: 'Vídeo curto da folga vale mais que dez minutos de explicação.' },
  'curso:susp-3': { scene: 'suspensao', difficulty: 'Trocar amortecedor e manter coxim/batente mortos.', tip: 'Conjunto se avalia inteiro, não peça isolada.' },
  'curso:susp-4': { scene: 'suspensao', difficulty: 'Condenar caixa de direção elétrica sem olhar alimentação.', tip: 'Código + alimentação + massa antes da caixa.' },
  'curso:susp-5': { scene: 'suspensao', difficulty: 'Entregar sem geometria e volante torto.', tip: 'Antes/depois impresso ou fotografado fecha a entrega.' },
  'curso:prova-1': { scene: 'bancada', difficulty: 'Orçar peça suspeita como se fosse condenada.', tip: 'Suspeita se escreve suspeita: honestidade aprova.' },
  'curso:prova-2': { scene: 'bancada', difficulty: 'Pular causa barata e perder a confiança no retorno.', tip: 'Descarte registrado aparece para o cliente.' },
  'curso:prova-3': { scene: 'bancada', difficulty: 'Peça velha sem destino vira discussão na entrega.', tip: 'Destino e crédito registrados na retirada.' },
  'curso:prova-4': { scene: 'bancada', difficulty: 'Link sem prova faz o cliente ligar desconfiado.', tip: 'Prova anexada aprova sem telefonema.' },
  'curso:prova-5': { scene: 'bancada', difficulty: 'Esconder retorno e perder o aprendizado.', tip: 'Placar honesto é argumento de venda.' },
  'curso:recep-1': { scene: 'recepcao', difficulty: 'Entrada sem foto vira discussão de avaria.', tip: 'Fotos guiadas sempre na mesma ordem: frente, trás, lados, painel.' },
  'curso:recep-2': { scene: 'recepcao', difficulty: 'Relato vago que a triagem não consegue usar.', tip: 'Pergunte: quando acontece, desde quando, o que já trocou?' },
  'curso:recep-3': { scene: 'video', difficulty: 'Gravar placa/rosto sem consentimento.', tip: 'Consentimento registrado antes da câmera.' },
  'curso:recep-4': { scene: 'video', difficulty: 'Vídeo longo sem mostrar a prova.', tip: 'Multímetro, folga ou pastilha no fim: prova na tela.' },
  'curso:recep-5': { scene: 'video', difficulty: 'Legenda com placa ou dado do cliente.', tip: 'Modelo, defeito e cidade vendem sem expor ninguém.' },
  'curso:triagem-1': { scene: 'triagem', difficulty: 'Desmontar antes de ter plano de teste.', tip: 'Sintoma, condição e teste que prova: escreva os três antes da chave.' },
  'curso:triagem-2': { scene: 'triagem', difficulty: 'Prometer prazo e preço sem triagem.', tip: 'Diagnóstico orçado e aprovado evita discussão depois.' },
  'curso:motor-1': { scene: 'motor-interno', model3d: 'motor', difficulty: 'Orçar retífica sem medir compressão.', tip: 'Compare cilindros entre si antes de abrir o motor.' },
  'curso:motor-2': { scene: 'motor-interno', difficulty: 'Rodar com luz de óleo ou fervendo.', tip: 'Pressão de óleo se mede com manômetro, não pela luz.' },
  'curso:cambio-1': { scene: 'cambio', difficulty: 'Baixar a caixa sem separar embreagem de câmbio.', tip: 'Teste sob carga em marcha alta denuncia embreagem patinando.' },
  'curso:cambio-2': { scene: 'cambio', difficulty: 'Condenar automático sem olhar fluido e códigos.', tip: 'Fluido errado imita defeito interno: confira especificação no manual.' },
  'curso:exec-1': { scene: 'execucao', difficulty: 'Carro parado sem setor nem responsável.', tip: 'Pátio visível por setor: quem está com o carro, desde quando.' },
  'curso:exec-2': { scene: 'execucao', difficulty: 'Peça velha no lixo comum ou sem baixa.', tip: 'Classifique na retirada e dê baixa com comprovante da coleta.' },
  'curso:entrega-1': { scene: 'entrega', difficulty: 'Entregar sem conferir nem explicar garantia.', tip: 'Entrega item a item com a peça velha ou o destino dela.' },
  'curso:gestao-1': { scene: 'gestao', difficulty: 'Copiar preço do vizinho sem conhecer o custo.', tip: 'Margem é sobre o preço de venda, não sobre o custo.' },
  'curso:gestao-2': { scene: 'gestao', difficulty: 'Pátio cheio e caixa vazio no fim do mês.', tip: 'Some o custo fixo e calcule o ponto de equilíbrio.' },
  'curso:gestao-3': { scene: 'gestao', difficulty: 'Estoque parado e retorno escondido.', tip: 'Indicador revisado com a equipe vira treinamento, não bronca.' },  // Onda 2 Art: dificuldade/dica por lição + modelos 3D cavalete/câmera.
  'curso:pintura-1': { difficulty: 'Desenhar o símbolo decorado em vez da forma presente.', tip: 'Gesto de 60 segundos sem apagar, depois contorno lento olhando o modelo.' },
  'curso:pintura-2': { difficulty: 'Proporção chutada e cena flutuando no papel.', tip: 'Meça em unidades do objeto e desenhe o vazio antes dos objetos.' },
  'curso:pintura-3': { difficulty: 'Esperar o kit caro para começar a pintar.', tip: 'Cinco cores e suporte barato preparado rendem meses de estudo.' },
  'curso:pintura-4': { difficulty: 'Solvente em quarto fechado e pano com óleo na lixeira.', tip: 'Ventilação, pote fechado e pano tratado no mesmo dia.' },
  'curso:pintura-5': { difficulty: 'Mistura virando lama e cor que nunca repete.', tip: 'Amostra pequena com receita em partes, julgada depois de seca.' },
  'curso:pintura-6': { difficulty: 'Preto em toda sombra e paleta arco-íris sem unidade.', tip: 'Neutralize com a complementar e limite a paleta a seis cores.' },
  'curso:pintura-7': { difficulty: 'Cor bonita com valor errado, pintura chapada.', tip: 'Foto preto e branco do estudo: se some sem cor, é valor.' },
  'curso:pintura-8': { difficulty: 'Cada objeto com uma luz e sombra clareada sem força.', tip: 'Mapeie luz, meia-tinta e sombras antes de pintar.' },
  'curso:pintura-9': { difficulty: 'Composição decidida direto na tela grande.', tip: 'Seis miniaturas de massa em dez minutos antes da tinta.' },
  'curso:pintura-10': { difficulty: 'Tudo cheio, simétrico e sem respiro.', tip: 'Massa grande se compensa com acento pequeno e área quieta.' },
  'curso:pintura-11': { model3d: 'cavalete', difficulty: 'Pincelada igual em tudo, superfície de plástico.', tip: 'Gire o cavalete 3D e separe as camadas: carga, pressão e direção descrevem a forma.' },
  'curso:pintura-12': { difficulty: 'Impasto em tudo virando ruído e velatura tentando clarear.', tip: 'Velatura aprofunda sombra; impasto levanta luz e foco.' },
  'curso:pintura-13': { difficulty: 'Branco perdido e papel enrugando com água demais.', tip: 'Reserve o branco no desenho e prenda o papel com fita.' },
  'curso:pintura-14': { difficulty: 'Corrigir esfregando até destruir o papel.', tip: 'Levante com pincel úmido e fotografe entre camadas.' },
  'curso:pintura-25': { difficulty: 'Cor completa sobre estrutura de valor nunca testada.', tip: 'Três versões iguais: valor, cor limitada e cor completa, secas lado a lado.' },
  'curso:pintura-15': { difficulty: 'Água demais enfraquecendo o filme e paleta secando.', tip: 'Amostra seca antes da área grande; paleta úmida a sessão inteira.' },
  'curso:pintura-16': { difficulty: 'Craquelado e descolamento meses depois da obra pronta.', tip: 'Fundo que sela, espessura paciente e verniz só depois de dias.' },
  'curso:pintura-26': { difficulty: 'Valor e cor decididos ao mesmo tempo, errando os dois.', tip: 'Underpainting monocromático primeiro; vele sombra, opaque luz.' },
  'curso:pintura-17': { difficulty: 'Magro sobre gordo e prazo de acrílica prometido no óleo.', tip: 'Camadas do magro ao gordo, sessões e cura em semanas.' },
  'curso:pintura-18': { difficulty: 'Pano com óleo amontoado pegando fogo sozinho.', tip: 'Protocolo de fim de sessão escrito e repetido sempre.' },
  'curso:pintura-27': { difficulty: 'Grisaille escura demais afundando na velatura.', tip: 'Pinte o valor um pouco mais claro esperando a cor escurecer.' },
  'curso:pintura-19': { difficulty: 'Paisagem chapada com verde de plástico em tudo.', tip: 'Massas de planos e verdes misturados para luz, sombra e distância.' },
  'curso:pintura-20': { difficulty: 'Cena de vitrine simétrica e superfícies todas iguais.', tip: 'Protagonista, luz lateral e foto da montagem para retomar.' },
  'curso:pintura-21': { difficulty: 'Olhos altos demais e feição antes da massa.', tip: 'Marque a metade da cabeça antes de qualquer feição.' },
  'curso:pintura-22': { difficulty: 'Pele de bisnaga e retrato sem consentimento.', tip: 'Misture a pele observando e registre a autorização por escrito.' },
  'curso:pintura-23': { difficulty: 'Obra sem ficha e foto com reflexo e cor falsa.', tip: 'Luz difusa, câmera paralela e cor conferida com a obra ao lado.' },
  'curso:pintura-24': { difficulty: 'Preço no chute e reprodução cedida sem perceber.', tip: 'Conta aberta por escrito e direito de imagem separado da obra.' },
  'curso:fotografia-1': { difficulty: 'Assunto pequeno, fundo brigando e borda nunca conferida.', tip: 'Diga o assunto numa frase, aproxime o corpo e confira os cantos.' },
  'curso:fotografia-2': { difficulty: 'Tudo no centro, sem linha, respiro nem lugar para texto.', tip: 'Terços, linha guia e um terço quieto planejado.' },
  'curso:fotografia-3': { difficulty: 'Meio-dia duro no rosto e contraluz sem compensação.', tip: 'Sombra aberta, janela perto e hora dourada com horário conferido.' },
  'curso:fotografia-4': { difficulty: 'Flash direto estourando e cores de luz misturadas.', tip: 'Uma fonte dominante, rebatedor a 0,5–1 m do lado escuro.' },
  'curso:fotografia-5': { difficulty: 'Lente suja e zoom digital destruindo a foto do celular.', tip: 'Limpe a lente, trave foco e exposição e aproxime o corpo.' },
  'curso:fotografia-6': { model3d: 'camera', difficulty: 'Rosto deformado com lente aberta de perto.', tip: 'Gire a câmera 3D, abra o raio-X até o sensor e compare 24, 50 e 85 mm.' },
  'curso:fotografia-7': { difficulty: 'Tremida, estouro e ISO alto como primeiro recurso.', tip: 'Compense em pontos e use velocidade igual ao inverso da focal.' },
  'curso:fotografia-8': { difficulty: 'Olho mole, produto desfocado e movimento borrado sem intenção.', tip: 'f/1.8 isola, f/8–11 prova; confira o foco ampliando a foto.' },
  'curso:fotografia-21': { difficulty: 'Vídeo picotado com claridade respirando no automático.', tip: '30 fps a 1/60, foco, exposição e branco travados.' },
  'curso:fotografia-9': { difficulty: 'Pessoa travada, lente colada e fundo brigando.', tip: 'Dirija com frases curtas a 2–3 m com focal longa.' },
  'curso:fotografia-10': { difficulty: 'Publicar retrato sem autorização por uso.', tip: 'Consentimento escrito por uso, guardado junto das fotos.' },
  'curso:fotografia-11': { difficulty: 'Disparar sem paciência e expor quem passa.', tip: 'Fundo e luz escolhidos, 1/250–1/500 e respeito ao não.' },
  'curso:fotografia-12': { difficulty: 'Fotos bonitas que juntas não contam nada.', tip: 'Abertura, detalhe, ação e fechamento com legenda honesta.' },
  'curso:fotografia-13': { difficulty: 'Defeito invisível com flash direto e sem escala.', tip: 'Série de ângulos em f/8–11, luz lateral e régua ao lado.' },
  'curso:fotografia-14': { difficulty: 'Textura apagada e cor diferente da peça entregue.', tip: 'Luz a 45° e cor conferida com a peça ao lado.' },
  'curso:fotografia-15': { difficulty: 'Original só no celular e arquivo errado para cada destino.', tip: 'Pasta nomeada, exportação pelo destino e backup testado.' },
  'curso:fotografia-16': { difficulty: 'Filtro pesado, pele de plástico e defeito apagado.', tip: 'Edição leve e consistente sobre cópia, original intacto.' },
  'curso:fotografia-17': { difficulty: 'Cem fotos misturadas que ninguém termina de olhar.', tip: 'Corte para dez a vinte e teste a leitura em um minuto.' },
  'curso:fotografia-18': { difficulty: 'PDF pesado sem contato, preço nem convite.', tip: 'Apresentação leve testada no celular fora do Wi-Fi.' },
  'curso:fotografia-19': { difficulty: 'Uso comercial sem licença e original entregue sem combinar.', tip: 'Contrato simples com licença por uso, mídia e prazo.' },
  'curso:fotografia-20': { difficulty: 'Preço sem conta, data sem entrada e entrega sem aviso.', tip: 'Some tempo, custo, margem e uso; metade de entrada reserva.' },
  // Cult — Teoria Musical (Onda 1): dificuldade/dica + piano 3D.
  'curso:teoria-1': { difficulty: 'Misturar altura, volume e timbre numa sensação só e não saber nomear o defeito.', tip: 'Quatro audições, uma qualidade por vez: nomear é o começo do ouvido.' },
  'curso:teoria-2': { model3d: 'piano-escala', difficulty: 'Procurar tecla preta entre mi–fá e si–dó, onde o semitom já é natural.', tip: 'Grupo de 2 pretas: o dó mora à esquerda dele. Cante os passos curtos.' },
  'curso:teoria-3': { difficulty: 'Contar na cabeça sem corpo e perder o 1 no meio da música.', tip: 'Pé no pulso, palma só no 1: o corpo acha o compasso antes da conta.' },
  'curso:teoria-4': { difficulty: 'Tocar no tempo com subdivisão reta onde o gênero pede síncope ou shuffle.', tip: 'Imite o balanço com a boca antes de palmeiar: gênero mora na subdivisão.' },
  'curso:teoria-5': { model3d: 'piano-intervalo', difficulty: 'Nomear intervalo no papel sem reconhecer a distância quando ela soa.', tip: 'Cante a distância antes de contar: terça maior abre, menor fecha.' },
  'curso:teoria-6': { difficulty: 'Ouvir tensão sem saber onde ela pede resolução.', tip: 'Pare no trítono e cante para onde cada nota quer ir: semitom resolve.' },
  'curso:teoria-7': { difficulty: 'Decorar desenho de escala sem ouvir o clima que ela cria.', tip: 'Padrão tom-tom-semitom cantado vale em qualquer tônica.' },
  'curso:teoria-8': { difficulty: 'Trocar de escala inteira quando bastava temperar com um modo.', tip: 'Mesma família, centro diferente: dórico e mixolídio são tempero, não outra casa.' },
  'curso:teoria-9': { model3d: 'piano-acorde', difficulty: 'Aprender cifra solta sem saber de que escala o acorde nasceu.', tip: 'Empilhe terças a partir da fundamental: a terça decide maior ou menor.' },
  'curso:teoria-10': { model3d: 'piano-campo', difficulty: 'Harmonizar no chute por não saber quem mora no tom.', tip: 'Pense em graus, não em nomes: a família anda junta para qualquer tom.' },
  'curso:teoria-11': { difficulty: 'Empilhar acorde bonito sem tensão nem resolução.', tip: 'Repouso, caminho, tensão: nomeie a função antes de trocar o acorde.' },
  'curso:teoria-12': { difficulty: 'Usar dominante secundária sem saber para onde ela resolve.', tip: 'Todo V quer um I: ache o alvo antes de criar o desvio.' },
  'curso:teoria-13': { difficulty: 'Melodia que sobe e desce sem rumo, sem respiração e sem ponto alto.', tip: 'Motivo curto, pergunta e resposta: desenhe o contorno no ar cantando.' },
  'curso:teoria-14': { difficulty: 'Clímax repetido o tempo todo e refrão que não explode.', tip: 'Guarde a nota mais alta para um lugar só: contraste é chegada.' },
  'curso:teoria-15': { difficulty: 'Achar que ler partitura é pré-requisito — ou recusar o mapa e perder a ideia.', tip: 'Clave fixa onde a nota mora; o dó central é a ponte entre sol e fá.' },
  'curso:teoria-16': { difficulty: 'Ler altura e esquecer duração: figura e pausa também são música.', tip: 'Ponto de aumento soma metade do valor; cifra se lê da fundamental para a tensão.' },
  'curso:teoria-17': { difficulty: 'Tentar escrever tudo de uma vez e travar no primeiro compasso.', tip: 'Camadas: pulso, ritmo, graus, baixo. Conferir cantando fecha o ciclo.' },
  'curso:teoria-18': { difficulty: 'Ouvir só a melodia e tentar adivinhar a harmonia por cima dela.', tip: 'Cante o baixo de cada acorde: ele conta a progressão sozinho.' },
  'curso:teoria-19': { difficulty: 'Pedir gênero pelo nome sem saber que harmonia e ritmo o definem.', tip: 'Samba e bossa dividem harmonia; quem separa é o balanço.' },
  'curso:teoria-20': { difficulty: 'Gerar tomada atrás de tomada sem nomear o defeito teórico.', tip: 'Ficha completa + uma variável por vez: quem nomeia, corrige.' },
  // Cult — Música (Onda 1): criação/produção, piano reusado, palco/mixer/microfone 3D.
  'curso:musica-1': { difficulty: 'Esperar a ideia perfeita e perder a semente que apareceu cantarolando.', tip: 'Gravou no celular, existe: semente guardada vale mais que ideia lembrada.' },
  'curso:musica-2': { difficulty: 'Copiar a referência em vez de usar o que ela ensina de forma e clima.', tip: 'Referência é mapa, não molde: anote o que funciona e mude o resto.' },
  'curso:musica-3': { difficulty: 'Melodia longa e sem motivo, impossível de lembrar no dia seguinte.', tip: 'Motivo de 3–5 notas, repetido com variação: é isso que gruda.' },
  'curso:musica-4': { model3d: 'piano-acorde', difficulty: 'Progressão bonita que não sustenta a emoção da melodia.', tip: 'Baixo contando a história: fundamental no tempo forte, inversão para andar.' },
  'curso:musica-5': { difficulty: 'Tema genérico e hook que não resume nada.', tip: 'Hook concreto e repetível: se não cabe num fôlego, ainda não é hook.' },
  'curso:musica-6': { difficulty: 'Palavra forçada na melodia, acento no lugar errado.', tip: 'Leia em voz alta no ritmo: onde tropeçar, a métrica está errada.' },
  'curso:musica-7': { difficulty: 'Seções todas no mesmo nível de energia, sem contraste.', tip: 'Verso contido, refrão cheio: forma é arquitetura de energia.' },
  'curso:musica-8': { difficulty: 'Dinâmica plana do início ao fim, arranjo sem respiração.', tip: 'Tire instrumento para crescer: silêncio também é arranjo.' },
  'curso:musica-9': { model3d: 'palco-banda', difficulty: 'Todo instrumento tocando tudo, o tempo todo, competindo com a voz.', tip: 'Um papel por instrumento: base, harmonia, ritmo, cor, resposta.' },
  'curso:musica-10': { difficulty: 'Groove quantizado e reto onde o gênero pede balanço humano.', tip: 'Subdivisão do gênero + acento com intenção: robô não balança.' },
  'curso:musica-11': { difficulty: 'Cantar tudo no mesmo volume, sem respiração nem intenção.', tip: 'Onde atacar, onde recuar: interpretação é decisão frase a frase.' },
  'curso:musica-12': { model3d: 'microfone-estudio', difficulty: 'Gravar longe, em quarto ecoante, e tentar consertar no efeito.', tip: 'Um palmo do microfone, cobertor atrás, pico abaixo do vermelho.' },
  'curso:musica-13': { difficulty: 'Pedido vago para a ferramenta e tomada genérica de volta.', tip: 'Ficha de produção completa: quem dirige, não sorteia.' },
  'curso:musica-14': { difficulty: 'Aceitar a primeira tomada por cansaço, sem comparar.', tip: 'Duas tomadas, critério nomeado, uma variável por correção.' },
  'curso:musica-15': { model3d: 'mixer-palco', difficulty: 'Corrigir tudo no volume e nunca abrir espaço com EQ/panorama.', tip: 'Voz primeiro, banda até ela; corte antes de somar.' },
  'curso:musica-16': { difficulty: 'Subir o limiter até esmagar achando que alto é profissional.', tip: 'Compare com referência no mesmo volume: loudness sem dinâmica cansa.' },
  'curso:musica-17': { difficulty: 'Publicar sem crédito claro de autoria, produção e uso de IA.', tip: 'Ficha de créditos antes do lançamento: nome certo evita conflito.' },
  'curso:musica-18': { difficulty: 'Prometer distribuição/publicação que a ferramenta não entrega.', tip: 'Lançamento honesto: canal real, prazo real, nada inventado.' },
  'curso:musica-19': { difficulty: 'Preço copiado sem conta: cada música vendida dá prejuízo.', tip: 'Tempo, custo e margem na conta — abaixo do mercado não é de graça.' },
  'curso:musica-20': { difficulty: 'Lançar e sumir, esperando a audiência aparecer sozinha.', tip: 'Constância pequena e verdadeira vence campanha rara e grande.' },
  // Art manual — Bordado (Onda 3): dificuldade/dica + bastidor 3D.
  'curso:bordado-1': { difficulty: 'Material errado brigando com a mão e parecendo falta de jeito.', tip: 'Retalho de algodão, três fios e agulha 6: teste lavado antes da peça boa.' },
  'curso:bordado-2': { difficulty: 'Tecido esticado além da trama encolhendo o motivo ao sair do aro.', tip: 'Tensão de tambor com a mão espalmada em volta inteira, nunca um canto só.' },
  'curso:bordado-3': { difficulty: 'Marca que não sai condenando a peça pronta.', tip: 'Teste no retalho: riscar, bordar, lavar e passar antes de riscar a peça boa.' },
  'curso:bordado-4': { difficulty: 'Detalhe miúdo virando borrão e risco alheio travando a venda.', tip: 'Desenhe grande, simplifique até caber o ponto e guarde o esboço datado.' },
  'curso:bordado-5': { model3d: 'bastidor-ponto', difficulty: 'Contorno com buraco e curva quebrada em retas.', tip: 'Gire o bastidor 3D: a agulha volta sempre ao fim do ponto anterior; curva pede ponto de 2 mm.' },
  'curso:bordado-6': { difficulty: 'Caule torcido e pétala esmagada sem relevo.', tip: 'Linha sempre do mesmo lado na haste; alça da margarida só encostada, sem achatar.' },
  'curso:bordado-7': { model3d: 'bastidor-flor', difficulty: 'Cheio com buraco e nó francês soltando na lavagem.', tip: 'Separe a flor 3D: contorne antes de preencher e segure o enrolado do nó até o fim.' },
  'curso:bordado-8': { difficulty: 'Borda ondulando e aplicação enrugando na lavagem.', tip: 'Festonê com distância e espaço medidos; lave os dois tecidos juntos no teste.' },
  'curso:bordado-9': { difficulty: 'Peça cheia e confusa, sem foco nem respiro.', tip: 'Olhe de três metros: se vira ruído, tire elemento do risco, não borde mais.' },
  'curso:bordado-10': { difficulty: 'Fundo em cheio consumindo dez horas não cobradas.', tip: 'Meça 1 cm² no retalho e multiplique pela área antes de preencher.' },
  'curso:bordado-11': { difficulty: 'Desenho que não cabe por começar pelo canto sem centro.', tip: 'Dobre ao meio nos dois sentidos e conte em grupos de dez casas.' },
  'curso:bordado-12': { model3d: 'bastidor-ponto-cruz', difficulty: 'Brilho manchado de perna trocada e travessia no avesso.', tip: 'Gire a grade 3D: meias cruzes na ida, mesma perna por cima na volta.' },
  'curso:bordado-13': { difficulty: 'Motivo sumindo no fundo por contraste de valor fraco.', tip: 'Paleta curta fotografada sobre o tecido, inclusive em preto e branco.' },
  'curso:bordado-14': { difficulty: 'Degradê em listra dura e linha faltando no meio da peça.', tip: 'Fileira de transição misturando fios; metragem medida em trecho com margem.' },
  'curso:bordado-15': { difficulty: 'Risco e fio solto aparecendo depois da entrega.', tip: 'Três passadas antes de lavar: avesso contra a luz, frente de longe, toque.' },
  'curso:bordado-16': { model3d: 'bastidor-acabamento', difficulty: 'Motivo fora do centro descoberto depois do corte.', tip: 'Separe o acabamento 3D: centralizar, conferir de longe, apertar e só então cortar.' },
  'curso:bordado-17': { difficulty: 'Cada peça saindo diferente da foto, sem padrão repetível.', tip: 'Ficha completa e peça repetida usando só a ficha: igual ou corrige a ficha.' },
  'curso:bordado-18': { difficulty: 'Foto com filtro vendendo cor que a peça não tem.', tip: 'Luz de janela e cor comparada com a peça ao lado do celular.' },
  'curso:bordado-19': { difficulty: 'Agenda cheia trabalhando as horas de graça.', tip: 'Conta em quatro linhas: material, tempo, custo fixo e margem.' },
  'curso:bordado-20': { difficulty: 'Mudança no meio virando retrabalho sem pagamento.', tip: 'Contrato curto por escrito; mudança é novo combinado aprovado antes.' },
  // Art manual — Crochê (Onda 3): dificuldade/dica + novelo/laçada/square/amigurumi 3D.
  'curso:croche-1': { difficulty: 'Comprar pela cor e faltar fio de outro lote no meio.', tip: 'Rótulo inteiro: metragem manda no rendimento, lote manda no tom.' },
  'curso:croche-2': { model3d: 'novelo-agulha', difficulty: 'Peça em tamanho errado seguindo a receita à risca.', tip: 'Gire o novelo 3D e meça a amostra no meio: ajuste a agulha, não a força da mão.' },
  'curso:croche-3': { difficulty: 'Base apertada ondulando e faixa entortando na virada.', tip: 'Correntinha com agulha maior e contagem dos Vs a cada carreira.' },
  'curso:croche-4': { model3d: 'lacada-ponto', difficulty: 'Perder sempre um ponto na subida da carreira.', tip: 'Conte as laçadas na agulha 3D: baixo 2, meio alto e alto 3, subida conforme a receita.' },
  'curso:croche-5': { difficulty: 'Receita inteira no ponto errado por não ler a legenda.', tip: 'Legenda e texto inteiro antes; número entre parênteses é o gabarito da carreira.' },
  'curso:croche-6': { difficulty: 'Desenho espelhado e carreira perdida no gráfico.', tip: 'Marcador de linha no gráfico e de ponto na malha: memória externa sempre.' },
  'curso:croche-7': { difficulty: 'Círculo virando hexágono de aumentos alinhados.', tip: 'Conta desenhada antes e aumentos desencontrados a cada volta.' },
  'curso:croche-8': { difficulty: 'Buraco no fechamento e forma sem simetria.', tip: 'Diminuição invisível pela alça da frente, centro marcado e lados contados.' },
  'curso:croche-9': { model3d: 'square-carreiras', difficulty: 'Square losango e manta entortando na junção.', tip: 'Exploda o square 3D em carreiras: canto certo, lados e diagonais medidos, bloqueio igual.' },
  'curso:croche-10': { difficulty: 'Motivo cortado no meio e borda ondulando.', tip: 'Conta de repetições pela amostra e borda testada em trecho curto.' },
  'curso:croche-11': { difficulty: 'Furo no centro e disco virando tigela.', tip: 'Anel mágico arrematado e mesa como juiz: disco certo deita plano.' },
  'curso:croche-12': { difficulty: 'Cesto mole desabando com peso.', tip: 'Fio duplo, agulha menor, dobra marcada e teste com peso real.' },
  'curso:croche-13': { model3d: 'amigurumi-esfera', difficulty: 'Esfera murcha com fibra aparecendo entre os pontos.', tip: 'Separe a esfera 3D: agulha menor, enchimento aos poucos, fechamento sem buraco.' },
  'curso:croche-14': { difficulty: 'Expressão torta e olho soltando em peça de criança.', tip: 'Alfinete e foto antes de costurar; para bebê, olho bordado e puxão testado.' },
  'curso:croche-15': { difficulty: 'Ponta soltando na lavagem e peça sem assentar.', tip: 'Sobra de 10 cm em três direções e bloqueio medido conforme o fio.' },
  'curso:croche-16': { difficulty: 'Forro repuxando e zíper prendendo no fio.', tip: 'Forro cortado pela medida bloqueada e protótipo testado com peso.' },
  'curso:croche-17': { difficulty: 'Listra manchada com degrau da cor antiga.', tip: 'Troque no fechamento do ponto anterior: o ponto nasce da cor nova.' },
  'curso:croche-18': { difficulty: 'Faltar fio e o lote novo mudar o tom no lugar visível.', tip: 'Metragem pela amostra pesada com margem, compra de uma vez do mesmo lote.' },
  'curso:croche-19': { difficulty: 'Dez horas de crochê vendidas pelo preço do fio.', tip: 'Conta aberta com tempo medido; encomenda com entrada e prazo por escrito.' },
  'curso:croche-20': { difficulty: 'Devolução por cor diferente da foto.', tip: 'Luz de janela, quatro vistas e cor comparada com o fio na mão.' },
  // Onda 4 Tech IA: dificuldade/dica por lição + rede neural e arquitetura em camadas.
  'curso:ia-bas-1': { model3d: 'rede-neural', difficulty: 'Achar que a IA entende como gente e sabe o que afirma.', tip: 'Padrão aprendido, não consciência: confira fato fora da rede.' },
  'curso:ia-bas-2': { difficulty: 'Confundir IA de filme com a IA estreita que já usa no celular.', tip: 'A IA de hoje faz uma tarefa por vez: nomeie a tarefa antes de julgar.' },
  'curso:ia-bas-3': { model3d: 'rede-treino', difficulty: 'Achar que dado de treino velho responde o presente.', tip: 'Pergunte a data do conhecimento antes de confiar no fato.' },
  'curso:ia-bas-4': { model3d: 'rede-token', difficulty: 'Confundir texto fluente com texto verdadeiro.', tip: 'Fluência é forma; verdade se confere na fonte.' },
  'curso:ia-bas-5': { difficulty: 'Pedido vago gerando resposta genérica e frustração.', tip: 'Objetivo, contexto, formato e exemplo: os quatro no prompt.' },
  'curso:ia-bas-6': { difficulty: 'Aceitar a primeira resposta como definitiva.', tip: 'Peça segunda versão com critério e compare antes de usar.' },
  'curso:ia-bas-7': { difficulty: 'Pedir texto pronto sem dar contexto do seu expediente.', tip: 'Traga o caso real anonimizado: organizar, escrever e atender com revisão sua.' },
  'curso:ia-bas-8': { difficulty: 'Trocar peça pelo palpite da IA sem prova na mão.', tip: 'Diagnóstico é hipótese: medição, foto ou teste antes de condenar peça.' },
  'curso:ia-bas-9': { difficulty: 'Usar IA em tudo e perder o critério do próprio trabalho.', tip: 'IA acelera rascunho; decisão e assinatura continuam suas.' },
  'curso:ia-bas-10': { difficulty: 'Imagem gerada com mão errada e texto inventado passando batido.', tip: 'Descreva bem, amplie e confira o detalhe antes de publicar.' },
  'curso:ia-bas-11': { difficulty: 'Voz gerada sem consentimento de quem é a voz.', tip: 'Voz de outra pessoa só com autorização clara e registrada; transcrição se confere.' },
  'curso:ia-bas-12': { difficulty: 'Vídeo gerado parecendo registro real de fato que não houve.', tip: 'Roteiro e corte com declaração do que é gerado; falso não vira prova.' },
  'curso:ia-bas-13': { difficulty: 'Jogar dado sensível de cliente na conversa por pressa.', tip: 'Nunca cole senha, documento ou dado de cliente: anonimize antes.' },
  'curso:ia-bas-14': { difficulty: 'Usar dado de pessoa sem consentimento nem finalidade clara.', tip: 'Consentimento, finalidade e direito de apagar: LGPD em linguagem simples.' },
  'curso:ia-bas-15': { difficulty: 'Erro bonito e confiante aceito como verdade.', tip: 'Alucinação é fluência sem fato: confira nome, número e data na fonte.' },
  'curso:ia-bas-16': { difficulty: 'Usar a resposta sem verificar fonte, número e teste.', tip: 'Fonte primária, conta refeita e teste pequeno antes de usar.' },
  'curso:ia-bas-17': { model3d: 'rede-agente', difficulty: 'Agente agindo sozinho no que envolve envio e dinheiro.', tip: 'Aprovação humana antes de efeito externo, sempre.' },
  'curso:ia-bas-18': { difficulty: 'Plano pago sem conta de quanto a tarefa economiza.', tip: 'Ferramenta gratuita primeiro; meça o ganho antes de assinar qualquer plano.' },
  'curso:ia-bas-19': { difficulty: 'Esconder uso de IA onde a regra pede declarar.', tip: 'Declare uso e autoria: transparência protege seu nome.' },
  'curso:ia-bas-20': { difficulty: 'Terminar o curso sem aplicar em tarefa real da semana.', tip: 'Um uso real por semana, registrado, vira habilidade.' },
  'curso:ia-int-1': { difficulty: 'Prompt solto sem versão, ninguém sabe o que mudou.', tip: 'Prompt é código: versão, dono e teste antes de trocar.' },
  'curso:ia-int-2': { difficulty: 'Saída livre impossível de ligar no sistema seguinte.', tip: 'Esquema de saída declarado e validado na borda.' },
  'curso:ia-int-3': { difficulty: 'Chamar resposta de boa sem critério escrito.', tip: 'Rubrica com critério e nota por item: qualidade com régua.' },
  'curso:ia-int-4': { difficulty: 'Comparar versões no achismo, sem casos de teste fixos.', tip: 'Mesmos casos, mesma régua: comparação honesta de versões.' },
  'curso:ia-int-5': { difficulty: 'Base de conhecimento com documento vencido respondendo regra.', tip: 'Vigência e dono em cada documento da base.' },
  'curso:ia-int-6': { difficulty: 'Exemplo no prompt vazando dado real de cliente.', tip: 'Exemplo sintético ou anonimizado, com consentimento e rotulagem limpa.' },
  'curso:ia-int-7': { model3d: 'rede-rag', difficulty: 'Resposta sem fonte que ninguém consegue conferir.', tip: 'Sem trecho encontrado, a resposta honesta é não encontrei.' },
  'curso:ia-int-8': { difficulty: 'Avaliar RAG só pela fluência da resposta final.', tip: 'Meça busca e resposta separadas: fonte certa veio?' },
  'curso:ia-int-9': { model3d: 'rede-agente-ferramentas', difficulty: 'Ferramenta poderosa sem limite nem aprovação.', tip: 'Escopo, limite e registro em toda chamada de ferramenta.' },
  'curso:ia-int-10': { difficulty: 'Agente em laço gastando sem ninguém perceber.', tip: 'Teto de etapas, tempo e custo com parada declarada.' },
  'curso:ia-int-11': { model3d: 'pipeline-api', difficulty: 'Chave de API no navegador, copiada por qualquer visitante.', tip: 'Chave só no servidor; vazou, revogue e troque.' },
  'curso:ia-int-12': { difficulty: 'Automação sem idempotência duplicando cobrança no retry.', tip: 'Chave de idempotência e registro antes de repetir.' },
  'curso:ia-int-13': { difficulty: 'Escolher aberto ou fechado por moda, sem conta de dependência.', tip: 'Controle, privacidade, custo e dependência na mesma tabela antes de decidir.' },
  'curso:ia-int-14': { difficulty: 'Modelo escolhido pelo nome, não pela tarefa.', tip: 'Contexto, idioma, modalidade e latência medidos na sua tarefa.' },
  'curso:ia-int-15': { model3d: 'rede-custo', difficulty: 'Descobrir o custo da IA só na fatura do mês.', tip: 'Uso por tarefa registrado e alerta antes do limite.' },
  'curso:ia-int-16': { difficulty: 'Comprar GPU sem conta de VRAM e quantização.', tip: 'Meça o modelo que cabe: VRAM e quantização antes da compra.' },
  'curso:ia-int-17': { difficulty: 'Dado sensível viajando sem necessidade para o fornecedor.', tip: 'Minimize, anonimize e registre o que sai da casa.' },
  'curso:ia-int-18': { difficulty: 'Guardrail só no prompt, contornável por injeção.', tip: 'Valide entrada e saída fora do modelo: defesa em profundidade.' },
  'curso:ia-int-19': { difficulty: 'Projeto sem dono virando automação órfã em produção.', tip: 'Dono nomeado, substituto e revisão marcada no calendário.' },
  'curso:ia-int-20': { difficulty: 'Encerrar projeto sem medir se valeu a pena.', tip: 'Antes e depois com número: tempo, custo e erro.' },
  'curso:ia-adv-1': { model3d: 'arquitetura-camadas', difficulty: 'Modelo acoplado a tudo, troca de fornecedor vira cirurgia.', tip: 'Orquestração isolando o modelo compra liberdade de troca.' },
  'curso:ia-adv-2': { difficulty: 'Retry sem idempotência duplicando efeito e cobrança.', tip: 'Contrato, estado e chave de idempotência antes de repetir.' },
  'curso:ia-adv-3': { difficulty: 'Eval bonito que não cobre o caso que quebra.', tip: 'Conjunto com caso difícil e regressão medida a cada troca.' },
  'curso:ia-adv-4': { difficulty: 'Monitorar servidor e ignorar qualidade e custo por tarefa.', tip: 'Trace por tarefa, métrica de qualidade e custo com alerta.' },
  'curso:ia-adv-5': { difficulty: 'Fine-tuning para ensinar fato que muda toda semana.', tip: 'Fato vivo mora na base; fine-tuning/LoRA ensina comportamento.' },
  'curso:ia-adv-6': { difficulty: 'Ajustar modelo quando prompt, RAG ou regra resolvia.', tip: 'Escada de decisão: processo, regra, prompt, RAG, só então ajuste.' },
  'curso:ia-adv-7': { difficulty: 'Corte de documento quebrando a regra no meio da frase.', tip: 'Chunking por seção, com metadados e permissão junto do índice.' },
  'curso:ia-adv-8': { difficulty: 'Reranking caro em toda consulta sem ganho medido.', tip: 'Híbrida com fonte citada; meça o ganho antes de pagar a etapa extra.' },
  'curso:ia-adv-9': { model3d: 'arquitetura-agente', difficulty: 'Agente com escopo aberto respondendo qualquer assunto.', tip: 'Fronteira escrita: trata, recusa e encaminha.' },
  'curso:ia-adv-10': { difficulty: 'Estado só no histórico da conversa, perdido na queda.', tip: 'Estado persistido fora da conversa, auditável.' },
  'curso:ia-adv-11': { difficulty: 'Guardrail só no prompt, contornável por insistência.', tip: 'Defesa em profundidade: entrada, saída e ação validadas.' },
  'curso:ia-adv-12': { difficulty: 'Red team sem autorização virando incidente de verdade.', tip: 'Teste defensivo autorizado, no próprio sistema, registrado.' },
  'curso:ia-adv-13': { model3d: 'arquitetura-mlops', difficulty: 'Versão em produção que ninguém sabe repetir.', tip: 'Prompt, base, modelo e eval versionados juntos.' },
  'curso:ia-adv-14': { difficulty: 'Descobrir custo e latência só na fatura e na reclamação.', tip: 'Dimensione GPU e custo por tarefa com teto e alerta.' },
  'curso:ia-adv-15': { difficulty: 'Dado sintético bonito que não representa o caso real.', tip: 'Utilidade provada no eval e limite declarado do sintético.' },
  'curso:ia-adv-16': { difficulty: 'Usar dado sem licença, proveniência ou base de privacidade.', tip: 'Direitos e proveniência registrados antes de treinar ou publicar.' },
  'curso:ia-adv-17': { difficulty: 'Produto sem métrica de valor nem confiança do usuário.', tip: 'Descoberta com usuário real e métrica de valor nomeada.' },
  'curso:ia-adv-18': { difficulty: 'Preço sem conta de suporte e operação.', tip: 'Preço cobre custo, suporte e melhoria contínua — conta aberta.' },
  'curso:ia-adv-19': { model3d: 'arquitetura-governanca', difficulty: 'Governança de documento bonito e controle não testado.', tip: 'Risco, controle, dono e evidência recente, toda semana.' },
  'curso:ia-adv-20': { difficulty: 'Projeto final sem defesa de arquitetura, risco e custo.', tip: 'Defenda camadas, limites, custo e rollback com evidência.' },
};

/**
 * Carga horária honesta (Fase 0 da auditoria dos doutores, 17/12/2026):
 * o certificado declara só a carga ONLINE de conteúdo e avaliações.
 * A prática guiada é recomendada e NÃO conferida pelo AVA, então sai
 * separada (recommendedPracticeHours) e nunca entra na carga
 * certificada. Com as 20 lições das Fases 1-3, o curso Oficina
 * (57 lições, 18 seções) mede 1.003 min online = 16,7h certificadas,
 * com até 28,9h de prática guiada evidenciada e autoavaliada à
 * parte, não supervisionada.
 */
export const SECTION_EXAM_MINUTES = 10;
export const SCENE_STUDY_MINUTES = 5;
export const FINAL_EXAM_MINUTES = 15;
const countWords = (texts: string[]) =>
  texts.join(' ').split(/\s+/).filter(Boolean).length;
export const lessonReadingMinutes = (l: CourseLesson): number => {
  const d = LESSON_DEEP[l.id];
  const words = countWords([
    l.title, ...l.body, ...l.checklist,
    ...(d ? [
      ...d.symptoms.flat(), ...d.causes, d.dontSwap, ...d.tests.flat(),
      ...d.mistakes, ...d.safety, ...d.tools, d.caseStudy, d.practice,
      d.summary, ...d.glossary.flat(),
    ] : []),
  ]);
  return Math.max(5, Math.ceil(words / 110 / 5) * 5);
};

export const enrichCourse = (c: FreeCourse): FreeCourse => {
  const countedSchematics = new Set<string>();
  const countedScenes = new Set<string>();
  const countedModels3d = new Set<string>();
  // Lição repetida (mesmo ID em duas seções) aparece uma vez só, na
  // primeira seção — duplicidade na lista foi relatada pelo aluno.
  const seenLessonIds = new Set<string>();
  const modules = c.modules.map((m) => {
    const introMinutes = m.intro ? Math.ceil(countWords([
      m.intro.perspectiva, ...m.intro.competencias, m.intro.importancia,
      m.intro.fluxo, m.intro.erroEvita, m.intro.comoSaber]) / 110) : 0;
    return {
    ...m, introMinutes,
    lessons: m.lessons.filter((l) => {
      if (seenLessonIds.has(l.id)) return false;
      seenLessonIds.add(l.id);
      return true;
    }).map((l) => {
      const deep = LESSON_DEEP[l.id];
      const readingMinutes = lessonReadingMinutes(l);
      const practiceMinutes = deep?.practiceMinutes ?? 0;
      // Esquema já exibido em lição anterior do curso não se repete:
      // cada esquema aparece uma vez, na primeira lição que o usa.
      const schematics = schematicsForLesson(l.id)
        .filter((sc) => !countedSchematics.has(sc.id));
      const schematicMinutes = schematics.reduce((sum, sc) => {
        countedSchematics.add(sc.id);
        return sum + sc.minutes;
      }, 0);
      const extra: LessonExtra = LESSON_EXTRA[l.id] || {};
      // Cena ilustrada aparece uma vez por CURSO, na primeira seção
      // que a usa — repetir a mesma cena na seção seguinte (freio,
      // suspensão, bancada e motor apareciam duas vezes) fazia
      // parecer lição duplicada no AVA e na apostila.
      const scene = extra.scene && !countedScenes.has(extra.scene) ? extra.scene : undefined;
      if (scene) countedScenes.add(scene);
      const sceneMinutes = scene ? SCENE_STUDY_MINUTES : 0;
      // Modelo 3D aparece uma vez por curso, como a cena. Quando a lição
      // já tem cena fotográfica, o 3D é a vista alternativa do mesmo
      // estudo (0 min a mais — carga do OficIA não muda em silêncio);
      // sem cena, o estudo do modelo conta SCENE_STUDY_MINUTES.
      const model3d = extra.model3d && !countedModels3d.has(extra.model3d) ? extra.model3d : undefined;
      if (model3d) countedModels3d.add(model3d);
      const model3dMinutes = model3d && !scene ? SCENE_STUDY_MINUTES : 0;
      return { ...l, ...extra, scene, model3d, deep, schematics, schematicMinutes, sceneMinutes,
        model3dMinutes, readingMinutes, practiceMinutes,
        minutes: readingMinutes + practiceMinutes + schematicMinutes + sceneMinutes + model3dMinutes };
    }),
    };
  });
  const totalMinutes = modules.reduce((sum, m) =>
    sum + (m.introMinutes || 0) + m.lessons.reduce((s2, l) => s2 + l.minutes, 0), 0)
    + modules.length * (c.examMinutes?.section ?? SECTION_EXAM_MINUTES)
    + (c.examMinutes?.final ?? FINAL_EXAM_MINUTES);
  const recommendedPracticeMinutes = modules.reduce((sum, m) =>
    sum + m.lessons.reduce((s2, l) => s2 + (l.practiceMinutes || 0), 0), 0);
  const onlineMinutes = totalMinutes - recommendedPracticeMinutes;
  // Só o tempo online calculado entra na carga certificada; a prática
  // evidenciada e autoavaliada é declarada à parte, não supervisionada.
  const hours = Math.round(onlineMinutes / 6) / 10;
  return { ...c, modules, totalMinutes, onlineMinutes, recommendedPracticeMinutes,
    recommendedPracticeHours: Math.round(recommendedPracticeMinutes / 6) / 10, hours };
};

// --- Admin overrides (publicar/ocultar, título/carga/descrição) + certificados ---
declare global {
  // eslint-disable-next-line no-var
  var __henizaCourseOverrides: Record<string, Partial<FreeCourse>> | undefined;
  // eslint-disable-next-line no-var
  var __henizaCourseCerts: CourseCertificate[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaCourseSchema: boolean | undefined;
}

export type CourseCertificate = {
  code: string; email: string; name: string; courseId: string;
  /** Título, carga e prática CONGELADOS na emissão: mudar o curso
   *  depois não muda certificado já emitido nem o antigo. */
  courseTitle: string; hours: number; practiceHours?: number; issuedAt: string; workshopId: string;
  /** Versão da prova final aprovada; null = certificado/prova de
   *  antes do registro de versão (continua válido, sem refazer). */
  examVersion?: string | null;
};

async function ensureSchema(): Promise<boolean> {
  await ensurePlatformSchema();
  if (!isPostgresEnabled()) return false;
  if (global.__henizaCourseSchema) return true;
  const r = await query(`
    DO $$ BEGIN
      IF EXISTS (SELECT 1 FROM information_schema.columns
        WHERE table_name = 'heniza_course_certificates' AND column_name = 'hours'
          AND data_type = 'integer') THEN
        ALTER TABLE heniza_course_certificates ALTER COLUMN hours TYPE NUMERIC(5,1);
      END IF;
    END $$;
    CREATE TABLE IF NOT EXISTS heniza_course_overrides (
      course_id TEXT PRIMARY KEY, patch JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
    CREATE TABLE IF NOT EXISTS heniza_course_certificates (
      code TEXT PRIMARY KEY, email TEXT NOT NULL, name TEXT NOT NULL,
      course_id TEXT NOT NULL, course_title TEXT NOT NULL, hours NUMERIC(5,1) NOT NULL,
      workshop_id TEXT NOT NULL, issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (email, course_id));
    ALTER TABLE heniza_course_certificates ADD COLUMN IF NOT EXISTS practice_hours NUMERIC(5,1);
    ALTER TABLE heniza_course_certificates ADD COLUMN IF NOT EXISTS exam_version TEXT;
  `);
  if (r) global.__henizaCourseSchema = true;
  return Boolean(r);
}

export async function listCourses(includeHidden = false): Promise<FreeCourse[]> {
  let overrides: Record<string, Partial<FreeCourse>> = global.__henizaCourseOverrides ?? {};
  if (await ensureSchema()) {
    const r = await query(`SELECT course_id, patch FROM heniza_course_overrides`);
    if (r) overrides = Object.fromEntries(r.rows.map((row: any) => [row.course_id, row.patch]));
  }
  // Vitrine EDUCA por trilhas: Tech (oficina + IA iniciante,
  // intermediário e avançado), Cult e Art. Cursos antigos ficam fora da
  // lista (dados preservados, certificados verificáveis).
  const build = (base: FreeCourse) => {
    const override = overrides[base.id] || {};
    const { hours: _ignoredHours, title: overrideTitle, ...restOverride } = override;
    const cleanOverride = overrideTitle && !['Diagnóstico Automotivo Essencial', 'OficIA - da recepção à entrega', 'OficIA — da recepção à entrega'].includes(overrideTitle)
      ? { ...restOverride, title: overrideTitle } : restOverride;
    return enrichCourse({ ...base, ...cleanOverride, id: base.id, modules: base.modules });
  };
  const courses = [build(COMPLETE_COURSE), build(MECHANIC_COURSE), build(GESTAO_COURSE), build(MUSIC_COURSE), build(PAINT_COURSE), build(PHOTO_COURSE), build(THEORY_COURSE), build(EMBROIDERY_COURSE), build(CROCHET_COURSE), build(IA_BASIC_COURSE), build(IA_MID_COURSE), build(IA_ADV_COURSE), build(ESTETICA_COURSE), build(VIOLAO_COURSE), build(CAVAQUINHO_COURSE), build(PIANO_COURSE), build(VIOLA_COURSE)];
  return includeHidden ? courses : courses.filter((c) => c.published);
}

export async function updateCourse(courseId: string, patch: Partial<FreeCourse>): Promise<FreeCourse | null> {
  if (![COMPLETE_COURSE_ID, MECHANIC_COURSE_ID, GESTAO_COURSE_ID, MUSIC_COURSE_ID, PAINT_COURSE_ID, PHOTO_COURSE_ID, THEORY_COURSE_ID, EMBROIDERY_COURSE_ID, CROCHET_COURSE_ID, IA_BASIC_COURSE_ID, IA_MID_COURSE_ID, IA_ADV_COURSE_ID, ESTETICA_COURSE_ID, VIOLAO_COURSE_ID, CAVAQUINHO_COURSE_ID, PIANO_COURSE_ID, VIOLA_COURSE_ID].includes(courseId)) return null;
  const clean: Partial<FreeCourse> = {};
  if (typeof patch.published === 'boolean') clean.published = patch.published;
  if (typeof patch.title === 'string' && patch.title.trim()) clean.title = patch.title.trim().slice(0, 140);
  if (typeof patch.objective === 'string' && patch.objective.trim()) clean.objective = patch.objective.trim().slice(0, 500);
  // Carga horária é calculada do conteúdo; não aceita edição manual.
  if (await ensureSchema()) {
    await query(
      `INSERT INTO heniza_course_overrides (course_id, patch) VALUES ($1,$2)
       ON CONFLICT (course_id) DO UPDATE SET patch = heniza_course_overrides.patch || EXCLUDED.patch, updated_at = NOW()`,
      [courseId, JSON.stringify(clean)]
    );
  } else {
    global.__henizaCourseOverrides = { ...(global.__henizaCourseOverrides ?? {}),
      [courseId]: { ...(global.__henizaCourseOverrides?.[courseId] || {}), ...clean } };
  }
  return (await listCourses(true)).find((c) => c.id === courseId) || null;
}

export type CertificateExamInfo = { examVersion?: string | null; finalPassedAt?: string };

/**
 * Emite (ou devolve) certificado: lições concluídas + prova final
 * aprovada (nota ≥ 60). Na emissão congela título, carga online e
 * prática do curso naquele momento e registra a versão da prova.
 * Certificado já emitido volta exatamente como foi emitido — título
 * e horas gravados na linha, prática só se gravada (antigo sem
 * prática gravada não exibe a prática atual do curso). Nada é
 * revogado e ninguém refaz prova por mudança de versão.
 */
export async function issueCertificates(
  email: string, name: string, workshopId: string, progress: EscolaProgressItem[],
  finalPassedCourseIds?: Set<string>,
  examInfoByCourse?: Record<string, CertificateExamInfo>,
  practiceCompleteCourseIds?: Set<string>
): Promise<CourseCertificate[]> {
  const done = new Set(progress.filter((p) => p.completedAt).map((p) => p.lessonId));
  const courses = await listCourses(true);
  const certs: CourseCertificate[] = [];
  // Certificado do curso completo só aparece com a prova final aprovada.
  // Certificados dos cursos independentes antigos são histórico válido:
  // continuam exibidos e verificáveis, sem apagar registro nenhum.
  const finalOk = (courseId: string) => (![COMPLETE_COURSE_ID, MECHANIC_COURSE_ID, GESTAO_COURSE_ID, MUSIC_COURSE_ID, PAINT_COURSE_ID, PHOTO_COURSE_ID, THEORY_COURSE_ID, EMBROIDERY_COURSE_ID, CROCHET_COURSE_ID, IA_BASIC_COURSE_ID, IA_MID_COURSE_ID, IA_ADV_COURSE_ID, ESTETICA_COURSE_ID, VIOLAO_COURSE_ID, CAVAQUINHO_COURSE_ID, PIANO_COURSE_ID, VIOLA_COURSE_ID].includes(courseId))
    || !finalPassedCourseIds || finalPassedCourseIds.has(courseId);
  const fromRow = (p: any): CourseCertificate => ({
    code: p.code, email: email.toLowerCase(), name: p.name, courseId: p.course_id,
    courseTitle: p.course_title, hours: Number(p.hours),
    practiceHours: p.practice_hours === null || p.practice_hours === undefined
      ? undefined : Number(p.practice_hours),
    examVersion: p.exam_version ?? null,
    issuedAt: new Date(p.issued_at).toISOString(), workshopId,
  });
  if (await ensureSchema()) {
    const r = await query(
      `SELECT code,name,course_id,course_title,hours,practice_hours,exam_version,issued_at
       FROM heniza_course_certificates WHERE email=$1`,
      [email.toLowerCase()]);
    if (r) for (const p of r.rows as any[]) if (finalOk(p.course_id)) certs.push(fromRow(p));
  } else {
    for (const c of global.__henizaCourseCerts ?? [])
      if (c.email === email.toLowerCase() && finalOk(c.courseId)) certs.push(c);
  }
  for (const course of courses) {
    if (certs.some((c) => c.courseId === course.id)) continue;
    if (finalPassedCourseIds && !finalPassedCourseIds.has(course.id)) continue;
    // P0 Santé: certificado NOVO só com a prática mínima conferida
    // registrada no servidor. Certificado já emitido (acima) não é
    // revogado nem refeito por esta regra.
    if (course.practiceArtifacts?.length && practiceCompleteCourseIds
      && !practiceCompleteCourseIds.has(course.id)) continue;
    const ids = courseLessonIds(course);
    if (!ids.length || !ids.every((id) => done.has(id))) continue;
    const examInfo = examInfoByCourse?.[course.id];
    const issuedAt = [
      ...progress.filter((p) => ids.includes(p.lessonId) && p.completedAt)
        .map((p) => p.completedAt as string),
      ...(examInfo?.finalPassedAt ? [examInfo.finalPassedAt] : []),
    ].sort().slice(-1)[0] || new Date().toISOString();
    const code = 'EDU-' + crypto.createHash('sha256')
      .update(`heniza-universidade-v1:${email.toLowerCase()}:${course.id}:${issuedAt}`)
      .digest('hex').slice(0, 12).toUpperCase();
    const cert: CourseCertificate = { code, email: email.toLowerCase(), name: name || 'Aluno',
      courseId: course.id, courseTitle: course.title, hours: course.hours,
      practiceHours: course.recommendedPracticeHours,
      examVersion: examInfo?.examVersion ?? null, issuedAt, workshopId };
    if (await ensureSchema()) {
      const r = await query(
        `INSERT INTO heniza_course_certificates
           (code,email,name,course_id,course_title,hours,practice_hours,exam_version,workshop_id,issued_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (email, course_id) DO NOTHING
         RETURNING code,name,course_id,course_title,hours,practice_hours,exam_version,issued_at`,
        [code, cert.email, cert.name, course.id, cert.courseTitle, cert.hours,
         cert.practiceHours ?? null, cert.examVersion, workshopId, issuedAt]);
      if (r && !r.rows[0]) {
        const prev = await query(
          `SELECT code,name,course_id,course_title,hours,practice_hours,exam_version,issued_at
           FROM heniza_course_certificates WHERE email=$1 AND course_id=$2`,
          [cert.email, course.id]);
        if (prev?.rows[0]) { certs.push(fromRow(prev.rows[0])); continue; }
      }
      if (!r) continue; // banco falhou: não inventa certificado em memória
    } else {
      global.__henizaCourseCerts ??= [];
      const prev = global.__henizaCourseCerts.find((c) => c.email === cert.email && c.courseId === course.id);
      if (prev) { certs.push(prev); continue; }
      global.__henizaCourseCerts.push(cert);
    }
    certs.push(cert);
  }
  return certs;
}

/** Verificação pública: só dados mínimos, exatamente como emitidos. */
export async function verifyCertificate(code: string) {
  const clean = String(code || '').trim().toUpperCase().slice(0, 40);
  if (!/^(EDU|UNI)-[A-F0-9]{12}$/.test(clean)) return null; // UNI- = código legado, continua verificável
  if (await ensureSchema()) {
    const r = await query(
      `SELECT code,name,course_id,course_title,hours,practice_hours,exam_version,issued_at
       FROM heniza_course_certificates WHERE code=$1`, [clean]);
    if (r?.rows[0]) { const p: any = r.rows[0];
      return { code: p.code, name: p.name, courseTitle: p.course_title, hours: Number(p.hours),
        practiceHours: p.practice_hours === null || p.practice_hours === undefined
          ? undefined : Number(p.practice_hours),
        examVersion: p.exam_version ?? null,
        issuedAt: new Date(p.issued_at).toISOString() }; }
    if (r) return null;
  }
  const found = (global.__henizaCourseCerts ?? []).find((c) => c.code === clean);
  return found ? { code: found.code, name: found.name, courseTitle: found.courseTitle,
    hours: found.hours, practiceHours: found.practiceHours,
    examVersion: found.examVersion ?? null, issuedAt: found.issuedAt } : null;
}
