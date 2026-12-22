import type {
  Lesson3DModel, Lesson3DPart, Lesson3DPartLabel, Lesson3DShape, V3,
} from './Lesson3D';

/**
 * Modelos 3D da Art manual (Onda 3 da reconstrução EDUCA): bastidor
 * com agulha furando e fio, flor em haste/margarida/cheio/nó, grade
 * de ponto cruz, acabamento explodido; novelo e agulha de crochê,
 * laçada animada, square explodindo em carreiras e esfera de
 * amigurumi. 100% código, custo zero, modelo didático.
 */
const L = (name: string, where: string, fn: string, difficulty: string, tip: string): Lesson3DPartLabel =>
  ({ name, where, fn, difficulty, tip });

const line = (a: V3, b: V3, r = 0.03): Lesson3DShape => ({ k: 'line', a, b, r });

/** Aro + parafuso + tecido do bastidor (plano XY, frente +z). */
function bastidorParts(tecido = '#f7ead2'): Lesson3DPart[] {
  return [
    { label: L('Aro do bastidor', 'Em volta do tecido, com parafuso no topo', 'Segura o tecido esticado como pele de tambor para o ponto não enrugar', 'Apertar demais distorce a trama e o motivo encolhe ao sair do aro', 'Firme ao toque, sem repuxar: puxe as bordas com a mão espalmada, nunca um canto só'),
      color: '#b7793f', explode: [0, 0.55, 0.35], anchor: [-0.78, 0.78, 0.08],
      shapes: [
        { k: 'torus', c: [0, 0, 0], R: 1.06, r: 0.075, axis: 'z' },
        { k: 'box', c: [0, 1.22, 0], s: [0.3, 0.22, 0.16] },
        { k: 'cyl', c: [0, 1.42, 0], r: 0.07, h: 0.2, axis: 'y' },
      ] },
    { label: L('Tecido tenso', 'Dentro do aro, com margem sobrando atrás', 'Superfície estável que recebe risco e ponto sem deformar o desenho', 'Tecido frouxo enruga o ponto; malha que estica sem entretela deforma o motivo', 'Algodão de trama regular, testado em retalho lavado antes da peça boa'),
      color: tecido, explode: [0, 0, -0.45], anchor: [-0.72, -0.62, 0.05], shell: true,
      shapes: [{ k: 'cyl', c: [0, 0, -0.02], r: 1.02, h: 0.045, axis: 'z' }] },
  ];
}

/** Agulha de bordado furando (vai-e-vem em z) + fio saindo do olho. */
function agulhaFurando(x: number, y: number, corFio: string, nomeFio: string): Lesson3DPart[] {
  const anim = { kind: 'move' as const, axis: 'z' as const, amp: 0.34, speed: 2.6 };
  return [
    { label: L('Agulha de bordado', 'Atravessando o tecido no caminho do risco', 'Olho maior para a meada passar sem desfiar; ponta que fura sem rasgar a trama', 'Agulha grossa demais deixa furo visível; fina demais quebra no ponto cheio', 'Entre e saia na vertical do tecido: agulha inclinada desloca o ponto e entorta a fileira'),
      color: '#d7dee8', explode: [0.55, 0.75, 0.8], anchor: [x + 0.3, y + 0.62, 0.85],
      anim,
      shapes: [
        line([x + 0.34, y + 0.72, 0.95], [x, y, 0.12], 0.028),
        { k: 'cone', c: [x - 0.02, y - 0.05, 0.05], r: 0.032, h: 0.16, axis: 'z' },
        { k: 'torus', c: [x + 0.36, y + 0.78, 1.0], R: 0.075, r: 0.02, axis: 'x' },
      ] },
    { label: L(nomeFio, 'Saindo do olho da agulha, com sobra para trabalhar', 'Fios separáveis da meada: 2–3 para contorno, mais para preenchimento cheio', 'Fio longo demais enrosca, desfia e dá nó; curto demais obriga arremate no meio do motivo', 'Trabalhe com fio de um palmo e meio e separe os fios um a um, sem puxar o bolo'),
      color: corFio, explode: [0.9, 0.9, 0.6], anchor: [x + 0.72, y + 1.05, 0.9],
      anim,
      shapes: [
        line([x + 0.36, y + 0.78, 1.0], [x + 0.78, y + 1.12, 0.92], 0.026),
        line([x + 0.78, y + 1.12, 0.92], [x + 1.12, y + 0.95, 0.7], 0.026),
        line([x + 1.12, y + 0.95, 0.7], [x + 1.28, y + 0.55, 0.45], 0.026),
      ] },
  ];
}

/** Segmentos de ponto atrás seguindo uma curva (contorno contínuo). */
function pontoAtras(pts: Array<[number, number]>, z = 0.06): Lesson3DShape[] {
  const out: Lesson3DShape[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    out.push(line([pts[i][0], pts[i][1], z], [pts[i + 1][0], pts[i + 1][1], z], 0.035));
  }
  return out;
}

const bastidorPonto: Lesson3DModel = {
  key: 'bastidor-ponto',
  title: 'Bastidor em 3D — agulha furando, fio e ponto atrás',
  hint: 'Arraste para girar, pinça para zoom, toque nos números. A agulha fura sobe-e-desce: repare que ela volta sempre ao fim do ponto anterior. Separe as peças para ver aro, tecido e fio.',
  note: 'Modelo didático do gesto do ponto, não de uma peça específica.',
  parts: [
    ...bastidorParts(),
    { label: L('Ponto atrás (contorno)', 'Sobre o risco, formando linha contínua sem buraco', 'Contorno firme de desenho, letra e detalhe: a agulha volta ao fim do ponto anterior', 'Ponto longo em curva quebra a curva em retas; apertar repuxa o tecido', 'Curva pede ponto curto, reta aceita ponto um pouco maior, tensão só encostada'),
      color: '#e11d48', explode: [0, -0.15, 0.55], anchor: [-0.15, -0.32, 0.12],
      shapes: pontoAtras([[-0.72, -0.45], [-0.45, -0.18], [-0.18, -0.3], [0.08, -0.05], [0.3, 0.18], [0.52, 0.12], [0.68, 0.38]]) },
    { label: L('Alinhavo (guia)', 'Fileira de entradas e saídas regulares ao lado do contorno', 'Marca guia, segura camada, franze e também vira contorno rústico de propósito', 'Ponto e espaço irregulares denunciam pressa; apertado demais franze sem querer', 'Mesmo comprimento de ponto e de espaço: regularidade é o acabamento do alinhavo'),
      color: '#0ea5e9', explode: [0, -0.45, 0.4], anchor: [-0.55, -0.72, 0.12],
      shapes: [
        line([-0.78, -0.72, 0.06], [-0.55, -0.72, 0.06], 0.032),
        line([-0.38, -0.72, 0.06], [-0.15, -0.72, 0.06], 0.032),
        line([0.02, -0.72, 0.06], [0.25, -0.72, 0.06], 0.032),
        line([0.42, -0.72, 0.06], [0.65, -0.72, 0.06], 0.032),
      ] },
    ...agulhaFurando(0.3, 0.18, '#e11d48', 'Meada no olho da agulha'),
    { label: L('Arremate pelo avesso', 'Atrás do tecido, por baixo dos pontos já feitos', 'Fecha a linha sem nó aparente na frente e sem volume que marque a peça', 'Nó grande atrás aparece na frente e incomoda em peça de uso', 'Passe a linha por baixo de três pontos do avesso e corte rente: firme e invisível'),
      color: '#f59e0b', explode: [-0.5, -0.6, -0.8], anchor: [-0.72, -0.45, -0.18],
      shapes: [
        line([-0.72, -0.45, -0.1], [-0.5, -0.35, -0.1], 0.03),
        line([-0.5, -0.35, -0.1], [-0.42, -0.52, -0.1], 0.03),
        { k: 'sphere', c: [-0.74, -0.47, -0.1], r: 0.055 },
      ] },
  ],
};

const bastidorFlor: Lesson3DModel = {
  key: 'bastidor-flor',
  title: 'Bastidor em 3D — haste, margarida, ponto cheio e nó francês',
  hint: 'Arraste para girar e toque nos números: caule em cordão, pétalas em alça, pétala preenchida em cheio e centro em nó. Separe as peças para ver cada ponto isolado.',
  note: 'Modelo didático dos quatro pontos da flor, não de uma peça específica.',
  parts: [
    ...bastidorParts(),
    { label: L('Ponto haste (caule)', 'Subindo em curva do canto inferior até a flor', 'Caule e linha inclinada com efeito de cordão: a linha fica sempre do mesmo lado da agulha', 'Linha mudando de lado torce o cordão e o caule perde a elegância', 'Pontos curtos e regulares, inclinação constante, sem apertar até repuxar'),
      color: '#16a34a', explode: [-0.45, -0.35, 0.45], anchor: [-0.42, -0.35, 0.12],
      shapes: pontoAtras([[-0.62, -0.78], [-0.48, -0.5], [-0.36, -0.22], [-0.24, 0.05], [-0.12, 0.3]], 0.07) },
    { label: L('Margarida (pétalas em alça)', 'Ao redor do centro da flor, presas na ponta', 'Pétala e folha com alça de linha fixada por um pontinho na ponta', 'Alça esmagada perde o relevo; alças desiguais deformam a flor', 'Meça a alça pelo risco e só encoste, sem achatar na fixação'),
      color: '#fb7185', explode: [0.15, 0.55, 0.6], anchor: [0.42, 0.78, 0.14],
      shapes: Array.from({ length: 7 }, (_, i): Lesson3DShape => {
        const a = (i / 7) * Math.PI * 2;
        return { k: 'disc', c: [0.05 + Math.cos(a) * 0.3, 0.52 + Math.sin(a) * 0.3, 0.08], r: 0.14, hole: 0.055, t: 0.05, axis: 'z' };
      }) },
    { label: L('Nó francês (centro)', 'No meio da flor, em relevo', 'Centro de flor, olho e textura: linha enrolada na agulha e assentada segurando o enrolado', 'Voltas demais viram bolota que enrosca e solta; puxar sem segurar desfaz no avesso', 'Uma ou duas voltas, dedo segurando até a agulha passar inteira'),
      color: '#facc15', explode: [0.05, 0.3, 0.95], anchor: [0.05, 0.52, 0.2],
      shapes: [
        { k: 'sphere', c: [0.05, 0.52, 0.13], r: 0.11 },
        { k: 'sphere', c: [-0.08, 0.44, 0.11], r: 0.07 },
        { k: 'sphere', c: [0.18, 0.45, 0.11], r: 0.07 },
      ] },
    { label: L('Ponto cheio (folha preenchida)', 'Folha ao lado do caule, preenchida borda a borda', 'Superfície lisa de forma pequena, com pontos encostados seguindo o comprimento da folha', 'Buraco de tecido aparecendo ou degrau de ponto sobreposto', 'Contorne antes com ponto atrás e siga a direção da forma, sem cruzar linha por cima'),
      color: '#22c55e', explode: [0.55, -0.4, 0.5], anchor: [0.52, -0.38, 0.14],
      shapes: Array.from({ length: 6 }, (_, i): Lesson3DShape =>
        line([0.22 + i * 0.045, -0.62 + i * 0.055, 0.07], [0.62 + i * 0.02, -0.3 + i * 0.045, 0.07], 0.04)) },
    ...agulhaFurando(0.35, 0.72, '#fb7185', 'Meada rosa da pétala'),
  ],
};

const bastidorPontoCruz: Lesson3DModel = {
  key: 'bastidor-ponto-cruz',
  title: 'Ponto cruz em 3D — grade, cruzes no mesmo sentido e avesso',
  hint: 'Gire para ver a grade e o avesso atrás. Todas as cruzes têm a mesma perna por cima. Separe as peças para isolar grade, cruzes e caminho da linha no avesso.',
  note: 'Modelo didático da grade contável, não de um gráfico específico.',
  parts: [
    ...bastidorParts('#fdf6e3'),
    { label: L('Grade contável (étamine)', 'Tecido de casas visíveis dentro do aro', 'Cada casa da grade recebe um X: a grade é o mapa que o gráfico manda seguir', 'Contar errado uma casa desloca o desenho inteiro', 'Ache o centro do gráfico e do tecido antes do primeiro ponto e marque a cada dez casas'),
      color: '#c9a06c', explode: [0, 0, -0.15], anchor: [-0.82, 0.55, 0.1], shell: true,
      shapes: [
        ...Array.from({ length: 9 }, (_, i): Lesson3DShape => line([-0.8 + i * 0.2, -0.8, 0.03], [-0.8 + i * 0.2, 0.8, 0.03], 0.012)),
        ...Array.from({ length: 9 }, (_, i): Lesson3DShape => line([-0.8, -0.8 + i * 0.2, 0.03], [0.8, -0.8 + i * 0.2, 0.03], 0.012)),
      ] },
    { label: L('Cruzes com a mesma perna por cima', 'Motivo pequeno no centro da grade', 'Superfície uniforme: a diagonal que desce fica por cima em todos os X da peça', 'Perna trocada no meio muda o brilho e parece mancha na luz', 'Meias cruzes na ida, complete na volta: ritmo e tensão iguais na fileira inteira'),
      color: '#dc2626', explode: [0, 0.1, 0.6], anchor: [0.1, 0.1, 0.16],
      shapes: [[-0.3, 0.3], [-0.1, 0.3], [0.1, 0.3], [-0.2, 0.1], [0, 0.1], [0.2, 0.1], [-0.3, -0.1], [0.1, -0.1], [-0.1, -0.3], [0.1, -0.3]]
        .flatMap(([cx, cy]): Lesson3DShape[] => [
          line([cx - 0.08, cy - 0.08, 0.07], [cx + 0.08, cy + 0.08, 0.07], 0.034),
          line([cx - 0.08, cy + 0.08, 0.1], [cx + 0.08, cy - 0.08, 0.1], 0.034),
        ]) },
    { label: L('Centro marcado', 'Cruzamento das dobras no meio do tecido', 'Referência que faz o desenho caber com margem igual dos lados', 'Começar pelo canto sem achar o centro e descobrir tarde que não cabe', 'Dobre ao meio nos dois sentidos e marque com alfinete ou alinhavo leve'),
      color: '#2563eb', explode: [-0.6, 0.6, 0.45], anchor: [0, 0, 0.14],
      shapes: [
        line([-0.14, 0, 0.12], [0.14, 0, 0.12], 0.02),
        line([0, -0.14, 0.12], [0, 0.14, 0.12], 0.02),
      ] },
    { label: L('Avesso sem travessia', 'Atrás da grade, conduzido por baixo dos pontos', 'Caminho da linha que não atravessa área clara nem cria nó aparente', 'Travessia atrás de área clara aparece por transparência na frente', 'Conduza por trás dos pontos feitos ou arremate e recomece perto'),
      color: '#f59e0b', explode: [0.4, -0.55, -0.85], anchor: [0.3, -0.3, -0.16],
      shapes: [
        line([-0.3, 0.3, -0.09], [-0.1, 0.3, -0.09], 0.026),
        line([-0.1, 0.3, -0.09], [0.1, 0.3, -0.09], 0.026),
        line([-0.2, 0.1, -0.09], [0.2, 0.1, -0.09], 0.026),
        line([-0.1, -0.3, -0.09], [0.1, -0.3, -0.09], 0.026),
      ] },
    ...agulhaFurando(0.2, 0.1, '#dc2626', 'Meada vermelha do motivo'),
  ],
};

const bastidorAcabamento: Lesson3DModel = {
  key: 'bastidor-acabamento',
  title: 'Acabamento em 3D — frente, margem virada, forro e fechamento',
  hint: 'Separe as peças: frente bordada, margem franzida atrás, forro e aro de exposição. Gire para conferir o avesso que o cliente também julga.',
  note: 'Modelo didático do fechamento, não de uma peça específica.',
  parts: [
    ...bastidorParts(),
    { label: L('Frente bordada e passada', 'Motivo centralizado dentro do aro, com respiro', 'O que a foto promete e a mão entrega: cor, centro e tensão conferidos de longe', 'Motivo encostado no aro ou fora do centro descoberto depois do corte', 'Centralize e confira de longe antes de cortar qualquer excesso de tecido'),
      color: '#e11d48', explode: [0, 0, 0.65], anchor: [0, 0.25, 0.16],
      shapes: [
        ...pontoAtras([[-0.35, -0.35], [-0.2, -0.05], [-0.08, 0.22]], 0.08),
        ...Array.from({ length: 6 }, (_, i): Lesson3DShape => {
          const a = (i / 6) * Math.PI * 2;
          return { k: 'disc', c: [0.02 + Math.cos(a) * 0.2, 0.42 + Math.sin(a) * 0.2, 0.08], r: 0.1, hole: 0.04, t: 0.045, axis: 'z' };
        }),
        { k: 'sphere', c: [0.02, 0.42, 0.12], r: 0.08 },
      ] },
    { label: L('Margem virada e franzida atrás', 'Sobra de tecido dobrada para dentro do aro', 'Fecha o bastidor de exposição sem cola sobre o bordado e sem ponta solta', 'Cortar o excesso antes de centralizar perde a margem e o fechamento', 'Alinhavo de franzir atrás forma saquinho limpo; cola só no aro interno, se usar'),
      color: '#d9c7a7', explode: [0, -0.35, -0.7], anchor: [0.62, -0.62, -0.2],
      shapes: [
        { k: 'torus', c: [0, 0, -0.16], R: 0.88, r: 0.13, axis: 'z' },
        ...Array.from({ length: 8 }, (_, i): Lesson3DShape => {
          const a = (i / 8) * Math.PI * 2;
          return line([Math.cos(a) * 0.95, Math.sin(a) * 0.95, -0.2], [Math.cos(a) * 0.68, Math.sin(a) * 0.68, -0.24], 0.022);
        }),
      ] },
    { label: L('Forro de peça de uso', 'Tecido simples atrás, costurado na borda', 'Protege o avesso, esconde arremate e dá corpo a pano e peça de uso', 'Forro que solta tinta mancha a peça por trás na lavagem', 'Lave o forro antes de costurar e costure sem repuxar o bordado'),
      color: '#93c5fd', explode: [0, 0, -1.25], anchor: [-0.6, -0.6, -0.35],
      shapes: [{ k: 'cyl', c: [0, 0, -0.3], r: 0.94, h: 0.04, axis: 'z' }] },
    { label: L('Etiqueta e conferência final', 'Atrás da peça, junto do fechamento', 'Nome, cuidado de lavagem e prova de que ponta, alfinete e agulha foram conferidos', 'Entregar com agulha espetada ou alfinete esquecido na peça', 'Passe a mão pelo avesso e pelas bordas antes de embalar, sempre'),
      color: '#facc15', explode: [0.75, -0.75, -0.5], anchor: [0.45, -0.72, -0.28],
      shapes: [{ k: 'box', c: [0.45, -0.72, -0.26], s: [0.42, 0.2, 0.03], rz: -0.15 }] },
  ],
};

/** Novelo com voltas de fio (esfera + hélices) e ponta solta. */
function novelo(cx: number, cy: number, cz: number, r: number, cor: string): Lesson3DShape[] {
  return [
    { k: 'sphere', c: [cx, cy, cz], r },
    { k: 'helix', c: [cx, cy, cz], R: r * 0.98, r: r * 0.07, h: r * 1.7, turns: 6 },
    { k: 'helix', c: [cx, cy, cz], R: r * 0.9, r: r * 0.06, h: r * 1.5, turns: 5 },
  ];
}

const noveloAgulha: Lesson3DModel = {
  key: 'novelo-agulha',
  title: 'Crochê em 3D — novelo, agulha com gancho e amostra de tensão',
  hint: 'Arraste para girar e toque nos números: rótulo do fio, número da agulha e amostra medida decidem o tamanho da peça antes dela existir.',
  note: 'Modelo didático do kit, não de uma marca específica.',
  parts: [
    { label: L('Novelo e rótulo do fio', 'Ao lado da agulha, com a ponta saindo do centro', 'Rótulo diz composição, metragem, agulha sugerida e lote: a ficha de nascimento da peça', 'Comprar fio sem anotar lote e faltar no meio com tom diferente', 'Fotografe o rótulo e compre a peça inteira de uma vez, do mesmo lote'),
      color: '#f97316', explode: [-0.7, 0.25, 0.3], anchor: [-0.72, 0.35, 0.35],
      shapes: [
        ...novelo(-0.72, -0.05, 0, 0.62, '#f97316'),
        { k: 'box', c: [-0.72, -0.05, 0.55], s: [0.62, 0.34, 0.05], rz: 0.12 },
        line([-0.35, 0.35, 0.3], [0.15, 0.55, 0.35], 0.03),
        line([0.15, 0.55, 0.35], [0.55, 0.42, 0.3], 0.03),
      ] },
    { label: L('Agulha de crochê com gancho', 'Na mão que tece, ponta virada para a laçada', 'O gancho pesca o fio e atravessa a laçada; o número em milímetros manda no tamanho do ponto', 'Agulha fina demais para o fio racha a fibra e endurece a malha', 'Comece pela agulha do rótulo e ajuste meio número pela amostra, não pelo palpite'),
      color: '#c084fc', explode: [0.45, 0.8, 0.55], anchor: [0.85, 0.62, 0.35],
      anim: { kind: 'move', axis: 'x', amp: 0.09, speed: 2.2 },
      shapes: [
        line([-0.1, 0.28, 0.3], [0.95, 0.52, 0.3], 0.055),
        { k: 'cone', c: [1.08, 0.55, 0.3], r: 0.06, h: 0.22, axis: 'x' },
        { k: 'torus', c: [1.2, 0.62, 0.3], R: 0.09, r: 0.035, axis: 'z' },
        { k: 'cyl', c: [-0.28, 0.23, 0.3], r: 0.09, h: 0.34, axis: 'x' },
      ] },
    { label: L('Amostra de tensão medida', 'Quadrado tecido antes da peça, com régua por cima', 'Conta pontos e carreiras em 10 cm: é ela que transforma receita em tamanho real', 'Pular a amostra e a peça sair outro tamanho, com fio faltando ou sobrando', 'Teça maior que 10 cm, bloqueie como a peça e meça no meio, sem esticar'),
      color: '#2dd4bf', explode: [0.35, -0.65, 0.45], anchor: [0.45, -0.55, 0.25],
      shapes: [
        { k: 'box', c: [0.45, -0.55, 0], s: [1.15, 0.85, 0.07] },
        ...Array.from({ length: 5 }, (_, i): Lesson3DShape => line([-0.05, -0.85 + i * 0.16, 0.06], [0.95, -0.85 + i * 0.16, 0.06], 0.02)),
        ...Array.from({ length: 6 }, (_, i): Lesson3DShape => line([0.0 + i * 0.18, -0.92, 0.06], [0.0 + i * 0.18, -0.18, 0.06], 0.016)),
        { k: 'box', c: [0.45, -0.08, 0.12], s: [1.3, 0.13, 0.04] },
      ] },
    { label: L('Fio de trabalho com tensão da mão', 'Do novelo até a agulha, passando pelos dedos', 'A mão que segura o fio regula a tensão: é ela, e não a força, que iguala o ponto', 'Apertar cada ponto até a agulha não entrar na carreira seguinte', 'Fio deslizando com resistência leve e constante, ponto que a agulha atravessa sem briga'),
      color: '#fb923c', explode: [0.15, 0.55, 0.75], anchor: [0.3, 0.68, 0.4],
      shapes: [
        line([-0.4, 0.3, 0.35], [0.05, 0.72, 0.4], 0.028),
        line([0.05, 0.72, 0.4], [0.62, 0.6, 0.38], 0.028),
        line([0.62, 0.6, 0.38], [1.05, 0.55, 0.32], 0.028),
      ] },
  ],
};

const lacadaPonto: Lesson3DModel = {
  key: 'lacada-ponto',
  title: 'Laçada em 3D — correntinha, ponto baixo, meio alto e alto',
  hint: 'As laçadas se movem na agulha: conte quantas voltas cada ponto pede. Toque nos números para comparar altura, laçadas e correntinha de subida.',
  note: 'Modelo didático da anatomia do ponto, ampliado para enxergar a laçada.',
  parts: [
    { label: L('Correntinha de base', 'Fileira de elos sobre a qual a primeira carreira nasce', 'Fundação da peça plana: cada elo é um lugar de entrada da agulha', 'Correntinha apertada repuxa a base e a peça nasce menor que o resto', 'Teça a correntinha solta, com agulha meio número maior se a mão aperta'),
      color: '#38bdf8', explode: [0, -0.7, 0.2], anchor: [-0.7, -0.78, 0.15],
      shapes: Array.from({ length: 7 }, (_, i): Lesson3DShape =>
        ({ k: 'torus', c: [-0.9 + i * 0.3, -0.78, 0], R: 0.11, r: 0.038, axis: 'z' })) },
    { label: L('Ponto baixo', 'Primeiro ponto da fileira, o mais curto', 'Sem laçada inicial: entra, puxa, duas laçadas na agulha, fecha de uma vez', 'Esquecer de contar a correntinha de subida como ponto ou não, conforme a receita', 'Altura de 1 correntinha de subida; malha fechada, boa para amigurumi e cesto'),
      color: '#22c55e', explode: [-0.55, -0.1, 0.5], anchor: [-0.75, -0.35, 0.18],
      shapes: [
        { k: 'cyl', c: [-0.75, -0.5, 0], r: 0.09, h: 0.42, axis: 'y' },
        { k: 'torus', c: [-0.75, -0.26, 0], R: 0.1, r: 0.04, axis: 'x' },
      ] },
    { label: L('Ponto meio alto', 'Segundo ponto, altura do meio', 'Uma laçada, entra, puxa e fecha as três laçadas de uma vez', 'Fechar em duas etapas transforma meio alto em ponto alto torto', 'Altura de 2 correntinhas; textura macia para manta, touca e peça de vestir'),
      color: '#facc15', explode: [-0.1, 0.05, 0.6], anchor: [-0.25, -0.1, 0.18],
      shapes: [
        { k: 'cyl', c: [-0.25, -0.42, 0], r: 0.09, h: 0.58, axis: 'y' },
        { k: 'torus', c: [-0.25, -0.1, 0], R: 0.1, r: 0.04, axis: 'x' },
        line([-0.25, -0.28, 0.09], [-0.25, -0.62, 0.09], 0.03),
      ] },
    { label: L('Ponto alto', 'Terceiro ponto, o mais alto dos base', 'Uma laçada, entra, puxa, fecha duas, fecha duas: duas etapas', 'Ponto alto sem laçada vira nó; com laçada a mais vira ponto altíssimo sem querer', 'Altura de 3 correntinhas; rende rápido e desenha leque, square e renda'),
      color: '#f472b6', explode: [0.4, 0.2, 0.6], anchor: [0.35, 0.08, 0.18],
      shapes: [
        { k: 'cyl', c: [0.35, -0.36, 0], r: 0.09, h: 0.72, axis: 'y' },
        { k: 'torus', c: [0.35, 0.04, 0], R: 0.1, r: 0.04, axis: 'x' },
        line([0.35, -0.18, 0.09], [0.35, -0.55, 0.09], 0.03),
      ] },
    { label: L('Laçadas vivas na agulha', 'Voltas de fio esperando o fechamento do ponto', 'Contar laçadas é ler o ponto por dentro: 2 no baixo, 3 no meio alto e no alto', 'Perder a conta e fechar laçada a mais, criando ponto fantasma na contagem', 'Pare no meio do ponto e conte as voltas na agulha antes de fechar'),
      color: '#fb923c', explode: [0.75, 0.65, 0.7], anchor: [0.95, 0.45, 0.3],
      shapes: [0, 1, 2].map((i): Lesson3DShape => ({
        k: 'torus', c: [0.82 + i * 0.17, 0.42, 0.18], R: 0.13, r: 0.045, axis: 'x',
        anim: { kind: 'move', axis: 'x', amp: 0.05, speed: 2.4, phase: i * 1.1 },
      })) },
    { label: L('Agulha com gancho em movimento', 'Atravessando as laçadas da esquerda para a direita', 'Pesca o fio, gira levemente e atravessa sem rachar a fibra', 'Gancho virado para cima enrosca e desfia o fio a cada fechamento', 'Gancho virado para baixo ao atravessar: entra liso e não pesca fibra solta'),
      color: '#c084fc', explode: [0.3, 0.85, 0.4], anchor: [1.25, 0.5, 0.25],
      anim: { kind: 'move', axis: 'x', amp: 0.1, speed: 2.4 },
      shapes: [
        line([0.35, 0.42, 0.18], [1.35, 0.48, 0.18], 0.05),
        { k: 'cone', c: [1.46, 0.49, 0.18], r: 0.055, h: 0.2, axis: 'x' },
        { k: 'torus', c: [1.56, 0.56, 0.18], R: 0.08, r: 0.032, axis: 'z' },
      ] },
  ],
};

function carreiraSquare(half: number, z: number, cor: string): Lesson3DShape[] {
  const t = 0.13;
  return [
    { k: 'box', c: [0, half, z], s: [half * 2 + t, t, 0.09] },
    { k: 'box', c: [0, -half, z], s: [half * 2 + t, t, 0.09] },
    { k: 'box', c: [half, 0, z], s: [t, half * 2 + t, 0.09] },
    { k: 'box', c: [-half, 0, z], s: [t, half * 2 + t, 0.09] },
    ...[[half, half], [-half, half], [half, -half], [-half, -half]].map(([x, y]): Lesson3DShape =>
      ({ k: 'cyl', c: [x, y, z], r: 0.1, h: 0.12, axis: 'z' })),
  ];
}

const squareCarreiras: Lesson3DModel = {
  key: 'square-carreiras',
  title: 'Square em 3D — explodindo em carreiras, canto a canto',
  hint: 'Use "Separar peças" para explodir o square carreira por carreira: anel, leques, espaços e canto que faz a peça assentar plana.',
  note: 'Modelo didático do quadrado da vovó, não de uma receita específica.',
  parts: [
    { label: L('Anel inicial e primeira carreira', 'Centro do square, onde tudo começa', 'Anel mágico ou correntinhas fechadas recebem os primeiros grupos de pontos altos', 'Centro frouxo abre buraco no meio da peça depois de pronta', 'Feche o anel puxando a ponta e arremate escondendo no avesso dos pontos'),
      color: '#facc15', explode: [0, 0, 0.95], anchor: [0, 0, 0.2],
      shapes: [
        { k: 'torus', c: [0, 0, 0.12], R: 0.16, r: 0.055, axis: 'z' },
        ...carreiraSquare(0.3, 0.1, '#facc15'),
      ] },
    { label: L('Segunda carreira: grupos e espaços', 'Em volta da primeira, crescendo pelos cantos', 'Grupos de pontos altos separados por correntinhas criam o desenho vazado', 'Grupo no lugar errado fecha o espaço e entorta o crescimento', 'Trabalhe nos espaços, não nos pontos, salvo quando a receita mandar o contrário'),
      color: '#fb7185', explode: [0, 0, 0.55], anchor: [0.58, 0.58, 0.14],
      shapes: carreiraSquare(0.58, 0.05, '#fb7185') },
    { label: L('Terceira carreira: a peça ganha corpo', 'Anel externo que define o tamanho do square', 'Cada carreira soma a mesma altura dos quatro lados: é a conta que mantém o quadrado', 'Tensão apertando no fim da carreira deixa um lado menor que os outros', 'Confira os quatro lados com a fita antes da última carreira, não depois da junção'),
      color: '#38bdf8', explode: [0, 0, 0.18], anchor: [-0.86, 0.86, 0.1],
      shapes: carreiraSquare(0.86, 0, '#38bdf8') },
    { label: L('Canto do square', 'Quatro cantos, onde a peça vira de lado', 'Dois grupos com correntinhas entre eles fazem a virada de 90 graus sem repuxar', 'Canto com correntinha de menos vira bico; com demais, vira babado', 'Canto padrão: grupo, 2 correntinhas, grupo no mesmo espaço — confira na sua receita'),
      color: '#a78bfa', explode: [0.65, 0.65, 0.35], anchor: [0.86, 0.86, 0.16],
      shapes: [
        { k: 'sphere', c: [0.86, 0.86, 0.1], r: 0.13 },
        line([0.86, 0.86, 0.12], [1.08, 1.08, 0.12], 0.035),
      ] },
    { label: L('Junção e bloqueio', 'Borda final que encontra os squares vizinhos', 'Costura ou crochê de junção une as peças; bloqueio acerta medida e canto', 'Unir square de tamanhos diferentes força a manta e ondula a borda', 'Bloqueie todos no mesmo tamanho antes de unir, com a medida conferida na fita'),
      color: '#2dd4bf', explode: [0, -0.75, -0.3], anchor: [0, -1.02, 0.08],
      shapes: [
        { k: 'box', c: [0, -1.05, -0.05], s: [1.9, 0.12, 0.07] },
        ...Array.from({ length: 7 }, (_, i): Lesson3DShape =>
          line([-0.84 + i * 0.28, -0.92, 0.02], [-0.84 + i * 0.28, -1.18, 0.02], 0.024)),
      ] },
  ],
};

const amigurumiEsfera: Lesson3DModel = {
  key: 'amigurumi-esfera',
  title: 'Amigurumi em 3D — esfera, enchimento, olhos e costura segura',
  hint: 'Separe as peças para ver a esfera de ponto baixo, o enchimento dentro e a montagem. Gire para conferir simetria e lugar dos olhos.',
  note: 'Modelo didático da esfera base, não de um personagem específico.',
  parts: [
    { label: L('Esfera em ponto baixo espiral', 'Corpo ou cabeça da peça, tecida em volta sem emenda visível', 'Aumentos abrem, carreiras retas sustentam, diminuições fecham: a conta desenha a esfera', 'Ponto frouxo deixa o enchimento aparecer entre os pontos', 'Agulha meio número menor que a do rótulo fecha a malha do amigurumi'),
      color: '#f9a8d4', explode: [0, 0.15, 0.75], anchor: [-0.55, 0.62, 0.55], shell: true,
      shapes: [
        { k: 'sphere', c: [0, 0.1, 0], r: 0.78 },
        ...[-0.45, -0.15, 0.15, 0.45].map((dy): Lesson3DShape =>
          ({ k: 'torus', c: [0, 0.1 + dy, 0], R: Math.sqrt(Math.max(0.05, 0.78 * 0.78 - dy * dy)), r: 0.022, axis: 'y' })),
      ] },
    { label: L('Enchimento na medida', 'Dentro da esfera, colocado antes de fechar as diminuições', 'Fibra que dá forma firme sem estourar a malha nem deixar a peça murcha', 'Encher demais abre os pontos; de menos, a cabeça dobra no pescoço', 'Encha aos poucos, modelando com os dedos, e pare um pouco antes do limite'),
      color: '#fef3c7', explode: [0, 0, -0.15], anchor: [0.3, -0.25, 0.45],
      shapes: [{ k: 'sphere', c: [0, 0.1, 0], r: 0.6 }] },
    { label: L('Olhos de segurança travados', 'Na frente da cabeça, simétricos e na mesma altura', 'Olho com trava interna que não solta: segurança de criança, não enfeite solto', 'Colocar o olho depois de encher e fechar impede travar por dentro', 'Marque a posição com alfinetes, confira de frente e trave antes do enchimento final'),
      color: '#111827', explode: [0, 0.35, 1.15], anchor: [0.3, 0.38, 0.78],
      shapes: [
        { k: 'sphere', c: [-0.3, 0.38, 0.7], r: 0.11 },
        { k: 'sphere', c: [0.3, 0.38, 0.7], r: 0.11 },
        { k: 'sphere', c: [-0.26, 0.43, 0.79], r: 0.035 },
        { k: 'sphere', c: [0.34, 0.43, 0.79], r: 0.035 },
      ] },
    { label: L('Focinho e bordado da boca', 'Abaixo dos olhos, no centro da frente', 'Peça aplicada ou bordado que dá expressão sem peça solta perigosa', 'Boca torta ou focinho fora do centro muda a expressão inteira', 'Alfinete, fotografe de frente e só costure depois de aprovar a simetria'),
      color: '#fff7ed', explode: [0, -0.25, 1.1], anchor: [0, -0.05, 0.82],
      shapes: [
        { k: 'sphere', c: [0, -0.08, 0.68], r: 0.24 },
        line([-0.12, -0.12, 0.9], [0, -0.2, 0.92], 0.028),
        line([0, -0.2, 0.92], [0.12, -0.12, 0.9], 0.028),
      ] },
    { label: L('Costura de montagem firme', 'Junção entre cabeça, corpo e membros', 'Costura com fio longo escondido, voltas suficientes para não abrir no uso', 'Arremate curto que solta e expõe enchimento em brinquedo de criança', 'Costure, puxe para testar com força de adulto e esconda a ponta dentro da peça'),
      color: '#e11d48', explode: [0, -0.85, 0.35], anchor: [0, -0.72, 0.4],
      shapes: [
        { k: 'torus', c: [0, -0.68, 0], R: 0.42, r: 0.05, axis: 'y' },
        ...Array.from({ length: 6 }, (_, i): Lesson3DShape => {
          const a = (i / 6) * Math.PI * 2;
          return line([Math.cos(a) * 0.42, -0.56, Math.sin(a) * 0.42], [Math.cos(a) * 0.42, -0.8, Math.sin(a) * 0.42], 0.026);
        }),
      ] },
  ],
};

export const MANUAL_3D_MODELS: Lesson3DModel[] = [
  bastidorPonto, bastidorFlor, bastidorPontoCruz, bastidorAcabamento,
  noveloAgulha, lacadaPonto, squareCarreiras, amigurumiEsfera,
];
