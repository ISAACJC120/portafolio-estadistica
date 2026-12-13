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
    for(const animation of active.animations)animation.cancel();
    active.portal?.remove();
    root.classList.remove("is-booting");
    power.removeAttribute("aria-busy");
    document.getElementById("lcd-message").textContent = "PULSA ON PARA ENTRAR";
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
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return;
    event.preventDefault();
    if (boot) return;
    document.dispatchEvent(new Event("atlas:encender"));
    if (reduced.matches || root.dataset.motion === "off" || typeof lcd.animate !== "function") {
      location.hash = "panel";
      return;
    }
    const portal = document.getElementById("boot-signal").content.firstElementChild.cloneNode(true);
    const stack = document.querySelector(".device-stack");
    const active = { portal, animations: [] };
    boot = active;
    const animate = (element, frames, duration, easing, delay = 0) => {
      const animation = element.animate(frames, { duration, delay, easing, fill: "both" });
      active.animations.push(animation);
      return animation;
    };
    const smooth = "cubic-bezier(.24,.8,.22,1)";
    const push = "cubic-bezier(.55,.03,.24,.99)";
    try {
      power.setAttribute("aria-busy","true");
      root.classList.add("is-booting");
      document.getElementById("lcd-message").textContent = "INICIANDO…";
      document.body.append(portal);
      const origin = getComputedStyle(stack).transform;
      await animate(stack, [{transform:origin},{transform:"translateY(-4px) scale(1.04)"}], 235, smooth).finished;
      if (boot !== active) return;
      const screen = lcd.getBoundingClientRect();
      const device = stack.getBoundingClientRect();
      const w = window.innerWidth, h = window.innerHeight;
      const dx = w/2 - (screen.left + screen.width/2);
      const dy = h/2 - (screen.top + screen.height/2);
      const scale = Math.max(w/screen.width,h/screen.height)*1.05;
      // El punto de fuga es el centro de la pantalla, también si hay desplazamiento vertical.
      const x = device.left + device.width/2 - screen.left - screen.width/2;
      const y = device.top + device.height/2 - screen.top - screen.height/2;
      const end = `translate(${dx+x*(scale-1)}px,${dy+y*(scale-1)-4}px) scale(${scale*1.04})`;
      animate(stack,[{transform:"translateY(-4px) scale(1.04)"},{transform:end}],555,push);
      const crop = `inset(${screen.top}px ${w-screen.right}px ${h-screen.bottom}px ${screen.left}px round 12px)`;
      animate(portal.querySelector(".signal-orbit"),[
        {transform:"rotate(-68deg) scale(.15,.1)",opacity:0},
        {transform:"rotate(-20deg) scale(1.25,.62)",opacity:1}
      ],590,smooth,155);
      portal.querySelectorAll("path").forEach((line,i)=>{
        animate(line,[{strokeDashoffset:1},{strokeDashoffset:0}],460,smooth,205+i*55);
      });
      portal.querySelectorAll(".signal-logo i").forEach((bar,i)=>{
        animate(bar,[{transform:"scaleY(.05)",opacity:0},{transform:"scaleY(1)",opacity:1}],285,smooth,295+i*55);
      });
      await animate(portal,[
        {clipPath:crop,opacity:0,offset:0},
        {clipPath:crop,opacity:.15,offset:.035},
        {clipPath:"inset(0px 0px 0px 0px round 0px)",opacity:1,offset:1}
      ],540,push).finished;
      if(boot!==active)return;
      await animate(portal,[{transform:"scale(1)"},{transform:"scale(1.07)"}],155,smooth).finished;
      if(boot!==active)return;
      // El velo sale mientras entran las tarjetas. Nunca captura el foco ni bloquea un clic.
      active.animations=active.animations.filter(a=>a.effect.target===stack);
      active.portal=null;
      cancelBoot();
      location.hash="panel";
      try{
        await portal.animate([{opacity:1,transform:"scale(1.07)"},{opacity:0,transform:"scale(1.25)"}],
          {duration:245,easing:"ease-out",fill:"both"}).finished;
      }finally{portal.remove()}
    }catch{
      if(boot===active){cancelBoot();location.hash="panel"}
    }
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
  const typeSize = document.getElementById("type-size");
  function lectura(grande) {
    root.dataset.lectura = grande ? "grande" : "normal";
    typeSize.setAttribute("aria-pressed", String(grande));
    typeSize.textContent = grande ? "A−" : "A+";
    typeSize.title = grande ? "Restaurar tamaño del texto" : "Ampliar texto";
  }
  typeSize.hidden = false;
  try { lectura(localStorage.getItem("ic-lectura") === "grande"); } catch { lectura(false); }
  typeSize.onclick = () => {
    lectura(root.dataset.lectura !== "grande");
    try { localStorage.setItem("ic-lectura", root.dataset.lectura); } catch { /* sigue activo en esta pestaña */ }
  };
  showRoute(true);
})();
