(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const datos = window.PORTAFOLIO || {};
  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const numberFormat = new Intl.NumberFormat("es-EC", { maximumFractionDigits: 6 });
  const numero = n => numberFormat.format(n);
  const exacto = n => String(n).replace(".", ",");
  const normalizar = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  function nodo(tag, clase, texto) {
    const el = document.createElement(tag);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }
  function urlSegura(value) {
    if (typeof value !== "string" || !value.trim()) return null;
    try {
      const url = new URL(value.trim());
      return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
    } catch { return null; }
  }
  function guardar(key, value) { try { localStorage.setItem(key, value); } catch { /* La preferencia sigue funcionando en esta sesión. */ } }
  function leer(key) { try { return localStorage.getItem(key); } catch { return null; } }
  function enlazar(id, value) {
    const el = $(id), url = urlSegura(value);
    if (el && url) { el.href = url; el.target = "_blank"; el.rel = "noopener noreferrer"; }
  }
  function iniciarNavegacion() {
    root.classList.add("js-ready");
    if ($("year")) $("year").textContent = String(new Date().getFullYear());
    if ($("periodo") && datos.periodo) $("periodo").textContent = `Período académico ${datos.periodo}`;
    ["cv-link", "profile-cv"].forEach(id => enlazar(id, datos.hojaDeVidaUrl));
    enlazar("certificate-link", datos.certificadoUrl);
    const themeButton = $("theme-toggle");
    if (themeButton) {
      themeButton.hidden = false;
      function tema(value) {
        root.dataset.theme = value;
        const label = value === "dark" ? "Activar modo claro" : "Activar modo oscuro";
        themeButton.setAttribute("aria-label", label); themeButton.title = label;
        document.querySelector('meta[name="theme-color"]').content = value === "dark" ? "#080919" : "#f5f6ff";
      }
      tema(leer("ic-estadistica-tema") === "light" ? "light" : "dark");
      themeButton.addEventListener("click", () => { const value = root.dataset.theme === "dark" ? "light" : "dark"; tema(value); guardar("ic-estadistica-tema", value); });
    }
    const motion = $("motion-toggle");
    if (motion) {
      motion.hidden = false;
      let paused = leer("ic-estadistica-movimiento") === "off";
      function aplicarMovimiento() {
        const off = paused || reducedMotion.matches;
        root.dataset.motion = off ? "off" : "on";
        motion.setAttribute("aria-pressed", String(off));
        const label = reducedMotion.matches ? "Animaciones pausadas por tu preferencia de movimiento reducido" : off ? "Activar animaciones" : "Pausar animaciones";
        motion.setAttribute("aria-label", label); motion.title = label;
        motion.disabled = reducedMotion.matches;
        motion.firstElementChild.textContent = off ? "▷" : "Ⅱ";
      }
      motion.addEventListener("click", () => { paused = !paused; guardar("ic-estadistica-movimiento", paused ? "off" : "on"); aplicarMovimiento(); });
      reducedMotion.addEventListener("change", aplicarMovimiento);
      aplicarMovimiento();
    }
    const menu = $("menu-toggle"), nav = $("nav");
    if (menu && nav) {
      menu.hidden = false;
      function cerrarMenu() { menu.setAttribute("aria-expanded", "false"); nav.classList.remove("is-open"); }
      menu.addEventListener("click", () => { const open = menu.getAttribute("aria-expanded") !== "true"; menu.setAttribute("aria-expanded", String(open)); nav.classList.toggle("is-open", open); });
      nav.addEventListener("click", e => { if (e.target.closest("a")) cerrarMenu(); });
      document.addEventListener("keydown", e => { if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") { cerrarMenu(); menu.focus(); } });
      document.addEventListener("click", e => { if (!e.target.closest(".site-header")) cerrarMenu(); });
      window.matchMedia("(min-width: 741px)").addEventListener("change", cerrarMenu);
    }
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
      }), { threshold: .08 });
      document.querySelectorAll(".reveal").forEach(el => observer.observe(el));
    }
  }
  function iniciarCurva() {
    const input = $("sigma");
    if (!input || !$("normal-chart")) return;
    $("sigma-control").hidden = false;
    const ns = "http://www.w3.org/2000/svg";
    const bars = Array.from({ length: 25 }, (_, index) => {
      const rect = document.createElementNS(ns, "rect");
      rect.setAttribute("x", String(35 + index * 16.8 + 2)); rect.setAttribute("width", "12"); rect.setAttribute("rx", "2");
      rect.style.animationDelay = `${index * 22}ms`;
      $("normal-bars").append(rect); return rect;
    });
    function dibujar() {
      const sigma = Number(input.value);
      const y = x => 265 - 350 * Math.exp(-.5 * (x / sigma) ** 2) / (sigma * Math.sqrt(2 * Math.PI));
      const points = Array.from({ length: 121 }, (_, i) => `${35 + i * 3.5},${y(-3 + i * .05).toFixed(2)}`);
      const line = `M${points.join(" L")}`;
      $("normal-line").setAttribute("d", line); $("normal-area").setAttribute("d", `${line} L455,265 L35,265 Z`);
      $("peak-dot").setAttribute("cy", String(y(0)));
      bars.forEach((bar, i) => { const top = y(-3 + (i + .5) * 6 / 25); bar.setAttribute("y", String(top)); bar.setAttribute("height", String(265 - top)); });
      const value = sigma.toFixed(2).replace(".", ",");
      $("sigma-value").textContent = `σ = ${value}`;
      input.setAttribute("aria-valuetext", `Desviación estándar ${value}`);
    }
    input.addEventListener("input", dibujar); dibujar();
  }
  const localPdf = e => typeof e.pdf === "string" && /^pdf\/[a-z0-9-]+\/[a-zA-Z0-9_-]+\.pdf$/.test(e.pdf) ? "./" + e.pdf : null;
  const validLink = e => localPdf(e) || urlSegura(e.url);
  function iniciarArchivo(archivo, failure) {
    const grid = $("collection-grid");
    if (!grid) return;
    const sections = (Array.isArray(datos.secciones) ? datos.secciones : []).filter(s => s && typeof s.id === "string" && /^[a-z0-9-]+$/.test(s.id));
    const sectionIds = new Set(sections.map(s => s.id));
    const evidence = (Array.isArray(datos.evidencias) ? datos.evidencias : []).concat(archivo.evidencias || []).filter(e => e && typeof e === "object").map(e => ({ ...e, seccion: sectionIds.has(e.seccion) ? e.seccion : "otros" }));
    const search = $("evidence-search"), filter = $("section-filter");
    const units = datos.unidades, course = $("course");
    const author = ["127.0.0.1","localhost"].includes(location.hostname);
    const adminLink = document.querySelector(".upload-link");
    function adminRoute(){
      const params = new URLSearchParams();
      if(filter.value)params.set("seccion",filter.value);
      if(unit)params.set("unidad",unit);
      adminLink.href="./editor.html"+(params.size?"?"+params:"");
    }
    let unit = "";
    function setCourse(id="") {
      unit=id;
      search.value="";filter.value="";

      for(const b of course.children)b.setAttribute("aria-pressed",String(b.dataset.unit===unit));
      render();
    }
    for(const u of [{id:"",nombre:"Todo el curso"},...units]){
      const b=nodo("button",u.id?"unit":"all-periods",u.nombre);
      b.type="button";b.dataset.unit=u.id;b.onclick=()=>setCourse(u.id);
      course.append(b);
    }
    document.addEventListener("jarvis:curso",({detail})=>{
      setCourse(units.find(u=>u.id===detail.unit)?.id);
      course.scrollIntoView({block:"center"});
    });
    const rendered=new Map();
    const linked = evidence.filter(validLink).length;
    $("evidence-total").textContent = `${linked} ${linked === 1 ? "evidencia" : "evidencias"}`;
    $("evidence-toolbar").hidden = evidence.length === 0;
    $("archive-note").textContent = failure ? "No se pudo cargar el archivo. Comprueba tu conexión y vuelve a intentarlo." : "";
    $("archive-note").hidden = !failure;
    const reader=$("reader");
    sections.forEach(s => { const option = nodo("option", "", s.nombre); option.value = s.id; filter.append(option); });
    function item(e) {
      const article = nodo("article", "evidence-item");
      rendered.set(e,article);
      article.tabIndex=-1;
      const copy=nodo("div","evidence-copy");
      article.append(copy);
      if (e.numero) copy.append(nodo("span", "evidence-number", `EVIDENCIA ${e.numero}`));
      copy.append(nodo("h4", "", e.titulo || "Título pendiente"));
      if (e.fecha && /^\d{4}-\d{2}-\d{2}$/.test(e.fecha)) {
        const date = new Date(`${e.fecha}T12:00:00`);
        if (!Number.isNaN(date.valueOf())) { const time = nodo("time", "", new Intl.DateTimeFormat("es-EC", { dateStyle: "long" }).format(date)); time.dateTime = e.fecha; copy.append(time); }
      }
      if (e.descripcion) copy.append(nodo("p", "", e.descripcion));
      const pdf=localPdf(e);
      if (pdf) {
        const preview=nodo("button","text-link","Ver PDF");
        preview.type="button";
        preview.onclick=()=>{
          window.leerDocumento(pdf,e.titulo,null,e.portada);
        };
        if(/^[0-9a-f]{12}$/.test(e.portada)){
          const image=nodo('img','page-image');
          image.loading='lazy';image.decoding='async';image.alt='';
          image.onerror=()=>{
            preview.className='text-link';preview.textContent='Ver PDF';
            copy.append(preview);
          };
          image.src=pdf.replace(/\.pdf$/,'.webp')+'?v='+e.portada;
          const caption=nodo('span','page-caption');
          caption.append(nodo('span','','Ver PDF ↗'));
          if(Number.isInteger(e.paginas)&&e.paginas>0)caption.append(nodo('small','',e.paginas+(e.paginas===1?' página':' páginas')));
          preview.className='cover-open';
          preview.setAttribute('aria-label','Ver PDF de '+e.titulo);
          preview.replaceChildren(image,caption);
          article.prepend(preview);
        }else copy.append(preview);
      }
      const href = urlSegura(e.url);
      if (href) { const a = nodo("a", "text-link", "Abrir en Drive ↗"); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; a.setAttribute("aria-label", `Abrir evidencia: ${e.titulo || "documento"} (pestaña nueva)`); copy.append(a); }
      else if (!pdf) copy.append(nodo("span", "pending-label", "Enlace pendiente"));
      const reflection=(e.reflexion||'').replace(/^\s*(?:lo )?qu[eé] aprend[ií]\s*:\s*/i,'');
      copy.append(nodo("h4", "", "Lo que aprendí"), nodo("p", "collection-reflection", reflection || "Reflexión pendiente de incorporar."));
      return article;
    }
    function render() {
      adminRoute();rendered.clear();
      const query = normalizar(search.value.trim());
      const filtering = Boolean(query || filter.value || unit);
      const fragment = document.createDocumentFragment();
      let matched = 0, visibleSections = 0;
      sections.forEach((section, index) => {
        if (filter.value && filter.value !== section.id) return;
        const sectionMatch = normalizar(section.nombre).includes(query);
        const all = evidence.filter(e => e.seccion === section.id);
        const matches = all.filter(e => {
          const u=units.find(u=>u.id===String(e.unidad));
          if(unit && unit!==u?.id)return false;
          return !query || sectionMatch || normalizar([e.titulo,e.descripcion,e.numero,u?.nombre].join(" ")).includes(query);
        });
        if(unit && !matches.length)return;
        if (query && !sectionMatch && !matches.length) return;
        matched += matches.length; visibleSections++;
        const detail = nodo("details", "collection"); detail.id = `seccion-${section.id}`;
        detail.open = matches.length > 0 || Boolean(query || filter.value);
        const summary = nodo("summary", "");
        const top = nodo("div", "collection-top");
        const icon = nodo("span", "collection-icon", section.icono || "↳"); icon.setAttribute("aria-hidden", "true");
        top.append(icon, nodo("span", "collection-number", String(index + 1).padStart(2, "0")));
        const bottom = nodo("div", "collection-bottom");
        const arrow = nodo("span", "collection-arrow", "＋"); arrow.setAttribute("aria-hidden", "true");
        const count = matches.filter(validLink).length;
        bottom.append(nodo("span", "collection-count", count ? `${count} ${count === 1 ? "evidencia" : "evidencias"}` : "Por incorporar"), arrow);
        summary.append(top, nodo("h3", "", section.nombre), bottom);
        const body = nodo("div", "collection-body");
        body.append(nodo("p", "collection-description", section.descripcion));
        if (matches.length) {
          for(const u of [...units,null]){
            const rows=matches.filter(e=>u?String(e.unidad)===u.id:!units.some(k=>k.id===String(e.unidad)));
            if(!rows.length)continue;
            body.append(nodo("h4","unit-divider",u?.nombre||"Sin unidad asignada"));
            rows.sort((a,b)=>Number(a.numero)-Number(b.numero)).forEach(e=>{
              const card=item(e);
              if(rows.length===1)card.classList.add('wide-evidence');
              body.append(card);
            });
          }
        }
        else body.append(nodo("p", "", query ? "No hay evidencias que coincidan en este apartado." : "Todavía no hay trabajos publicados en este apartado."));
        body.append(nodo("h4", "", "Reflexión de la sección"), nodo("p", "collection-reflection", archivo.reflexiones?.[section.id] || section.reflexion || "Reflexión pendiente."));
        const permalink = nodo("a", "permalink", "Enlace a este apartado ↗"); permalink.href = `#${detail.id}`; body.append(permalink);
        const add=nodo("a","permalink","＋ Añadir a "+section.nombre);
        add.href="./editor.html?seccion="+section.id+(unit?"&unidad="+unit:"");
        if(author)body.append(add);
        detail.append(summary, body); fragment.append(detail);
      });
      grid.replaceChildren(fragment);
      $("search-status").hidden = !filtering;
      $("search-status").textContent = unit && !matched && !query && !filter.value ? "Aún no hay trabajos publicados en la unidad "+unit+"." : visibleSections ? `${matched} ${matched === 1 ? "evidencia encontrada" : "evidencias encontradas"} en ${visibleSections} ${visibleSections === 1 ? "sección" : "secciones"}.` : "No se encontraron coincidencias. Prueba otro término o restablece los filtros.";
    }
    function abrirHash() {
      let hash; try { hash = decodeURIComponent(location.hash.slice(1)); } catch { return; }
      if (!hash.startsWith("seccion-")) return;
      if (unit || search.value || filter.value) setCourse();
      const detail = document.getElementById(hash);
      if (detail?.classList.contains("collection")) { detail.open = true; requestAnimationFrame(() => detail.scrollIntoView({ block: "start", behavior: "instant" })); }
    }
    search.addEventListener("input", render); filter.addEventListener("change", render);
    $("reset-filters").addEventListener("click", () => { search.value = ""; filter.value = ""; setCourse(); search.focus(); });
    window.addEventListener("hashchange", abrirHash); setCourse(); abrirHash();
    window.cuaderno=evidence.filter(e=>e.titulo&&localPdf(e)).map(e=>({...e,ruta:localPdf(e),categoria:sections.find(s=>s.id===e.seccion)?.nombre}));
    document.dispatchEvent(new Event("archivo:listo"));
    window.archivoJarvis={
      buscar:window.BuscarEvidencias.create(evidence,sections),failure,
      mostrar(e,pdf=false){
        const route='#seccion-'+e.seccion;
        const reveal=()=>{
          if(location.hash!==route)return;
          if(unit||filter.value||search.value)setCourse();
          const row=rendered.get(e);
          if(!row)return;
          row.closest('details').open=true;
          requestAnimationFrame(()=>{
            if(!row.isConnected||location.hash!==route)return;
            row.focus({preventScroll:true});
            row.scrollIntoView({block:'center',behavior:'instant'});
            if(pdf&&localPdf(e)&&!reader.open)window.leerDocumento(localPdf(e),e.titulo,typeof pdf==='string'?pdf:null,e.portada);
          });
        };
        if(location.hash===route)reveal();
        else {window.addEventListener('hashchange',reveal,{once:true});location.hash=route}
      }
    };
  }
  function iniciarLaboratorio() {
    const form = $("stats-form"), input = $("data-input"), error = $("data-error");
    if (!form || !input || !window.Estadistica) return;
    const examples = {
      base: { values: "4; 6; 6; 8; 11", insight: "La media es 7 y la mediana es 6. Cambia al ejemplo con un valor extremo y observa qué medida se mueve más." },
      extremo: { values: "4; 6; 6; 8; 41", insight: "Al cambiar 11 por 41, la media sube de 7 a 13, pero la mediana sigue en 6. En este ejemplo, el valor extremo afecta más a la media." },
      bimodal: { values: "2; 2; 4; 6; 6", insight: "2 y 6 aparecen dos veces cada uno: ambas son modas. Una distribución puede tener más de una moda." }
    };
    let activeExample = "base";
    function seleccionarEjemplo(key) { document.querySelectorAll("[data-example]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.example === key))); }
    function ocultarError() { error.hidden = true; error.textContent = ""; input.removeAttribute("aria-invalid"); }
    function avisarAtlas(result, announce) {
      form.dispatchEvent(new CustomEvent("atlas:resultados", { detail: { result, example: activeExample, announce } }));
    }
    function limpiar(message) {
      avisarAtlas(null, false);
      ["mean", "median", "mode", "count", "minimum", "maximum", "range"].forEach(id => { $(id).textContent = "—"; });
      $("distribution").hidden = true; $("frequency-chart").replaceChildren(); $("frequency-table").replaceChildren();
      $("results-status").textContent = message;
      $("lab-insight").textContent = "Analiza los datos para explorar sus medidas y su distribución.";
    }
    function graficar(s) {
      const many = s.frecuencias.length > 30;
      const visible = many ? [...s.frecuencias].sort((a, b) => b.cantidad - a.cantidad || a.valor - b.valor).slice(0, 30).sort((a, b) => a.valor - b.valor) : s.frecuencias;
      const bars = document.createDocumentFragment(), rows = document.createDocumentFragment();
      visible.forEach(f => {
        const row = nodo("div", "bar-row"), track = nodo("div", "bar-track"), fill = nodo("div", "bar-fill");
        fill.style.width = `${100 * f.cantidad / s.maximaFrecuencia}%`;
        track.append(fill); row.append(nodo("span", "bar-label", exacto(f.valor)), track, nodo("span", "bar-count", String(f.cantidad))); bars.append(row);
      });
      s.frecuencias.forEach(f => { const row = nodo("tr", ""); row.append(nodo("td", "", exacto(f.valor)), nodo("td", "", String(f.cantidad)), nodo("td", "", `${numero(100 * f.cantidad / s.n)} %`)); rows.append(row); });
      $("frequency-chart").replaceChildren(bars); $("frequency-table").replaceChildren(rows);
      $("chart-note").textContent = many ? `Se muestran los 30 valores más frecuentes de ${s.frecuencias.length} valores distintos, ordenados de menor a mayor. La tabla conserva todos.` : "Cada barra muestra cuántas veces aparece un valor. Una barra más larga significa una frecuencia mayor.";
      const median = s.n % 2 ? `el dato en la posición ${(s.n + 1) / 2} de la lista ordenada, ${exacto(s.mediana)}` : `el promedio de las posiciones ${s.n / 2} y ${s.n / 2 + 1}: (${exacto(s.ordenados[s.n / 2 - 1])} + ${exacto(s.ordenados[s.n / 2])}) ÷ 2 = ${numero(s.mediana)}`;
      $("calculation-explanation").textContent = `Media: ${numero(s.suma)} ÷ ${s.n} = ${numero(s.media)}. Mediana: ${median}. ${s.modas.length ? `La frecuencia máxima es ${s.maximaFrecuencia}. ${s.modas.length === 1 ? "Hay una moda" : `Hay ${s.modas.length} modas`}.` : "Sin moda: ningún valor se repite."} Los resultados se muestran con hasta 6 decimales.`;
      $("distribution").hidden = false;
    }
    function calcular(announce = true) {
      ocultarError();
      try {
        const result = window.Estadistica.resumir(window.Estadistica.parsear(input.value));
        $("mean").textContent = numero(result.media); $("median").textContent = numero(result.mediana);
        $("mode").textContent = result.modas.length ? result.modas.map(exacto).join(" · ") : "Sin moda";
        $("count").textContent = String(result.n); $("minimum").textContent = numero(result.minimo); $("maximum").textContent = numero(result.maximo); $("range").textContent = numero(result.rango);
        $("results-status").textContent = `${activeExample ? "Ejemplo didáctico · " : ""}${result.n} ${result.n === 1 ? "dato analizado" : "datos analizados"}. Resultados actualizados.`;
        $("lab-insight").textContent = activeExample ? examples[activeExample].insight : result.n === 1 ? "Con un solo dato, media y mediana coinciden. En este laboratorio solo se considera moda un valor que se repite." : `Los datos van de ${numero(result.minimo)} a ${numero(result.maximo)}. Su rango es ${numero(result.rango)}. Interpreta estas medidas teniendo en cuenta qué representan tus datos.`;
        graficar(result);
        avisarAtlas(result, announce);
      } catch (e) {
        limpiar("Revisa los datos para obtener resultados."); error.textContent = e.message; error.hidden = false; input.setAttribute("aria-invalid", "true"); input.focus();
      }
    }
    form.addEventListener("submit", e => { e.preventDefault(); calcular(); });
    $("example-buttons").addEventListener("click", e => {
      const button = e.target.closest("[data-example]");
      if (!button || !examples[button.dataset.example]) return;
      activeExample = button.dataset.example; input.value = examples[activeExample].values; seleccionarEjemplo(activeExample); calcular();
    });
    $("clear-data").addEventListener("click", () => { activeExample = ""; input.value = ""; seleccionarEjemplo(""); ocultarError(); limpiar("Introduce números o selecciona un ejemplo para comenzar."); input.focus(); });
    input.addEventListener("input", () => { activeExample = ""; seleccionarEjemplo(""); ocultarError(); limpiar("Los datos cambiaron. Pulsa Analizar datos para actualizar los resultados."); });
    calcular(false);
  }
  // Cada sección comprueba sus puntos de entrada. El archivo de datos no genera HTML arbitrario.
  iniciarNavegacion(); iniciarCurva(); iniciarLaboratorio();
  if(location.protocol==="file:") iniciarArchivo({},false);
  else fetch("./archivo.json",{cache:"no-cache"}).then(r=>{
    if(!r.ok) throw Error();
    return r.json();
  }).then(data=>iniciarArchivo(data),()=>iniciarArchivo({},true));
})();
