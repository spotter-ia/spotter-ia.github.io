// La misma bola que lleva el programa: una brasa que late al escuchar, se calienta pensando y se aplana en la onda de su voz.
function crearBola(lienzo, geometria) {
  const p = lienzo.getContext("2d"), PUNTOS = 140, CAPAS = 3, mezcla = (a, b, k) => a + (b - a) * k, limite = (x, a, b) => Math.max(a, Math.min(b, x));
  const quieta = matchMedia("(prefers-reduced-motion: reduce)");
  const HUMOR = {
    lista: {c: [[150, 66, 18], [226, 124, 20], [255, 204, 110]], def: .06, giro: .35, luz: .6},
    escuchando: {c: [[24, 92, 190], [74, 168, 255], [206, 236, 255]], def: .08, giro: .6, luz: .85},
    pensando: {c: [[214, 52, 20], [255, 122, 24], [255, 214, 120]], def: .17, giro: 2.1, luz: 1},
    hablando: {c: [[226, 88, 18], [255, 176, 0], [255, 236, 190]], def: .05, giro: .6, luz: 1}
  };
  const v = {c: HUMOR.lista.c.map(x => [...x]), def: .06, giro: .3, luz: .3, onda: 0, mic: 0, fuerza: 0, bandas: new Array(8).fill(0), calor: 0, impulso: 0};
  let estado = "lista", desde = 0, cuadro = () => null, chispas = [], fase = Math.random() * 9, antes = 0, visible = true, ancho = 0, alto = 0, tiraX = 0, tiraY = 0, ojoX = 0, ojoY = 0;
  new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; }).observe(lienzo);
  const ruido = (a, t, s) => (Math.sin(a * 2 + t * 1.1 + s) + Math.sin(a * 3 - t * 1.7 + s * 2.3) + Math.sin(a * 5 + t * .9 + s * 4.1) * .5) / 2.5;
  const tono = (c, a, blanco = 0) => `rgba(${c.map(x => Math.round(mezcla(x, 255, blanco))).join(",")},${a})`;

  function avanzar(dt) {
    const H = HUMOR[estado], k = 1 - Math.exp(-dt * 6), rapido = 1 - Math.exp(-dt * 22), habla = estado === "hablando", s = habla ? cuadro() : null;
    v.c.forEach((c, i) => c.forEach((_, j) => c[j] = mezcla(c[j], H.c[i][j], k))); for (const x of ["def", "giro", "luz"]) v[x] = mezcla(v[x], H[x], k);
    v.onda = limite(mezcla(v.onda, habla ? 1.02 : -.02, 1 - Math.exp(-dt * (habla ? 6 : 8))), 0, 1);
    // Sin micrófono de verdad en la web: un latido irregular, como una frase.
    const t = performance.now() / 1000, voz = estado === "escuchando" ? limite(.45 + .35 * Math.sin(t * 9) * Math.sin(t * 3.7) + .2 * Math.sin(t * 17), 0, 1) : 0;
    v.mic = mezcla(v.mic, voz, rapido); v.fuerza = mezcla(v.fuerza, s ? s[0] : 0, rapido); v.bandas.forEach((b, i) => v.bandas[i] = mezcla(b, s ? s[i + 1] : 0, rapido));
    v.calor = mezcla(v.calor, estado === "pensando" ? limite((performance.now() - desde) / 4000, 0, 1) : 0, k); v.impulso *= Math.exp(-dt * 5);
    fase += dt * v.giro * (1 + v.calor * .8); ojoX = mezcla(ojoX, tiraX, k * .6); ojoY = mezcla(ojoY, tiraY, k * .6);
    if (estado === "pensando" && chispas.length < 40 && Math.random() < dt * (14 + 22 * v.calor)) chispas.push({a: Math.random() * 6.28, d: 1, va: 1.6 + Math.random() * 1.8, vd: .25 + Math.random() * .6, vida: 1, gasta: .7 + Math.random() * .8});
    chispas = chispas.filter(c => { c.a += c.va * dt; c.d += c.vd * dt; c.vida -= c.gasta * dt; return c.vida > 0; });
  }
  function contorno(capa, g) {
    const o = v.onda, suave = o * o * (3 - 2 * o), q = [], dx = ojoX * g.R * .1 * (capa + 1) * (1 - o), dy = ojoY * g.R * .1 * (capa + 1) * (1 - o);
    for (let i = 0; i < PUNTOS; i++) {
      const a = i / PUNTOS * Math.PI * 2, r = g.R * (1 - capa * .2) * (1 + (v.def + v.calor * .05 + v.mic * .28) * ruido(a + fase * (capa % 2 ? -1 : 1) * .7, fase * 1.6, capa * 1.9) + v.impulso * .12 + Math.sin(fase * 4) * .015);
      const u = Math.cos(a), sobre = Math.sin(a) < 0 ? -1 : 1, punta = Math.pow(1 - u * u, 1.4), t = fase * 3 + capa * 1.3; let y = 0;
      for (let b = 0; b < 8; b++) y += Math.sin(u * (2.4 + b * 2.3) * (1 + capa * .13) + t * (b % 2 ? -1.3 : 1.1) + b * 1.7) * v.bandas[b] * (1 - b * .06);
      const oy = Math.tanh(y * (.95 - capa * .2) * v.fuerza * v.fuerza * 1.9) * g.R * 1.15 * punta + sobre * (1 + punta * v.fuerza * (g.R * .13 - capa * 2.2)), ox = u * g.largo * (1 - capa * .05);
      q.push([g.x + dx + mezcla(u * r, ox, suave), g.y + dy + mezcla(Math.sin(a) * r, oy, suave)]);
    }
    return q;
  }
  function dibujar() {
    const d = Math.min(devicePixelRatio || 1, 1.75); ancho = lienzo.clientWidth; alto = lienzo.clientHeight; if (!ancho || !alto) return;
    if (lienzo.width !== Math.round(ancho * d) || lienzo.height !== Math.round(alto * d)) { lienzo.width = Math.round(ancho * d); lienzo.height = Math.round(alto * d); }
    p.setTransform(d, 0, 0, d, 0, 0); p.clearRect(0, 0, ancho, alto); const g = geometria(ancho, alto), R = g.R; p.globalCompositeOperation = "lighter";
    const h = p.createRadialGradient(0, 0, 0, 0, 0, R * 2.4), brillo = v.luz * (.3 + .3 * v.fuerza + .25 * v.calor + .25 * v.mic); h.addColorStop(0, tono(v.c[1], brillo)); h.addColorStop(.45, tono(v.c[0], brillo * .36)); h.addColorStop(1, tono(v.c[0], 0));
    p.save(); p.translate(g.x, g.y); p.scale(mezcla(1, Math.max(1.5, g.largo / R * .72), v.onda), 1 - v.onda * .35); p.fillStyle = h; p.fillRect(-R * 2.4, -R * 2.4, R * 4.8, R * 4.8); p.restore();
    if (v.mic > .04) for (let i = 0; i < 3; i++) { const e = (fase * .8 + i / 3) % 1; p.beginPath(); p.arc(g.x, g.y, R * (1.08 + e * (.35 + v.mic * .5)), 0, 6.29); p.strokeStyle = tono(v.c[1], (1 - e) * v.mic * .45); p.lineWidth = 1.5; p.stroke(); }
    for (let capa = 0; capa < CAPAS; capa++) {
      const q = contorno(capa, g), n = q.length; p.beginPath(); p.moveTo((q[n - 1][0] + q[0][0]) / 2, (q[n - 1][1] + q[0][1]) / 2);
      for (let i = 0; i < n; i++) { const b = q[(i + 1) % n]; p.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + b[0]) / 2, (q[i][1] + b[1]) / 2); }
      const l = p.createRadialGradient(g.x - R * .28 * (1 - v.onda), g.y - R * .32 * (1 - v.onda), 0, g.x, g.y, mezcla(R, g.largo, v.onda) * 1.05), op = mezcla(.34 + capa * .12, .5 + capa * .16, v.onda), blanco = v.calor * .3 * (capa + 1) / 3;
      l.addColorStop(0, tono(v.c[2], op, blanco)); l.addColorStop(.5, tono(v.c[1], op * .92, blanco)); l.addColorStop(1, tono(v.c[0], op * mezcla(.55, .1, v.onda))); p.fillStyle = l; p.fill();
    }
    chispas.forEach(c => { p.beginPath(); p.moveTo(g.x + Math.cos(c.a - .14) * R * (c.d - .04), g.y + Math.sin(c.a - .14) * R * (c.d - .04)); p.lineTo(g.x + Math.cos(c.a) * R * c.d, g.y + Math.sin(c.a) * R * c.d); p.strokeStyle = tono(v.c[2], c.vida * .9 * (1 - v.onda)); p.lineWidth = Math.max(1.4, R * .018); p.lineCap = "round"; p.stroke(); });
    p.globalCompositeOperation = "source-over";
  }
  (function bucle(ahora) {
    requestAnimationFrame(bucle); if (!visible || document.hidden) return;
    if (ahora - antes < (quieta.matches ? 120 : estado === "lista" && v.onda < .01 ? 30 : 0)) return;
    const dt = Math.min(.05, (ahora - (antes || ahora)) / 1000) * (quieta.matches ? .4 : 1); antes = ahora; avanzar(dt); dibujar();
  })(performance.now());
  return {estado(e) { if (e === estado) return; estado = e; desde = performance.now(); v.impulso = 1; }, voz(f) { cuadro = f; }, mirar(x, y) { tiraX = x; tiraY = y; }};
}
