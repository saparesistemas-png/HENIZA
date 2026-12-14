/**
 * Catálogo de cursos livres da Universidade OficIA (AVA).
 * Curso livre de qualificação profissional: certificado de conclusão,
 * NÃO é diploma técnico e NÃO tem reconhecimento do MEC.
 * Conteúdo-base geral; especificação de modelo se confere no manual.
 */
import crypto from 'crypto';
import { isPostgresEnabled, query } from './pg.js';
import { ensurePlatformSchema } from './platformStore.js';
import type { EscolaProgressItem } from './escolaProgressStore.js';
import { LESSON_DEEP, type LessonDeep } from './courseDeep.js';
import { schematicsForLesson, type CourseSchematic } from './courseSchematics.js';

export type { CourseSchematic };

export type { LessonDeep };

export type CourseLesson = { id: string; title: string; minutes: number; body: string[]; checklist: string[];
  difficulty?: string; tip?: string; scene?: string; deep?: LessonDeep;
  readingMinutes?: number; practiceMinutes?: number;
  schematics?: CourseSchematic[]; schematicMinutes?: number };
export type CourseModule = { title: string; lessons: CourseLesson[] };
export type FreeCourse = {
  id: string; title: string; system: string; objective: string; audience: string;
  hours: number; totalMinutes?: number; prerequisite: string; published: boolean; modules: CourseModule[];
};

const L = (id: string, title: string, minutes: number, body: string[], checklist: string[]): CourseLesson =>
  ({ id: `curso:${id}`, title, minutes, body, checklist });

export const FREE_COURSES: FreeCourse[] = [
  {
    id: 'eletrica-injecao-scanner', title: 'Elétrica, injeção e diagnóstico com scanner',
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
          ['Ao terminar, registre a causa confirmada, o que resolveu, custo e tempo reais. É esse fechamento que alimenta a memória da oficina e as lições da Universidade.',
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
        L('freios-5', 'Prova e peça velha', 60,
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

export const courseLessonIds = (c: FreeCourse) => c.modules.flatMap((m) => m.lessons.map((l) => l.id));
export const allCourseLessonIds = () => new Set(FREE_COURSES.flatMap(courseLessonIds));

/** Dificuldade comum + dica de bancada + cena do diagrama interativo, por lição. */
export const LESSON_EXTRA: Record<string, { difficulty: string; tip: string; scene: string }> = {
  'curso:eletrica-1': { scene: 'motor', difficulty: 'Medir só na bateria e achar que está tudo bem; a queda mora no caminho.', tip: 'Ponta no borne, não no terminal solto: borne sujo também é resistência.' },
  'curso:eletrica-2': { scene: 'motor', difficulty: 'Conector que parece encaixado mas está com pino recuado.', tip: 'Puxe fio a fio com leveza: fio que sai denuncia o pino.' },
  'curso:eletrica-3': { scene: 'motor', difficulty: 'Apagar o código antes de salvar freeze frame e condição.', tip: 'Foto da tela do scanner antes de qualquer apagamento.' },
  'curso:eletrica-4': { scene: 'motor', difficulty: 'Condenar sensor sem conferir alimentação e massa dele.', tip: 'Sem 5V/12V e massa bons, nenhum sensor trabalha direito.' },
  'curso:eletrica-5': { scene: 'motor', difficulty: 'Pular o barato por pressa e orçar a peça cara.', tip: 'Checklist de causas baratas leva minutos e salva o orçamento.' },
  'curso:eletrica-6': { scene: 'motor', difficulty: 'Fechar caso sem registrar a causa real.', tip: 'Trinta segundos de registro viram lição para a rede inteira.' },
  'curso:freios-1': { scene: 'freio', difficulty: 'Trocar pastilha sem medir disco e sem foto.', tip: 'Paquímetro na foto, ao lado da pastilha: prova visual imediata.' },
  'curso:freios-2': { scene: 'freio', difficulty: 'Completar fluido sem descobrir por que baixou.', tip: 'Nível baixo é sintoma, não diagnóstico.' },
  'curso:freios-3': { scene: 'freio', difficulty: 'Cubo sujo e pino seco: freio volta fazendo ruído.', tip: 'Limpeza e lubrificação certa valem tanto quanto a peça nova.' },
  'curso:freios-4': { scene: 'freio', difficulty: 'Sangria fora da ordem do manual deixa ar escondido.', tip: 'Pedal firme se prova no teste, não na esperança.' },
  'curso:freios-5': { scene: 'freio', difficulty: 'Jogar a peça velha fora sem etiqueta nem destino.', tip: 'Etiqueta na hora da retirada, não no fim do dia.' },
  'curso:susp-1': { scene: 'suspensao', difficulty: 'Procurar ruído sem reproduzir a condição dele.', tip: 'Cliente no banco do passageiro ajuda a confirmar o barulho.' },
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
  'curso:recep-3': { scene: 'recepcao', difficulty: 'Gravar placa/rosto sem consentimento.', tip: 'Consentimento registrado antes da câmera.' },
  'curso:recep-4': { scene: 'recepcao', difficulty: 'Vídeo longo sem mostrar a prova.', tip: 'Multímetro, folga ou pastilha no fim: prova na tela.' },
  'curso:recep-5': { scene: 'recepcao', difficulty: 'Legenda com placa ou dado do cliente.', tip: 'Modelo, defeito e cidade vendem sem expor ninguém.' },
};

/**
 * Carga horária honesta, calculada do conteúdo real:
 * leitura (palavras do texto ÷ 110 palavras/min de estudo, arredondado
 * para cima em blocos de 5) + prática guiada de cada lição
 * + estudo de cada esquema interativo (8 min, uma vez por curso)
 * + avaliação de seção (10 min cada) + prova final (15 min).
 * Nada de minuto inventado: seção curta mostra tempo curto.
 */
export const SECTION_EXAM_MINUTES = 10;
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
  const modules = c.modules.map((m) => ({
    ...m,
    lessons: m.lessons.map((l) => {
      const deep = LESSON_DEEP[l.id];
      const readingMinutes = lessonReadingMinutes(l);
      const practiceMinutes = deep?.practiceMinutes ?? 0;
      const schematics = schematicsForLesson(l.id);
      // Esquema repetido no mesmo curso (revisão) não conta carga de novo.
      const schematicMinutes = schematics.reduce((sum, sc) => {
        if (countedSchematics.has(sc.id)) return sum;
        countedSchematics.add(sc.id);
        return sum + sc.minutes;
      }, 0);
      return { ...l, ...(LESSON_EXTRA[l.id] || {}), deep, schematics, schematicMinutes,
        readingMinutes, practiceMinutes,
        minutes: readingMinutes + practiceMinutes + schematicMinutes };
    }),
  }));
  const totalMinutes = modules.reduce((sum, m) =>
    sum + m.lessons.reduce((s2, l) => s2 + l.minutes, 0), 0)
    + modules.length * SECTION_EXAM_MINUTES + FINAL_EXAM_MINUTES;
  return { ...c, modules, totalMinutes, hours: Math.round(totalMinutes / 6) / 10 };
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
  courseTitle: string; hours: number; issuedAt: string; workshopId: string;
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
  return FREE_COURSES
    .map((c) => {
      const { hours: _ignoredHours, ...override } = overrides[c.id] || {};
      return enrichCourse({ ...c, ...override, id: c.id, modules: c.modules });
    })
    .filter((c) => includeHidden || c.published);
}

export async function updateCourse(courseId: string, patch: Partial<FreeCourse>): Promise<FreeCourse | null> {
  if (!FREE_COURSES.some((c) => c.id === courseId)) return null;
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

/** Emite (ou devolve) certificado: lições concluídas + prova final aprovada (nota ≥ 60). */
export async function issueCertificates(
  email: string, name: string, workshopId: string, progress: EscolaProgressItem[],
  finalPassedCourseIds?: Set<string>
): Promise<CourseCertificate[]> {
  const done = new Set(progress.filter((p) => p.completedAt).map((p) => p.lessonId));
  const courses = await listCourses(true);
  const certs: CourseCertificate[] = [];
  // Certificado já emitido só aparece com a prova final aprovada.
  // Legado emitido antes dessa regra (só por concluir aulas) fica
  // fora da tela até o aluno aprovar na final; a verificação pública
  // do código antigo continua respondendo, sem apagar o registro.
  const finalOk = (courseId: string) => !finalPassedCourseIds || finalPassedCourseIds.has(courseId);
  if (await ensureSchema()) {
    const r = await query(
      `SELECT code,name,course_id,course_title,hours,issued_at FROM heniza_course_certificates WHERE email=$1`,
      [email.toLowerCase()]);
    if (r) for (const p of r.rows as any[]) if (finalOk(p.course_id)) certs.push({ code: p.code, email: email.toLowerCase(),
      name: p.name, courseId: p.course_id, courseTitle: p.course_title, hours: Number(p.hours),
      issuedAt: new Date(p.issued_at).toISOString(), workshopId });
  } else {
    for (const c of global.__henizaCourseCerts ?? [])
      if (c.email === email.toLowerCase() && finalOk(c.courseId)) certs.push(c);
  }
  for (const course of courses) {
    if (certs.some((c) => c.courseId === course.id)) continue;
    if (finalPassedCourseIds && !finalPassedCourseIds.has(course.id)) continue;
    const ids = courseLessonIds(course);
    if (!ids.length || !ids.every((id) => done.has(id))) continue;
    const issuedAt = progress.filter((p) => ids.includes(p.lessonId) && p.completedAt)
      .map((p) => p.completedAt as string).sort().slice(-1)[0] || new Date().toISOString();
    const code = 'UNI-' + crypto.createHash('sha256')
      .update(`heniza-universidade-v1:${email.toLowerCase()}:${course.id}:${issuedAt}`)
      .digest('hex').slice(0, 12).toUpperCase();
    const cert: CourseCertificate = { code, email: email.toLowerCase(), name: name || 'Aluno',
      courseId: course.id, courseTitle: course.title, hours: course.hours, issuedAt, workshopId };
    if (await ensureSchema()) {
      const r = await query(
        `INSERT INTO heniza_course_certificates (code,email,name,course_id,course_title,hours,workshop_id,issued_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (email, course_id) DO NOTHING
         RETURNING code,name,course_id,course_title,hours,issued_at`,
        [code, cert.email, cert.name, course.id, course.title, course.hours, workshopId, issuedAt]);
      if (r && !r.rows[0]) {
        const prev = await query(
          `SELECT code,name,course_id,course_title,hours,issued_at FROM heniza_course_certificates
           WHERE email=$1 AND course_id=$2`, [cert.email, course.id]);
        if (prev?.rows[0]) { const p: any = prev.rows[0];
          certs.push({ ...cert, code: p.code, name: p.name, courseTitle: p.course_title,
            hours: Number(p.hours), issuedAt: new Date(p.issued_at).toISOString() }); continue; }
      }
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

/** Verificação pública: só dados mínimos do certificado. */
export async function verifyCertificate(code: string) {
  const clean = String(code || '').trim().toUpperCase().slice(0, 40);
  if (!/^UNI-[A-F0-9]{12}$/.test(clean)) return null;
  if (await ensureSchema()) {
    const r = await query(
      `SELECT code,name,course_title,hours,issued_at FROM heniza_course_certificates WHERE code=$1`, [clean]);
    if (r?.rows[0]) { const p: any = r.rows[0];
      return { code: p.code, name: p.name, courseTitle: p.course_title, hours: Number(p.hours),
        issuedAt: new Date(p.issued_at).toISOString() }; }
    if (r) return null;
  }
  const found = (global.__henizaCourseCerts ?? []).find((c) => c.code === clean);
  return found ? { code: found.code, name: found.name, courseTitle: found.courseTitle,
    hours: found.hours, issuedAt: found.issuedAt } : null;
}
