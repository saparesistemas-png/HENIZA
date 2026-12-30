/**
 * Check de verdade da HENIZA EDUCA — roda no lint/build e falha alto.
 *
 * Garante, antes de publicar:
 *  1. Toda seção de todo curso tem ilustração registrada por identidade
 *     (courseId + slug da seção) e o motivo existe — nada de arte
 *     repetida/errada por fallback de índice.
 *  2. Nenhuma entrada de ilustração sobra apontando para seção que não
 *     existe mais (renomear seção exige renomear a chave).
 *  3. Todo `model3d` apontado em LESSON_EXTRA está registrado no motor
 *     3D (Lesson3D) — botão de 3D só aparece se funciona.
 *  4. Todo esquemático ligado a lição existe e seus nós/arestas fecham
 *     (aresta para nó inexistente falha aqui, não na tela do aluno).
 *  5. A lista "em reconstrução" só contém cursos reais e nunca o OficIA.
 */
import { existsSync, readFileSync, statSync } from 'fs';
import { join } from 'path';
import {
  COMPLETE_COURSE, MECHANIC_COURSE, GESTAO_COURSE, MUSIC_COURSE, PAINT_COURSE, PHOTO_COURSE, THEORY_COURSE,
  EMBROIDERY_COURSE, CROCHET_COURSE, IA_BASIC_COURSE, IA_MID_COURSE,
  IA_ADV_COURSE, ESTETICA_COURSE, VIOLAO_COURSE, CAVAQUINHO_COURSE,
  PIANO_COURSE, VIOLA_COURSE, LESSON_EXTRA, enrichCourse,
} from '../api/_lib/courseCatalog';
import { COURSE_SCHEMATICS, LESSON_SCHEMATICS } from '../api/_lib/courseSchematics';
import { REBUILDING_COURSE_IDS } from '../api/_lib/courseStatus';
import {
  illustrationForSection, illustrationSvg, illustrationSectionSlugs,
  illustrationCourseIds, sectionSlug,
} from '../src/services/courseIllustrations';
import { lesson3DModel, lesson3DModelKeys } from '../src/components/Lesson3D';

const COURSES = [
  COMPLETE_COURSE, MECHANIC_COURSE, GESTAO_COURSE, MUSIC_COURSE, THEORY_COURSE, PAINT_COURSE, PHOTO_COURSE,
  EMBROIDERY_COURSE, CROCHET_COURSE, IA_BASIC_COURSE, IA_MID_COURSE,
  IA_ADV_COURSE, ESTETICA_COURSE, VIOLAO_COURSE, CAVAQUINHO_COURSE,
  PIANO_COURSE, VIOLA_COURSE,
];

const errors: string[] = [];
const courseIds = new Set(COURSES.map((c) => c.id));

for (const raw of COURSES) {
  const course = enrichCourse(raw);
  const seenSlugs = new Set<string>();
  course.modules.forEach((mod, mi) => {
    const slug = sectionSlug(mod.title);
    if (seenSlugs.has(slug)) errors.push(`${course.id}: slug de seção duplicado "${slug}".`);
    seenSlugs.add(slug);
    try {
      const spec = illustrationForSection(course.id, mod.title, mi);
      const svg = illustrationSvg(spec);
      if (!svg.includes('<svg') || svg.length < 200) {
        errors.push(`${course.id} · ${slug}: SVG da ilustração veio vazio/curto demais.`);
      }
      // Arte realista: o arquivo em public/ precisa existir e carregar
      // JPEG embutido de verdade — nada de moldura sem foto.
      if (spec.image) {
        const file = join(process.cwd(), 'public', spec.image);
        if (!existsSync(file)) {
          errors.push(`${course.id} · ${slug}: arte realista não existe em public${spec.image}.`);
        } else if (statSync(file).size < 10000
          || !readFileSync(file, 'utf8').includes('data:image/jpeg')) {
          errors.push(`${course.id} · ${slug}: arte realista em public${spec.image} sem JPEG embutido.`);
        }
      }
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
  });
  for (const slug of illustrationSectionSlugs(course.id)) {
    if (!seenSlugs.has(slug)) {
      errors.push(`${course.id}: ilustração registrada para seção inexistente "${slug}" (renomeou a seção? renomeie a chave).`);
    }
  }
}
for (const id of illustrationCourseIds()) {
  if (!courseIds.has(id)) errors.push(`Ilustrações registradas para curso inexistente: ${id}.`);
}

for (const [lessonId, extra] of Object.entries(LESSON_EXTRA)) {
  if (extra.model3d && !lesson3DModel(extra.model3d)) {
    errors.push(`${lessonId}: model3d "${extra.model3d}" não registrado no Lesson3D (registrados: ${lesson3DModelKeys().join(', ')}).`);
  }
}

for (const [lessonId, ids] of Object.entries(LESSON_SCHEMATICS)) {
  for (const id of ids) {
    if (!COURSE_SCHEMATICS[id]) errors.push(`${lessonId}: esquemático "${id}" não existe.`);
  }
}
for (const schematic of Object.values(COURSE_SCHEMATICS)) {
  const nodeIds = new Set(schematic.nodes.map((n) => n.id));
  if (nodeIds.size !== schematic.nodes.length) {
    errors.push(`Esquemático ${schematic.id}: id de nó duplicado.`);
  }
  for (const edge of schematic.edges) {
    if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) {
      errors.push(`Esquemático ${schematic.id}: aresta ${edge.from}→${edge.to} aponta para nó inexistente.`);
    }
  }
}

for (const id of REBUILDING_COURSE_IDS) {
  if (!courseIds.has(id)) errors.push(`courseStatus: curso em reconstrução inexistente: ${id}.`);
  if (id === COMPLETE_COURSE.id) errors.push('courseStatus: OficIA não pode estar em reconstrução.');
}

if (errors.length) {
  console.error(`\n✗ check-educa: ${errors.length} problema(s) de verdade/infra EDUCA:`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log(
  `✓ check-educa: ${COURSES.length} cursos, `
  + `${COURSES.reduce((sum, c) => sum + c.modules.length, 0)} seções com ilustração por identidade, `
  + `modelos 3D [${lesson3DModelKeys().join(', ')}], `
  + `${Object.keys(COURSE_SCHEMATICS).length} esquemáticos íntegros.`,
);
