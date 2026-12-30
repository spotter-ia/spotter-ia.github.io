const $ = id => document.getElementById(id), todos = (s, d = document) => [...d.querySelectorAll(s)], limite = (x, a, b) => Math.max(a, Math.min(b, x));
const calma = matchMedia("(prefers-reduced-motion: reduce)"), CURVA = "cubic-bezier(.2,.8,.2,1)";
const animar = (e, cuadros, ms, mas) => calma.matches ? null : e.animate(cuadros, {duration: ms, easing: CURVA, ...mas});
const crea = (etiqueta, texto, clase) => { const e = document.createElement(etiqueta); if (texto !== undefined) e.textContent = texto; if (clase) e.className = clase; return e; };
const svg = (etiqueta, atributos) => { const e = document.createElementNS("http://www.w3.org/2000/svg", etiqueta); for (const k in atributos) e.setAttribute(k, atributos[k]); return e; };
const alVer = (e, hacer, parte = .35) => new IntersectionObserver((x, o) => { if (x[0].isIntersecting) { o.disconnect(); hacer(); } }, {threshold: parte}).observe(e);

/* ---------- las dos bolas y la voz ---------- */
const movil = () => innerWidth <= 900;
const grande = crearBola($("bolaGrande"), (w, h) => ({x: w / 2, y: movil() ? innerHeight * .23 : h * .27, R: Math.min(h * .145, w * .19, 150), largo: Math.min(w * .47, 980)}));
const chica = crearBola($("bolaChica"), (w, h) => { const k = limite((h - 72) / 74, 0, 1); return {x: 41 + (w / 2 - 41) * k, y: 36 + 8 * k, R: 17 + 13 * k, largo: Math.min(w * .4, 260)}; });
addEventListener("pointermove", e => { grande.mirar(limite((e.clientX / innerWidth - .5) * 2, -1, 1), limite((e.clientY / innerHeight - .3) * 2, -1, 1)); }, {passive: true});

const voces = fetch("voces.json").then(r => r.json()).catch(() => ({})), sonido = new Audio(); sonido.preload = "none";
let turno = 0, voces_ = null; voces.then(v => { voces_ = v; frase(); });
const espera = ms => new Promise(r => setTimeout(r, ms));

function trocear(texto, dura) {
  const palabras = texto.split(" "), peso = w => w.length + 2 + (/[.!?]$/.test(w) ? 7 : /[,;:]$/.test(w) ? 3 : 0), total = palabras.reduce((a, w) => a + peso(w), 0), trozos = []; let t = 0, linea = [], largo = 0;
  palabras.forEach((w, i) => { linea.push([w, t * dura / total]); t += peso(w); largo += w.length + 1; if (i === palabras.length - 1 || largo > 74 || largo > 34 && /[.!?,;:]$/.test(w)) { trozos.push(linea); linea = []; largo = 0; } });
  return trozos;
}
async function decir(id, {pregunta, bola, donde, boton} = {}) {
  const mio = ++turno, v = (await voces)[id]; if (!v || mio !== turno) return; sonido.pause(); todos(".sonando").forEach(b => b.classList.remove("sonando")); boton?.classList.add("sonando");
  const otra = bola === grande ? chica : grande; otra.estado("lista"); if (bola === grande) { $("inicio").classList.add("charla"); $("radio").classList.remove("habla"); }
  else { $("radio").classList.remove("fuera"); $("radio").hidden = false; $("radio").classList.add("habla"); $("inicio").classList.remove("charla"); } $("escuchar").textContent = bola === chica ? "Parar" : "Escuchar";
  sonido.src = `audio/${id}.m4a`; sonido.preload = "auto"; sonido.load();
  if (pregunta) {
    bola.estado("escuchando"); donde.textContent = `«${pregunta}»`; animar(donde, [{opacity: 0}, {opacity: 1}], 250); await espera(1500); if (mio !== turno) return;
    bola.estado("pensando"); await espera(1700); if (mio !== turno) return;
  }
  // Si el navegador no deja sonar, la onda y los subtítulos van igual.
  let suena = true; try { await sonido.play(); } catch { suena = false; } if (mio !== turno) return;
  const inicio = performance.now(), ahora = () => suena ? sonido.currentTime : (performance.now() - inicio) / 1000, n = v.cuadros.length / 9;
  bola.voz(() => { const i = Math.floor(ahora() * 30); return i < n ? Array.from({length: 9}, (_, k) => (v.cuadros.charCodeAt(i * 9 + k) - 35) / 90) : null; }); bola.estado("hablando");
  const trozos = trocear(v.texto, v.dura); let cual = -1;
  await new Promise(fin => (function leer() {
    if (mio !== turno) return fin(); const t = ahora(); let i = trozos.findLastIndex(l => l[0][1] <= t + .05); if (i < 0) i = 0;
    if (i !== cual) { cual = i; donde.replaceChildren(...trozos[i].flatMap(([w]) => [crea("span", w), " "])); animar(donde, [{opacity: 0, transform: "translateY(8px)"}, {opacity: 1, transform: "none"}], 240); }
    todos("span", donde).forEach((s, k) => s.classList.toggle("ya", trozos[i][k][1] <= t + .08));
    if (suena && sonido.ended || t > v.dura + .4) return fin(); requestAnimationFrame(leer);
  })());
  if (mio === turno) callar();
}
function callar() {
  turno++; sonido.pause(); grande.estado("lista"); chica.estado("lista"); todos(".sonando").forEach(b => b.classList.remove("sonando"));
  $("inicio").classList.remove("charla"); $("radio").classList.remove("habla"); $("escuchar").textContent = "Escuchar"; $("subtituloGrande").textContent = ""; frase();
}
todos(".preguntas [data-di]").forEach(b => b.onclick = () => {
  if (b.classList.contains("sonando")) return callar();
  if (movil() && scrollY > innerHeight * .2) scrollTo({top: 0}); decir(b.dataset.di, {pregunta: b.textContent, bola: grande, donde: $("subtituloGrande"), boton: b});
});
todos(".personajes [data-di], .oir [data-di]").forEach(b => b.onclick = () => b.classList.contains("sonando") ? callar() : decir(b.dataset.di, {bola: chica, donde: $("subtituloChico"), boton: b}));

/* La radio de abajo dice lo que diría él en el tramo que estás leyendo. */
let tramo = "gasolina";
function frase() { if ($("radio").classList.contains("habla") || !voces_?.[tramo]) return; const t = voces_[tramo].texto, s = $("subtituloChico"); if (s.textContent === t) return; s.textContent = t; animar(s, [{opacity: 0, transform: "translateY(8px)"}, {opacity: 1, transform: "none"}], 280); }
$("escuchar").onclick = () => $("radio").classList.contains("habla") ? callar() : decir(tramo, {bola: chica, donde: $("subtituloChico")});
$("quitarRadio").onclick = () => { callar(); $("radio").classList.add("fuera"); };
const mirando = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; tramo = e.target.dataset.frase; frase(); }), {rootMargin: "-45% 0px -50% 0px"});
todos("section[data-frase]").forEach(s => mirando.observe(s));

/* ---------- el cielo avanza con la carrera ---------- */
const capas = {noche: document.querySelector(".noche"), alba: document.querySelector(".alba")}; let ultimo = 0, pendiente = false;
(function estrellas() {
  const c = $("estrellas"), p = c.getContext("2d"), pinta = () => { c.width = innerWidth; c.height = innerHeight; let s = 7; const az = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < innerWidth * innerHeight / 9000; i++) { p.fillStyle = `rgba(230,232,255,${.12 + az() * .5})`; const r = az() * 1.1 + .3; p.fillRect(az() * c.width, az() * c.height * .85, r, r); } };
  pinta(); let t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(pinta, 200); });
})();
function rodar() {
  pendiente = false; const y = scrollY, h = innerHeight, fin = $("instalar").offsetTop, noche = limite((y - h * .25) / (h * 1.1), 0, 1), alba = limite((y - fin + h * 1.15) / (h * 1.1), 0, 1);
  capas.noche.style.opacity = noche; capas.alba.style.opacity = alba; $("estrellas").style.opacity = noche * (1 - alba);
  $("cabecera").classList.toggle("bajado", y > 40); $("cabecera").classList.toggle("oculta", y > h && y > ultimo + 2); ultimo = y;
  if (!$("radio").classList.contains("habla")) $("radio").hidden = y < h * .55 || y + h * .75 > fin;
}
addEventListener("scroll", () => { if (!pendiente) { pendiente = true; requestAnimationFrame(rodar); } }, {passive: true}); addEventListener("resize", rodar); rodar();

/* ---------- spotter: el coche rival se arrastra ---------- */
(function pista() {
  const c = $("pista"), p = c.getContext("2d"), yo = {x: .5, y: .56}, rival = {x: .27, y: 1.1, vx: 0}; let w = 0, h = 0, corre = 0, antes = 0, coge = null, suelto = 0, visible = false, visto = "", desde = 0, dicho = "", dichoEn = 0, bandera = 0;
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (!visible) { $("ladoIzq").classList.remove("hay"); $("ladoDer").classList.remove("hay"); } }, {threshold: .45}).observe(c);
  const via = () => Math.min(w * .82, 430), px = x => w / 2 + (x - .5) * via(), CARRIL = {izq: .19, der: .81};
  function coche(x, y, color, techo) {
    const L = Math.min(h * .2, 104), A = L * .46; p.save(); p.translate(x, y);
    p.fillStyle = "rgba(0,0,0,.45)"; p.beginPath(); p.roundRect(-A / 2 + 4, -L / 2 + 6, A, L, A * .3); p.fill();
    p.fillStyle = "#08090e"; [[-1, -.29], [1, -.29], [-1, .29], [1, .29]].forEach(([i, j]) => p.fillRect(i * A * .5 - A * .09, j * L - L * .09, A * .18, L * .18));
    p.fillStyle = color; p.beginPath(); p.moveTo(-A * .4, -L * .46); p.quadraticCurveTo(0, -L * .54, A * .4, -L * .46); p.lineTo(A * .47, L * .4); p.quadraticCurveTo(0, L * .5, -A * .47, L * .4); p.closePath(); p.fill();
    p.fillStyle = techo; p.beginPath(); p.roundRect(-A * .32, -L * .16, A * .64, L * .4, A * .16); p.fill(); p.fillStyle = "rgba(150,190,230,.5)"; p.beginPath(); p.moveTo(-A * .34, -L * .1); p.lineTo(A * .34, -L * .1); p.lineTo(A * .28, -L * .22); p.lineTo(-A * .28, -L * .22); p.closePath(); p.fill();
    p.fillStyle = color; p.fillRect(-A * .52, L * .42, A * 1.04, L * .06); p.restore(); return L;
  }
  function faros(x, y) { const L = Math.min(h * .2, 104), g = p.createLinearGradient(0, y - L * .5, 0, y - L * 3); g.addColorStop(0, "rgba(255,236,190,.2)"); g.addColorStop(1, "rgba(255,236,190,0)"); p.fillStyle = g; p.beginPath(); p.moveTo(x - L * .18, y - L * .45); p.lineTo(x - L * .75, y - L * 3); p.lineTo(x + L * .75, y - L * 3); p.lineTo(x + L * .18, y - L * .45); p.fill(); }
  function avisar(texto, ojo) { if ($("aviso").textContent === texto) return; $("aviso").textContent = texto; $("aviso").classList.toggle("ojo", ojo); animar($("aviso"), [{transform: "scale(1.16)", opacity: .3}, {transform: "none", opacity: 1}], 260); }
  function bucle(t) {
    requestAnimationFrame(bucle); if (!visible || document.hidden) return; const dt = Math.min(.05, (t - (antes || t)) / 1000); antes = t;
    const d = Math.min(devicePixelRatio || 1, 1.75); w = c.clientWidth; h = c.clientHeight; if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } p.setTransform(d, 0, 0, d, 0, 0);
    if (!calma.matches) corre = (corre + dt * 620) % 4000;
    if (!coge && t - suelto > 1400 && !calma.matches) { rival.y -= dt * .13; rival.x += ((rival.lado || CARRIL.izq) - rival.x) * dt * 3; if (rival.y < -.2) { rival.y = 1.25; rival.lado = rival.lado === CARRIL.der ? CARRIL.izq : CARRIL.der; rival.x = rival.lado; } }
    p.fillStyle = "#0e1a16"; p.fillRect(0, 0, w, h); const v = via(), x0 = w / 2 - v / 2;
    p.fillStyle = "#1a1d28"; p.fillRect(x0, 0, v, h);
    for (let i = -1; i < h / 44 + 1; i++) { const y = i * 44 + corre % 88 - 44; p.fillStyle = Math.floor(i) % 2 ? "#b3392f" : "#d9d4cc"; p.fillRect(x0 - 10, y, 10, 44); p.fillRect(x0 + v, y, 10, 44); }
    p.fillStyle = "rgba(246,241,234,.28)"; for (let y = corre % 90 - 90; y < h; y += 90) { p.fillRect(x0 + v / 3 - 1.5, y, 3, 40); p.fillRect(x0 + v * 2 / 3 - 1.5, y, 3, 40); }
    p.globalCompositeOperation = "lighter"; faros(px(yo.x), h * yo.y); faros(px(rival.x), h * rival.y); p.globalCompositeOperation = "source-over";
    const L = coche(px(yo.x), h * yo.y, "#e2581a", "#2a1008"); coche(px(rival.x), h * rival.y, "#3f7fd0", "#0c1c33");
    // Los mismos tiempos que el programa: avisa enseguida, tarda más en dar vía libre y lo recuerda cada cinco segundos.
    const cerca = Math.abs(rival.y - yo.y) * h < L * 1.05, lado = cerca && Math.abs(rival.x - yo.x) > .12 ? rival.x < yo.x ? "izq" : "der" : ""; if (lado !== visto) { visto = lado; desde = t; }
    if (lado !== dicho && t - desde > (lado ? 50 : 600)) { dicho = lado; dichoEn = t; if (t > bandera) avisar(lado === "izq" ? "Coche a la izquierda" : lado === "der" ? "Coche a la derecha" : "Libre", !!lado); }
    else if (lado && lado === dicho && t - dichoEn > 5000) { dichoEn = t; avisar(lado === "izq" ? "Sigue a la izquierda" : "Sigue a la derecha", true); }
    $("ladoIzq").classList.toggle("hay", dicho === "izq"); $("ladoDer").classList.toggle("hay", dicho === "der");
  }
  requestAnimationFrame(bucle);
  const poner = e => { const r = c.getBoundingClientRect(); rival.x = limite((e.clientX - r.left - r.width / 2) / via() + .5, .08, .92); rival.y = limite((e.clientY - r.top) / r.height, .04, .96); if (Math.abs(rival.x - .5) < .3 && Math.abs(rival.y - yo.y) < .2) rival.x = rival.x < .5 ? CARRIL.izq : CARRIL.der; };
  c.onpointerdown = e => { coge = e.pointerId; c.setPointerCapture(coge); poner(e); }; c.onpointermove = e => { if (coge === e.pointerId) poner(e); }; c.onpointerup = c.onpointercancel = () => { coge = null; suelto = performance.now() + 2500; };
  c.onkeydown = e => { const m = {ArrowUp: [0, -.05], ArrowDown: [0, .05], ArrowLeft: [-1, 0], ArrowRight: [1, 0]}[e.key]; if (!m) return; e.preventDefault(); rival.y = limite(rival.y + m[1], .04, .96); if (m[0]) rival.x = rival.lado = m[0] < 0 ? CARRIL.izq : CARRIL.der; suelto = performance.now() + 4000; };
  const B = {amarilla: ["#ffd21f", "Bandera amarilla", "Pista despejada"], azul: ["#2f8dff", "Bandera azul"], negra: ["#f6f1ea", "Bandera negra"], reparar: ["#ff7a18", "Bandera de reparación, entra a boxes"]}; let quita;
  todos("[data-bandera]").forEach(b => b.onclick = () => { const [color, texto, luego] = B[b.dataset.bandera]; clearTimeout(quita); todos("[data-bandera]").forEach(x => x.setAttribute("aria-pressed", x === b)); $("marco").style.setProperty("--c", color); $("marco").classList.add("puesto"); bandera = performance.now() + 2600; avisar(texto, true);
    quita = setTimeout(() => { $("marco").classList.remove("puesto"); b.setAttribute("aria-pressed", false); avisar(luego || "Libre", false); }, 2600); });
})();

/* ---------- estrategia: las mismas cuentas que hace el programa ---------- */
(function plan() {
  const V = 20, CONSUMO = 2.9, DEPOSITO = 70, lista = $("vueltas"); for (let i = 1; i <= V; i++) lista.append(crea("li", String(i)));
  function calcular() {
    const hay = +$("litros").value, sobra = hay - V * CONSUMO, margen = CONSUMO * .7; $("litrosValor").textContent = hay; const li = [...lista.children]; li.forEach(x => x.className = "");
    if (sobra >= 0) { const justo = sobra < margen; $("planTitulo").textContent = justo ? "Llegas, pero muy justo" : "Sin paradas"; $("planTitulo").className = "plan llega"; $("planTexto").textContent = `${sobra < .1 ? "Llegas con el depósito vacío" : `Te sobran ${sobra.toFixed(1).replace(".", ",")} litros`}.${justo ? " Toca ahorrar un poco." : " Aprieta."}`; return; }
    const falta = margen - sobra, paradas = Math.max(1, Math.ceil(falta / DEPOSITO)), ultima = Math.max(1, Math.min(Math.floor(hay / CONSUMO - .3), V - 1)), primera = Math.max(1, Math.min(Math.ceil(V - (DEPOSITO * paradas - margen) / CONSUMO), ultima)), ideal = Math.max(primera, ultima - 1), queda = Math.max(0, hay - ideal * CONSUMO), litros = Math.ceil(Math.min((V - ideal) * CONSUMO + margen - queda, DEPOSITO - queda));
    $("planTitulo").textContent = `Parar en la vuelta ${ideal}`; $("planTitulo").className = "plan para"; $("planTexto").textContent = `Con esta gasolina no llegas. Puedes entrar entre la ${primera} y la ${ultima}. Repostar ${litros} litros.`;
    li.forEach((x, i) => x.className = i + 1 === ideal ? "parada" : i + 1 >= primera && i + 1 <= ultima ? "ventana" : "");
  }
  $("litros").oninput = calcular; calcular();
  // Se mueve sola una vez, para que se vea que responde.
  alVer($("litros"), () => { if (calma.matches) return; let toca = false; ["pointerdown", "keydown"].forEach(e => $("litros").addEventListener(e, () => toca = true, {once: true})); const t0 = performance.now(); (function va(t) { const k = (t - t0) / 2200; if (toca || k > 1) return; $("litros").value = Math.round(40 + Math.sin(k * Math.PI * 2) * 11); calcular(); requestAnimationFrame(va); })(t0); }, 1);
})();

/* ---------- coche: respuestas calculadas por el taller del programa ---------- */
fetch("reglajes.json").then(r => r.json()).then(R => {
  const cuerpo = document.querySelector("#matriz tbody"), FASES = [["entrada", "al entrar"], ["medio", "en mitad de curva"], ["salida", "al salir"]], SIGUE = {neutro: "subvira", subvira: "sobrevira", sobrevira: "neutro"}, botones = [];
  function poner(b, e) {
    botones.forEach(x => { const suyo = x === b ? e : "neutro"; x.dataset.e = suyo; x.textContent = suyo; x.setAttribute("aria-label", `${x.dataset.que}: ${suyo}`); }); const caja = $("cambios");
    if (e === "neutro") return caja.replaceChildren(crea("p", "El coche está equilibrado. No toco nada."));
    const filas = R[b.dataset.clave + "|" + e].map(([n, de, a]) => { const d = crea("div", undefined, "cambio"), v = crea("b", de); v.append(crea("i", "a"), a); d.append(crea("span", n[0].toUpperCase() + n.slice(1)), v); return d; });
    caja.replaceChildren(crea("p", `${e === "subvira" ? "Se va de morro" : "Se va de atrás"} ${b.dataset.frase}. Le cambiaría esto:`), ...filas); filas.forEach((f, i) => animar(f, [{opacity: 0, transform: "translateY(10px)"}, {opacity: 1, transform: "none"}], 300, {delay: i * 70, fill: "backwards"}));
  }
  ["lentas", "medias", "rápidas"].forEach(c => { const tr = crea("tr"), th = crea("th", c[0].toUpperCase() + c.slice(1)); th.scope = "row"; tr.append(th); FASES.forEach(([f, dicho]) => { const td = crea("td"), b = crea("button"); b.type = "button"; b.dataset.clave = `${f}|${c}`; b.dataset.que = `${f} de curvas ${c}`; b.dataset.frase = `${dicho} en las ${c}`; b.onclick = () => poner(b, SIGUE[b.dataset.e]); botones.push(b); td.append(b); tr.append(td); }); cuerpo.append(tr); });
  poner(botones[2], "sobrevira");
}).catch(() => { $("cambios").textContent = "No he podido cargar el ejemplo."; });

/* ---------- rally: el tramo ---------- */
(function tramoDeRally() {
  const LARGO = 12.8, A = 640, H = 200, V = "http://www.w3.org/2000/svg", CAMINO = "M24 168C70 168 78 120 118 122S168 176 210 158 226 74 276 66 330 128 372 118 392 40 446 34 482 96 526 92 566 44 616 40";
  // Dónde gana y dónde pierde respecto a su mejor pasada: kilómetro y segundos acumulados.
  const DIF = [[0, 0], [2.4, -.5], [4.1, -.9], [6.4, -1.2], [8, -1.4], [8.9, -.6], [10.6, -.9], [12.8, -1.7]];
  const DICE = [[0, "Sierra Alta, doce coma ocho kilómetros. Tu mejor tiempo es siete minutos y cuarenta y un segundos."], [3.2, "Un cuarto de tramo. Siete décimas por delante de tu mejor tiempo."], [6.4, "Mitad del tramo. Vas un segundo y dos décimas por delante de tu mejor tiempo."], [8.9, "En el kilómetro ocho coma cuatro se te han ido ocho décimas. Sigues por delante."], [11.8, "Último kilómetro."], [12.8, "Meta. Le quitas un segundo y siete décimas a tu mejor pasada."]];
  const coma = (x, n = 1) => x.toFixed(n).replace(".", ","), s = svg("svg", {viewBox: `0 0 ${A} ${H}`, role: "img", "aria-label": "Mapa de un tramo de rally de 12,8 kilómetros"}), trazo = mas => { const p = svg("path", {d: CAMINO, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", ...mas}); s.append(p); return p; };
  trazo({stroke: "rgba(246,241,234,.2)", "stroke-width": 15}); const base = trazo({stroke: "#151825", "stroke-width": 11}), hecho = trazo({stroke: "#ffb000", "stroke-width": 5}), n = base.getTotalLength ? (() => { document.body.append(s); const l = base.getTotalLength(); s.remove(); return l; })() : 900;
  [["Salida", 0, 24], ["Mitad", .5, 0], ["Meta", 1, 0]].forEach(([t, k]) => { const p = base.getPointAtLength(n * k), e = svg("text", {x: p.x, y: k === 1 ? p.y - 20 : p.y + 30, "text-anchor": k === 0 ? "start" : k === 1 ? "end" : "middle"}); e.textContent = t; s.append(e); });
  const coche = svg("circle", {r: 9, fill: "#ffb000", stroke: "#0d0f17", "stroke-width": 4}); s.append(coche); $("tramoMapa").append(s); hecho.setAttribute("stroke-dasharray", n);
  function poner(k) {
    const km = LARGO * k, p = base.getPointAtLength(n * k), i = Math.max(1, DIF.findIndex(d => d[0] >= km)), [a, b] = [DIF[i - 1], DIF[i]], d = a[1] + (b[1] - a[1]) * (km - a[0]) / (b[0] - a[0]), e = $("tramoDif");
    hecho.setAttribute("stroke-dashoffset", n * (1 - k)); coche.setAttribute("cx", p.x); coche.setAttribute("cy", p.y); $("tramoKm").textContent = coma(km); const nada = Math.abs(d) < .05; e.textContent = !k ? "–" : nada ? "0,0 s" : (d < 0 ? "−" : "+") + coma(Math.abs(d)) + " s"; e.className = !k || nada ? "" : d < 0 ? "gana" : "pierde";
    const t = `«${DICE.filter(x => x[0] <= km + .001).at(-1)[1]}»`, q = $("tramoDice"); if (q.textContent !== t) { q.textContent = t; animar(q, [{opacity: 0, transform: "translateY(6px)"}, {opacity: 1, transform: "none"}], 260); }
    $("tramoMando").setAttribute("aria-valuetext", `Kilómetro ${coma(km)}`);
  }
  let solo = true; $("tramoMando").oninput = e => { solo = false; poner(e.target.value / 1000); }; poner(0);
  // La primera vez lo recorre solo hasta la mitad, y enseña que se puede mover.
  alVer($("tramoMapa"), () => { const fin = .5; if (calma.matches) { $("tramoMando").value = fin * 1000; return poner(fin); } const t0 = performance.now(); (function va(t) { if (!solo) return; const x = limite((t - t0) / 3600, 0, 1), k = fin * (x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2); $("tramoMando").value = k * 1000; poner(k); if (x < 1) requestAnimationFrame(va); })(t0); }, .6);
})();

/* ---------- skins ---------- */
(function disenos() {
  const L = [["Oficial", "#141a22", "#ffb000"], ["Ámbar", "#ffb000", "#141a22"], ["Clásica", "#efe9da", "#1f4f9a"], ["Noche", "#142a52", "#18c9c4"], ["Fábrica", "#f4f4f2", "#1b2230"], ["Prototipo", "#f4f4f2", "#111"], ["Resistencia", "#d5202c", "#f4f4f2"]], foto = $("skinFoto"), caja = document.querySelector(".disenos"), ruta = n => `img/skin-${n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")}.webp`;
  L.forEach(([n, a, b], i) => { const x = crea("button"), c = crea("i"); x.type = "button"; c.style.cssText = `--a:${a};--b:${b}`; x.append(c, n); x.setAttribute("aria-pressed", String(!i));
    x.onclick = async () => { todos("button", caja).forEach(o => o.setAttribute("aria-pressed", String(o === x))); const nueva = new Image(); nueva.src = ruta(n); try { await nueva.decode(); } catch { return; } if (x.getAttribute("aria-pressed") !== "true") return; foto.src = nueva.src; foto.alt = `Coche de carreras con el diseño ${n} de Spotter IA`; animar(foto, [{opacity: .25}, {opacity: 1}], 320); };
    caja.append(x); });
})();

/* ---------- dashboard: las pantallas de espera se mueven; las de carrera son fotos ---------- */
(function pantallas() {
  const L = [["Estelas", "estelas", "Pantalla de espera con el dorsal encendido en verde, el nombre en rosa y líneas de luz que cruzan por detrás", 1], ["Ocaso", "ocaso", "Pantalla de espera con el dorsal y el nombre en metal, en 3D, sobre un atardecer retro", 1], ["Túnel", "tunel", "Pantalla de espera con un dorsal cromado que gira en un túnel de luces", 1], ["Chispas", "chispas", "Pantalla de espera con un dorsal de carbono dando volteretas entre chispas", 1], ["Hipervelocidad", "hiper", "Pantalla de espera con cada cifra del dorsal moviéndose como una ola", 1], ["Pista de noche", "noche", "Pantalla de espera con un dorsal en llamas sobre una pista de noche", 1], ["Neón", "neon", "Pantalla de espera con el dorsal en tubos de neón", 1], ["Volante", "volante", "Página de volante de carreras: ruedas, marcha, tiempos, control de tracción, reparto, mapa motor y gasolina, cada caja con su marco"], ["Relativo", "relativo", "Página con los coches que van cerca, su distancia, su mejor vuelta y la última"], ["Con aurora", "aurora", "Página de carrera con una aurora boreal de fondo y los números en verde"], ["Con lava", "lava", "Página del coche con una textura de lava de fondo y los números en naranja"], ["Carrera", "carrera", "Página de carrera: marcha, velocidad, tiempos, gasolina y distancias"], ["Hazlo tuyo", "editor", "Una página propia mientras se montan sus widgets, con uno elegido para moverlo o cambiar su tamaño"], ["Paradas", "paradas", "El esquema de paradas, que sale solo cuando hay varias estrategias"], ["Coche", "morado", "Una página propia con gomas, frenos y temperaturas, sobre fondo morado"], ["Mapa", "mapa", "Página del mapa del circuito con los coches"], ["Ingeniero", "ingeniero", "Página del ingeniero, con botones para preguntarle tocando la pantalla"]], cajas = todos(".pantallas"), foto = $("tableroFoto"), video = $("tableroVideo"); let cual = 0, visible = false;
  function mover() { const [, n, , v] = L[cual]; if (!v || calma.matches) { video.pause(); video.hidden = true; return; } if (!visible) return video.pause(); if (video.dataset.n !== n) { video.hidden = true; video.dataset.n = n; video.src = `img/dash-${n}.mp4`; } video.play().then(() => { if (video.dataset.n === n && L[cual][1] === n) video.hidden = false; }).catch(() => {}); }
  L.forEach(([n, a, alt, v], i) => { const b = crea("button", n); b.type = "button"; b.setAttribute("aria-pressed", String(!i)); b.onclick = () => { cual = i; cajas.forEach(c => todos("button", c).forEach(o => o.setAttribute("aria-pressed", String(o === b)))); video.pause(); video.hidden = true; foto.src = `img/dash-${a}.webp`; foto.alt = alt; animar(foto, [{opacity: .3}, {opacity: 1}], 280); mover(); }; cajas[v ? 0 : 1].append(b); });
  new IntersectionObserver(e => { visible = e.at(-1).isIntersecting; mover(); }, {threshold: .3}).observe(foto.parentElement);
})();

/* ---------- meta: radar y vueltas ---------- */
(function graficas() {
  const F = [["Ritmo", 92], ["Consistencia", 84], ["Frenada", 71], ["Neumáticos", 78], ["Defensa", 57], ["Adelantam.", 66]], R = 92, s = svg("svg", {viewBox: "-165 -122 330 244", role: "img", "aria-label": "Notas: " + F.map(f => f.join(" ")).join(", ")}), punto = (i, r) => [Math.cos(-Math.PI / 2 + i * Math.PI / 3) * r, Math.sin(-Math.PI / 2 + i * Math.PI / 3) * r], poli = f => F.map((x, i) => punto(i, f(x)).map(n => n.toFixed(1)).join(",")).join(" ");
  [.33, .66, 1].forEach(k => s.append(svg("polygon", {points: poli(() => R * k), fill: "none", stroke: "rgba(246,241,234,.16)"})));
  const forma = svg("polygon", {points: poli(x => R * x[1] / 100), fill: "#ffb000", "fill-opacity": .2, stroke: "#ffb000", "stroke-width": 2.5, "stroke-linejoin": "round"}); s.append(forma);
  F.forEach(([n], i) => { const [x, y] = punto(i, R + 15), t = svg("text", {x, y: y + 4, "text-anchor": Math.abs(x) < 8 ? "middle" : x > 0 ? "start" : "end"}); t.textContent = n; s.append(t); }); $("radar").append(s);
  const T = [110.1, 108.2, 107.9, 107.8, 107.6, 107.9, 107.7, 107.8, 108.1, 108.0, 108.3, 112.6, 109.4, 108.1, 107.8, 107.6, 107.7, 107.9], A = 460, H = 240, izq = 54, min = 107.4, max = 112.8, X = i => izq + (A - izq - 12) * i / (T.length - 1), Y = t => 14 + (H - 46) * (1 - (t - min) / (max - min)), hora = t => `1:${(t - 60).toFixed(1).padStart(4, "0").replace(".", ",")}`;
  const g = svg("svg", {viewBox: `0 0 ${A} ${H}`, role: "img", "aria-label": "Tiempo por vuelta en una carrera de 18 vueltas. La vuelta 12, con la parada, es la más lenta."}); [108, 110, 112].forEach(t => { g.append(svg("line", {x1: izq, x2: A - 12, y1: Y(t), y2: Y(t), stroke: "rgba(246,241,234,.13)"})); const e = svg("text", {x: izq - 9, y: Y(t) + 4, "text-anchor": "end"}); e.textContent = hora(t); g.append(e); });
  [1, 6, 12, 18].forEach(n => { const e = svg("text", {x: X(n - 1), y: H - 8, "text-anchor": "middle"}); e.textContent = n === 1 ? "Vuelta 1" : n; if (n === 1) e.setAttribute("text-anchor", "start"); g.append(e); });
  const linea = svg("polyline", {points: T.map((t, i) => `${X(i)},${Y(t)}`).join(" "), fill: "none", stroke: "#ffb000", "stroke-width": 2.5, "stroke-linejoin": "round"}), bola = svg("circle", {r: 6, fill: "#ffb000", stroke: "#0d0f17", "stroke-width": 3, opacity: 0}); g.append(linea, bola); $("tiempos").append(g);
  const globo = crea("div", undefined, "globo"); globo.hidden = true; $("tiempos").append(globo);
  g.onpointermove = e => { const r = g.getBoundingClientRect(), k = r.width / A, i = limite(Math.round(((e.clientX - r.left) / k - izq) / (A - izq - 12) * (T.length - 1)), 0, T.length - 1); bola.setAttribute("cx", X(i)); bola.setAttribute("cy", Y(T[i])); bola.setAttribute("opacity", 1); globo.hidden = false; globo.textContent = `Vuelta ${i + 1}: ${hora(T[i])}${i === 11 ? ", con parada" : ""}`; globo.style.left = limite(X(i) * k, 80, r.width - 70) + "px"; globo.style.top = Y(T[i]) * k + "px"; }; g.onpointerleave = () => { globo.hidden = true; bola.setAttribute("opacity", 0); };
  alVer($("meta").querySelector(".panel"), () => { animar(forma, [{transform: "scale(.05)"}, {transform: "none"}], 900); const n = linea.getTotalLength(); animar(linea, [{strokeDasharray: n, strokeDashoffset: n}, {strokeDasharray: n, strokeDashoffset: 0}], 1500); });
})();

/* ---------- piezas y versión ---------- */
alVer(document.querySelector(".piezas"), () => { if (calma.matches) return; todos("[data-cuenta]").forEach(b => { const fin = +b.dataset.cuenta, t0 = performance.now(); (function va(t) { const k = limite((t - t0) / 900, 0, 1); b.textContent = Math.round(fin * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(va); })(t0); }); });
fetch("https://api.github.com/repos/NeuroAIgency/spotter-ia/releases/latest").then(r => r.ok ? r.json() : null).then(v => { if (v?.name) $("version").textContent = `${v.name}, del ${new Date(v.published_at).toLocaleDateString("es-ES", {day: "numeric", month: "long"})}`; }).catch(() => {});
