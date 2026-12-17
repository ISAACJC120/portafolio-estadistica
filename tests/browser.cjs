const { chromium } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');

const rootDir = path.resolve(__dirname, '..');
const outputDir = path.resolve(rootDir, '..', 'revision-portafolio', 'validacion-v5');
fs.mkdirSync(outputDir, { recursive: true });
const mime = { '.mp3': 'audio/mpeg', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const relative = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  const file = path.resolve(rootDir, '.' + (relative === '/' ? '/index.html' : relative));
  if (!file.startsWith(rootDir + path.sep)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (error, data) => { if (error) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' }); res.end(data); });
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  let browser;
  const report = { checks: [], accessibility: [] };
  const errors = [], failed = [];
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`); });
    async function navigate(view) {
      await page.evaluate(hash => { location.hash = hash; }, view);
      await page.locator(`html[data-view="${view}"]`).waitFor();
      assert.equal(await page.locator('main [data-view]:visible').count(), 1, 'Solo un apartado visible');
    }
    async function audit(name) {
      const a = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      report.accessibility.push({ view: name, violations: a.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target) })) });
    }
    async function capture(name, fullPage = false) {
      await page.evaluate(() => { document.activeElement.blur(); window.scrollTo(0, 0); });
      await page.screenshot({ path: path.join(outputDir, name), fullPage });
    }
    await page.route('**/archivo.json',route=>route.fulfill({json:{evidencias:[],reflexiones:{}}}));
    await page.goto(base); await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('html').getAttribute('data-view'), 'inicio');
    assert.equal(await page.locator('#workspace').isVisible(), false);
    await audit('entrada-oscura'); await capture('entrada-escritorio.png');
    for(const key of ['8','×','9','=']) await page.locator('.number-keys').getByText(key,{exact:true}).click();
    assert.equal(await page.locator('#reading').textContent(),'72');
    await page.locator('#reset-calc').click();
    await page.locator('#voice-open').click();
    await page.locator('#question').fill('¿Qué es la mediana?');
    await page.locator('#question').press('Enter');
    assert.match(await page.locator('#atlas-answer').textContent(),/valor central/);
    await page.keyboard.press('Escape');
    await page.locator('#power-on').click();
    await page.locator('html[data-view="panel"]').waitFor();
    assert.equal(await page.locator('.zoom-portal').count(), 0, 'Movimiento reducido salta el zoom');
    assert.equal(await page.locator('.module-key').count(), 4);
    assert.equal(await page.locator('#panel-title').evaluate(el => el === document.activeElement), true);
    assert.equal(await page.locator('#laboratorio').isVisible(), false);
    await audit('menu-oscuro'); await capture('menu-escritorio.png');
    report.checks.push('ON, cuatro módulos independientes, movimiento reducido y foco en el título');

    await page.locator('.module-key[href="#laboratorio"]').click();
    await page.locator('html[data-view="laboratorio"]').waitFor();
    assert.equal(await page.locator('#mean').textContent(), '7');
    await page.locator('.theory-explorer > summary').click();
    await page.locator('#sigma').fill('1.5'); await page.locator('#sigma').dispatchEvent('input');
    assert.equal(await page.locator('#sigma-value').textContent(), 'σ = 1,50');
    await page.locator('.theory-explorer > summary').click();
    await page.locator('[data-example="extremo"]').click();
    assert.equal(await page.locator('#mean').textContent(), '13'); assert.equal(await page.locator('#median').textContent(), '6');
    await page.locator('[data-example="bimodal"]').click(); assert.equal(await page.locator('#mode').textContent(), '2 · 6');
    await page.locator('#data-input').fill('1; 2; hola');
    assert.equal(await page.locator('#mean').textContent(), '—');
    await page.locator('#stats-form button[type="submit"]').click();
    assert.equal(await page.locator('#data-input').getAttribute('aria-invalid'), 'true');
    assert.equal(await page.locator('#distribution').isVisible(), false);
    await page.locator('#data-input').fill('2,5; 3,5; 4'); await page.locator('#stats-form button[type="submit"]').click();
    assert.equal(await page.locator('#median').textContent(), '3,5');
    await page.locator('#nav a[href="#documentos"]').click();
    await page.locator('html[data-view="documentos"]').waitFor();
    await page.goBack(); await page.locator('html[data-view="laboratorio"]').waitFor();
    assert.equal(await page.locator('#data-input').inputValue(), '2,5; 3,5; 4');
    assert.equal(await page.locator('#median').textContent(), '3,5');
    await page.goForward(); await page.locator('html[data-view="documentos"]').waitFor();
    await audit('documentos-oscuros'); await capture('documentos-escritorio.png');
    assert.equal(await page.locator('.document-link').count(), 2);
    assert.ok((await page.locator('#certificate-link').getAttribute('href')).includes('1VCEN4g-Rso3xqHl7Y8VoDvK5FZIxfyoo'));
    await navigate('laboratorio');
    await page.locator('#data-input').fill(Array.from({ length: 35 }, (_, i) => i).join(';')); await page.locator('#stats-form button[type="submit"]').click();
    assert.equal(await page.locator('.bar-row').count(), 30); assert.equal(await page.locator('#frequency-table tr').count(), 35);
    await page.locator('[data-example="base"]').click();
    await page.locator('.table-details summary').click();
    await audit('laboratorio-oscuro'); await capture('laboratorio-escritorio.png', true);
    report.checks.push('Laboratorio, curvas, errores, navegación atrás/adelante y conservación de datos; enlaces originales');

    await navigate('evidencias');
    assert.equal(await page.locator('.collection').count(), 9);
    assert.equal(await page.locator('#evidence-total').textContent(), '0 evidencias');
    await audit('portafolio-oscuro');await capture('evidencias.png',true);
    await page.goto(base + '/#seccion-glosario');
    await page.locator('html[data-view="evidencias"]').waitFor();
    assert.equal(await page.locator('#seccion-glosario').getAttribute('open'), '');
    await navigate('perfil');
    await page.locator('.portrait-frame img').evaluate(img => img.decode());
    await audit('perfil-oscuro');
    report.checks.push('Nueve secciones reales, enlace directo al glosario y fotografía del perfil');

    await page.locator('#theme-toggle').click();
    for (const view of ['inicio', 'panel', 'laboratorio', 'evidencias', 'documentos', 'perfil']) {
      await navigate(view); await audit(`${view}-claro`);
    }
    await page.reload(); assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
    await page.locator('#theme-toggle').click();
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const view of ['inicio', 'panel', 'laboratorio', 'evidencias', 'documentos', 'perfil']) {
        await navigate(view);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        assert.equal(overflow, false, `Desbordamiento de ${view} a ${width}px`);
      }
    }
    report.checks.push('Temas persistentes y seis pantallas sin desbordamiento entre 320 y 1440 px');
    await page.setViewportSize({ width: 390, height: 844 }); await navigate('inicio');
    await capture('entrada-movil.png', true);
    await page.locator('#power-on').click(); await page.locator('html[data-view="panel"]').waitFor();
    await capture('menu-movil.png', true); await audit('menu-movil');
    await page.locator('#menu-toggle').click(); assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'), 'true');
    await page.keyboard.press('Escape'); assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'), 'false');
    await page.locator('#menu-toggle').click(); await page.locator('#nav a[href="#documentos"]').click();
    await page.locator('html[data-view="documentos"]').waitFor();
    assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'), 'false');
    report.checks.push('Menú móvil, Escape y cierre al cambiar de apartado');

    await page.route('**/datos.js*', route => route.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(path.join(rootDir, 'datos.js'), 'utf8') + '\nwindow.PORTAFOLIO.evidencias = [{seccion:"deberes", titulo:"Álgebra y frecuencias", numero:"01", url:"https://example.org/evidencia.pdf", reflexion:"Reflexión de prueba"},{seccion:"glosario",titulo:"<img src=x onerror=alert(1)>",url:"javascript:alert(1)"}];' }));
    await page.goto(base + '/#evidencias'); await page.reload(); await page.locator('#evidence-search').fill('algebra');
    assert.equal(await page.locator('.collection').count(), 1); assert.equal(await page.locator('.evidence-item').count(), 1);
    await page.locator('#reset-filters').click(); await page.locator('#section-filter').selectOption('glosario');
    assert.equal(await page.locator('.evidence-item img').count(), 0); assert.equal(await page.locator('.evidence-item a').count(), 0);
    await page.locator('#evidence-search').fill('inexistente'); assert.equal(await page.locator('.collection').count(), 0);
    await page.unroute('**/datos.js*');
    report.checks.push('Filtros, búsqueda sin tildes y rechazo de HTML/URL ejecutables');

    // Sin llamadas reales a GitHub, ni documentos ni credenciales del usuario.
    let published, blobs=0, headUpdates=0, stale=true, sampleCover;
    const blank=JSON.stringify({evidencias:[],reflexiones:{}});
    const apiRoot='https://api.github.com/repos/ISAACJC120/portafolio-estadistica';
    await page.route('https://api.github.com/**', async route=>{
      const req=route.request(), url=req.url().slice(apiRoot.length);
      const reply=json=>route.fulfill({json,headers:{'Access-Control-Allow-Origin':base}});
      if(req.url()==='https://api.github.com/user')return reply({login:'ISAACJC120'});
      if(url==='/contents/archivo.json?ref=main')return reply(JSON.parse(blank));
      if(url==='/git/ref/heads/main')return reply({object:{sha:'parent'}});
      if(url==='/git/commits/parent')return reply({tree:{sha:'base'}});
      if(url==='/contents/archivo.json?ref=parent')return reply({encoding:'base64',content:Buffer.from(stale?'{}':blank).toString('base64')});
      const data=req.postDataJSON();
      if(url==='/git/blobs'){
        const raw=Buffer.from(data.content,'base64');
        if(blobs%2){assert.equal(raw.toString('ascii',8,12),'WEBP');sampleCover=raw}
        else assert.equal(raw.toString('ascii',0,5),'%PDF-');
        return reply({sha:(++blobs).toString(16).padStart(12,'0')});
      }
      if(url==='/git/trees'){
        assert.equal(data.base_tree,'base');assert.equal(data.tree.length,17);
        published=JSON.parse(data.tree.find(e=>e.path==='archivo.json').content);
        assert.equal(published.evidencias.length,8);
        assert.equal(published.evidencias[0].url,'https://drive.google.com/file/d/ejemplo/view');
        for(const entry of published.evidencias)assert.ok(data.tree.some(blob=>blob.path===entry.pdf));
        return reply({sha:'tree'});
      }
      if(url==='/git/commits'){assert.deepEqual(data.parents,['parent']);return reply({sha:'final'})}
      if(url==='/git/refs/heads/main'){assert.equal(req.method(),'PATCH');assert.deepEqual(data,{sha:'final',force:false});headUpdates++;return reply({})}
      await route.abort();
    });
    await page.goto(base+'/editor.html?seccion=mapas-mentales');
    await page.locator('#access').fill(['github','pat','simulado'].join('_'));
    await page.click('#enter');
    await page.locator('#group:enabled').waitFor();
    assert.equal(await page.locator('#group').inputValue(),'mapas-mentales');
    await page.setViewportSize({width:1280,height:900});await capture('editor.png');await audit('editor');
    const pdf=await page.pdf();
    const selection=Array.from({length:8},(_,i)=>({name:'Mapa_'+(i+1)+'.pdf',mimeType:'application/pdf',buffer:pdf}));
    await page.locator('#batch-unit').selectOption('2');
    await page.click('#add');
    await page.locator('.pdf-input').first().setInputFiles([...selection,selection[0],{name:'invalido.pdf',mimeType:'application/pdf',buffer:Buffer.from('sin PDF')}]);
    await page.locator('#counter').getByText(/8 trabajos nuevos.*2 omitidos/).waitFor({timeout:4000});
    assert.equal(await page.locator('#rows article').count(),8);
    await page.locator('.preview').first().click();assert.equal(await page.locator('dialog[open]').isVisible(),true);
    await page.locator('#close').click();
    await page.locator('[data-field=unidad]').last().selectOption('3');
    const drive=page.locator('[data-field=url]').first();
    await drive.fill('https://drive.google.com/file/d/ejemplo/view');
    const secondLink=page.locator('[data-field=url]').nth(1);
    await secondLink.fill('https://drive.google.com/open?id=ejemplo');
    assert.match(await page.locator('.duplicate:visible').textContent(),/evidencia 01/);
    assert.equal(await secondLink.evaluate(el=>el.validity.customError),true);
    await secondLink.fill('');
    assert.equal(await page.locator('.duplicate:visible').count(),0);
    await page.locator('#reflection').fill('Reflexión de prueba.');
    await page.locator('#group').selectOption('deberes');
    assert.equal(await page.locator('#rows article:visible').count(),0);
    await page.locator('#group').selectOption('mapas-mentales');
    await page.setViewportSize({width:360,height:800});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth),false);
    await page.locator('#approve').check();
    await page.locator('#send').click();
    await page.getByText(/El archivo cambió/).waitFor({timeout:5000});
    assert.equal(blobs,0);assert.equal(await page.locator('#access').inputValue(),'');
    stale=false;await page.locator('#send').click();
    await page.locator('#result').waitFor({timeout:30000});
    assert.equal(blobs,16);assert.equal(headUpdates,1);assert.ok(!JSON.stringify(published).includes('github_pat_'));
    await page.route('**/*.webp?*',route=>route.fulfill({body:sampleCover,contentType:'image/webp'}));
    await page.route('**/archivo.json',route=>route.fulfill({json:published}));
    await page.goto(base+'/#seccion-mapas-mentales');
    await page.locator('#seccion-mapas-mentales[open]').waitFor();
    assert.equal(await page.locator('.evidence-item button').count(),8);
    assert.equal(await page.locator('.page-image').count(),8);
    assert.equal(await page.locator('.evidence-item a').count(),1);
    assert.equal(await page.locator('#evidence-total').textContent(),'8 evidencias');
    assert.equal(await page.locator('.unit-divider').count(),2);
    await page.click('.unit[data-unit="2"]');assert.equal(await page.locator('.evidence-item').count(),7);
    await page.click('.unit[data-unit="3"]');assert.equal(await page.locator('.evidence-item').count(),1);
    await page.fill('#evidence-search','ninguna coincidencia');
    await page.selectOption('#section-filter','deberes');
    await page.click('.all-periods');
    assert.equal(await page.locator('.evidence-item:visible').count(),8);
    assert.equal(await page.inputValue('#evidence-search'),'');
    assert.equal(await page.inputValue('#section-filter'),'');
    assert.deepEqual(await page.locator('#course button').allTextContents(),['Todo el curso','Unidad 1','Unidad 2','Unidad 3','Unidad 4']);
    await page.click('#voice-open');
    await page.fill('#question','Busca el mapa 8 en la unidad tres');
    await page.press('#question','Enter');
    await page.locator('#jarvis-matches button').waitFor();
    assert.match(await page.locator('#jarvis-matches strong').innerText(),/Mapa 8/i);
    await page.locator('#jarvis-matches button').click();
    await page.locator('.evidence-item:focus').waitFor();
    report.checks.push('Editor, PDF por lote, vista previa, Drive, rechazo de duplicados y cambios simultáneos, publicación simulada y lectura de ocho mapas');
    // El origen oficial se simula con recursos locales y sin tráfico externo.
    const adminContext=await browser.newContext({viewport:{width:980,height:840},serviceWorkers:'block'});
    const manager=await adminContext.newPage();
    manager.setDefaultTimeout(5500);
    const origin='https://isaacjc120.github.io/portafolio-estadistica/';
    const entry={seccion:'mapas-mentales',numero:'01',unidad:'1',titulo:'Mapa de prueba',pdf:'pdf/mapas-mentales/prueba.pdf',url:'https://drive.google.com/open?id=mapa1',fecha:'',descripcion:'',reflexion:''};
    const docs={evidencias:[entry],reflexiones:{'mapas-mentales':'Reflexión'}};
    let lastTree,authorOK=false,ownerChecks=0,commits=0;
    const simulated=['github','pat','simulado'].join('_'),passphrase='prueba-temporal-'+Date.now();
    manager.on('pageerror',e=>errors.push(e.message));
    await adminContext.route('**/*',async route=>{
      const req=route.request(),address=req.url(),u=new URL(address);
      if(address.startsWith(origin)){
        const name=u.pathname.slice('/portafolio-estadistica/'.length)||'index.html';
        if(name==='archivo.json')return route.fulfill({json:docs});
        if(!/^[a-zA-Z0-9_.-]+$/.test(name)||!fs.existsSync(path.join(rootDir,name)))return route.abort();
        return route.fulfill({path:path.join(rootDir,name)});
      }
      if(u.origin!=='https://api.github.com')return route.abort();
      const reply=json=>route.fulfill({json,headers:{'Access-Control-Allow-Origin':new URL(origin).origin}});
      assert.equal(req.headers().authorization,'Bearer '+simulated);
      assert.ok(!JSON.stringify(req.postData()).includes(passphrase));
      if(u.pathname==='/user'){ownerChecks++;return reply({login:authorOK?'ISAACJC120':'otra-cuenta'})}
      const url=address.slice(apiRoot.length);
      if(url==='/contents/archivo.json?ref=main')return reply(docs);
      if(url==='/git/ref/heads/main')return reply({object:{sha:'parent'}});
      if(url==='/git/commits/parent')return reply({tree:{sha:'base'}});
      if(url==='/contents/archivo.json?ref=parent')return reply({encoding:'base64',content:Buffer.from(JSON.stringify(docs)).toString('base64')});
      if(url==='/git/blobs')return reply({sha:'newpdf'});
      if(url==='/git/trees'){lastTree=req.postDataJSON().tree;return reply({sha:'tree'})}
      if(url==='/git/commits')return reply({sha:'final'});
      if(url==='/git/refs/heads/main'){commits++;return reply({})}
      return route.abort();
    });
    const el=s=>manager.locator(s);
    const adminShot=async(name)=>manager.screenshot({path:path.join(outputDir,name+'.png')});
    const approve=async()=>{await el('#approve').check();await el('#send').click();await el('#result').waitFor()};
    const again=async()=>{await el('#again').click();await el('#again').waitFor({state:'hidden'})};
    await manager.goto(origin+'#evidencias');
    await el('.upload-link').waitFor();
    await el('.unit[data-unit="1"]').click();
    assert.match(await el('.upload-link').getAttribute('href'),/unidad=1/);
    await el('.upload-link').click();await el('#login').waitFor();
    assert.ok(!await el('#panel').isVisible());
    await el('#access').fill(simulated);await el('#enter').click();
    await el('#auth-status').getByText(/Solo la cuenta/).waitFor();
    authorOK=true;
    await el('#remember').check();await adminShot('admin-activar');
    await el('#access').fill(simulated);await el('#pass').fill(passphrase);await el('#repeat').fill(passphrase);
    await el('#enter').click();await el('#panel').waitFor();
    assert.equal(await el('#batch-unit').inputValue(),'1');
    assert.ok(await manager.evaluate(async () => {
      const open=indexedDB.open('portafolio-estadistica-v1');
      return new Promise(resolve=>{open.onsuccess=()=>{
        const req=open.result.transaction('device').objectStore('device').getAll();
        req.onsuccess=()=>{const saved=req.result[0];resolve(Object.keys(saved).sort().join(',')==='ciphertext,iv,salt'&&saved.ciphertext instanceof ArrayBuffer)};
      }});
    }));
    await el('#exit').click();await el('#pass').waitFor();
    await el('#pass').fill('incorrecta');await el('#enter').click();
    await el('#auth-status').getByText(/incorrecta/).waitFor();
    assert.equal(ownerChecks,2);
    await el('#pass').fill(passphrase);await el('#enter').click();await el('#panel').waitFor();
    assert.equal(await el('#rows article').count(),1);
    await adminShot('admin-evidencias');
    await el('.edit').click();await el('[data-field=titulo]').fill('Mapa editado');
    await el('[data-field=unidad]').selectOption('3');
    await el('.pdf-input').setInputFiles(selection[0]);
    await el('.preview').waitFor();
    await el('.edit').click();await approve();
    const readBack=()=>JSON.parse(lastTree.find(item=>item.path==='archivo.json').content);
    assert.equal(readBack().evidencias[0].titulo,'Mapa editado');
    assert.equal(readBack().evidencias[0].unidad,'3');
    assert.equal(readBack().evidencias[0].url,entry.url);
    assert.equal(lastTree[0].path,entry.pdf);assert.equal(lastTree[0].sha,'newpdf');
    await again();
    await el('.delete').click();await el('#cancel-remove').click();
    assert.equal(await el('.pending').count(),0);
    await el('.delete').click();await adminShot('admin-eliminar');
    await el('#confirm-remove').click();await el('.undo').click();
    assert.equal(await el('.pending').count(),0);
    assert.equal(commits,1);
    await el('.delete').click();await el('#confirm-remove').click();await approve();
    assert.equal(readBack().evidencias.length,0);assert.equal(lastTree.length,1);
    assert.deepEqual(readBack().reflexiones,docs.reflexiones);
    await again();await el('.delete').click();await el('#drop-pdf').check();await el('#confirm-remove').click();await approve();
    assert.deepEqual(lastTree[0],{path:entry.pdf,mode:'100644',type:'blob',sha:null});
    docs.evidencias.push({...entry,numero:'02',url:'https://drive.google.com/open?id=mapa2'});
    await again();await el('.delete').first().click();assert.ok(!await el('#drop-option').isVisible());
    await el('#confirm-remove').click();await approve();assert.equal(lastTree.length,1);assert.equal(readBack().evidencias[0].numero,'02');
    assert.equal(commits,4);
    await manager.setViewportSize({width:360,height:800});
    assert.equal(await manager.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    manager.once('dialog',dialog=>dialog.accept());
    await el('#forget').click();await el('#access').waitFor();
    assert.ok(!await el('#pass').isVisible());
    await adminContext.close();
    report.checks.push('Alta del equipo, acceso por contraseña, cierre y olvido, edición, deshacer y eliminación de fichas y PDF compartidos');
    // El motor simulado permite terminar o cancelar cada frase de forma determinista.
    // MP3 reales en el navegador. Registramos los elementos creados, sin reemplazar el decodificador.
    const clipsPage=await browser.newPage({reducedMotion:'reduce',viewport:{width:1366,height:930}});
    clipsPage.on('pageerror',error=>errors.push(error.message));
    await clipsPage.addInitScript(()=>{
      window.recordings=[];
      window.Audio=new Proxy(window.Audio,{construct(target,args){
        const player=Reflect.construct(target,args);
        window.recordings.push({file:args[0],player});
        return player;
      }});
    });
    await clipsPage.goto(base);
    assert.equal(await clipsPage.evaluate(()=>window.recordings.length),0);
    const click=selector=>clipsPage.locator(selector).click({timeout:4000});
    async function hear(key,action){
      const n=await clipsPage.evaluate(()=>window.recordings.length);
      await action();
      await clipsPage.waitForFunction(({n,key})=>{
        const now=window.recordings[n];
        return now?.file==='./atlas-'+key+'.mp3' && now.player.currentTime>0 && !now.player.paused;
      },{n,key},{timeout:4200}).catch(()=>assert.fail('No se reprodujo '+key));
      assert.ok(await clipsPage.evaluate(()=>window.recordings.slice(0,-1).every(c=>c.player.paused)));
    }
    await hear('bienvenida',()=>click('#power-on'));
    for(const key of ['evidencias','documentos','perfil','laboratorio']){
      await hear(key,()=>click('#nav a[href="#'+key+'"]'));
    }
    await click('#lab-steps');
    for(const key of ['base','extremo','bimodal']){
      await hear(key,()=>click('[data-example="'+key+'"]'));
      const steps=await clipsPage.evaluate(k=>window.AtlasVoz.marcas[k],key);
      // Recorremos el audio continuo a 4x sin depender de solicitudes HTTP de rango.
      await clipsPage.evaluate(()=>{window.recordings.at(-1).player.playbackRate=4});
      for(const [i,start] of steps.entries()){
        await clipsPage.waitForFunction(i=>document.querySelectorAll('#lab-script li')[i]?.classList.contains('current-step'),i,{timeout:4800});
        const t=await clipsPage.evaluate(()=>window.recordings.at(-1).player.currentTime);
        assert.ok(t>=start && t<start+1.75,key+' paso '+i+' a los '+t+' s');
      }
    }
    await click('#voice-open');
    await hear('presentacion',()=>click('#say'));
    await hear('prueba',()=>clipsPage.locator('#voice-style').selectOption('slow'));
    assert.equal(await clipsPage.evaluate(()=>window.recordings.at(-1).player.playbackRate),.86);
    for(const [key,text] of Object.entries({media:'¿Qué es la media?',mediana:'¿Qué es la mediana?',moda:'¿Qué es la moda?',rango:'¿Qué es el rango?',carga:'subir trabajos',mapas:'Ver mapas mentales'})){
      await hear(key,async()=>{await clipsPage.fill('#question',text);await clipsPage.press('#question','Enter')});
    }
    await click('#voice-toggle');
    await click('#nav a[href="#laboratorio"]');
    await click('[data-example="base"]');
    const actual=await clipsPage.evaluate(()=>window.recordings.map(c=>c.file.slice(2)));
    assert.deepEqual(actual.sort(),Object.values(require('../voz-atlas.js').audios).sort());
    assert.ok(await clipsPage.evaluate(()=>window.recordings.every(c=>c.player.paused)));
    await clipsPage.close();
    report.checks.push('Reproducción de las 16 grabaciones, sincronización del laboratorio, velocidad y silencio');
    // La lectura personalizada usa el motor de audio real y un solo archivo fijo.
    const labVoice=await browser.newPage({reducedMotion:'reduce',viewport:{width:390,height:850}});
    const requests=[];
    labVoice.on('pageerror',error=>errors.push(error.message));
    await labVoice.addInitScript(()=>{
      window.playedReports=[];
      const original=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        window.playedReports.push(this);
        return original.apply(this,args);
      };
    });
    await labVoice.goto(base+'/#laboratorio');
    await labVoice.waitForLoadState('networkidle');
    labVoice.on('request',r=>requests.push([r.method(),r.url()]));
    await labVoice.click('#lab-steps');
    const custom=async txt=>{
      await labVoice.fill('#data-input',txt);
      await labVoice.click('#stats-form button[type=submit]');
    };
    const started=n=>labVoice.waitForFunction(count=>window.playedReports.length===count,n,{timeout:5200});
    await custom('2,5 3,5 4 10');
    await started(1);
    const firstReport=await labVoice.evaluate(()=>{
      const node=window.playedReports[0],buf=node.buffer;
      const raw=buf.getChannelData(0);
      return {seconds:buf.duration,audible:raw.some(x=>Math.abs(x)>.1),state:node.context.state};
    });
    assert.equal(firstReport.audible,true);
    assert.equal(firstReport.state,'running');
    assert.ok(firstReport.seconds>12 && firstReport.seconds<45);
    await labVoice.locator('#lab-script li.current-step:nth-child(2)').waitFor({timeout:14500});
    assert.match(await labVoice.locator('#lab-script .current-step').textContent(),/3,75/);
    await labVoice.fill('#data-input','-3 -1 -1 5');
    assert.equal(await labVoice.evaluate(()=>window.playedReports[0].onended===null),true);
    await labVoice.click('#stats-form button[type=submit]');
    await started(2);
    await labVoice.keyboard.press('Escape');
    assert.equal(await labVoice.locator('#lab-script .current-step').count(),0);
    await labVoice.click('#lab-play');await started(3);
    await labVoice.click('#voice-toggle');
    await custom('8 8 8');
    assert.equal(await labVoice.evaluate(()=>window.playedReports.length),3);
    await labVoice.click('#lab-play');await started(4);
    await labVoice.keyboard.press('Escape');
    await labVoice.click('#voice-toggle');
    await labVoice.click('#voice-open');
    await labVoice.getByRole('button',{name:'Leer resultados',exact:true}).click();
    await started(5);
    await labVoice.keyboard.press('Escape');
    // Edge puede recargar el icono al cerrar el diálogo. Comprobar cada otra solicitud.
    const audioRequests=requests.filter(([method,url])=>method!=='GET'||url!==base+'/favicon.svg');
    assert.deepEqual(audioRequests,[['GET',base+'/atlas-cifras.mp3']]);
    await labVoice.close();
    report.checks.push('Datos propios en móvil con voz local, resaltado, edición, silencio, repetición y una única descarga sin enviar cifras');
    const speech = await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce',deviceScaleFactor:1.25});
    await speech.addInitScript(()=>{
      const synth=new EventTarget();
      const spoken=[];
      const spanish=[
        {voiceURI:'helena',name:'Microsoft Helena',lang:'es-ES',localService:true},
        {voiceURI:'pablo',name:'Microsoft Pablo',lang:'es-ES',localService:true}
      ];
      synth.getVoices=()=>spanish;
      synth.speak=u=>{spoken.push([u.text,u.voice?.name,u.pitch,u.rate]);synth.active=u};
      synth.cancel=()=>{synth.last=synth.active;synth.active=null};
      synth.complete=()=>{const u=synth.active;synth.active=null;u?.onend()};
      Object.defineProperty(window,'speechSynthesis',{value:synth});
      Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {constructor(text){this.text=text}}});
      window.spoken=spoken;
    });
    // Las pruebas de síntesis se ejecutan también cuando hay grabaciones instaladas.
    await speech.route('**/voz-atlas.js*',async route=>{
      const response=await route.fetch();
      await route.fulfill({response,body:await response.text()+'\nwindow.AtlasVoz.audios={};'});
    });
    const voicePage=await speech.newPage();
    voicePage.on('pageerror',e=>errors.push(e.message));
    const lines=async()=>voicePage.evaluate(()=>window.spoken);
    const lastLine=async()=>(await lines()).at(-1)[0];
    const finish=async()=>voicePage.evaluate(()=>{for(let i=0;i<15&&speechSynthesis.active;i++)speechSynthesis.complete()});
    const press=async(selector)=>voicePage.locator(selector).click({timeout:5000});
    const changeView=async view=>{
      await press(`#nav a[href="#${view}"]`);
      await voicePage.locator(`html[data-view="${view}"]`).waitFor({timeout:5000});
    };
    await voicePage.goto(base);
    await voicePage.evaluate(()=>document.fonts.ready);
    for(const width of [390,1440]){
      await voicePage.setViewportSize({width,height:960});
      for(const angle of [-57,-38,-19,0,19,38,57]){
        await voicePage.evaluate(a=>document.querySelector('.device-stack').style.setProperty('--y',a+'deg'),angle);
        await voicePage.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        const hiddenKeys=await voicePage.evaluate(()=>{
          const stack=document.querySelector('.device-stack');
          if(stack.children.length!==1 || getComputedStyle(stack).transformStyle!=='flat')return ['fondo sobrepuesto'];
          return [...stack.querySelectorAll('button,a,#reading')].filter(key=>{
            const b=key.getBoundingClientRect();
            return !key.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
          }).map(key=>key.textContent);
        });
        assert.deepEqual(hiddenKeys,[],`Todas las teclas visibles a ${angle}° y ${width}px`);
      }
    }
    await press('.turner button:first-child');
    await press('.turner button:first-child');
    await press('.number-keys button:nth-child(9)');await press('.number-keys button:nth-child(10)');
    assert.equal(await voicePage.locator('#reading').textContent(),'12');
    await voicePage.screenshot({path:path.join(outputDir,'giro-corregido.png')});
    assert.deepEqual(await lines(),[]);
    await press('.function-keys [href="#evidencias"]');
    await voicePage.locator('html[data-view="evidencias"]').waitFor();
    assert.equal((await lines())[0][1],'Microsoft Pablo');
    assert.ok((await lines())[0][2]<.8);
    assert.match(await lastLine(),/Portafolio/);
    await press('#seccion-mapas-mentales summary');
    await press('#nav a[href="#evidencias"]');
    assert.equal((await lines()).length,1);
    await changeView('laboratorio');
    assert.match(await lastLine(),/Laboratorio en línea/);
    await press('[data-example="extremo"]');
    assert.match(await lastLine(),/11 por el 41/);
    await press('#lab-steps');
    assert.equal(await voicePage.locator('#lab-script .current-step').count(),1);
    await finish();
    assert.match((await lines()).map(x=>x[0]).join(' '),/de 7 a 13/);
    await press('[data-example="bimodal"]');
    assert.match(await lastLine(),/dos modas/);
    await press('#lab-play');
    assert.equal(await voicePage.evaluate(()=>speechSynthesis.active===null),true);
    const nBefore=(await lines()).length;
    await voicePage.evaluate(()=>speechSynthesis.last?.onend());
    assert.equal((await lines()).length,nBefore);
    await voicePage.locator('#data-input').fill('2,5 3,5 4 10');
    assert.equal(await voicePage.locator('#lab-guide').isVisible(),false);
    assert.equal((await lines()).length,nBefore);
    await press('#stats-form button[type=submit]');
    assert.match(await lastLine(),/media de 5/);
    await voicePage.evaluate(()=>speechSynthesis.complete());
    assert.match(await lastLine(),/3 coma 5 y 4.*3 coma 75/);
    await voicePage.screenshot({path:path.join(outputDir,'atlas-laboratorio.png'),fullPage:true});
    await finish();
    assert.match(await lastLine(),/rango de 7 coma 5/);
    assert.match(await voicePage.locator('#lab-script').innerText(),/no hay moda/);
    for(const [values,phrase] of [['9',/un dato/],['2 2 2',/son iguales/],['-3 -1 -1 5',/moda es -1/]]){
      await voicePage.locator('#data-input').fill(values);
      await press('#stats-form button[type=submit]');
      assert.match(await voicePage.locator('#lab-script').innerText(),phrase);
    }
    await voicePage.locator('#data-input').fill('hola');
    await press('#stats-form button[type=submit]');
    assert.equal(await voicePage.locator('#lab-guide').isVisible(),false);
    await changeView('documentos');assert.match(await lastLine(),/Documentos/);
    await changeView('perfil');assert.match(await lastLine(),/Perfil/);
    await press('#voice-toggle');
    assert.equal(await voicePage.evaluate(()=>speechSynthesis.active===null),true);
    const silent=(await lines()).length;
    await changeView('laboratorio');await press('[data-example="base"]');
    assert.equal((await lines()).length,silent);
    await press('#lab-play');assert.match(await lastLine(),/Análisis completo/);
    await voicePage.keyboard.press('Escape');
    assert.equal(await voicePage.evaluate(()=>speechSynthesis.active===null),true);
    await voicePage.reload();
    assert.equal(await voicePage.locator('#voice-toggle').getAttribute('aria-pressed'),'false');
    assert.deepEqual(await lines(),[]);
    await press('#voice-toggle');await press('#voice-open');
    await voicePage.locator('#voice-style').selectOption('natural');
    assert.equal((await lines()).at(-1)[2],1);
    await voicePage.locator('#speaker').selectOption('helena');
    assert.equal((await lines()).at(-1)[1],'Microsoft Helena');
    await voicePage.reload();await press('#voice-open');
    assert.equal(await voicePage.locator('#speaker').inputValue(),'helena');
    assert.equal(await voicePage.locator('#voice-style').inputValue(),'natural');
    await voicePage.locator('#question').fill('abrir laboratorio');await voicePage.locator('#question').press('Enter');
    assert.equal((await lines()).length,1);
    // Una prueba aislada del reproductor sin enviar datos ni descargar audios.
    await voicePage.evaluate(()=>localStorage.removeItem('atlas-speaker'));
    await voicePage.goto(base+'/');
    await voicePage.setViewportSize({width:320,height:800});
    await voicePage.evaluate(()=>{
      window.clips=[];
      Object.assign(window.AtlasVoz.audios,{bienvenida:'atlas-bienvenida.mp3',laboratorio:'atlas-laboratorio.mp3',base:'atlas-base.mp3'});
      window.Audio=class {
        constructor(file){ this.file=file;window.clips.push(this) }
        play(){ this.onplaying?.();return Promise.resolve() }
        pause(){ this.stopped=true }
        removeAttribute(){}
        load(){}
      };
    });
    await press('#power-on');
    await voicePage.locator('html[data-view="panel"]').waitFor();
    assert.equal(await voicePage.evaluate(()=>window.clips[0].file),'./atlas-bienvenida.mp3');
    assert.deepEqual(await lines(),[]);
    const size=selector=>voicePage.locator(selector).evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
    assert.ok(await size('.back-start')>=16 && await size('.workspace-off a')>=16);
    await press('#type-size');
    assert.ok(await size('.back-start')>=18);
    await press('.module-key[href="#laboratorio"]');
    assert.equal(await voicePage.evaluate(()=>window.clips[0].stopped),true);
    await press('[data-example="base"]');
    assert.equal(await voicePage.evaluate(()=>window.clips.at(-1).file),'./atlas-base.mp3');
    await voicePage.evaluate(()=>{const player=window.clips.at(-1);player.duration=25.89;player.currentTime=23;player.ontimeupdate()});
    assert.ok(await voicePage.locator('#lab-script li:last-child').evaluate(el=>el.classList.contains('current-step')));
    await voicePage.evaluate(()=>window.clips.at(-1).onerror());
    assert.match(await lastLine(),/Análisis completo/);
    await voicePage.keyboard.press('Escape');
    await press('#lab-play');
    await press('#voice-toggle');
    assert.equal(await voicePage.evaluate(()=>window.clips.at(-1).stopped),true);
    await voicePage.reload();
    assert.equal(await voicePage.locator('#type-size').getAttribute('aria-pressed'),'true');
    assert.ok(await voicePage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await press('.workspace-off a');
    await voicePage.locator('html[data-view="inicio"]').waitFor();
    assert.deepEqual(await lines(),[]);
    report.checks.push('Lectura ampliada a 320 px, vuelta a la calculadora y preferencia persistente');
    report.checks.push('MP3 simulado de bienvenida y laboratorio, resaltado, interrupción y recuperación con voz del navegador');
    await speech.close();
    report.checks.push('Giro de −57° a 57° en móvil y escritorio, 23 teclas y lectura accesibles en cada posición');
    report.checks.push('Narración simulada de cuatro módulos, informes de voz por cálculo, pasos, cancelación, silencio y preferencias persistentes');
    const animationContext = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'no-preference' });
    const animated = await animationContext.newPage();
    animated.on('pageerror', error => errors.push(error.message));
    await animated.goto(base);
    await animated.locator('#power-on').click();
    await animated.locator('.zoom-portal').waitFor({ state: 'attached' });
    assert.equal(await animated.locator('.zoom-portal .signal-logo i').count(),3);
    await animated.locator('html[data-view="panel"]').waitFor();
    await animated.locator('.zoom-portal').waitFor({ state: 'detached' });
    assert.equal(await animated.locator('#panel').isVisible(), true);
    assert.equal(await animated.locator('.cut-panel').count(),0,'No repetir la transición tras ON');
    for(const route of ['evidencias','laboratorio','documentos','perfil','panel']){
      await animated.click('#nav a[href="#'+route+'"]');
      await animated.waitForSelector('html[data-view="'+route+'"]');
      await animated.waitForFunction(r=>document.querySelector('main [data-view="'+r+'"].view-enter'),route);
      const name=await animated.locator('#nav a[aria-current=page] svg').evaluate(n=>getComputedStyle(n).animationName);
      assert.equal(name,'nav-'+route);
    }
    await animated.goto(base + '/#inicio');
    await animated.locator('#power-on').click();
    await animated.keyboard.press('Escape');
    assert.equal(await animated.locator('.zoom-portal').count(), 0);
    assert.equal(await animated.locator('html').getAttribute('data-view'), 'inicio');
    await animated.locator('#motion-toggle').click();
    await animated.locator('#power-on').click(); await animated.locator('html[data-view="panel"]').waitFor();
    assert.equal(await animated.locator('.zoom-portal').count(), 0);
    await animated.reload(); assert.equal(await animated.locator('html').getAttribute('data-motion'), 'off');
    report.checks.push('Zoom real, limpieza al terminar, cancelación con Escape y pausa persistente');
    await animationContext.close();

    const nojs = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    await nojs.goto(base); assert.equal(await nojs.locator('#cv-link').isVisible(), true); assert.equal(await nojs.locator('#nav a').first().isVisible(), true);
    await nojs.close();
    assert.deepEqual(errors, []); assert.deepEqual(failed, []);
    report.checks.push('Sin errores JavaScript ni recursos fallidos; accesos disponibles sin JavaScript');
    fs.writeFileSync(path.join(outputDir, 'informe-pruebas.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    assert.equal(report.accessibility.flatMap(a => a.violations).length, 0, 'Revisar accesibilidad automática');
  } finally { if (browser) await browser.close(); server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
