/* Pixel art das telas da live (mundo.js) e do jogo (hud.html): paleta tirada da skin em uso, almas e o lich.
   Tudo é desenhado por código num canvas pequeno, que a página amplia sem borrar (image-rendering: pixelated). */
(function () {
  // ---------- cor ----------
  function ok(l, c, h) {      // oklch -> [r, g, b]
    const a = c * Math.cos(h * Math.PI / 180), b = c * Math.sin(h * Math.PI / 180);
    const L = (l + .3963377774 * a + .2158037573 * b) ** 3, M = (l - .1055613458 * a - .0638541728 * b) ** 3, S = (l - .0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * L - 3.3077115913 * M + .2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - .3413193965 * S, -.0041960863 * L - .7034186147 * M + 1.707614701 * S]
      .map(v => Math.round(255 * Math.max(0, Math.min(1, v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055))));
  }
  function deHex(hex) {       // "#rrggbb" -> { l, c, h }
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    const L = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), M = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), S = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    const A = 1.9779984951 * L - 2.428592205 * M + .4505937099 * S, B = .0259040371 * L + .7827717662 * M - .808675766 * S;
    return { l: .2104542553 * L + .793617785 * M - .0040720468 * S, c: Math.hypot(A, B), h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 };
  }
  const css = (c, a = 1) => a === 1 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const entreH = (a, b, t) => (a + ((((b - a) % 360) + 540) % 360 - 180) * t + 360) % 360;

  function paleta(cfg) {
    const A = deHex(cfg.faixa || "#1c1416"), V = deHex(cfg.viva || cfg.acento || "#d3233a"), a = A.h, v = V.h, cv = Math.max(.11, V.c);
    const P = {
      ceu: [0, 1, 2, 3, 4, 5, 6, 7].map(i => ok(.125 + .05 * i, .045 + .011 * i, entreH(a, v, i / 7 * .75))),
      lua: ok(.95, .035, v), luaS: ok(.86, .055, v), luaE: ok(.77, .07, v),
      longe: ok(.215, .05, a), meio: ok(.16, .04, a), perto: ok(.1, .028, a),
      chao: [ok(.285, .045, a), ok(.235, .04, a), ok(.19, .034, a), ok(.145, .028, a)], grama: ok(.37, .07, entreH(a, v, .35)),
      pedra: [ok(.56, .02, a), ok(.43, .022, a), ok(.335, .024, a), ok(.25, .024, a), ok(.17, .02, a)],
      osso: ok(.92, .03, 85), ossoS: ok(.74, .045, 75), escuro: ok(.07, .02, a),
      manto: ok(.27, .07, a), mantoL: ok(.35, .085, a), mantoS: ok(.19, .055, a), borda: ok(.62, .12, v),
      ouro: ok(.8, .12, 82), ouroS: ok(.58, .1, 66),
      magia: ok(Math.max(.62, V.l), Math.min(cv, .22), v), magiaC: ok(.94, .06, v), magiaS: ok(.45, Math.min(cv, .16), v),
      fogo: ok(.9, .13, 92), fogoM: ok(.78, .17, 62), fogoS: ok(.58, .18, 38), neve: ok(.97, .012, a), neveS: ok(.84, .025, a),
    };
    return P;
  }

  // ---------- utilidades ----------
  function sorteio(semente) { let s = semente >>> 0 || 1; return () => { s = Math.imul(s ^ s >>> 15, 1 | s); s = s + Math.imul(s ^ s >>> 7, 61 | s) ^ s; return ((s ^ s >>> 14) >>> 0) / 4294967296; }; }
  function digest(txt) { let h = 2166136261; for (const c of txt) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; }
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const bayer = (x, y) => B4[(y & 3) * 4 + (x & 3)];
  const R = (g, x, y, w, h, c) => { g.fillStyle = typeof c === "string" ? c : css(c); g.fillRect(Math.round(x), Math.round(y), w, h); };
  function linha(g, x0, y0, x1, y1, e, c) {       // traço de pixels com espessura e
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1), m = e >> 1;
    for (let i = 0; i <= n; i++) R(g, x0 + (x1 - x0) * i / n - m, y0 + (y1 - y0) * i / n - m, e, e, c);
  }
  function brilho(g, x, y, r, c, a) {             // halo em degraus, sem degradê liso
    for (const [k, f] of [[1, .25], [.66, .4], [.36, .6]]) {
      const rr = r * k; g.fillStyle = css(c, a * f);
      for (let j = -Math.floor(rr); j <= rr; j++) { const w = Math.floor(Math.sqrt(Math.max(0, rr * rr - j * j))); g.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2, 1); }
    }
  }

  // ---------- alma (cada pessoa do chat) ----------
  const EXTRAS = ["", "laco", "chifres", "auréola", "oculos", "cartola", "folha", "cachecol", "", "antena"];
  function visual(user, corTwitch) {              // a mesma pessoa tem sempre a mesma alma
    const r = sorteio(digest(user)), base = /^#[0-9a-f]{6}$/i.test(corTwitch || "") ? deHex(corTwitch) : { l: .8, c: .06 + r() * .08, h: r() * 360 };
    const c = Math.min(.14, base.c), h = base.h;
    return { cor: ok(.84, c, h), sombra: ok(.68, c * 1.1, h), luz: ok(.95, c * .5, h), fundo: ok(.17, Math.min(.05, c), h), nome: css(ok(.88, Math.min(.11, c), h)),
             olhos: Math.floor(r() * 5), boca: Math.floor(r() * 4), extra: EXTRAS[Math.floor(r() * EXTRAS.length)], fase: r() * 6.28, corExtra: ok(.68, .17, r() * 360) };
  }
  const CORPO = [[4, 9], [2, 11], [1, 12], [1, 12], [0, 13], [0, 13], [0, 13], [0, 13], [0, 13], [0, 13], [0, 13]];
  /* o = { t, olha: -1|1, humor: ""|"feliz"|"triste"|"dorme", gorro, coroa, bandeira: "g"|"p", apagada } ; (x, y) = pé da alma, no centro */
  function alma(g, x, y, v, o) {
    x = Math.round(x) - 7; y = Math.round(y) - 16;
    const t = o.t + v.fase, cor = o.apagada ? [120, 122, 132] : v.cor, som = o.apagada ? [84, 86, 96] : v.sombra, luz = o.apagada ? [150, 152, 160] : v.luz;
    const barra = i => Math.round(Math.sin(t * 5 + i * 1.7) * .8);
    const linhas = CORPO.slice();
    // contorno escuro: a alma se destaca de qualquer fundo
    g.fillStyle = css(v.fundo);
    linhas.forEach(([a, b], j) => { g.fillRect(x + a - 1, y + j, b - a + 3, 1); g.fillRect(x + a, y + j - 1, b - a + 1, 3); });
    [0, 5, 10].forEach((a, i) => g.fillRect(x + a - 1, y + 10, 6, 5 + barra(i) + 1));
    linhas.forEach(([a, b], j) => { R(g, x + a, y + j, b - a + 1, 1, cor); R(g, x + b - 1, y + j, 2, 1, som); });
    [0, 5, 10].forEach((a, i) => { const h = 4 + barra(i); R(g, x + a, y + 11, 4, h, cor); R(g, x + a + 3, y + 11, 1, h, som); });
    R(g, x + 3, y + 2, 2, 1, luz); R(g, x + 2, y + 3, 1, 2, luz);
    // rosto
    const d = o.olha < 0 ? -1 : 1, ox = x + 4 + d, oy = y + 5, E = v.fundo, pisca = Math.sin(t * .9) > .985;
    if (o.humor === "dorme" || pisca) { R(g, ox - 1, oy + 1, 3, 1, E); R(g, ox + 5, oy + 1, 3, 1, E); }
    else if (o.humor === "feliz") { for (const q of [0, 6]) { R(g, ox + q - 1, oy + 1, 1, 1, E); R(g, ox + q, oy, 1, 1, E); R(g, ox + q + 1, oy + 1, 1, 1, E); } }
    else if (v.olhos === 3) { R(g, ox + 1, oy - 1, 5, 4, luz); R(g, ox + 3 + (d > 0 ? 1 : -1), oy, 2, 3, E); }      // ciclope
    else for (const q of [0, 6]) { R(g, ox + q - 1, oy - (v.olhos === 1 ? 1 : 0), 2, v.olhos === 1 ? 4 : 3, E); if (v.olhos !== 2) R(g, ox + q - 1, oy, 1, 1, luz); }
    if (o.humor === "triste") { R(g, x + 5, y + 10, 4, 1, E); R(g, x + 4, y + 11, 1, 1, E); R(g, x + 9, y + 11, 1, 1, E); R(g, ox - 1, oy + 3, 1, 2, [150, 205, 255]); }
    else if (o.fala || o.humor === "feliz") R(g, x + 6, y + 9, 3, 2, E);
    else if (o.humor !== "dorme") [() => R(g, x + 5, y + 9, 4, 1, E), () => { R(g, x + 5, y + 9, 1, 1, E); R(g, x + 6, y + 10, 2, 1, E); R(g, x + 8, y + 9, 1, 1, E); }, () => R(g, x + 6, y + 9, 2, 1, E), () => { R(g, x + 5, y + 9, 4, 1, E); R(g, x + 7, y + 10, 1, 1, luz); }][v.boca]();
    if (o.apagada) return;
    // acessórios (o gorro de dezembro e a coroa de quem lidera vêm antes do enfeite da pessoa)
    const X = v.corExtra;
    if (o.coroa) { R(g, x + 3, y - 3, 8, 3, [255, 205, 80]); [3, 6, 10].forEach(q => R(g, x + q, y - 5, 1, 2, [255, 205, 80])); R(g, x + 6, y - 2, 2, 1, [225, 60, 80]); R(g, x + 3, y, 8, 1, [190, 130, 40]); }
    else if (o.gorro) { R(g, x + 2, y, 10, 2, [245, 245, 250]); R(g, x + 3, y - 2, 8, 2, [214, 44, 58]); R(g, x + 5, y - 4, 6, 2, [214, 44, 58]); R(g, x + 8, y - 5, 4, 1, [214, 44, 58]); R(g, x + 11, y - 4, 1, 2, [170, 30, 46]); R(g, x + 11, y - 2, 2, 2, [245, 245, 250]); }
    else if (v.extra === "laco") { R(g, x + 8, y - 1, 2, 3, X); R(g, x + 11, y - 1, 2, 3, X); R(g, x + 10, y, 1, 1, luz); }
    else if (v.extra === "chifres") { R(g, x + 2, y - 2, 2, 3, X); R(g, x + 1, y - 3, 1, 2, X); R(g, x + 10, y - 2, 2, 3, X); R(g, x + 12, y - 3, 1, 2, X); }
    else if (v.extra === "auréola") { R(g, x + 4, y - 5, 6, 1, [255, 226, 130]); R(g, x + 3, y - 4, 1, 1, [255, 226, 130]); R(g, x + 10, y - 4, 1, 1, [255, 226, 130]); R(g, x + 4, y - 3, 6, 1, [214, 170, 70]); }
    else if (v.extra === "oculos") { R(g, ox - 2, oy - 1, 4, 4, E); R(g, ox + 4, oy - 1, 4, 4, E); R(g, ox + 2, oy, 2, 1, E); R(g, ox - 1, oy, 1, 1, luz); R(g, ox + 5, oy, 1, 1, luz); }
    else if (v.extra === "cartola") { R(g, x + 2, y - 1, 10, 2, E); R(g, x + 4, y - 6, 6, 5, E); R(g, x + 4, y - 2, 6, 1, X); }
    else if (v.extra === "folha") { R(g, x + 7, y - 2, 1, 2, [90, 150, 80]); R(g, x + 8, y - 3, 3, 2, [120, 200, 100]); }
    else if (v.extra === "cachecol") { R(g, x, y + 9, 14, 2, X); R(g, x + 10, y + 11, 2, 3, X); }
    else if (v.extra === "antena") { R(g, x + 7, y - 3, 1, 3, E); R(g, x + 6, y - 5, 3, 2, X); }
    if (o.bandeira) { const c = o.bandeira === "g" ? [120, 222, 150] : [246, 120, 134]; R(g, x + 14, y - 9, 1, 14, v.fundo); R(g, x + 15, y - 9, 5, 4, c); R(g, x + 15, y - 5, 5, 1, v.fundo); }      // palpite: ganha / perde
  }

  // ---------- lich (acompanha a sua voz) ----------
  // o = { t, voz: 0..1, conjura: 0..1, P } ; (cx, y) = centro e altura dos ombros
  function lich(g, cx, y, o) {
    const { t, P } = o, cj = o.conjura || 0, voz = o.voz || 0;
    cx = Math.round(cx); y = Math.round(y);
    // manto: coluna a coluna, com a barra rasgada balançando
    for (let x = -26; x <= 26; x++) {
      const a = Math.abs(x), ini = a < 10 ? 0 : a < 17 ? 4 : Math.round((a - 11) * 5.2 - 20);
      const fim = 66 - (((x * 37 + 400) % 11) > 5 ? 5 : 0) - Math.round(a * a * .018) + Math.round(Math.sin(t * 2.2 + x * .38) * 2.4);
      if (fim <= ini) continue;
      const dobra = (((x + 60 + Math.round(Math.sin(t * 1.3) * 1.2)) / 4) | 0) % 3;
      R(g, cx + x, y + ini, 1, fim - ini, dobra === 0 ? P.mantoL : dobra === 1 ? P.manto : P.mantoS);
      R(g, cx + x, y + fim - 1, 1, 1, P.mantoS);
      if (a >= 17 || x === -26 || x === 26) R(g, cx + x, y + ini, 1, 2, P.borda);
    }
    // frente da túnica, cinto e joia
    R(g, cx - 6, y + 6, 12, 50, P.mantoS); R(g, cx - 6, y + 6, 1, 50, P.ouroS); R(g, cx + 5, y + 6, 1, 50, P.ouroS);
    for (let k = 0; k < 4; k++) R(g, cx - 1, y + 28 + k * 7, 2, 3, P.ouroS);
    R(g, cx - 10, y + 21, 20, 3, P.ouro); R(g, cx - 10, y + 23, 20, 1, P.ouroS); R(g, cx - 2, y + 20, 4, 5, P.magia); R(g, cx - 1, y + 21, 1, 1, P.magiaC);
    // braços e mãos
    const mE = [cx - 25, y + 24 - cj * 26], mD = [cx + 27, y + 17 - cj * 12];
    linha(g, cx - 14, y + 7, mE[0] + 4, mE[1], 7, P.manto); linha(g, cx - 14, y + 5, mE[0] + 3, mE[1] - 2, 2, P.mantoL);
    linha(g, cx + 14, y + 7, mD[0] - 4, mD[1], 7, P.manto); linha(g, cx + 14, y + 5, mD[0] - 4, mD[1] - 2, 2, P.mantoL);
    // cajado e cristal
    const cy = mD[1] - 40, pul = 1 + Math.sin(t * 3) * .12 + cj * .8;
    brilho(g, mD[0], cy, 15 * pul, P.magia, .5);
    R(g, mD[0] - 1, cy + 7, 3, 74, P.ouroS); R(g, mD[0] - 1, cy + 7, 1, 74, P.ouro);
    [[-5, 5], [-6, 2], [5, 5], [6, 2]].forEach(([q, w]) => R(g, mD[0] + q, cy + w, 2, 5, P.ouro)); R(g, mD[0] - 4, cy + 9, 9, 2, P.ouro);
    for (let k = -7; k <= 7; k++) { const w = Math.round((7 - Math.abs(k)) * .62); R(g, mD[0] - w, cy + k, w * 2 + 1, 1, k < -1 ? P.magiaC : P.magia); }
    // mãos de osso
    R(g, mD[0] - 3, mD[1] - 2, 6, 5, P.osso); R(g, mD[0] - 3, mD[1] + 1, 6, 1, P.ossoS);
    R(g, mE[0] - 1, mE[1] - 2, 5, 5, P.osso); [-1, 1, 3].forEach(q => R(g, mE[0] + q, mE[1] - 5, 1, 3, P.osso));
    if (cj > .05) { brilho(g, mE[0] + 1, mE[1] - 11, 12 * cj, P.magia, .7); R(g, mE[0] - 1, mE[1] - 13, 5, 5, P.magiaC); }
    // ombreiras
    for (const s of [-1, 1]) {
      for (let k = 0; k < 9; k++) { const w = [5, 8, 10, 12, 12, 12, 11, 9, 6][k]; R(g, s > 0 ? cx + 8 : cx - 8 - w, y - 2 + k, w, 1, k < 2 ? P.ouro : k < 6 ? P.mantoL : P.mantoS); }
      R(g, cx + s * 12 - 1, y - 8, 2, 7, P.ossoS); R(g, cx + s * 17 - 1, y - 6, 2, 7, P.osso); R(g, cx + s * 17 - (s > 0 ? 0 : 1), y - 8, 1, 2, P.osso);
    }
    // capuz, crânio e coroa
    const hy = y - 19 + Math.round(Math.sin(t * 1.7) * .6);
    for (let k = 0; k < 21; k++) { const w = [5, 7, 8, 9, 10, 10, 11, 11, 11, 11, 11, 11, 11, 10, 10, 9, 9, 8, 8, 7, 6][k]; R(g, cx - w, hy + k, w * 2, 1, P.mantoS); R(g, cx - w, hy + k, 1, 1, P.borda); R(g, cx + w - 1, hy + k, 1, 1, P.borda); }
    R(g, cx - 6, hy + 4, 12, 9, P.osso); R(g, cx - 5, hy + 3, 10, 1, P.osso); R(g, cx + 4, hy + 4, 2, 9, P.ossoS); R(g, cx - 4, hy + 13, 8, 2, P.ossoS);
    R(g, cx - 5, hy + 6, 4, 4, P.escuro); R(g, cx + 1, hy + 6, 4, 4, P.escuro); R(g, cx - 1, hy + 10, 2, 2, P.escuro);
    const ol = voz > .12 || cj > .1 ? P.magiaC : P.magia; R(g, cx - 4, hy + 7, 2, 2, ol); R(g, cx + 2, hy + 7, 2, 2, ol);
    if (voz > .12 || cj > .1) { brilho(g, cx - 3, hy + 8, 5, P.magia, .5); brilho(g, cx + 3, hy + 8, 5, P.magia, .5); }
    const q = Math.round(Math.min(1, voz * 1.4) * 4);     // o queixo abre com a voz
    R(g, cx - 3, hy + 15, 6, q, P.escuro); R(g, cx - 4, hy + 15 + q, 8, 3, P.osso); [-3, -1, 1].forEach(d => R(g, cx + d, hy + 15 + q, 1, 1, P.escuro));
    R(g, cx - 8, hy + 1, 16, 3, P.ouro); R(g, cx - 8, hy + 3, 16, 1, P.ouroS); R(g, cx - 1, hy + 1, 2, 2, P.magia);
    [[-8, 5], [-5, 7], [-1, 10], [3, 7], [6, 5]].forEach(([d, h]) => { R(g, cx + d, hy + 1 - h, 2, h, P.ouro); R(g, cx + d + (d < 0 ? 0 : 1), hy - h, 1, 1, P.ouro); });
  }

  // ---------- personagens do joguinho do Q ----------
  // desenha à parte e devolve com contorno escuro, para destacar de qualquer fundo; em desenhar(g, 32, 48) o ponto (32, 48) é o chão
  const rasc = [0, 1].map(() => { const c = document.createElement("canvas"); c.width = c.height = 64; return c.getContext("2d"); });
  function contornado(g, x, y, cor, desenhar) {
    const [a, b] = rasc; x = Math.round(x) - 32; y = Math.round(y) - 48; a.clearRect(0, 0, 64, 64); desenhar(a, 32, 48);
    b.globalCompositeOperation = "source-over"; b.clearRect(0, 0, 64, 64); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([i, j]) => b.drawImage(a.canvas, i, j));
    b.globalCompositeOperation = "source-in"; b.fillStyle = css(cor); b.fillRect(0, 0, 64, 64); g.drawImage(b.canvas, x, y); g.drawImage(a.canvas, x, y);
  }
  const AG = { rioF: ok(.3, .055, 222), rio: ok(.38, .07, 215), rioL: ok(.52, .085, 208), espuma: ok(.86, .05, 200), casco: ok(.76, .115, 178), cascoS: ok(.57, .095, 190), cascoE: ok(.42, .075, 205), cascoL: ok(.91, .07, 165), barriga: ok(.9, .06, 88), barrigaS: ok(.76, .08, 72), pinta: ok(.8, .15, 55) };
  const OURO = { ...AG, casco: ok(.83, .14, 88), cascoS: ok(.68, .13, 72), cascoE: ok(.52, .11, 60), cascoL: ok(.96, .06, 95), pinta: ok(.98, .03, 95) };
  // aronguejo: corre de lado. o = { t, passo, dir: -1|1, humor: ""|"ri"|"dor", vida: 0..3, ouro, P }
  function aronguejo(g, x, y, o) {
    const { P } = o, A = o.ouro ? OURO : AG, d = o.dir < 0 ? -1 : 1, dor = o.humor === "dor", ri = o.humor === "ri", E = P.escuro, pisca = dor && Math.sin(o.t * 40) > 0;
    const C = pisca ? A.cascoL : A.casco, sobe = Math.abs(Math.sin(o.passo * 1.3)) > .6 ? 1 : 0;
    contornado(g, x, y, E, (g, cx, cy) => {
      const topo = cy - 15 - sobe;
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {      // três patas de cada lado, em passos alternados
        const fz = o.passo * 1.3 + i * 2.1 + (s > 0 ? 3.14 : 0), px = cx + s * (9 + i * 3) + Math.cos(fz) * 2, py = cy - 1 - Math.max(0, Math.sin(fz)) * 3, jx = cx + s * (8 + i * 3), jy = topo + 9 - i;
        linha(g, cx + s * 6, topo + 9, jx, jy, 2, A.cascoE); linha(g, jx, jy, px, py, 2, i % 2 ? A.cascoE : A.cascoS); R(g, px - 1, py, 2, 1, A.barrigaS);
      }
      for (const s of [-1, 1]) {      // garras: abrem e fecham; para cima quando ele ri
        const sobeG = ri ? 8 + Math.round(Math.sin(o.t * 16 + s) * 2) : dor ? 5 : Math.round(Math.sin(o.t * 3 + s) * 1), gx = cx + s * 15, gy = topo + 6 - sobeG, ab = Math.sin(o.t * (ri ? 18 : 5) + s) > 0 ? 1 : 0;
        linha(g, cx + s * 9, topo + 7, gx, gy + 2, 2, A.cascoS); R(g, gx - 2, gy, 5, 3, C); R(g, gx - 2, gy - 2 - ab, 2, 3, C); R(g, gx + 1, gy - 2 - ab, 2, 3, A.cascoS); R(g, gx - 2, gy + 2, 5, 1, A.cascoS);
      }
      [11, 15, 19, 21, 23, 23, 23, 21].forEach((w, j) => { const e = cx - (w >> 1); R(g, e, topo + j, w, 1, C); R(g, e + w - 4, topo + j, 4, 1, A.cascoS); if (j > 5) R(g, e, topo + j, w, 1, A.cascoS); });
      [19, 17, 13].forEach((w, j) => { const e = cx - (w >> 1); R(g, e, topo + 8 + j, w, 1, j < 2 ? A.barriga : A.barrigaS); R(g, e + w - 3, topo + 8 + j, 3, 1, A.barrigaS); });
      R(g, cx - 6, topo + 1, 4, 1, A.cascoL); R(g, cx - 8, topo + 2, 2, 2, A.cascoL); [[-4, 3], [1, 2], [6, 4], [-8, 5]].forEach(([i, j]) => R(g, cx + i, topo + j, 2, 2, A.pinta));
      for (const s of [-1, 1]) {      // olhos em hastes
        const ox = cx + s * 5 + d, oy = topo - 6 + (dor ? 1 : 0) + (Math.sin(o.t * 4 + s) > .7 ? 1 : 0); R(g, ox - (s > 0 ? 1 : 0), oy + 3, 2, topo - oy - 1, A.cascoS); R(g, ox - 2, oy - 1, 5, 5, dor || ri ? C : P.osso);
        if (dor) [[-1, 0], [1, 0], [0, 1], [-1, 2], [1, 2]].forEach(([i, j]) => R(g, ox + i, oy + j, 1, 1, E));
        else if (ri) { R(g, ox - 1, oy + 1, 1, 1, E); R(g, ox, oy, 1, 1, E); R(g, ox + 1, oy + 1, 1, 1, E); }
        else R(g, ox + (d > 0 ? 0 : -1), oy, 2, 3, E);
      }
      if (ri) { R(g, cx - 3 + d, topo + 6, 7, 2, E); R(g, cx - 1 + d, topo + 8, 3, 1, E); } else if (dor) R(g, cx - 1 + d, topo + 6, 3, 3, E); else { R(g, cx - 2 + d, topo + 7, 5, 1, E); R(g, cx - 3 + d, topo + 6, 1, 1, E); R(g, cx + 3 + d, topo + 6, 1, 1, E); }
    });
    const vy = Math.round(y) - 31, vx = Math.round(x); if (o.vida !== undefined && !o.ouro) if (o.vida !== undefined && !o.ouro) for (let i = 0; i < 3; i++) { R(g, vx - 9 + i * 6, vy, 6, 4, E); R(g, vx - 8 + i * 6, vy + 1, 4, 2, i < o.vida ? P.magia : P.pedra[3]); }
  }
  // mini Karthus: o lich da lua em miniatura, flutuando rente ao chão. o = { t, voz, conjura: 0..1, dir: -1|1, humor: ""|"ri"|"triste", P }
  function miniKarthus(g, x, y, o) {
    const { t, P } = o, d = o.dir < 0 ? -1 : 1, cj = o.conjura || 0, ri = o.humor === "ri", E = P.escuro;
    y = Math.round(y - 3 + Math.sin(t * 2.6) * 1.3 - (ri ? Math.abs(Math.sin(t * 9)) * 3 : 0)); x = Math.round(x);
    const mao = Math.round(cj * 8), cy = y - 27 - Math.round(cj * 3);
    brilho(g, x + d * 12, cy, 7 + cj * 7 + Math.sin(t * 4), P.magia, .5); if (cj > .05) brilho(g, x - d * 12, y - 12 - mao, 9 * cj, P.magia, .7);
    contornado(g, x, y, E, (g, cx, cy0) => {
      const q = cy0 - y, by = cy0;      // q leva as alturas da tela para o rascunho
      for (let i = -9; i <= 9; i++) {      // manto, com a barra rasgada balançando
        const a = Math.abs(i), ini = by - 15 + (a < 5 ? 0 : (a - 4) * 2), fim = by - (((i * 37 + 400) % 5) > 2 ? 3 : 0) + Math.round(Math.sin(t * 6 + i * .8) * 1.1); if (fim <= ini) continue;
        R(g, cx + i, ini, 1, fim - ini, [P.mantoL, P.manto, P.mantoS][((i + 30 + Math.round(Math.sin(t * 2))) >> 1) % 3]); if (a > 6) R(g, cx + i, ini, 1, 1, P.borda);
      }
      R(g, cx - 3, by - 13, 6, 10, P.mantoS); R(g, cx - 3, by - 13, 1, 10, P.ouroS); R(g, cx + 2, by - 13, 1, 10, P.ouroS); R(g, cx - 5, by - 8, 10, 2, P.ouro); R(g, cx - 1, by - 9, 2, 3, P.magia);
      linha(g, cx + d * 5, by - 12, cx + d * 11, by - 11 - cj * 3, 3, P.manto); linha(g, cx - d * 5, by - 12, cx - d * 11, by - 9 - mao, 3, P.manto);
      R(g, cx + d * 12 - 1, cy + q + 3, 2, 26, P.ouroS); R(g, cx + d * 12 - 1, cy + q + 3, 1, 26, P.ouro); R(g, cx + d * 12 - 3, cy + q + 3, 6, 1, P.ouro);      // cajado
      for (let k = -4; k <= 3; k++) { const w = Math.round((4 - Math.abs(k)) * .7); R(g, cx + d * 12 - w, cy + q + k, w * 2 + 1, 1, k < -1 || cj > .5 ? P.magiaC : P.magia); }
      R(g, cx + d * 12 - 2, by - 13 - Math.round(cj * 3), 4, 3, P.osso); R(g, cx - d * 12 - 1, by - 11 - mao, 3, 3, P.osso); if (cj > .05) R(g, cx - d * 12 - 1, by - 15 - mao, 3, 3, P.magiaC);
      const hy = by - 28;      // cabeça grande: capuz, crânio e coroa
      [8, 12, 14, 16, 16, 16, 16, 16, 16, 16, 14, 14, 12, 10].forEach((w, k) => { R(g, cx - w / 2, hy + k, w, 1, P.mantoS); R(g, cx - w / 2, hy + k, 1, 1, P.borda); R(g, cx + w / 2 - 1, hy + k, 1, 1, P.borda); });
      const fx = cx + d; R(g, fx - 5, hy + 3, 10, 6, P.osso); R(g, fx + 3, hy + 3, 2, 6, P.ossoS); R(g, fx - 4, hy + 9, 8, 1, P.ossoS);
      const ol = cj > .1 || (o.voz || 0) > .12 ? P.magiaC : P.magia;
      for (const s of [-4, 1]) { R(g, fx + s, hy + 4, 3, 3, E); if (ri) { R(g, fx + s, hy + 5, 1, 1, ol); R(g, fx + s + 1, hy + 4, 1, 1, ol); R(g, fx + s + 2, hy + 5, 1, 1, ol); } else R(g, fx + s + (d > 0 ? 1 : 0), hy + (o.humor === "triste" ? 6 : 5), 2, o.humor === "triste" ? 1 : 2, ol); }
      R(g, fx, hy + 7, 1, 1, E);
      const b = ri ? (Math.sin(t * 22) > 0 ? 2 : 1) : Math.round(Math.min(1, (o.voz || 0) * 1.4) * 2); R(g, fx - 3, hy + 10, 6, b, E); R(g, fx - 3, hy + 10 + b, 6, 2, P.osso); [-2, 0, 2].forEach(i => R(g, fx + i, hy + 10 + b, 1, 1, E));
      R(g, cx - 7, hy, 14, 2, P.ouro); R(g, cx - 7, hy + 2, 14, 1, P.ouroS); R(g, cx - 1, hy, 2, 2, P.magia); [[-7, 3], [-4, 4], [-1, 6], [2, 4], [5, 3]].forEach(([i, h]) => R(g, cx + i, hy - h, 2, h, P.ouro));
      if (o.humor === "triste") { const g1 = (t * 1.4) % 1; R(g, cx - d * 9, hy + 1 + Math.round(g1 * 5), 2, 3, [150, 205, 255]); }
    });
  }

  // lápide com moldura para o retrato (22x22 em ox+5, oy+7); forma: 0 arco · 1 reta · 2 bico. Imagem de (w+2)x(h+5), com 4 linhas livres em cima para a neve
  function pedra(P, w, h, forma, semente, neve) {
    const t = document.createElement("canvas"); t.width = w + 2; t.height = h + 5; const c = t.getContext("2d"), r = sorteio(semente), [l, m, s, e, k] = P.pedra, ox = 1, oy = 4;
    const recuo = j => forma === 0 ? Math.round(w / 2 - Math.sqrt(Math.max(0, (w / 2) ** 2 - Math.max(0, w / 2 - j - 1) ** 2)) * 1) : forma === 1 ? (j < 3 ? 3 - j : 0) : Math.max(0, Math.round((9 - j) * 1.25));
    for (let j = 0; j < h; j++) { const q = recuo(j); R(c, ox + q - 1, oy + j, w - q * 2 + 2, 1, k); }
    R(c, ox + recuo(0), oy - 1, w - recuo(0) * 2, 1, k);
    for (let j = 0; j < h; j++) { const q = recuo(j), L = w - q * 2; R(c, ox + q, oy + j, L, 1, s); R(c, ox + q, oy + j, 2, 1, m); R(c, ox + q + L - 2, oy + j, 2, 1, e); if (j === 0) R(c, ox + q, oy, L, 1, l); }
    for (let i = 0; i < w * h / 26; i++) R(c, ox + 2 + r() * (w - 5), oy + 6 + r() * (h - 8), 1 + (r() < .3 ? 1 : 0), 1, r() < .5 ? e : m);
    let x = ox + 3 + r() * (w - 8), y = oy + h - 15 + r() * 4; for (let i = 0; i < 9; i++) { R(c, x, y, 1, 1, k); x += r() < .5 ? -1 : 1; y += 1; }
    R(c, ox + (w - 24) / 2, oy + 6, 24, 24, k); R(c, ox + (w - 24) / 2 + 1, oy + 30, 22, 1, m);      // moldura do retrato (22x22 lá dentro)
    if (neve) for (let i = 0; i < w; i++) { let j = 0; while (j < 14 && (i < recuo(j) || i >= w - recuo(j))) j++; const g = 2 + ((i * 7 + semente * 3) % 5 < 2 ? 1 : 0); R(c, ox + i, oy + j - 2, 1, g, P.neve); R(c, ox + i, oy + j - 2 + g, 1, 1, (i * 5 + semente) % 3 ? P.neveS : s); }
    return t;
  }

  window.Pixel = { ok, deHex, css, entreH, paleta, sorteio, digest, bayer, R, linha, brilho, visual, alma, lich, aronguejo, miniKarthus, contornado, pedra, AG };
})();
