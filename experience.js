/* Navegación entre pantallas y transición desde la calculadora. Sin recargar los datos. */
(() => {
  "use strict";
  const root = document.documentElement;
  const views = [...document.querySelectorAll("main [data-view]")];
  const workspace = document.getElementById("workspace");
  const power = document.getElementById("power-on");
  const lcd = document.getElementById("calculator-lcd");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const titles = { inicio: "Calculadora de ideas", panel: "Menú principal", evidencias: "Portafolio", laboratorio: "Laboratorio", documentos: "Documentos", perfil: "Sobre mí" };
  let boot = null;

  function routeFromHash() {
    let hash = "";
    try { hash = decodeURIComponent(location.hash.slice(1)); } catch { /* Una ruta no válida abre la entrada. */ }
    if (hash.startsWith("seccion-")) return "evidencias";
    if (hash === "contacto") return "perfil";
    if (hash === "contenido") return root.dataset.view || "inicio";
    return Object.hasOwn(titles, hash) ? hash : "inicio";
  }
  function cancelBoot() {
    if (!boot) return;
    const active = boot;
    boot = null;
    active.animation?.cancel();
    active.portal?.remove();
    root.classList.remove("is-booting");
    power.removeAttribute("aria-busy");
    document.getElementById("lcd-message").innerHTML = "PULSA ON PARA ENTRAR";
  }
  function showRoute(initial = false) {
    cancelBoot();
    const current = routeFromHash();
    root.dataset.view = current;
    root.dataset.router = "ready";
    views.forEach(view => { view.hidden = view.dataset.view !== current; });
    workspace.hidden = current === "inicio";
    document.getElementById("screen-label").textContent = titles[current].toUpperCase();
    document.title = `${titles[current]} — Isaac Chávez`;
    document.querySelectorAll('#nav a[href^="#"]').forEach(link => {
      if (link.hash === `#${current}`) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    const menu = document.getElementById("menu-toggle");
    menu.setAttribute("aria-expanded", "false");
    document.getElementById("nav").classList.remove("is-open");
    // Cambiar de pantalla conserva los formularios, filtros y resultados existentes.
    if (!location.hash.startsWith("#seccion-")) window.scrollTo({ top: 0, behavior: "instant" });
    if (!initial) {
      const view = views.find(el => el.dataset.view === current);
      const heading = view?.querySelector("h1, h2");
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
      view?.classList.remove("view-enter");
      // El navegador registra la salida antes de reiniciar una entrada breve.
      requestAnimationFrame(() => {
        if (root.dataset.view === current && view) view.classList.add("view-enter");
      });
    }
  }
  async function encender(event) {
    // Conserva abrir en otra pestaña y las acciones normales del enlace.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return;
    event.preventDefault();
    if (boot) return;
    if (reduced.matches || root.dataset.motion === "off" || typeof lcd.animate !== "function") {
      location.hash = "panel";
      return;
    }
    power.setAttribute("aria-busy", "true");
    root.classList.add("is-booting");
    document.getElementById("lcd-message").textContent = "INICIANDO SISTEMA…";
    const rect = lcd.getBoundingClientRect();
    const portal = document.createElement("div");
    portal.className = "zoom-portal";
    portal.setAttribute("aria-hidden", "true");
    portal.inert = true;
    portal.append(lcd.cloneNode(true));
    portal.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
    Object.assign(portal.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
    document.body.append(portal);
    const scale = Math.max(window.innerWidth / rect.width, window.innerHeight / rect.height) * 1.03;
    const dx = (window.innerWidth - rect.width * scale) / 2 - rect.left;
    const dy = (window.innerHeight - rect.height * scale) / 2 - rect.top;
    const transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
    const animation = portal.animate([
      { transform: "translate(0, 0) scale(1)", opacity: 1, offset: 0 },
      { transform, opacity: 1, offset: 1 }
    ], { duration: 650, easing: "cubic-bezier(.65,0,.2,1)", fill: "forwards" });
    const active = { portal, animation };
    boot = active;
    try {
      await animation.finished;
      if (boot !== active) return;
      // El menú aparece detrás de la pantalla ampliada antes de desvanecerla.
      boot = null;
      root.classList.remove("is-booting");
      power.removeAttribute("aria-busy");
      document.getElementById("lcd-message").innerHTML = "PULSA ON PARA ENTRAR";
      location.hash = "panel";
      await portal.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" }).finished;
      portal.remove();
    } catch { /* Escape, navegación o movimiento reducido cancelan sin dejar capas. */ }
  }
  document.getElementById("launch").addEventListener("click", encender);
  power.addEventListener("click", encender);
  window.addEventListener("hashchange", () => showRoute());
  window.addEventListener("resize", () => {
    if (boot) { cancelBoot(); location.hash = "panel"; }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && boot) { cancelBoot(); power.focus(); }
  });
  const motionObserver = new MutationObserver(() => {
    if (boot && (root.dataset.motion === "off" || reduced.matches)) { cancelBoot(); location.hash = "panel"; }
  });
  motionObserver.observe(root, { attributes: true, attributeFilter: ["data-motion"] });
  showRoute(true);
})();
