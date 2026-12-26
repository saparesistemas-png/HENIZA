/* Avaliação pós-atendimento (só a profissional): mapa 3D clicável do rosto e do corpo.
   Desenho próprio em canvas, sem biblioteca externa. */
(function () {
  'use strict';
  const FACE_REG = { testa: 'Testa', glabela: 'Glabela', tempora_d: 'Têmpora D', tempora_e: 'Têmpora E', olho_d: 'Região dos olhos D', olho_e: 'Região dos olhos E', nariz: 'Nariz', bochecha_d: 'Bochecha D', bochecha_e: 'Bochecha E', buco: 'Boca / buço', queixo: 'Queixo', mandibula_d: 'Mandíbula D', mandibula_e: 'Mandíbula E', pescoco: 'Pescoço', colo: 'Colo' };
  const CORPO_REG = { busto: 'Busto', braco_d: 'Braço direito', braco_e: 'Braço esquerdo', abd_sup: 'Abdômen 3 dedos acima do umbigo', abd_inf: 'Abdômen 3 dedos abaixo do umbigo', cintura: 'Cintura', quadril: 'Quadril', culote: 'Culote', flancos: 'Flancos', coxa_d: 'Coxa direita', coxa_e: 'Coxa esquerda', pant_d: 'Panturrilha direita', pant_e: 'Panturrilha esquerda', dorso: 'Dorso / lombar', gluteos: 'Glúteos' };
  const SEM_MEDIDA = ['dorso', 'gluteos'];
  const ACHADOS_FACE = [
    ['Manchas (melanina)', ['Acromia', 'Cloasma', 'Efélides', 'Hipercromia', 'Hipocromia']],
    ['Manchas vasculares', ['Angioma', 'Cianose', 'Eritema', 'Hematoma', 'Petéquias', 'Telangiectasias']],
    ['Formações sólidas', ['Ceratose', 'Comedão', 'Millium', 'Nódulos', 'Pápulas', 'Verrugas', 'Necrose']],
    ['Conteúdo líquido', ['Bolha', 'Pústula', 'Vesícula']],
    ['Lesões de pele', ['Crosta', 'Descamação', 'Escara', 'Escoriação', 'Fissura', 'Fístula', 'Ulceração']],
    ['Sequelas', ['Atrofia', 'Cicatriz']],
    ['Pelos', ['Hipertricose', 'Hirsutismo']],
    ['Queratinização', ['Eczema', 'Hiperqueratose', 'Psoríase']],
    ['Envelhecimento e textura', ['Linhas / rugas', 'Flacidez', 'Poros dilatados', 'Olheiras']],
  ];
  const ACHADOS_CORPO = [
    ['Gordura e celulite', ['Gordura localizada', 'Celulite grau 1', 'Celulite grau 2', 'Celulite grau 3', 'Celulite grau 4']],
    ['Tecido', ['Flacidez de pele', 'Flacidez muscular', 'Edema', 'Fibrose', 'Aderência']],
    ['Pele', ['Estrias vermelhas', 'Estrias brancas', 'Manchas', 'Cicatriz', 'Equimose']],
  ];
  const GERAL_FACE = [
    ['hidratacao', 'Hidratação', ['Desidratada', 'Normal']],
    ['oleosidade', 'Oleosidade', ['Alípica', 'Lipídica', 'Normal', 'Seborreica']],
    ['espessura', 'Espessura', ['Espessa', 'Fina', 'Muito fina']],
    ['fototipo', 'Fototipo (Fitzpatrick)', ['I', 'II', 'III', 'IV', 'V', 'VI']],
  ];
  const EQUIP = {
    face: ['Alta frequência', 'Desincruste', 'Ionizador', 'Eletrolifting', 'Eletrólise', 'Vaporizador', 'Eletrossucção', 'Microcorrentes', 'Estimulação muscular'],
    corpo: ['Drenagem linfática', 'Massagem modeladora', 'Radiofrequência', 'Ultrassom', 'Vacuoterapia / endermologia', 'Corrente russa', 'Criolipólise', 'Fotobiomodulação'],
  };
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const g = (v, c, s) => Math.exp(-(((v - c) / s) ** 2));

  /* ---------- geometria ---------- */
  // curva suave (Catmull-Rom) entre as seções
  function interp(tab, y) {
    const n = tab.length;
    let i = 1;
    while (i < n - 1 && y < tab[i][0]) i++;
    const a = tab[i - 1], b = tab[i], p = tab[i - 2] || a, f = tab[i + 1] || b;
    const k = Math.max(0, Math.min(1, (a[0] - y) / (a[0] - b[0]))), k2 = k * k, k3 = k2 * k;
    return [1, 2, 3, 4, 5].map((j) => {
      const P = p[j] || 0, A = a[j] || 0, B = b[j] || 0, F = f[j] || 0;
      return .5 * (2 * A + (B - P) * k + (2 * P - 5 * A + 4 * B - F) * k2 + (3 * A - P - 3 * B + F) * k3);
    });
  }
  // superfície por seções elípticas; tab: [y, meiaLargura, frente, costas, centroX, centroZ]
  function loft(out, tab, nv, nu, info, bump) {
    const top = tab[0][0], bot = tab[tab.length - 1][0];
    const P = [];
    for (let j = 0; j <= nv; j++) {
      const y = top + (bot - top) * (j / nv), [rx, zf, zb, cx = 0, cz = 0] = interp(tab, y), row = [];
      for (let i = 0; i <= nu; i++) {
        const t = -Math.PI + (2 * Math.PI * i) / nu, c = Math.cos(t);
        const x = cx + rx * Math.sin(t); let z = cz + (c >= 0 ? zf : zb) * c;
        if (bump) z += bump(x, y, c);
        row.push([x, y, z]);
      }
      P.push(row);
    }
    const grid = [];
    for (let j = 0; j < nv; j++) {
      grid.push([]);
      for (let i = 0; i < nu; i++) {
        const pts = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]];
        const m = [0, 1, 2].map((k) => (pts[0][k] + pts[1][k] + pts[2][k] + pts[3][k]) / 4);
        const t = -Math.PI + (2 * Math.PI * (i + 0.5)) / nu;
        const q = Object.assign({ pts, edges: [] }, info(m[0], m[1], m[2], t));
        grid[j].push(q); out.push(q);
      }
    }
    // contorno entre regiões diferentes
    grid.forEach((row, j) => row.forEach((q, i) => {
      if (row[(i + 1) % nu].reg !== q.reg) q.edges.push([1, 2]);
      if (grid[j + 1] && grid[j + 1][i].reg !== q.reg) q.edges.push([3, 2]);
    }));
  }

  function modeloFace() {
    const q = [];
    const SKIN = [228, 190, 165], HAIR = [88, 62, 50];
    const side = (x) => (x < 0 ? 'd' : 'e'); // direita da cliente = esquerda de quem olha
    const head = [[1.3, .02, .02, .02], [1.22, .45, .42, .5], [1.0, .74, .66, .82], [.65, .88, .8, .95], [.3, .9, .82, .94], [.05, .89, .82, .86], [-.3, .82, .8, .7], [-.6, .68, .74, .5], [-.85, .46, .66, .28], [-1.0, .24, .52, .1], [-1.06, .02, .4, .02]];
    const bump = (x, y, c) => {
      if (c <= 0) return 0;
      let z = 0;
      if (y < .32 && y > -.3) z += (y > -.14 ? .05 + .19 * ((.32 - y) / .46) : .24 * g(y, -.14, .08)) * g(x, 0, .1 + .05 * g(y, -.14, .1));
      z += .07 * g(y, -.14, .07) * (g(x, -.13, .07) + g(x, .13, .07));
      z -= .13 * g(y, .17, .13) * (g(x, -.34, .19) + g(x, .34, .19));
      z += .07 * g(y, .17, .06) * (g(x, -.33, .11) + g(x, .33, .11));
      z += .07 * g(y, .37, .08) * (g(x, -.33, .3) + g(x, .33, .3));
      z += .08 * g(y, -.42, .045) * g(x, 0, .2) + .07 * g(y, -.54, .05) * g(x, 0, .18) - .03 * g(y, -.48, .018) * g(x, 0, .22);
      z += .08 * g(y, -.82, .14) * g(x, 0, .24);
      z += .04 * g(y, -.08, .18) * (g(x, -.55, .2) + g(x, .55, .2));
      return z * Math.min(1, c * 2);
    };
    loft(q, head, 120, 128, (x, y, z, t) => {
      const ax = Math.abs(x), at = Math.abs(t);
      if (y > .86 || at > 1.95 || (at > 1.5 && y > .2) || (y > .7 && ax > .52)) return { cor: HAIR };
      let reg;
      if ((at > 1.05 && y > .05) || (y > .03 && ax >= .62)) reg = 'tempora_' + side(x);
      else if (y > .42) reg = ax < .14 && y < .56 ? 'glabela' : 'testa';
      else if (ax < .19 - .07 * Math.max(0, y) && y > -.24) reg = 'nariz';
      else if (y > .03) reg = 'olho_' + side(x);
      else if (ax < .34 && y < -.27 && y > -.66) reg = 'buco';
      else if (ax < .3 && y <= -.66) reg = 'queixo';
      else if (y < -.5 || (at > 1.05 && y < -.2)) reg = 'mandibula_' + side(x);
      else reg = 'bochecha_' + side(x);
      let cor = SKIN;
      const olho = ((ax - .33) / .15) ** 2 + ((y - .17) / .055) ** 2;
      if (olho < 1) cor = ((ax - .33) / .05) ** 2 + ((y - .17) / .05) ** 2 < 1 ? [72, 48, 38] : [244, 240, 236];
      else if (((ax - .34) / .21) ** 2 + ((y - .36 + .5 * (ax - .34) ** 2) / .033) ** 2 < 1) cor = [120, 88, 70];
      else if ((x / .24) ** 2 + ((y + .48) / .085) ** 2 < 1) cor = [193, 108, 108];
      return { reg, cor };
    }, bump);
    loft(q, [[-.5, .42, .3, .42, 0, -.08], [-1.1, .39, .36, .4, 0, -.06], [-1.6, .43, .4, .42, 0, -.06], [-1.82, .6, .42, .46, 0, -.08]], 24, 64, () => ({ reg: 'pescoco', cor: SKIN }));
    loft(q, [[-1.8, .59, .42, .46, 0, -.08], [-2.0, 1.05, .5, .55, 0, -.1], [-2.2, 1.45, .6, .58, 0, -.1], [-2.65, 1.62, .66, .6, 0, -.1]], 24, 80, () => ({ reg: 'colo', cor: SKIN }));
    return { q, cy: -.6, alt: 4.1, larg: 3.4 };
  }

  function modeloCorpo() {
    const q = [];
    const SKIN = [228, 190, 165], TOP = [196, 160, 140], HAIR = [88, 62, 50];
    const side = (x) => (x < 0 ? 'd' : 'e');
    loft(q, [[7.85, .02, .02, .02], [7.72, .25, .25, .28], [7.45, .34, .34, .36], [7.15, .31, .33, .3], [6.92, .2, .27, .18], [6.82, .02, .14, .02]], 18, 30, (x, y, z, t) => ({ cor: y > 7.6 || Math.abs(t) > 1.7 ? HAIR : SKIN }));
    loft(q, [[7.05, .17, .16, .18], [6.55, .18, .17, .2]], 4, 20, () => ({ cor: SKIN }));
    const torso = [[6.6, .2, .18, .22], [6.42, .72, .27, .32], [6.22, .92, .33, .36], [5.8, .74, .4, .36], [5.45, .62, .36, .32], [5.15, .56, .34, .3], [4.75, .66, .37, .36], [4.35, .8, .38, .46], [4.0, .82, .34, .46], [3.75, .7, .26, .34]];
    loft(q, torso, 58, 64, (x, y, z, t) => {
      const at = Math.abs(t), lado = Math.abs(Math.sin(t)) > .83, costas = at > Math.PI / 2;
      let reg;
      if (y >= 5.45) reg = costas ? 'dorso' : (y < 6.12 ? 'busto' : undefined);
      else if (y >= 4.95) reg = lado ? 'cintura' : (costas ? 'dorso' : 'abd_sup');
      else if (y >= 4.45) reg = lado ? 'flancos' : (costas ? 'dorso' : 'abd_inf');
      else reg = costas && !lado ? 'gluteos' : 'quadril';
      const umbigo = !costas && (x / .045) ** 2 + ((y - 4.95) / .05) ** 2 < 1;
      return { reg, cor: umbigo ? TOP : SKIN };
    }, (x, y, c) => {
      if (c > 0) return .17 * g(y, 5.78, .17) * (g(x, -.3, .2) + g(x, .3, .2)) * c;
      return -.14 * g(y, 4.15, .24) * (g(x, -.32, .26) + g(x, .32, .26)) * -c;
    });
    [-1, 1].forEach((s) => {
      const lado = side(s);
      // pernas
      loft(q, [[4.1, .4, .31, .38, s * .4], [3.5, .37, .31, .33, s * .4], [2.7, .27, .25, .25, s * .39], [2.05, .19, .2, .18, s * .38], [1.5, .23, .18, .28, s * .39], [.9, .15, .14, .17, s * .4], [.3, .1, .11, .11, s * .4], [.12, .11, .2, .11, s * .4]], 52, 34, (x, y, z, t) => {
        const fora = Math.sin(t) * s > .45;
        let reg;
        if (y > 3.9) reg = Math.abs(t) > Math.PI / 2 && !fora ? 'gluteos' : (fora ? 'culote' : 'quadril');
        else if (y > 3.35 && fora) reg = 'culote';
        else if (y > 2.4) reg = 'coxa_' + lado;
        else if (y < 1.85 && y > .75) reg = 'pant_' + lado;
        return { reg, cor: SKIN };
      });
      loft(q, [[.2, .11, .2, .1, s * .4, .03], [.02, .14, .46, .13, s * .41, .03], [-.04, .02, .3, .02, s * .41, .03]], 4, 18, () => ({ cor: SKIN }));
      // braços
      loft(q, [[6.42, .03, .03, .03, s * .86], [6.3, .2, .2, .2, s * .96], [5.8, .18, .17, .18, s * 1.1], [5.05, .13, .13, .13, s * 1.24], [4.55, .14, .13, .13, s * 1.33], [3.95, .08, .07, .07, s * 1.45], [3.65, .11, .06, .06, s * 1.51], [3.35, .02, .02, .02, s * 1.54]], 30, 22, (x, y) => ({ reg: y < 6.15 && y > 4.1 ? 'braco_' + lado : undefined, cor: SKIN }));
    });
    return { q, cy: 3.9, alt: 8.3, larg: 3.5 };
  }

  /* ---------- visualizador ---------- */
  function visor(canvas, modelo, estado, aoTocar) {
    const ctx = canvas.getContext('2d');
    let yaw = 0, W = 0, H = 0, polis = [], inicio = null;
    function desenhar() {
      const cssW = canvas.clientWidth || 320, cssH = Math.round(cssW * (modelo.alt > 6 ? 1.5 : 1.12)), dpr = Math.min(2, window.devicePixelRatio || 1);
      if (W !== Math.round(cssW * dpr)) { W = canvas.width = Math.round(cssW * dpr); H = canvas.height = Math.round(cssH * dpr); canvas.style.height = cssH + 'px'; }
      const esc3 = Math.min(W / modelo.larg, H / modelo.alt), cos = Math.cos(yaw), sin = Math.sin(yaw);
      ctx.clearRect(0, 0, W, H);
      const lista = [];
      for (const f of modelo.q) {
        const r = f.pts.map(([x, y, z]) => [x * cos + z * sin, y - modelo.cy, -x * sin + z * cos]);
        const a = [0, 1, 2].map((k) => r[2][k] - r[0][k]), b = [0, 1, 2].map((k) => r[3][k] - r[1][k]);
        // normal voltada para fora da superfície
        const n = [b[1] * a[2] - b[2] * a[1], b[2] * a[0] - b[0] * a[2], b[0] * a[1] - b[1] * a[0]];
        const len = Math.hypot(...n);
        if (!len || n[2] / len < -.12) continue;
        const luz = Math.max(0, (n[0] * -.35 + n[1] * .35 + n[2] * .87) / len);
        lista.push({ f, luz, z: (r[0][2] + r[1][2] + r[2][2] + r[3][2]) / 4, p: r.map(([x, y]) => [W / 2 + x * esc3, H / 2 - y * esc3]) });
      }
      lista.sort((a, b) => a.z - b.z);
      for (const it of lista) {
        const { f, p } = it, sel = f.reg && f.reg === estado.sel, marc = f.reg && estado.marcadas.has(f.reg);
        let cor = f.cor;
        if (sel) cor = cor.map((v, i) => v * .25 + [13, 148, 136][i] * .75);
        else if (marc) cor = cor.map((v, i) => v * .4 + [240, 180, 41][i] * .6);
        const k = .58 + .48 * it.luz;
        const css = `rgb(${cor.map((v) => Math.min(255, Math.round(v * k))).join(',')})`;
        ctx.beginPath(); p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
        ctx.fillStyle = css; ctx.strokeStyle = css; ctx.lineWidth = 1; ctx.fill(); ctx.stroke();
        if (f.edges.length) {
          ctx.strokeStyle = 'rgba(15,95,88,.55)'; ctx.lineWidth = dpr;
          for (const [i, j] of f.edges) { ctx.beginPath(); ctx.moveTo(...p[i]); ctx.lineTo(...p[j]); ctx.stroke(); }
        }
      }
      polis = lista;
      // lado direito/esquerdo da cliente
      if (Math.abs(cos) > .5) {
        ctx.fillStyle = '#0f766e'; ctx.font = `700 ${15 * dpr}px system-ui`; ctx.textAlign = 'center';
        ctx.fillText(cos > 0 ? 'D' : 'E', 16 * dpr, H / 2); ctx.fillText(cos > 0 ? 'E' : 'D', W - 16 * dpr, H / 2);
      }
    }
    function emQuem(x, y) {
      for (let i = polis.length - 1; i >= 0; i--) {
        const p = polis[i].p; let dentro = false;
        for (let a = 0, b = p.length - 1; a < p.length; b = a++) {
          if ((p[a][1] > y) !== (p[b][1] > y) && x < ((p[b][0] - p[a][0]) * (y - p[a][1])) / (p[b][1] - p[a][1]) + p[a][0]) dentro = !dentro;
        }
        if (dentro) return polis[i].f.reg;
      }
    }
    canvas.addEventListener('pointerdown', (e) => { inicio = { x: e.clientX, y: e.clientY, yaw, moveu: false }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      if (!inicio) return;
      const dx = e.clientX - inicio.x;
      if (Math.abs(dx) > 8) inicio.moveu = true;
      if (inicio.moveu) { yaw = inicio.yaw + dx * .012; desenhar(); }
    });
    canvas.addEventListener('pointerup', (e) => {
      if (inicio && !inicio.moveu && Math.abs(e.clientY - inicio.y) < 10) {
        const r = canvas.getBoundingClientRect();
        const reg = emQuem((e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height));
        if (reg) aoTocar(reg);
      }
      inicio = null;
    });
    canvas.addEventListener('pointercancel', () => (inicio = null));
    return { desenhar, girar(a) { yaw = a; desenhar(); }, pontoDe(reg) {
      for (let i = polis.length - 1; i >= 0; i -= 1) if (polis[i].f.reg === reg) {
        const p = polis[i].p, x = p.reduce((s, v) => s + v[0], 0) / 4, y = p.reduce((s, v) => s + v[1], 0) / 4;
        if (emQuem(x, y) === reg) return [x / W, y / H];
      }
    } };
  }

  /* ---------- texto do registro (lista, detalhe e impressão) ---------- */
  function resumo(mapa) {
    if (!mapa || !mapa.area) return [];
    const nomes = mapa.area === 'face' ? FACE_REG : CORPO_REG, linhas = [];
    if (mapa.sessao) linhas.push('Sessão nº ' + mapa.sessao);
    if (mapa.peso) linhas.push('Peso: ' + mapa.peso + ' kg');
    GERAL_FACE.forEach(([k, t]) => { if (mapa.geral && mapa.geral[k]) linhas.push(t + ': ' + mapa.geral[k]); });
    Object.entries(mapa.regioes || {}).forEach(([k, r]) => {
      const p = [r.medida && r.medida + ' cm', (r.achados || []).join(', '), r.nota].filter(Boolean).join(' · ');
      if (p) linhas.push((nomes[k] || k) + ': ' + p);
    });
    if (mapa.equipamentos && mapa.equipamentos.length) linhas.push('Aplicado: ' + mapa.equipamentos.join(', '));
    if (mapa.supervisao) linhas.push('Supervisão: ' + mapa.supervisao);
    return linhas;
  }
  // histórico de medidas, como na ficha de papel: uma coluna por data
  function tabelaMedidas(sessoes) {
    const av = (sessoes || []).filter((s) => s.mapa && s.mapa.area === 'corpo' && (s.mapa.peso || Object.values(s.mapa.regioes || {}).some((r) => r.medida)));
    if (!av.length) return '';
    const linha = (t, fn) => { const v = av.map(fn); return v.some(Boolean) ? `<tr><th>${esc(t)}</th>${v.map((x) => `<td>${esc(x || '')}</td>`).join('')}</tr>` : ''; };
    return `<div class="av-rolar"><table class="av-medidas"><tr><th>Medida (cm)</th>${av.map((s) => `<th>${esc(String(s.data_sessao || '').split('-').reverse().join('/'))}</th>`).join('')}</tr>${linha('Peso (kg)', (s) => s.mapa.peso)}${Object.entries(CORPO_REG).map(([k, t]) => linha(t, (s) => s.mapa.regioes && s.mapa.regioes[k] && s.mapa.regioes[k].medida)).join('')}</table></div>`;
  }

  const CSS = '.av canvas{display:block;width:100%;max-width:420px;margin:8px auto;touch-action:pan-y;cursor:pointer;background:radial-gradient(circle at 50% 40%,#fff,#d9f7f3);border:1px solid var(--line);border-radius:16px}'
    + '.av-abas,.av-vistas,.av-chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.av button.av-c{border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:999px;padding:9px 13px;font-size:14px;cursor:pointer}'
    + '.av button.av-c.on{background:var(--rose2);border-color:var(--rose2);color:#fff}.av button.av-c.tem{background:#fde9b2;border-color:#f0b429}.av button.av-c.tem.on{background:var(--rose2);color:#fff}'
    + '.av-painel{border:2px solid var(--rose);border-radius:14px;padding:12px;background:#fff;margin:10px 0}.av-painel h4,.av h4{margin:8px 0 4px;color:var(--rose2)}.av-grupo{font-size:12px;font-weight:700;color:var(--muted);margin-top:8px;text-transform:uppercase}'
    + '.av-rolar{overflow-x:auto;max-width:100%}.av-medidas{border-collapse:collapse;font-size:13px}.av-medidas th,.av-medidas td{border:1px solid var(--line);padding:5px 8px;text-align:left}';

  function montar(el, { ficha, salvar }) {
    if (!document.getElementById('av-css')) { const s = document.createElement('style'); s.id = 'av-css'; s.textContent = CSS; document.head.appendChild(s); }
    const tipo = String(ficha.payload?.dados?.ficha || '').toLowerCase();
    let area = tipo.includes('corporal') ? 'corpo' : 'face';
    const hoje = new Date(); hoje.setMinutes(hoje.getMinutes() - hoje.getTimezoneOffset());
    const novo = () => ({ face: { regioes: {}, geral: {}, equip: new Set() }, corpo: { regioes: {}, geral: {}, equip: new Set() } });
    let dados = novo(), v = null;
    const estado = { sel: '', marcadas: new Set() };
    el.className = 'av';
    el.innerHTML = `<h3>Avaliação pós-atendimento <small>(só a profissional)</small></h3>
      <div class="av-abas"><button type="button" class="av-c" data-area="face">Facial · face, pescoço e colo</button><button type="button" class="av-c" data-area="corpo">Corporal</button></div>
      <div class="grid"><div><label>Data do atendimento</label><input type="date" class="av-data" value="${hoje.toISOString().slice(0, 10)}"></div><div><label>Sessão nº</label><input type="text" class="av-sessao" inputmode="numeric"></div></div>
      <div class="av-peso"><label>Peso (kg)</label><input type="text" class="av-kg" inputmode="decimal"></div>
      <p class="hint">Arraste para os lados para girar o modelo. Toque numa região (no modelo ou no nome) para avaliar.</p>
      <div class="av-vistas"><button type="button" class="av-c" data-yaw="0">Frente</button><button type="button" class="av-c" data-yaw="0.85">Lado D</button><button type="button" class="av-c" data-yaw="-0.85">Lado E</button><button type="button" class="av-c" data-yaw="3.1416">Costas</button></div>
      <canvas aria-label="Modelo 3D"></canvas>
      <div class="av-painel" hidden></div>
      <div class="av-chips av-regioes"></div>
      <div class="av-geral"></div>
      <h4>Aplicado neste atendimento</h4><div class="av-chips av-equip"></div>
      <label>Procedimento, resposta e orientações</label><textarea class="av-obs"></textarea>
      <label>Supervisão / assistente</label><input type="text" class="av-sup">
      <button type="button" class="btn av-salvar">Salvar avaliação</button><div class="msg" role="status"></div>
      <div class="av-historico"></div>`;
    const $ = (s) => el.querySelector(s);
    const modelos = {};
    const nomes = () => (area === 'face' ? FACE_REG : CORPO_REG);
    const temDado = (r) => r && (r.medida || r.nota || (r.achados || []).length);
    function anterior(reg) {
      const s = [...(ficha.sessoes || [])].reverse().find((x) => x.mapa?.area === 'corpo' && x.mapa.regioes?.[reg]?.medida);
      return s ? s.mapa.regioes[reg].medida : '';
    }
    function regioes() {
      const d = dados[area];
      estado.marcadas = new Set(Object.keys(d.regioes).filter((k) => temDado(d.regioes[k])));
      $('.av-regioes').innerHTML = Object.entries(nomes()).map(([k, t]) => `<button type="button" class="av-c${estado.sel === k ? ' on' : ''}${estado.marcadas.has(k) ? ' tem' : ''}" data-reg="${k}">${t}</button>`).join('');
      v.desenhar();
    }
    function painel() {
      const p = $('.av-painel'), k = estado.sel;
      p.hidden = !k; if (!k) return;
      const r = dados[area].regioes[k] || (dados[area].regioes[k] = { achados: [] });
      const ant = area === 'corpo' ? anterior(k) : '';
      p.innerHTML = `<h4>${nomes()[k]}</h4>`
        + (area === 'corpo' && !SEM_MEDIDA.includes(k) ? `<label>Medida (cm)${ant ? ' · anterior: ' + esc(ant) : ''}</label><input type="text" inputmode="decimal" class="av-medida" value="${esc(r.medida || '')}">` : '')
        + (area === 'face' ? ACHADOS_FACE : ACHADOS_CORPO).map(([g, itens]) => `<div class="av-grupo">${g}</div><div class="av-chips">${itens.map((i) => `<button type="button" class="av-c${r.achados.includes(i) ? ' on' : ''}" data-achado="${i}">${i}</button>`).join('')}</div>`).join('')
        + `<label>Observação da região</label><input type="text" class="av-nota" maxlength="300" value="${esc(r.nota || '')}">`;
    }
    function escolher(reg) { estado.sel = reg; painel(); regioes(); }
    function geral() {
      $('.av-geral').innerHTML = area === 'face' ? '<h4>Classificação da pele</h4>' + GERAL_FACE.map(([k, t, ops]) => `<div class="av-grupo">${t}</div><div class="av-chips">${ops.map((o) => `<button type="button" class="av-c${dados.face.geral[k] === o ? ' on' : ''}" data-geral="${k}" data-v="${o}">${o}</button>`).join('')}</div>`).join('') : '';
      $('.av-equip').innerHTML = EQUIP[area].map((i) => `<button type="button" class="av-c${dados[area].equip.has(i) ? ' on' : ''}" data-equip="${i}">${i}</button>`).join('');
    }
    function trocarArea(a) {
      area = a; estado.sel = '';
      el.querySelectorAll('[data-area]').forEach((b) => b.classList.toggle('on', b.dataset.area === a));
      $('.av-peso').hidden = a !== 'corpo';
      // um canvas novo por área, para não acumular eventos
      const velho = $('canvas'), c = velho.cloneNode(false); c.width = 0; velho.replaceWith(c);
      modelos[a] = modelos[a] || (a === 'face' ? modeloFace() : modeloCorpo());
      v = visor(c, modelos[a], estado, escolher);
      el.visor = v;
      painel(); geral(); regioes();
    }
    function historico() {
      const av = (ficha.sessoes || []).filter((s) => s.mapa?.area);
      $('.av-historico').innerHTML = av.length ? '<h4>Avaliações salvas</h4>' + tabelaMedidas(av) + av.slice().reverse().map((s) => `<div class="sessao"><strong>${s.mapa.area === 'face' ? 'Facial' : 'Corporal'} · ${esc(String(s.data_sessao || '').split('-').reverse().join('/'))}</strong><br>${resumo(s.mapa).map(esc).join('<br>')}${s.observacoes ? '<br>' + esc(s.observacoes) : ''}</div>`).join('') : '';
    }
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const d = dados[area];
      if (b.dataset.area) trocarArea(b.dataset.area);
      else if (b.dataset.yaw !== undefined) v.girar(Number(b.dataset.yaw));
      else if (b.dataset.reg) escolher(b.dataset.reg);
      else if (b.dataset.achado) {
        const r = d.regioes[estado.sel], i = r.achados.indexOf(b.dataset.achado);
        if (i < 0) r.achados.push(b.dataset.achado); else r.achados.splice(i, 1);
        b.classList.toggle('on'); regioes();
      } else if (b.dataset.geral) { d.geral[b.dataset.geral] = d.geral[b.dataset.geral] === b.dataset.v ? '' : b.dataset.v; geral(); }
      else if (b.dataset.equip) { if (!d.equip.delete(b.dataset.equip)) d.equip.add(b.dataset.equip); b.classList.toggle('on'); }
    });
    el.addEventListener('input', (e) => {
      const r = dados[area].regioes[estado.sel];
      if (e.target.classList.contains('av-medida')) r.medida = e.target.value.trim();
      else if (e.target.classList.contains('av-nota')) r.nota = e.target.value.trim();
      else return;
      regioes();
    });
    $('.av-salvar').onclick = async () => {
      const msg = $('.msg'), btn = $('.av-salvar'), d = dados[area];
      const mapa = { area, sessao: $('.av-sessao').value.trim(), peso: area === 'corpo' ? $('.av-kg').value.trim() : '', geral: d.geral, equipamentos: [...d.equip], supervisao: $('.av-sup').value.trim(), regioes: Object.fromEntries(Object.entries(d.regioes).filter(([, r]) => temDado(r))) };
      const obs = $('.av-obs').value.trim();
      if (!resumo(mapa).length && !obs) { msg.className = 'msg err'; msg.textContent = '⚠️ Marque ou escreva alguma coisa antes de salvar.'; return; }
      btn.disabled = true; btn.textContent = 'Salvando…';
      try {
        const data = $('.av-data').value;
        await salvar({ tipo: 'avaliacao', dataSessao: data, observacoes: obs, mapa });
        (ficha.sessoes = ficha.sessoes || []).push({ tipo: 'avaliacao', data_sessao: data, observacoes: obs, mapa });
        dados = novo(); estado.sel = '';
        el.querySelectorAll('.av-obs,.av-sup,.av-sessao,.av-kg').forEach((i) => (i.value = ''));
        painel(); geral(); regioes(); historico();
        msg.className = 'msg ok'; msg.textContent = '✅ Avaliação salva.';
      } catch (err) { msg.className = 'msg err'; msg.textContent = '⚠️ ' + err.message; }
      btn.disabled = false; btn.textContent = 'Salvar avaliação';
    };
    trocarArea(area); historico();
    let redesenho=null;
    window.addEventListener('resize',()=>{clearTimeout(redesenho);redesenho=setTimeout(()=>{if(v)v.desenhar()},200)});
    requestAnimationFrame(()=>{if(v)v.desenhar()});
  }
  window.Avaliacao = { montar, resumo, tabelaMedidas };
})();
