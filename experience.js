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
  // Las transiciones son decorativas. La navegación responde desde el primer fotograma.
  const scenes={
    panel:['accent-ink','M82 44V20H106V44Z M114 20H138V44H114Z M82 52H106V76H82Z M114 52H138V76H114Z','M60 48H76M144 48H160M110 10V16M110 80V86'],
    evidencias:['violet','M71 71V25Q71 21 76 21H98L107 30H143V41 M71 71H140L153 40H84L71 71Z','M84 33L80 17L118 8L123 23 M101 53H132M97 60H120'],
    laboratorio:['accent-ink','M27 72C85 72 81 15 110 15S135 72 193 72','M51 73V65M66 73V60M81 73V47M96 73V31M110 73V21M124 73V31M139 73V47M154 73V60M169 73V65'],
    documentos:['pink','M90 75V12H123L139 28V75Z M123 12V28H139M100 40H128M100 49H128M100 58H118','M83 24H79V84H128V81M150 34V65'],
    perfil:['gold','M80 72C80 45 140 45 140 72 M126 32A16 16 0 1 1 94 32A16 16 0 1 1 126 32','M70 32V13H89 M131 13H150V32 M150 60V79H131 M89 79H70V60']
  };
  let scene;
  function transition(route){
    scene?.remove();
    if(!scenes[route]||reduced.matches||root.dataset.motion!=='on'||location.hash.startsWith('#seccion-'))return;
    const [color,outline,detail]=scenes[route];
    const layer=document.createElement('div');
    layer.className='scene-cut cut-'+route;
    layer.setAttribute('aria-hidden','true');
    layer.style.setProperty('--scene','var(--'+color+')');
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 220 94');
    for(const d of [outline,detail]){
      const line=document.createElementNS(ns,'path');
      line.setAttribute('d',d);line.setAttribute('pathLength','1');
      svg.append(line);
    }
    const label=document.createElement('span');
    label.textContent=titles[route];
    layer.append(svg,label);
    layer.onanimationend=event=>{if(event.target===layer)layer.remove()};
    document.querySelector('.workspace-screen').append(layer);
    scene=layer;
  }
  function showRoute(initial = false) {
    cancelBoot();
    const current = routeFromHash();
    const previous=root.dataset.view;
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
    if(!initial&&current!==previous)transition(current);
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
    if(root.dataset.motion==='off')scene?.remove();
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
