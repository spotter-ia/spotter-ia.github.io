/* La guía de instalación. Al descargar, el ZIP baja y a la vez se abre con los pasos. */
(function guia() {
  const g = $("guia"), hojas = todos(".hoja", g), lista = g.querySelector(".guia-pasos"), cuerpo = g.querySelector(".guia-hojas"), ULTIMO = hojas.length - 2, CLAVE = "spotter-guia"; let paso = 0, lejos = 0, tecleo = 0, bajando = false;
  // Un móvil o un Mac no pueden instalarlo: se dice antes de bajar nada.
  const sistema = navigator.userAgentData?.platform || navigator.platform || "", windows = /win/i.test(sistema) || /windows/i.test(navigator.userAgent), recuerda = v => { try { if (v === undefined) return +localStorage.getItem(CLAVE) || 0; localStorage.setItem(CLAVE, v); } catch { return 0; } };
  hojas.forEach((h, i) => { const li = crea("li"), b = crea("button"); b.type = "button"; b.append(crea("i", i > ULTIMO ? "?" : String(i + 1)), crea("span", h.dataset.paso)); b.onclick = () => ir(i); li.append(b); lista.append(li); });
  function ir(i, sin) {
    paso = limite(i, 0, hojas.length - 1); if (paso <= ULTIMO) lejos = Math.max(lejos, paso); hojas.forEach((h, k) => h.classList.toggle("ver", k === paso));
    todos("button", lista).forEach((b, k) => { b.classList.toggle("hecho", k < lejos && k !== paso); k === paso ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"); if (k <= ULTIMO) b.firstChild.textContent = k < lejos && k !== paso ? "✓" : String(k + 1); });
    $("guiaAtras").style.visibility = paso ? "" : "hidden"; $("guiaCuenta").textContent = paso > ULTIMO ? "" : `${paso + 1} de ${ULTIMO + 1}`; $("guiaSigue").textContent = paso >= ULTIMO ? "Listo" : "Siguiente"; cuerpo.scrollTop = 0;
    if (!sin) { animar(hojas[paso], [{opacity: 0, transform: "translateX(14px)"}, {opacity: 1, transform: "none"}], 260); recuerda(paso); } if (hojas[paso].querySelector("#consola")) consola(); else clearTimeout(tecleo);
  }
  function consola() {
    const c = $("consola"), L = ["Paso 1 de 6: Python", "Paso 2 de 6: componentes de voz", "Paso 3 de 6: voces (unos 400 MB)", "Paso 4 de 6: Codex de OpenAI", "Paso 5 de 6: tu cuenta de ChatGPT", "Paso 6 de 6: plugin de SimHub", "", "INSTALADO"], coche = k => { const x = k % 26; return "|" + (".".repeat(26).slice(0, x) + "-=[o]>" + ".".repeat(26)).slice(6, 26) + "| 0" + Math.floor(k / 9) + ":" + String(k * 7 % 60).padStart(2, "0"); }, pinta = (n, k) => c.replaceChildren(...L.slice(0, n).flatMap((l, i) => [i === 7 ? crea("b", l) : l, "\n"]), n && n < 7 && k !== undefined ? coche(k) : "");
    clearTimeout(tecleo); if (calma.matches) return pinta(8); let k = 0; (function otra() { const n = Math.min(8, 1 + Math.floor(k / 12)); pinta(n, k); k++; tecleo = setTimeout(n < 8 ? otra : consola, n < 8 ? 110 : 4200); })();
  }
  function estado() {
    const e = $("guiaEstado"); e.classList.toggle("aviso-so", !windows);
    if (!windows) e.replaceChildren("Se instala en un PC con Windows: ábrelo desde allí. Estos son los pasos."); else if (bajando) e.replaceChildren(crea("b", "Descargando SpotterIA.zip."), " Mientras, mira lo que viene."); else e.replaceChildren("Instalar Spotter IA, paso a paso");
  }
  function abrir(desde) { if (g.open) return; if (typeof callar === "function" && !sonido.paused) callar(); estado(); lejos = 0; ir(desde, true); g.showModal(); animar(g, [{opacity: 0, transform: "translateY(18px) scale(.985)"}, {opacity: 1, transform: "none"}], 320); }
  const cerrar = () => { clearTimeout(tecleo); g.close(); };
  g.addEventListener("close", () => { clearTimeout(tecleo); if (location.hash === "#guia") history.replaceState(null, "", location.pathname + location.search); });
  todos("[data-bajar]").forEach(b => b.addEventListener("click", e => { bajando = windows; if (!windows) e.preventDefault(); abrir(0); }));
  todos("[data-guia]").forEach(b => b.addEventListener("click", e => { e.preventDefault(); abrir(limite(recuerda(), 0, ULTIMO)); }));
  $("guiaSigue").onclick = () => paso >= ULTIMO ? cerrar() : ir(paso + 1); $("guiaAtras").onclick = () => ir(paso - 1); $("guiaCerrar").onclick = cerrar; g.addEventListener("click", e => { if (e.target === g) cerrar(); });
  g.addEventListener("keydown", e => { if (e.target.closest("summary,a")) return; if (e.key === "ArrowRight" && paso < hojas.length - 1) ir(paso + 1); if (e.key === "ArrowLeft" && paso) ir(paso - 1); });
  // Con spotter-ia.github.io/#guia se abre directamente: sirve para mandárselo a alguien.
  if (location.hash === "#guia") abrir(0); addEventListener("hashchange", () => location.hash === "#guia" && abrir(0));
})();
