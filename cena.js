/* O cemitério do site: a cena viva do topo e as peças em pixel art da página (lápides, chão, velas, caveiras, almas).
   Mesmo desenho da live (mundo.js), com a paleta do tema escolhido. Depende de pixel.js (cópia do pixel.js da pasta de cima).
   Cena.vestir({faixa, viva})   troca as cores de tudo
   Cena.iniciar(hero, canvas)   liga a cena do topo: a alma "você" segue o mouse; clicar faz o Karthus soltar um Q ali
   Cena.agora(true|false)       com partida em andamento, o Karthus fica conjurando
   Cena.alma(canvas, nome, op)  desenha uma alma parada · Cena.lich(canvas, cfg) o Karthus em miniatura nas cores de um tema */
(function () {
  const X = Pixel, { R, brilho, bayer, css } = X, raiz = document.documentElement, hoje = new Date();
  const NEVE = hoje.getMonth() === 11 || (hoje.getMonth() === 0 && hoje.getDate() <= 6), calmo = matchMedia("(prefers-reduced-motion: reduce)");
  const tela = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  let P = null, cfg = { faixa: "#270e10", viva: "#d3233a" };

  // ================= peças da página (viram imagens nas variáveis CSS --s-*) =================
  function chao(alt) {      // ladrilho de uma fileira: vazio em cima e a faixa de terra embaixo
    const w = 160, t = tela(w, alt), c = t.getContext("2d"), r = X.sorteio(9), y0 = alt - 9;
    for (let x = 0; x < w; x++) {
      for (let j = 0; j < 9; j++) { const q = j / 9; if (j > 2 && q > .3 + bayer(x, j) * .75) continue; R(c, x, y0 + j, 1, 1, P.chao[j < 2 ? 1 : 2]); }
      const h = r() < .28 ? 2 + (r() * 2 | 0) : 1; R(c, x, y0 - h + 1, 1, h, P.grama); if (NEVE) { R(c, x, y0 - h + 1, 1, 1, P.neve); if (r() < .7) R(c, x, y0 + 1, 1, 1, P.neveS); }
    }
    for (let k = 0; k < 26; k++) R(c, r() * w, y0 + 2 + r() * 3, 1 + r() * 3, 1, P.chao[r() < .5 ? 0 : 3]);
    return t;
  }
  function vela(c, x, y, h, f, acesa = true) {      // (x, y) = pé, à esquerda; f = 0..3 quadro da chama
    if (acesa) brilho(c, x + 1, y - h - 3, 9 + (f % 2), P.fogoM, .34);
    R(c, x - 1, y - h - 1, 5, h + 2, P.escuro); R(c, x, y - h, 3, h, acesa ? P.osso : P.pedra[1]); R(c, x + 2, y - h, 1, h, acesa ? P.ossoS : P.pedra[2]);
    if (!acesa) { R(c, x + 1, y - h - 2, 1, 2, P.pedra[3]); return; }
    const a = f === 1 ? 1 : 0, d = f === 2 ? -1 : f === 3 ? 1 : 0; R(c, x, y - h - 4 - a, 3, 4 + a, P.fogoM); R(c, x + 1 + d, y - h - 6 - a, 1, 2, P.fogoM); R(c, x + 1, y - h - 3, 1, 3, P.fogo);
  }
  function caveira(acesa) {
    const t = tela(11, 11), c = t.getContext("2d"), a = acesa ? P.osso : P.pedra[3], s = acesa ? P.ossoS : P.pedra[3], e = acesa ? P.escuro : P.pedra[4];
    R(c, 2, 1, 7, 1, a); R(c, 1, 2, 9, 5, a); R(c, 9, 3, 1, 4, s); R(c, 2, 7, 7, 1, s); R(c, 3, 8, 5, 2, a); R(c, 2, 4, 3, 2, e); R(c, 6, 4, 3, 2, e); R(c, 5, 6, 1, 1, e); R(c, 4, 9, 1, 1, e); R(c, 6, 9, 1, 1, e);
    if (acesa) { R(c, 3, 4, 1, 1, P.magia); R(c, 7, 4, 1, 1, P.magia); }
    return t;
  }
  function enfeite(tipo) {      // fica no fim das fileiras em que sobra lugar
    const t = tela(56, 54), c = t.getContext("2d"), corvo = (x, y) => { R(c, x, y, 5, 3, P.escuro); R(c, x + 4, y - 2, 3, 3, P.escuro); R(c, x + 7, y - 1, 1, 1, P.ouroS); R(c, x - 2, y + 1, 2, 1, P.escuro); R(c, x + 5, y - 1, 1, 1, P.magia); };
    if (tipo === 0) arvore(c, 28, 54, 12, P.chao[1], 23); else if (tipo === 1) { lapidinha(c, 20, 54, 15, 26, "cruz"); corvo(24, 24); lapidinha(c, 41, 54, 9, 13, "arco"); } else arvore(c, 26, 54, 11, P.chao[1], 31);
    return t;
  }
  function pecas() {
    const st = raiz.style, por = (n, t) => st.setProperty("--s-" + n, `url(${t.toDataURL()})`);
    [0, 1, 2].forEach(i => por("pedra" + i, X.pedra(P, 32, 46, i, 11 + i * 7, NEVE)));
    por("chao", chao(60));
    const v = tela(96, 26), c = v.getContext("2d"); [0, 1, 2, 3].forEach(f => { c.save(); c.beginPath(); c.rect(f * 24, 0, 24, 26); c.clip(); vela(c, f * 24 + 10, 25, 7, f); c.restore(); }); por("vela", v);
    const a = tela(24, 26); vela(a.getContext("2d"), 10, 25, 7, 0, false); por("vela0", a);
    [0, 1, 2].forEach(i => por("enf" + i, enfeite(i))); por("cav", caveira(true)); por("cav0", caveira(false));
    const h = X.deHex(cfg.faixa || "#1c1416").h, hv = X.deHex(cfg.viva || "#d3233a").h, cor = (n, l, c, hh) => st.setProperty("--" + n, css(X.ok(l, c, hh)));
    cor("noite", .148, .03, h); cor("noite2", .175, .034, h); cor("chapa", .205, .036, h); cor("chapa2", .26, .042, h); cor("linha", .35, .05, h);
    cor("tinta", .955, .012, h); cor("suave", .79, .03, h); cor("viva", .8, .15, hv); cor("vivaE", .47, .15, hv); st.setProperty("--magia", css(P.magia));
  }

  // ================= a cena do topo =================
  let hero, cv, g, S = 4, W = 0, H = 0, CHAO = 0, LX = 0, LY = 0, RL = 33, pequena = false, fundo, frente, estrelas = [], janelas = [], velas = [], flocos = [], nevoa = [], nuvens = [], ed = {}, gente = [], eu = null, qs = [], ciscos = [], ligada = false, visivel = true, magia = 0, conj = 0, riso = 0;
  function torre(c, x, base, w, h, pico, cor) { R(c, x, base - h, w, h, cor); for (let k = 0; k < pico; k++) { const m = Math.max(1, Math.round(w * (1 - k / pico))); R(c, x + (w - m) / 2, base - h - k, m, 1, cor); } R(c, x + w / 2 - .5, base - h - pico - 4, 1, 5, cor); R(c, x + w / 2 - 1.5, base - h - pico - 3, 3, 1, cor); }
  function silhueta(c, cor, base, f) { c.fillStyle = css(cor); for (let x = 0; x < W; x++) { const y = Math.round(f(x)); c.fillRect(x, y, 1, base - y); } }
  function arvore(c, x, y, tam, cor, semente) {
    const r = X.sorteio(semente);
    (function galho(x, y, a, l, e, n) {
      const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; X.linha(c, x, y, x1, y1, Math.max(1, Math.round(e)), cor);
      if (NEVE && n < 5 && Math.abs(Math.cos(a)) > .35) { c.fillStyle = css(P.neveS); for (let k = 0; k <= 4; k++) c.fillRect(Math.round(x + (x1 - x) * k / 4), Math.round(y + (y1 - y) * k / 4 - e / 2 - .5), 1, 1); }
      if (n > 0) for (const s of [-1, 1]) if (r() < .93) galho(x1, y1, a + s * (.28 + r() * .5), l * (.62 + r() * .2), e * .66, n - 1);
    })(x, y, -Math.PI / 2 + (r() - .5) * .25, tam, tam * .2, 6);
  }
  function lapidinha(c, x, base, w, h, tipo) {
    const [l, m, s, e] = [P.pedra[1], P.pedra[2], P.pedra[3], P.pedra[4]], y = base - h;
    if (tipo === "cruz") { R(c, x + w / 2 - 2, y, 4, h, m); R(c, x, y + h * .24, w, 4, m); R(c, x + w / 2 - 2, y, 1, h, l); R(c, x, y + h * .24, w, 1, l); if (NEVE) { R(c, x + w / 2 - 2, y - 1, 4, 1, P.neve); R(c, x, y + h * .24 - 1, w, 1, P.neve); } return; }
    for (let j = 0; j < h; j++) { const q = tipo === "arco" ? Math.max(0, Math.round(w / 2 - Math.sqrt(Math.max(0, (w / 2) ** 2 - Math.max(0, w / 2 - j) ** 2)))) : j < 2 ? 2 - j : 0; R(c, x + q, y + j, w - q * 2, 1, m); R(c, x + q, y + j, 2, 1, l); R(c, x + w - q - 2, y + j, 2, 1, s); if (NEVE && j < 3) R(c, x + q, y + j - 1, w - q * 2, 1, j ? P.neveS : P.neve); }
    R(c, x - 1, base - 1, w + 2, 1, e);
  }
  function medir() {
    const larg = hero.clientWidth || innerWidth, dpr = window.devicePixelRatio || 1; pequena = larg < 620;
    S = Math.max(2, Math.round(larg / (pequena ? 146 : larg < 1000 ? 236 : 360) * dpr) / dpr); W = Math.ceil(larg / S); H = pequena ? 148 : 152; CHAO = H - 34;
    const w = pequena ? 76 : W > 300 ? 116 : 98, h = pequena ? 98 : 106, x0 = pequena ? 4 : Math.max(10, Math.round((larg - 1180) / 2 / S));
    ed = { x: x0, w, h, topo: CHAO + 5 - h }; LX = pequena ? W - 36 : Math.round(Math.max(W * .72, x0 + w + 60)); LY = CHAO - 72; RL = pequena ? 27 : 33;
    cv.width = W; cv.height = H; cv.style.width = W * S + "px"; cv.style.height = H * S + "px"; hero.style.height = H * S + "px";
    raiz.style.setProperty("--p", (pequena ? Math.floor(Math.min(2.5, (larg - 32) / 141) * dpr) : Math.round(3 * dpr)) / dpr + "px");      // no celular cabem 4 lápides por fileira
    for (const [k, v] of Object.entries({ ex: x0 * S, ey: ed.topo * S, ew: w * S, eh: h * S })) hero.style.setProperty("--" + k, v + "px");
  }
  function montar() {
    const r = X.sorteio(77), lx = LX + 2, ly = LY - 10; fundo = tela(W, H); frente = tela(W, H);
    const c = fundo.getContext("2d"), f = frente.getContext("2d"), im = c.createImageData(W, H), alt = CHAO;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = Math.hypot(x - lx, y - ly), t = Math.min(6.99, Math.max(0, (y / alt) ** 1.5 * 4.4 + 3.6 * Math.max(0, 1 - d / 140) ** 2.2)), i = Math.floor(t), q = P.ceu[Math.min(7, i + (t - i > bayer(x, y) ? 1 : 0))], k = (y * W + x) * 4;
      im.data[k] = q[0]; im.data[k + 1] = q[1]; im.data[k + 2] = q[2]; im.data[k + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    for (let j = -RL; j <= RL; j++) for (let i = -RL; i <= RL; i++) { if (Math.hypot(i, j) > RL - .4) continue; const s = (i * .55 + j * .62) / RL + (bayer(i + 64, j + 64) - .5) * .28; R(c, lx + i, ly + j, 1, 1, s > .52 ? P.luaE : s > .12 ? P.luaS : P.lua); }
    [[-13, -11, 6], [9, -18, 4], [15, 7, 5], [-6, 15, 4], [-20, 5, 3]].forEach(([a, b, q]) => { for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (i * i + j * j <= q * q) R(c, lx + a + i, ly + b + j, 1, 1, i + j < -q * .5 ? P.luaE : P.luaS); });
    estrelas = Array.from({ length: Math.round(W / 6) }, () => ({ x: r() * W | 0, y: r() * CHAO * .62 | 0, f: r() * 6.28, v: .6 + r() * 2 })).filter(e => Math.hypot(e.x - lx, e.y - ly) > RL + 8);
    silhueta(c, X.ok(.255, .055, X.deHex(cfg.faixa || "#1c1416").h), CHAO + 8, x => CHAO - 30 + Math.sin(x * .021 + 1) * 9 + Math.sin(x * .057) * 4);
    janelas = [];
    if (!pequena) {
      const ig = Math.round((ed.x + ed.w + LX) / 2 - 34), b = CHAO - 6;
      torre(c, ig, b, 13, 44, 26, P.longe); torre(c, ig + 15, b, 25, 30, 13, P.longe); torre(c, ig + 42, b, 10, 36, 20, P.longe); torre(c, ig - 13, b, 9, 22, 12, P.longe); R(c, ig - 13, b - 20, 66, 20, P.longe);
      janelas = [[ig + 5, b - 38, 3, 6], [ig + 5, b - 24, 3, 5], [ig + 26, b - 24, 3, 7], [ig + 45, b - 30, 3, 5], [ig - 10, b - 16, 2, 4]].filter(j => j[0] > ed.x + ed.w + 2);
    }
    silhueta(c, P.meio, CHAO + 8, x => CHAO - 14 + Math.sin(x * .034 + 2.2) * 5 + Math.sin(x * .11) * 1.5);
    const dir = ed.x + ed.w + 2;
    if (!pequena) { arvore(c, dir + 14, CHAO - 9, 14, P.meio, 5); arvore(c, W - 26, CHAO - 6, 18, P.meio, 23); if (ed.x > 40) arvore(c, ed.x - 22, CHAO - 7, 17, P.meio, 31); }
    for (let x = 2; x < W; x += 7) { R(c, x, CHAO - 15, 2, 16, P.perto); R(c, x, CHAO - 17, 1, 2, P.perto); } R(c, 0, CHAO - 12, W, 1, P.perto); R(c, 0, CHAO - 4, W, 1, P.perto);
    const vagas = pequena ? [[W - 14, 9, 13, "arco"]] : [[dir + 6, 9, 13, ""], [dir + 44, 11, 17, "arco"], [LX - 46, 10, 16, "cruz"], [LX + 40, 11, 14, "arco"], [W - 22, 9, 17, "cruz"], [ed.x - 18, 10, 14, ""], [ed.x - 40, 9, 17, "cruz"]];
    vagas.forEach(([x, w, h, t]) => { if (x > 1 && x + w < W - 1) lapidinha(c, x, CHAO + 2, w, h, t); });
    for (let y = CHAO; y < H; y++) for (let x = 0; x < W; x++) { const t = Math.min(2.99, (y - CHAO) / 12), i = Math.floor(t); R(c, x, y, 1, 1, P.chao[i + (t - i > bayer(x, y) ? 1 : 0)]); }
    for (let k = 0; k < W; k++) R(c, r() * W, CHAO + 3 + r() * 28, 1 + r() * 3, 1, P.chao[r() < .5 ? 0 : 3]);
    for (let x = 0; x < W; x++) { const h = r() < .3 ? 1 + r() * 3 | 0 : 1; R(c, x, CHAO - h + 1, 1, h, P.grama); if (NEVE) R(c, x, CHAO - h + 1, 1, 1 + (r() * 2 | 0), P.neve); }
    if (NEVE) for (let k = 0; k < W * .32; k++) { const x = r() * W, y = CHAO + 3 + r() * r() * 24, w = 3 + r() * 11; R(c, x, y, w, 1, P.neveS); R(c, x + 1, y - 1, w - 2, 1, P.neve); }
    // a lápide grande, com o título em cima
    const { x: x0, w, h, topo } = ed, m = x0 + w / 2, meia = w / 2, arco = Math.round(w * .29), base = topo + h, I = P.pedra;
    for (let y = topo; y < base; y++) { const j = y - topo, hw = j < arco ? Math.round(meia * Math.sqrt(1 - ((arco - j) / arco) ** 2.3)) : meia;
      R(c, m - hw - 1, y, hw * 2 + 2, 1, I[4]); R(c, m - hw, y, hw * 2, 1, I[2]); R(c, m - hw, y, 3, 1, I[0]); R(c, m + hw - 4, y, 4, 1, I[3]);
      if (j > 4 && hw > 9) { R(c, m - hw + 5, y, 1, 1, I[3]); R(c, m - hw + 6, y, 1, 1, I[1]); R(c, m + hw - 7, y, 1, 1, I[3]); R(c, m + hw - 6, y, 1, 1, I[1]); } }
    for (let k = 0; k < w * 1.6; k++) { const x = x0 + 8 + r() * (w - 18), y = topo + arco * .7 + r() * (h - arco); R(c, x, y, 1 + r() * 2, 1, r() < .6 ? I[3] : I[1]); }
    let rx = x0 + w - 18, ry = topo + 12; for (let k = 0; k < 22; k++) { R(c, rx, ry, 1, 1, I[4]); rx += r() < .62 ? -1 : 1; ry += 1; }
    for (let k = 0; k < w * .4; k++) R(c, x0 + 1 + r() * (w - 6), base - 7 + r() * 7, 2 + r() * 5, 1, P.grama);
    if (NEVE) for (let x = -meia + 6; x <= meia - 6; x++) { const q = Math.round(arco - arco * (1 - (Math.abs(x) / meia) ** 2) ** (1 / 2.3)); R(c, m + x, topo + q - 3, 1, 3 + ((x * 7 + 99) % 3), x % 5 ? P.neve : P.neveS); }
    if (!pequena) { if (W > 300) arvore(f, W + 4, CHAO - 30, 27, P.perto, 57); if (ed.x > 24) arvore(f, -6, CHAO - 60, 24, P.perto, 41); }
    for (let x = 0; x < W; x++) { const h = 3 + Math.round(Math.abs(Math.sin(x * .31) * 2 + Math.sin(x * .083) * 3)) + (x % 7 === 0 ? 2 : 0); R(f, x, H - h, 1, h, P.perto); }
    velas = [[x0 - 3, CHAO + 8, 7], [x0 + w + 2, CHAO + 9, 9], [LX - 28, CHAO + 5, 6], [LX + 27, CHAO + 8, 8]].concat(pequena ? [] : [[Math.round((ed.x + ed.w + LX) / 2), CHAO + 6, 7]]).filter(v => v[0] > 1 && v[0] < W - 5);
    flocos = NEVE ? Array.from({ length: Math.round(W * .3) }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 9 + Math.random() * 20, f: Math.random() * 6.28 })) : [];
    nevoa = Array.from({ length: Math.round(W / 32) }, (_, i) => ({ x: Math.random() * W, y: CHAO - 3 + (i % 4) * 9, w: 50 + Math.random() * 70, v: (i % 2 ? 1 : -1) * (2 + Math.random() * 4) }));
    nuvens = Array.from({ length: 5 }, (_, i) => ({ x: Math.random() * W, y: 14 + i * 12, w: 34 + Math.random() * 60, v: 1 + Math.random() * 2 }));
  }
  function povoar() {      // algumas almas passeando e a de quem visita (a mesma alma toda vez que a pessoa volta)
    let s = null; try { s = localStorage.getItem("karthus.alma"); if (!s) localStorage.setItem("karthus.alma", s = Math.random().toString(36).slice(2, 9)); } catch (e) {}
    const nova = (nome, x) => ({ x, alvo: x, y: CHAO + 13 + Math.random() * 15, dz: 0, vz: 0, olha: 1, pausa: Math.random() * 4, vis: X.visual(nome, ""), ate: 0 });
    gente = Array.from({ length: pequena ? 2 : 5 }, (_, i) => nova("alma" + i * 7, 14 + Math.random() * (W - 28)));
    eu = nova(s || "visitante", Math.round((ed.x + ed.w + LX) / 2) - (pequena ? 0 : 14)); eu.y = CHAO + 19; eu.eu = true; eu.pausa = 1e9; gente.push(eu);
  }
  const cisco = (x, y, cor, f = 1) => ciscos.push({ x, y, vx: (Math.random() - .5) * 46 * f, vy: -(12 + Math.random() * 46) * f, t: .4 + Math.random() * .7, cor });
  const oval = (x, y, rx, ry, cor) => { g.fillStyle = cor; for (let j = -Math.floor(ry); j <= ry; j++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2))); g.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2, 1); } };
  const pular = (a, v) => { if (a.dz === 0) a.vz = v; };

  function passo(dt, agora) {
    for (const a of gente) {
      const d = a.alvo - a.x;
      if (Math.abs(d) > 1 && agora > a.ate) { a.x += Math.sign(d) * Math.min(Math.abs(d), (a.eu ? 58 : 13) * dt); a.olha = Math.sign(d); }
      else if ((a.pausa -= dt) < 0) { a.pausa = 2 + Math.random() * 6; a.alvo = Math.max(10, Math.min(W - 10, a.x + (Math.random() - .5) * 90)); }
      a.vz -= 210 * dt; a.dz = Math.max(0, a.dz + a.vz * dt); if (a.dz === 0) a.vz = 0;
    }
    for (const q of qs) {
      q.t += dt; if (q.bateu || q.t < .62) continue;
      q.bateu = true; for (let k = 0; k < 26; k++) cisco(q.x + (Math.random() - .5) * 40, q.y - 2, k % 3 ? P.magia : P.magiaC, 1.2);
      let pegou = 0; gente.forEach(a => { if (Math.abs(a.x - q.x) < 27 && Math.abs(a.y - q.y) < 16) { a.ate = agora + 2600; pular(a, 78); pegou++; } else if (Math.abs(a.x - q.x) < 60) pular(a, 46); });
      if (pegou) riso = agora + 1500;
    }
    qs = qs.filter(q => q.t < 1.4); ciscos = ciscos.filter(c => (c.t -= dt) > 0); ciscos.forEach(c => { c.vy += 90 * dt; c.x += c.vx * dt; c.y += c.vy * dt; });
    conj += ((qs.some(q => q.t < .7) || magia ? 1 : 0) - conj) * Math.min(1, dt * 6);
  }
  function pintar(dt, t, agora) {
    g.drawImage(fundo, 0, 0);
    for (const e of estrelas) { const b = Math.sin(t * e.v + e.f); if (b > -.2) R(g, e.x, e.y, 1, 1, css(P.lua, b > .7 ? 1 : .55)); }
    janelas.forEach(([x, y, w, h], i) => R(g, x, y, w, h, Math.sin(t * 1.3 + i * 2) + Math.sin(t * 5.1 + i) * .25 > -.85 ? P.fogoM : P.fogoS));
    X.lich(g, LX, LY + Math.sin(t * 1.1) * 2.4, { t, voz: riso > agora ? .35 + Math.abs(Math.sin(t * 17)) * .5 : 0, conjura: conj, P });
    velas.forEach(([x, y, h], i) => { const f = Math.sin(t * 9 + i * 2.1) + Math.sin(t * 14.3 + i); vela(g, x, y, h, f > 1.1 ? 1 : f < -1.2 ? 2 : 0); });
    qs.forEach(q => {
      if (q.t < .62) { const a = q.t / .62; oval(q.x, q.y, 25 * a, 9 * a, css(P.magia, .3)); for (let k = 0; k < 34; k++) { const an = k / 34 * 6.283 + t * 6; if (k % 4 < 3) R(g, q.x + Math.cos(an) * 26 - 1, q.y + Math.sin(an) * 9.5, 2, 1, k % 3 ? P.magia : P.magiaC); } }
      else { const v = Math.max(0, 1 - (q.t - .62) / .6); brilho(g, q.x, q.y - 5, 32 * v, P.magia, .5); oval(q.x, q.y, 27, 10, css(q.t < .7 ? P.magiaC : P.magia, .2 + .7 * v)); }
    });
    [...gente].sort((a, b) => a.y - b.y).forEach(a => {
      const fora = a.ate > agora; R(g, a.x - 5, a.y + 1, 10, 1, css(P.escuro, .5));
      X.alma(g, a.x, a.y - a.dz - (fora ? 0 : 1 + Math.sin(t * 2.4 + a.vis.fase) * 1.2), a.vis, { t, olha: a.olha, humor: a.eu && riso > agora && !fora ? "feliz" : "", apagada: fora, gorro: NEVE });
    });
    qs.forEach(q => { if (q.t < .62) return; const v = Math.max(0, 1 - (q.t - .62) / .5); for (let k = -3; k <= 3; k++) { const h = Math.round((26 - Math.abs(k) * 5 + (k & 1) * 4) * v); if (h > 1) { R(g, q.x + k * 6 - 2, q.y + 4 - Math.abs(k) - h, 4, h, css(P.magia, .85)); R(g, q.x + k * 6 - 1, q.y + 4 - Math.abs(k) - h, 2, h, P.magiaC); } } });
    ciscos.forEach(c => R(g, c.x, c.y, c.t > .35 ? 2 : 1, c.t > .35 ? 2 : 1, c.cor));
    g.fillStyle = css(P.lua, .055); for (const n of nevoa) { n.x += n.v * dt; if (n.x > W + 10) n.x = -n.w; if (n.x < -n.w - 10) n.x = W; const x = n.x | 0, w = n.w | 0; g.fillRect(x, n.y, w, 5); g.fillRect(x + 8, n.y - 3, w - 20, 3); }
    g.drawImage(frente, 0, 0);
    for (const f of flocos) { f.y += f.v * dt; f.x += Math.sin(t * .8 + f.f) * 7 * dt - 3 * dt; if (f.y > H) { f.y = -2; f.x = Math.random() * W; } const x = (f.x + W) % W; if (x > ed.x + 5 && x < ed.x + ed.w - 5 && f.y > ed.topo + 14 && f.y < CHAO) continue; R(g, x, f.y, f.v > 22 ? 2 : 1, f.v > 22 ? 2 : 1, css(P.neve, f.v > 16 ? .95 : .6)); }
    if (eu) hero.style.setProperty("--eu", `translate(${Math.round(eu.x * S)}px, ${Math.round((eu.y + 2.5) * S)}px)`);
  }
  let ult = 0;
  function quadro(agora) {
    if (!ligada) return; requestAnimationFrame(quadro);
    if (!visivel || document.hidden || agora - ult < 30) return;
    const dt = Math.min(.1, (agora - ult) / 1000); ult = agora; passo(dt, agora); pintar(dt, agora / 1000, agora);
  }
  const parada = () => { pintar(0, 3.2, performance.now()); };      // sem movimento: um quadro só

  const Cena = window.Cena = {
    NEVE, get P() { return P; },
    vestir(c) { cfg = c; P = X.paleta(c); pecas(); if (hero) { montar(); if (!ligada) parada(); } },
    iniciar(h, canvas) {
      hero = h; cv = canvas; g = cv.getContext("2d"); medir(); montar(); povoar();
      const onde = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) / S, (ev.clientY - r.top) / S]; };
      let larg = innerWidth; addEventListener("resize", () => { if (innerWidth === larg) return; larg = innerWidth; medir(); montar(); povoar(); if (!ligada) parada(); });
      const ligar = () => { ligada = !calmo.matches; if (ligada) { ult = performance.now(); requestAnimationFrame(quadro); } else parada(); }; ligar(); calmo.addEventListener("change", ligar);
      new IntersectionObserver(l => { visivel = l[0].isIntersecting; }).observe(hero);
      hero.addEventListener("pointermove", ev => { if (ev.pointerType === "mouse" && eu) eu.alvo = Math.max(9, Math.min(W - 9, onde(ev)[0])); });
      hero.addEventListener("click", ev => { if (!ligada || ev.target.closest("a, button")) return; const [x, y] = onde(ev), qx = Math.max(12, Math.min(W - 12, x)); if (eu && !matchMedia("(hover: hover)").matches) eu.alvo = qx; if (qs.length < 5) qs.push({ x: qx, y: Math.max(CHAO + 11, Math.min(H - 9, y)), t: 0 }); });
    },
    agora(sim) { magia = sim ? 1 : 0; },
    alma(c, nome, op = {}) { const q = c.getContext("2d"); q.clearRect(0, 0, c.width, c.height); X.alma(q, c.width / 2, c.height - 4, X.visual(nome, ""), { t: 1, olha: 1, gorro: NEVE, ...op }); },
    lich(c, t) { const q = c.getContext("2d"), p = X.paleta(t), w = c.width, h = c.height; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x - w / 2, y - h * .42), v = Math.min(6.9, y / h * 3 + 3.4 * Math.max(0, 1 - d / w)), i = Math.floor(v); R(q, x, y, 1, 1, p.ceu[Math.min(7, i + (v - i > bayer(x, y) ? 1 : 0))]); }
      const r = Math.round(w * .34); for (let j = -r; j <= r; j++) { const k = Math.floor(Math.sqrt(r * r - j * j)); R(q, w / 2 - k, h * .4 + j, k * 2, 1, j > r * .4 ? p.luaS : p.lua); } X.miniKarthus(q, w / 2, h - 3, { t: .4, P: p, dir: 1 }); },
    // retrato de campeão em pixels: o ícone reduzido a 22x22 e ampliado sem borrar
    retrato(c, url) { const im = new Image(); im.onload = () => { const q = c.getContext("2d"); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = "high"; const k = im.naturalWidth * .07; q.clearRect(0, 0, c.width, c.height); q.filter = "contrast(1.22) saturate(1.2) brightness(1.08)"; q.drawImage(im, k, k, im.naturalWidth - 2 * k, im.naturalHeight - 2 * k, 0, 0, c.width, c.height); c.classList.add("ok"); }; im.src = url; },
  };
})();
