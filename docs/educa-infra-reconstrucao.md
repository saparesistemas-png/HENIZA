# EDUCA — infra da reconstrução (Onda 0, 2026-12-22)

Base para as ondas 1–5 reconstruírem cada curso ao padrão OficIA sem
código de tela novo. Regra da casa: **não mostre função que ainda não
funciona** — registro sem uso não aparece; uso sem registro não aparece.

## 1. Modelo 3D animado (`src/components/Lesson3D.tsx`)

Motor Canvas 2D próprio (custo zero): girar, zoom, separar peças,
raio-X, funcionamento animado, pontos numerados tocáveis.

Registrar modelo novo:

1. Monte um `Lesson3DModel` com **chave livre** (`'piano'`, `'camera'`,
   `'bastidor'`, `'rede-neural'`, `'sala-clinica'`…), peças com
   primitivas `box | cyl | disc | sphere | torus | cone | helix | line`
   (`line` = tubo/cabo/corda entre dois pontos `a`→`b` com raio `r`).
2. Cada peça visível leva **rótulo próprio** `label: { name, where, fn,
   difficulty, tip }` + `anchor` do ponto numerado. Peça sem rótulo é
   casca/estrutura (some no raio-X se `shell: true`).
3. Animação é **declarativa por peça ou por forma**, campo `anim`:
   - `{ kind: 'move', axis: 'y', amp: 0.1, speed: 2.6 }` vai-e-vem;
     `mode: 'pulse'` para apertar/soltar; `phase` alterna formas
     (pistões, teclas do piano).
   - `{ kind: 'spin', axis: 'z', speed: 0.9, center: [x,y,z] }` giro
     próprio (disco, ventoinha, tampa com dobradiça fora do centro).
   - `{ kind: 'compress', amount: 0.16, speed: 2.6 }` mola/fole
     (helix, box, cyl).
4. `registerLesson3DModel(modelo)` — no próprio arquivo (embutido) ou
   num módulo importado pelo AVA.
5. Ligue a lição em `api/_lib/courseCatalog.ts`:
   `LESSON_EXTRA['curso:minha-licao'] = { model3d: 'piano', difficulty, tip }`.
   O AVA mostra o painel na seção (pareado com a cena fotográfica como
   vista alternativa, ou avulso ao lado da ilustração). Uma vez por
   curso; com cena na mesma lição não soma minutos, sem cena conta
   5 min de estudo.

## 2. Esquemático interativo (`api/_lib/courseSchematics.ts` + `src/components/CourseSchematic.tsx`)

1. Entrada em `COURSE_SCHEMATICS` com **`kind` livre** (`'sinal'`,
   `'harmonia'`, `'exposicao'`, `'ponto'`, `'agente'`, `'esterilizacao'`…).
2. Arestas com `kind` livre + **`edgeKinds`** no próprio esquemático
   declarando rótulo/cor de cada tipo (ex.:
   `audio: { label: 'áudio', color: '#E879F9' }`). Sem declaração:
   padrões conhecidos ou neutro com o nome.
3. Nó com `glyph` livre. Glifos de área já existem (`note`, `keyboard`,
   `mixer`, `speaker`, `mic`, `palette`, `brush`, `camera`, `lens`,
   `hoop`, `needle`, `yarn`, `chip`, `database`, `shield`, `cross`,
   `person`, `document`, `chart`, `clock`, `money`, `sun` + os
   automotivos). Novo: `registerSchematicGlyph('nome', fn)` em
   `CourseSchematic.tsx`. Desconhecido = caixa com a inicial do nó.
4. Ligue em `LESSON_SCHEMATICS` (id da lição → ids). Uma vez por curso.

## 3. Ilustração por identidade (`src/services/courseIllustrations.ts`)

Chave = **courseId + slug do título real da seção**
(`sectionSlug(titulo)`). Sem fallback por índice/módulo e sem arte
genérica: faltando entrada ou motivo, **o build falha**
(`scripts/check-educa.ts`, dentro de `pnpm run lint`) e o runtime
lança erro nomeando curso/seção.

Registrar: entrada em `ENTRIES[courseId]['slug-da-secao']` =
`[motivo, título, legenda, ponto1, ponto2, ponto3]`, com motivo
existente em `MOTIFS` ou motivo novo desenhado com os helpers do
arquivo. Renomear seção no catálogo = renomear a chave (o check aponta
entrada órfã e seção sem arte).

## 4. Verdade pública (`api/_lib/courseStatus.ts`)

`REBUILDING_COURSE_IDS` é a fonte única do selo **“em reconstrução”**
(EducaHome, introduções, páginas das filhas, cabeçalho no AVA).
Introdução gratuita e acesso de aluno matriculado nunca são escondidos.
Quando a onda de um curso entrar **e for verificada**, retire o id da
lista no mesmo commit.

## 5. Apostila

Marca d'água do H é silhueta única a GS05 (95% transparente de
verdade, uma passada). Ilustração da seção entra pela identidade
acima; confira as páginas renderizadas olhando (não só o texto).
