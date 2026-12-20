(() => {
  'use strict';
  const $=id=>document.getElementById(id), groups=window.PORTAFOLIO.secciones;
  const select=$('group'), list=$('rows'), form=$('editor'), modal=document.querySelector('dialog');
  const repo='ISAACJC120/portafolio-estadistica';
  const api='https://api.github.com/repos/'+repo;
  const local=['127.0.0.1','localhost'].includes(location.hostname);
  const official=location.origin==='https://isaacjc120.github.io'&&location.pathname==='/portafolio-estadistica/editor.html';
  const allowed=()=>window.top===window.self&&window.isSecureContext&&(local||official);
  let session='',sessionTimer,stage,editingTarget;
  const drafts=new Map(), savedNotes=new Map();
  let original, current, busy=false, checking=false, viewerUrl, dirty=false;
  const n2=n=>String(n).padStart(2,'0');
  const slug=s=>s.normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,55);
  const files=()=>[...drafts.values()].filter(d=>d.file&&!d.removed);
  const pdfPath=path=>/^pdf\/[a-z0-9-]+\/[a-zA-Z0-9_-]+\.pdf$/.test(path||'');
  const shared=path=>original.evidencias.filter(e=>e.pdf===path).length>1;
  const unitName=id=>window.PORTAFOLIO.unidades.find(u=>String(u.id)===String(id))?.nombre||'Sin unidad';
  function showFields(row,d,isOpen){
    const edit=row.querySelector('.edit'),block=row.querySelector('.fields');
    block.hidden=!isOpen;
    block.disabled=!!d.removed;
    row.querySelector('.brief').hidden=isOpen;
    edit.setAttribute('aria-expanded',String(isOpen));
    edit.textContent=isOpen?'Cerrar edición':'Editar';
    edit.hidden=!d.original||d.removed;
    row.querySelector('.delete').hidden=edit.hidden;
    row.querySelector('.undo').hidden=!d.removed;
    row.classList.toggle('pending',!!d.removed);
  }
  function flag(row,d,removed,deletePdf=false){
    d.removed=removed;
    d.dropPdf=deletePdf;
    dirty=true;$('approve').checked=false;
    showFields(row,d,false);update();
    row.querySelector(removed?'.undo':'.edit').focus({preventScroll:true});
  }
  const confirmDelete=$('remove-dialog');
  $('cancel-remove').onclick=()=>confirmDelete.close();
  $('confirm-remove').onclick=()=>{
    const row=editingTarget,d=drafts.get(row);
    if(!d||!d.original||busy)return;
    const path=d.original.pdf;
    flag(row,d,true,$('drop-pdf').checked&&pdfPath(path)&&!shared(path));
    confirmDelete.close();
  };
  function askDelete(row,d){
    editingTarget=row;
    const e=d.original;
    $('remove-target').textContent=groups.find(g=>g.id===e.seccion).nombre+' · '+unitName(e.unidad)+' · '+e.numero+' — '+e.titulo;
    $('drop-pdf').checked=false;
    $('drop-option').hidden=!pdfPath(e.pdf)||shared(e.pdf);
    $('shared-info').hidden=!e.pdf||!shared(e.pdf);
    confirmDelete.showModal();
  }
  function status(text,error=false){
    $('state').textContent=text;
    $('state').classList.toggle('error',error);
  }
  function driveId(value){
    try{
      const url=new URL(value);
      if(url.origin!=='https://drive.google.com'||url.username||url.password)return '';
      const match=url.pathname.match(/^\/file\/(?:u\/\d+\/)?d\/([\w-]+)(?:\/|$)/);
      if(match)return match[1];
      const id=url.searchParams.get('id')||'';
      return ['/open','/uc'].includes(url.pathname)&&/^[\w-]+$/.test(id)?id:'';
    }catch{return ''}
  }
  function validateLinks(){
    const seen=new Map();
    for(const [row,d] of drafts){
      const {url,numero}=d.fields,link=url.value.trim(),id=driveId(link);
      const hasPDF=Boolean(d.file||d.original?.pdf);
      const number=numero.value||'—';
      row.querySelector('.record').textContent='Evidencia '+number+(d.original?' · Publicada':' · Nueva');
      const changed=d.file||Object.keys(d.fields).some(k=>d.fields[k].value.trim()!==String(d.original?.[k]??''));
      row.querySelector('.brief h3').textContent=d.removed?d.original.titulo:d.fields.titulo.value||'Sin título';
      row.querySelector('.brief p').textContent=d.removed?
        (d.dropPdf?'Se quitarán la ficha y el PDF al publicar.':'Solo se quitará la ficha al publicar.'):
        [unitName(d.fields.unidad.value),hasPDF?'PDF':'',link?'Drive':''].filter(Boolean).join(' · ');
      if(d.removed){
        row.querySelector('.record').textContent='Evidencia '+d.original.numero+' · Por eliminar';
        url.setCustomValidity('');
        continue;
      }
      if(d.original&&changed)row.querySelector('.record').textContent='Evidencia '+number+' · Modificada';
      const key=d.seccion+'/'+id;
      const duplicate=id&&seen.get(key);
      const error=duplicate?'Este archivo de Drive ya está en la evidencia '+duplicate+'. Usa esa ficha y quita la nueva si es el mismo trabajo.':
        link&&!id?'Pega el enlace de un archivo individual de Google Drive.':'';
      if(id&&!duplicate)seen.set(key,number);
      url.required=!hasPDF;
      url.setCustomValidity(error);
      url.setAttribute('aria-invalid',String(!!error));
      const msg=row.querySelector('.duplicate');
      msg.textContent=error;msg.hidden=!error;
      row.querySelector('.pair').textContent=error?'':hasPDF?
        id?'PDF + Drive · Ambos pertenecen a la misma evidencia.':'Pega aquí el enlace de este PDF para completar la ficha.':
        id?'Solo Drive · También puedes adjuntar el PDF en esta ficha.':'Adjunta un PDF, pega un enlace o añade ambos aquí.';
    }
  }
  function update(){
    validateLinks();
    const total=[...drafts.values()].filter(d=>!d.original).length;
    $('counter').textContent=total+' '+(total===1?'trabajo nuevo':'trabajos nuevos')+' · '+(files().reduce((sum,d)=>sum+d.file.size,0)/1e6).toFixed(1)+' MB';
    const rows=[...drafts.values()].filter(d=>!d.removed);
    const pending=[...drafts.values()].filter(d=>d.removed);
    $('removals').hidden=!pending.length;
    $('removals').replaceChildren(...pending.map(d=>{
      const li=document.createElement('li');
      li.textContent=(d.dropPdf?'Eliminar ficha y PDF':'Eliminar ficha')+' · '+groups.find(g=>g.id===d.seccion).nombre+' '+d.original.numero+' — '+d.original.titulo;
      return li;
    }));
    $('send').textContent=pending.length?'Publicar cambios y eliminar '+pending.length+(pending.length===1?' evidencia':' evidencias'):'Publicar cambios';
    const missing=key=>rows.filter(d=>!d.fields[key].value.trim()).length;
    $('review').textContent=rows.length ? 'Antes de publicar · Sin unidad — '+missing('unidad')+' · Sin enlace de Drive — '+missing('url') : '';
    $('back').href='./index.html#seccion-'+current;
  }
  list.addEventListener('input',update);
  function changeGroup(){
    if(current)savedNotes.set(current,$('reflection').value.trim());
    current=select.value;
    for(const [row,d] of drafts)row.hidden=d.seccion!==current;
    $('reflection').value=savedNotes.get(current)??original.reflexiones[current]??'';
    update();
  }
  function preview(file){
    viewerUrl=URL.createObjectURL(new Blob([file],{type:'application/pdf'}));
    modal.querySelector('iframe').src=viewerUrl;modal.showModal();
  }
  $('close').onclick=()=>modal.close();
  modal.onclose=()=>{
    modal.querySelector('iframe').removeAttribute('src');
    URL.revokeObjectURL(viewerUrl);
  };
  function unitOptions(input,value=""){
    input.add(new Option("Sin unidad asignada",""));
    for(const u of window.PORTAFOLIO.unidades){
      input.add(new Option(u.nombre,u.id));
    }
    input.value=value;
  }
  unitOptions($('batch-unit'));
  const fileTitle=file=>file.name.replace(/\.pdf$/i,'').replace(/_+/g,' ').slice(0,160);
  function attach(row,d,file){
    const prior=d.original;
    const published=prior?.pdf;
    const names=d.fields.titulo;
    if(file&&!names.value.trim())names.value=fileTitle(file);
    d.file=file;
    row.querySelector('.drop').hidden=!!(file||published);
    row.querySelector('.file-info').hidden=!file&&!published;
    row.querySelector('.filename').textContent=file?.name||(published?'PDF publicado':'');
    row.querySelector('.preview').hidden=!file;
    row.querySelector('.detach').hidden=!file;
    row.querySelector('.detach').textContent=published?'Restaurar PDF anterior':'Cambiar PDF';
    row.querySelector('.replace').hidden=!published||!!file;
    const link=row.querySelector('.published');
    link.hidden=true;
    if(!file&&pdfPath(published)){
      link.href='https://isaacjc120.github.io/portafolio-estadistica/'+published;link.hidden=false;
    }
  }
  function add(file=null,prior=null){
    if(!prior)$('approve').checked=false;
    const row=$('row').content.firstElementChild.cloneNode(true);
    const fields=Object.fromEntries([...row.querySelectorAll('[data-field]')].map(el=>[el.dataset.field,el]));
    const seccion=prior?.seccion||current;
    const used=[...drafts.values()].filter(d=>d.seccion===seccion).map(d=>Number(d.fields.numero.value));
    fields.numero.value=prior?.numero||n2(Math.max(0,...used)+1);
    fields.titulo.value=prior?.titulo||'';
    unitOptions(fields.unidad,prior?String(prior.unidad??""):$('batch-unit').value);
    fields.url.value=prior?.url||'';
    fields.fecha.value=prior?.fecha||'';
    fields.descripcion.value=prior?.descripcion||'';
    fields.reflexion.value=prior?.reflexion||'';
    const d={file,original:prior,fields,seccion};
    const input=row.querySelector('.pdf-input'),drop=row.querySelector('.drop');
    input.multiple=!prior;
    if(prior)drop.querySelector('small').textContent='Adjunta el PDF a este trabajo ya publicado en Drive.';
    input.onchange=()=>importFiles(input.files,row);
    drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};
    drop.ondragleave=()=>drop.classList.remove('over');
    drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');if(!$('inputs').disabled)importFiles(e.dataTransfer.files,row)};
    row.querySelector('.preview').onclick=()=>preview(d.file);
    row.querySelector('.replace').onclick=()=>input.click();
    row.querySelector('.edit').onclick=()=>{
      const open=row.querySelector('.fields').hidden;
      showFields(row,d,open);
      if(open)fields.titulo.focus({preventScroll:true});
    };
    row.querySelector('.delete').onclick=()=>askDelete(row,d);
    row.querySelector('.undo').onclick=()=>flag(row,d,false);
    showFields(row,d,!prior);
    row.querySelector('.detach').onclick=()=>{
      if(!prior&&d.file&&fields.titulo.value===fileTitle(d.file))fields.titulo.value='';
      attach(row,d,null);$('approve').checked=false;update();(prior?.pdf?row.querySelector('.replace'):input).focus();
    };
    attach(row,d,file);
    row.querySelector('.remove').hidden=!!prior;
    row.querySelector('.remove').onclick=()=>{$('approve').checked=false;drafts.delete(row);row.remove();update()};
    row.hidden=current!==seccion;
    drafts.set(row,d);list.append(row);
    if(!prior){dirty=true;update()}
    return fields;
  }
  $('add').onclick=()=>{
    const empty=[...drafts.values()].find(d=>d.seccion===current&&!d.original&&!d.file&&!d.fields.titulo.value.trim()&&!d.fields.url.value.trim());
    const title=empty?.fields.titulo||add().titulo;
    title.closest('article').scrollIntoView({block:'start'});title.focus({preventScroll:true});
  };
  async function importFiles(batch,row){
    const target=drafts.get(row);
    if(!target||target.file||target.removed)return;
    const input=row.querySelector('.pdf-input');
    if(target.original&&batch.length>1){status('Adjunta un solo PDF al trabajo ya publicado.',true);input.value='';return}
    if(busy||checking||!batch.length)return;
    $('approve').checked=false;
    checking=true;$('inputs').disabled=true;
    const warnings=[];
    try{
      let sum=files().reduce((n,d)=>n+d.file.size,0);
      for(const file of Array.from(batch).sort((a,b)=>a.name.localeCompare(b.name,'es',{numeric:true}))){
        const why=()=> {
          if(!/\.pdf$/i.test(file.name))return 'elige un PDF';
          if(!file.size||file.size>20000000)return 'tamaño no válido';
          if(sum+file.size>60000000)return 'el lote supera los 60 MB';
          if(files().some(d=>d.seccion===current&&d.file.name===file.name&&d.file.size===file.size))return 'ya seleccionado';
        };
        const error=why();
        if(error||await file.slice(0,5).text()!=='%PDF-'){
          warnings.push(file.name+' · '+(error||'no se reconoce como PDF'));continue;
        }
        sum+=file.size;
        if(!target.file)attach(row,target,file);
        else add(file).unidad.value=target.fields.unidad.value;
        dirty=true;
      }
      update();
      status(warnings.join('\n'),!!warnings.length);
      $('counter').textContent+=warnings.length?' · '+warnings.length+' omitidos':'';
      if(warnings.length)$('counter').textContent+=' · '+warnings[0];
    }catch{status('No se pudo abrir el archivo. Vuelve a seleccionarlo.',true)}
    finally{checking=false;$('inputs').disabled=false;input.value=''}
  }
  select.onchange=changeGroup;
  form.addEventListener('input',e=>{
    if(!['access','approve','group','batch-unit'].includes(e.target.id)){dirty=true;$('approve').checked=false}
  });
  window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=''}});
  function prepare(){
    validateLinks();
    savedNotes.set(current,$('reflection').value.trim());
    const updated=structuredClone(original), uploads=[], ids=new Set(), deletions=new Set();
    for(const [k,value] of savedNotes)if(value||original.reflexiones[k])updated.reflexiones[k]=value;
    updated.evidencias=[];
    for(const [row,d] of drafts){
      const {fields,file,original:prior,seccion}=d;
      if(d.removed){
        if(d.dropPdf&&pdfPath(prior.pdf)&&!shared(prior.pdf))deletions.add(prior.pdf);
        continue;
      }
      const data={...prior,seccion};
      for(const [key,el] of Object.entries(fields))data[key]=el.value.trim();
      if(!data.unidad)delete data.unidad;
      const issue=(el,text)=>{
        select.value=seccion;changeGroup();showFields(row,d,true);el.focus();
        throw Error(text);
      };
      if(!/^\d{1,4}$/.test(data.numero)||Number(data.numero)<1)issue(fields.numero,'El número debe estar entre 1 y 9999.');
      data.numero=n2(Number(data.numero));
      const id=seccion+'/'+data.numero;
      if(ids.has(id))issue(fields.numero,'Hay dos trabajos con el mismo número en este apartado.');
      ids.add(id);
      if(!data.titulo)issue(fields.titulo,'Introduce un título.');
      if(fields.url.validity.customError)issue(fields.url,fields.url.validationMessage);
      if((!file&&!data.pdf&&!data.url)||(data.url&&!driveId(data.url)))issue(fields.url,'Usa el enlace de un archivo individual de Google Drive.');
      if(file){
        const folder=groups.find(group=>group.id===seccion).nombre.replaceAll(' ','');
        if(pdfPath(prior?.pdf)&&!shared(prior.pdf))data.pdf=prior.pdf;
        else{
          const base='pdf/'+seccion+'/'+[slug(folder),data.numero,slug(data.titulo)||'Trabajo',data.fecha||'SinFecha','Chavez'].join('_');
          data.pdf=base+'_'+crypto.randomUUID().slice(0,8)+'.pdf';
        }
        uploads.push({path:data.pdf,file,data});
      }
      updated.evidencias.push(data);
    }
    for(const e of updated.evidencias)deletions.delete(e.pdf);
    if(!uploads.length&&JSON.stringify(updated)===JSON.stringify(original))throw Error('Añade un trabajo o modifica una reflexión antes de publicar.');
    return {updated,uploads,deletions};
  }
  function base64(file){
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result.split(',')[1]);
      reader.onerror=()=>reject(Error('No se pudo leer el PDF.'));
      reader.readAsDataURL(file);
    });
  }

  async function publish(token,{updated,uploads,deletions}){
    // Las credenciales solo viajan a la API del repositorio elegido.
    async function request(path,method='GET',body){
      const response=await fetch(api+path,{
        method,redirect:'error',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
        headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json',...(body?{'Content-Type':'application/json'}:{})},
        body:body?JSON.stringify(body):undefined
      });
      if(!response.ok){
        const reason={
          401:'El token no es válido o caducó.',
          403:'Revisa que el token permita escribir en Contents y que no se haya agotado la cuota.',
          404:'No se encontró el archivo o no hay acceso al repositorio.',
          409:'Hay cambios recientes en GitHub. Comprueba el archivo antes de reintentar.',
          422:'GitHub rechazó el cambio. Revisa si se ha actualizado el portafolio.'
        };
        throw Error(reason[response.status]||'GitHub respondió con el código '+response.status+'. Revisa el repositorio antes de reintentar.');
      }
      return response.json();
    }
    status('Comprobando la versión de GitHub…');
    const ref=await request('/git/ref/heads/main');
    const head=ref.object.sha;
    const [parent,manifest]=await Promise.all([request('/git/commits/'+head),request('/contents/archivo.json?ref='+head)]);
    if(manifest.encoding!=='base64')throw Error('No se pudo leer el índice de evidencias.');
    const raw=new TextDecoder().decode(Uint8Array.from(atob(manifest.content),c=>c.charCodeAt(0)));
    if(JSON.stringify(JSON.parse(raw))!==JSON.stringify(original))throw Error('El archivo cambió desde que abriste el editor. Se ha detenido la subida para conservar los cambios. Espera a que Pages se actualice y vuelve a abrir el editor.');
    const coverPath=pdf=>pdf.replace(/\.pdf$/,'.webp');
    const removeCover=pdf=>{
      if(original.evidencias.some(e=>e.pdf===pdf&&e.portada)&&!shared(pdf))deletions.add(coverPath(pdf));
    };
    for(const pdf of [...deletions])removeCover(pdf);
    const tree=[];
    let skipped=0;
    for(const [index,{file,path,data}] of uploads.entries()){
      status('Subiendo PDF '+(index+1)+' de '+uploads.length+'…');
      const blob=await request('/git/blobs','POST',{content:await base64(file),encoding:'base64'});
      tree.push({path,mode:'100644',type:'blob',sha:blob.sha});
      status('Preparando miniatura '+(index+1)+' de '+uploads.length+'…');
      delete data.portada;delete data.paginas;
      let cover;
      try{
        const {crearPortada}=await import('./portada.js?v=55');
        cover=await crearPortada(file);
      }catch{
        // Si el PDF está protegido o no se puede leer, se conserva el enlace al original.
        skipped++;removeCover(path);continue;
      }
      const thumb=await request('/git/blobs','POST',{content:await base64(cover.image),encoding:'base64'});
      tree.push({path:coverPath(path),mode:'100644',type:'blob',sha:thumb.sha});
      data.portada=thumb.sha.slice(0,12);
      data.paginas=cover.pages;
    }
    for(const path of deletions)tree.push({path,mode:'100644',type:'blob',sha:null});
    status('Guardando el lote en una única actualización…');
    tree.push({path:'archivo.json',mode:'100644',type:'blob',content:JSON.stringify(updated,null,2)+'\n'});
    const next=await request('/git/trees','POST',{base_tree:parent.tree.sha,tree});
    const commit=await request('/git/commits','POST',{message:'Actualizar evidencias y reflexiones de Estadística',tree:next.sha,parents:[head]});
    await request('/git/refs/heads/main','PATCH',{sha:commit.sha,force:false});
    return {sha:commit.sha,skipped};
  }
  // Permite detectar errores de otra sección sin dejar un campo oculto sin foco.
  form.addEventListener('invalid',e=>{
    const row=e.target.closest('article'),item=drafts.get(row);
    if(!item)return;
    if(current!==item.seccion){select.value=item.seccion;changeGroup()}
    showFields(row,item,true);
  },true);
  form.onsubmit=async e=>{
    e.preventDefault();
    if(busy||checking)return;
    try{
      if(!allowed()||!session)throw Error('Vuelve a entrar en modo admin.');
      const packet=prepare(),token=session;
      busy=true;$('inputs').disabled=true;$('state').scrollIntoView({block:'center'});
      const {sha,skipped}=await publish(token,packet);
      if(draftVersion){
        try{
          const stored=await vault('get',null,draftKey);
          if(stored?.time===draftVersion)await vault('delete',null,draftKey);
          draftVersion='';await showDraft();
        }catch{draftState('Publicado. No se pudo quitar el borrador local anterior.',true)}
      }
      busy=false;dirty=false;$('sync').disabled=true;$('again').hidden=false;
      status('Guardado en GitHub. Cuando termine la publicación de Pages, vuelve al portafolio para ver los cambios.'+(skipped?' PDF publicados sin miniatura porque no se pudo leer la primera página: '+skipped+'.':''));
      $('result').href='https://github.com/'+repo+'/commit/'+sha;
      $('result').hidden=false;
    }catch(error){
      busy=false;$('inputs').disabled=false;
      status(error instanceof TypeError?'No se pudo confirmar el cambio. Comprueba la conexión y el historial en GitHub antes de repetir.':error.message,true);
    }
  };
  async function init(){
    if(!allowed()||!session)throw Error();
    const prev=select.value;
    const response=await fetch(api+'/contents/archivo.json?ref=main',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(8000),headers:{Accept:'application/vnd.github.raw+json',Authorization:'Bearer '+session}});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(!Array.isArray(data.evidencias)||!data.reflexiones||data.evidencias.some(e=>!groups.some(s=>s.id===e.seccion)))throw Error();
    $('approve').checked=false;$('access').value='';dirty=false;
    $('result').hidden=true;$('again').hidden=true;
    original=data; list.replaceChildren();select.replaceChildren();savedNotes.clear();drafts.clear();current='';
    for(const group of groups)select.add(new Option(group.nombre,group.id));
    const params=new URLSearchParams(location.search),id=prev||params.get('seccion');
    if(window.PORTAFOLIO.unidades.some(u=>u.id===params.get('unidad')))$('batch-unit').value=params.get('unidad');
    const initial=groups.some(s=>s.id===id)?id:data.evidencias[0]?.seccion;
    if(initial)select.value=initial;
    for(const entry of original.evidencias){
      if(!groups.some(s=>s.id===entry.seccion))throw Error();
      add(null,entry);
    }
    changeGroup();$('inputs').disabled=false;status('');
    resetEntries();$('revisions').parentElement.hidden=true;historyPage=1;showDraft();
    $('source').textContent='Índice de GitHub actualizado · '+data.evidencias.length+' '+(data.evidencias.length===1?'evidencia publicada':'evidencias publicadas');
  }
  $('sync').onclick=async()=>{
    if(dirty||checking||busy)return status('Conserva tus cambios antes de volver a cargar el índice.',true);
    $('sync').disabled=true;$('inputs').disabled=true;
    try{await init();status('Índice de GitHub cargado. Los nuevos trabajos se añadirán a esta versión.')}
    catch{status('No se pudo consultar GitHub. Se conserva el índice anterior.',true)}
    finally{$('sync').disabled=false;$('inputs').disabled=!original||!$('result').hidden}
  };
  $('again').onclick=()=>$('sync').onclick();
  // Solo se guarda un token cifrado tras la autorización expresa del autor.
  // GitHub comprueba la identidad al entrar y los permisos en cada escritura.
  const vaultName='portafolio-estadistica-v1';
  const bytes=new TextEncoder();
  function vault(action,value,key=repo){
    return new Promise((resolve,reject)=>{
      const open=indexedDB.open(vaultName,1);
      open.onupgradeneeded=()=>open.result.createObjectStore('device');
      open.onerror=()=>reject(open.error);
      open.onblocked=()=>reject(Error('No se pudo abrir el almacenamiento.'));
      open.onsuccess=()=>{
        const db=open.result;
        const tx=db.transaction('device',action==='get'?'readonly':'readwrite');
        const store=tx.objectStore('device');
        const request=action==='put'?store.put(value,key):store[action](key);
        tx.oncomplete=()=>{db.close();resolve(request.result)};
        tx.onabort=()=>{db.close();reject(tx.error)};
      };
    });
  }
  // Nunca se serializan el formulario de acceso ni la sesión.
  const draftKey=repo+'/draft-v1';
  let draftVersion='';
  function draftState(message,invalid=false){
    $('draft-status').textContent=message;
    $('draft-status').classList.toggle('error',invalid);
  }
  async function showDraft(){
    try{
      const stored=await vault('get',null,draftKey);
      $('resume').hidden=$('discard').hidden=!stored;
      draftState(stored?'Borrador local del '+new Date(stored.time).toLocaleString('es-EC')+'. Solo se guarda en este navegador.':'El borrador incluye tus PDF y se guarda únicamente en este navegador. Úsalo en tu equipo personal.');
    }catch{draftState('Este navegador no permite guardar borradores.',true)}
  }
  function capture(){
    const rows=[];
    for(const d of drafts.values()){
      const values=Object.fromEntries(Object.entries(d.fields).map(([k,input])=>[k,input.value]));
      rows.push({group:d.seccion,values,file:d.file,prior:d.original,removed:d.removed,dropPdf:d.dropPdf});
    }
    const notes=new Map(savedNotes);notes.set(current,$('reflection').value);
    return {time:Date.now(),base:JSON.stringify(original),rows,notes,current,unit:$('batch-unit').value};
  }
  $('stash').onclick=async()=>{
    if(!session||busy||checking)return;
    try{
      const old=await vault('get',null,draftKey);
      if(old&&old.time!==draftVersion&&!confirm('¿Reemplazar el borrador guardado en este navegador?'))return;
      const data=capture();
      await vault('put',data,draftKey);draftVersion=data.time;
      await showDraft();
    }catch{draftState('No se pudo guardar el borrador. Comprueba el espacio disponible y mantén la pestaña abierta.',true)}
  };
  $('discard').onclick=async()=>{
    if(!session||!confirm('¿Borrar el borrador de este navegador? GitHub y las fichas abiertas quedarán intactos.'))return;
    try{await vault('delete',null,draftKey);draftVersion='';await showDraft()}
    catch{draftState('No se pudo borrar el borrador.',true)}
  };
  $('resume').onclick=async()=>{
    if(!session||busy||checking)return;
    try{
      const data=await vault('get',null,draftKey);
      if(!data||!session)return;
      if(data.base!==JSON.stringify(original))return draftState('El índice cambió desde que guardaste. El borrador se conserva, pero no se aplicará sobre otra versión.',true);
      if(dirty&&!confirm('¿Reemplazar los cambios de esta pestaña por el borrador?'))return;
      list.replaceChildren();drafts.clear();savedNotes.clear();
      for(const [k,v] of data.notes)savedNotes.set(k,v);
      for(const item of data.rows){
        current=item.group;
        const fields=add(item.file,item.prior);
        for(const [k,field] of Object.entries(fields))field.value=item.values[k]??'';
        const row=fields.titulo.closest('article'),d=drafts.get(row);
        d.removed=!!item.removed;d.dropPdf=!!item.dropPdf;
        showFields(row,d,!d.original&&!d.removed);
      }
      current='';select.value=data.current;$('batch-unit').value=data.unit;changeGroup();
      draftVersion=data.time;dirty=true;$('approve').checked=false;
      draftState('Borrador abierto. Revisa las fichas y las eliminaciones antes de publicar.');
    }catch{draftState('No se pudo abrir el borrador.',true)}
  };
  let oldEntries=[],historyPage=1;
  const past=(s,err=false)=>{$('past-status').textContent=s;$('past-status').classList.toggle('error',err)};
  async function historyGet(path,raw=false){
    const res=await fetch(api+path,{credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(30000),
      headers:{Authorization:'Bearer '+session,Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json'}});
    if(!res.ok)throw Error('GitHub no pudo abrir esa versión. Comprueba la conexión o elige otra.');
    return res;
  }
  async function historyAction(fn){
    if(!session||checking||busy)return;
    checking=true;$('inputs').disabled=true;past('Consultando GitHub…');
    try{await fn()}catch(err){past(err.message,true)}
    finally{checking=false;$('inputs').disabled=false}
  }
  function resetEntries(){
    oldEntries=[];$('prior-entry').replaceChildren();
    $('prior-entry').parentElement.hidden=$('recover').hidden=true;
  }
  $('versions').onclick=()=>historyAction(async()=>{
    const res=await historyGet('/commits?path=archivo.json&sha=main&per_page=30&page='+historyPage);
    const commits=await res.json();
    const rev=$('revisions');
    if(historyPage===1){rev.replaceChildren(new Option('Selecciona una versión…',''));resetEntries()}
    for(const {sha,commit} of commits){
      const label=new Date(commit.committer.date).toLocaleString('es-EC')+' · '+sha.slice(0,7);
      rev.add(new Option(label,sha));
    }
    rev.parentElement.hidden=rev.options.length<2;
    const more=commits.length===30;
    historyPage=more?historyPage+1:1;
    $('versions').textContent=more?'Ver versiones anteriores':'Actualizar historial';
    past('Elige una versión previa a la eliminación.');
  });
  $('revisions').onchange=()=>historyAction(async()=>{
    resetEntries();
    const ref=$('revisions').value;
    if(!/^[a-f0-9]{40}$/.test(ref))return past('Elige una versión.');
    const data=await (await historyGet('/contents/archivo.json?ref='+ref,true)).json();
    const entries=$('prior-entry');
    for(const e of data.evidencias){
      const g=groups.find(g=>g.id===e.seccion);
      if(!g||(!pdfPath(e.pdf)&&!driveId(e.url)))continue;
      const exists=[...drafts.values()].some(d=>!d.removed&&d.seccion===e.seccion&&
        ((e.pdf&&d.original?.pdf===e.pdf)||(driveId(e.url)&&driveId(e.url)===driveId(d.fields.url.value))));
      if(exists)continue;
      entries.add(new Option(g.nombre+' · '+e.numero+' · '+e.titulo,String(oldEntries.length)));
      oldEntries.push(e);
    }
    entries.parentElement.hidden=$('recover').hidden=!oldEntries.length;
    past(oldEntries.length?'Se muestran trabajos ausentes del índice actual.':'No hay trabajos eliminados en esta versión.');
  });
  $('recover').onclick=()=>historyAction(async()=>{
    const e=oldEntries[Number($('prior-entry').value)],ref=$('revisions').value;
    if(!e||!/^[a-f0-9]{40}$/.test(ref))return past('Selecciona otra versión.');
    let file=null;
    if(pdfPath(e.pdf)){
      const data=await (await historyGet('/contents/'+e.pdf+'?ref='+ref,true)).blob();
      if(data.size>20000000||files().reduce((n,d)=>n+d.file.size,0)+data.size>60000000)throw Error('El PDF supera el límite del lote.');
      if(await data.slice(0,5).text()!=='%PDF-')throw Error('No se encontró un PDF legible.');
      file=new File([data],e.pdf.split('/').pop(),{type:'application/pdf'});
    }
    if(!session)return;
    select.value=e.seccion;changeGroup();
    const used=[...drafts.values()].some(d=>d.seccion===current&&Number(d.fields.numero.value)===Number(e.numero));
    const fields=add(file);
    for(const [k,input] of Object.entries(fields)){
      if(k==='numero'&&used)continue;
      input.value=e[k]??'';
    }
    resetEntries();update();past('Ficha recuperada en el editor. Revisa el número y publica cuando esté lista.');
    fields.titulo.focus();
  });
  async function derive(password,salt){
    const base=await crypto.subtle.importKey('raw',bytes.encode(password),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt,hash:'SHA-256',iterations:600000},base,
      {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  async function remember(password,token){
    const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
    const key=await derive(password,salt);
    const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:bytes.encode(repo)},key,bytes.encode(token));
    await vault('put',{ciphertext,salt,iv});
  }
  async function unlock(password){
    try{
      const {salt,iv,ciphertext}=await vault('get');
      const key=await derive(password,salt);
      const decoded=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:bytes.encode(repo)},key,ciphertext);
      return new TextDecoder().decode(decoded);
    }catch{throw Error('Contraseña incorrecta o acceso guardado no disponible. Puedes volver a usar tu token.')}
  }
  async function owner(token){
    if(!/^github_pat_[a-zA-Z0-9_]+$/.test(token))throw Error('Usa el token de acceso específico de GitHub para este repositorio.');
    const res=await fetch('https://api.github.com/user',{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'},
      mode:'cors',cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(12000)});
    if(res.status===401)throw Error('El token caducó o no es válido. Usa un token vigente.');
    if(!res.ok)throw Error('GitHub no pudo validar el acceso. Revisa el token o inténtalo más tarde.');
    const user=await res.json();
    if(user.login?.toLowerCase()!==repo.split('/')[0].toLowerCase())throw Error('Solo la cuenta propietaria puede administrar este portafolio.');
  }
  let saved=false,canSave=true;
  const authStatus=(message,error=false)=>{
    $('auth-status').textContent=message;$('auth-status').classList.toggle('error',error);
  };
  function switchMode(locked){
    stage=locked?'unlock':'setup';
    $('login').reset();
    $('access').value=$('pass').value=$('repeat').value='';
    $('setup').hidden=locked;
    $('access').required=!locked;
    $('switch').hidden=!saved;
    $('switch').textContent=locked?'Olvidé la contraseña o quiero cambiar el token':'Volver a mi contraseña';
    $('remember-label').hidden=!canSave;
    $('remember').disabled=!canSave;
    $('hint').textContent=locked?'Escribe tu contraseña para gestionar tus evidencias.':
      local?'Usa tu token para esta sesión local. Para activar la contraseña, abre Modo admin en el portafolio publicado.':
      'La primera vez, verifica tu cuenta con el token de GitHub. Activa la contraseña para las próximas visitas desde este navegador.';
    setFields();authStatus('');
  }
  function setFields(){
    const setup=stage==='setup',protect=setup&&canSave&&$('remember').checked;
    $('passwords').hidden=setup&&!protect;
    $('pass').required=!setup||protect;
    $('repeat').required=protect;
    $('pass-label').textContent=setup?'Crea tu contraseña':'Contraseña';
    $('verify-pass').hidden=!protect;
    $('enter').textContent=protect?'Activar y entrar':setup?'Entrar solo por esta sesión':'Entrar al panel';
    if(!protect)$('repeat').value='';
    if(setup&&!protect)$('pass').value='';
  }
  $('switch').onclick=()=>switchMode(stage==='setup');
  $('remember').onchange=setFields;
  function lock(message){
    clearTimeout(sessionTimer);session='';
    if(modal.open)modal.close();
    if(confirmDelete.open)confirmDelete.close();
    $('approve').checked=false;$('panel').hidden=true;$('exit').hidden=true;
    $('gate').hidden=false;switchMode(saved);authStatus(message);
  }
  function touch(){
    clearTimeout(sessionTimer);
    if(session)sessionTimer=setTimeout(()=>{
      if(busy||checking){touch();return}
      lock('Sesión bloqueada por inactividad. Entra de nuevo para continuar.');
    },15*60*1000);
  }
  for(const event of ['keydown','pointerdown','input'])document.addEventListener(event,touch,{passive:true});
  window.addEventListener('pagehide',()=>lock('Vuelve a entrar para continuar.'));
  $('exit').onclick=()=>{
    if(busy||checking)return status('Espera a que termine la operación.',true);
    if(dirty&&!confirm('¿Cerrar sesión? Solo se conservará la última versión que guardaste como borrador.'))return;
    dirty=false;lock('Sesión cerrada.');location.reload();
  };
  $('forget').onclick=async()=>{
    if(busy||checking)return;
    if(!confirm('¿Olvidar la contraseña en este navegador y cerrar la sesión? Necesitarás tu token para volver. Los cambios sin publicar se descartarán.'))return;
    try{await vault('delete');dirty=false;saved=false;lock('Acceso eliminado del navegador.');location.reload()}
    catch{status('El navegador no pudo borrar el acceso. Vuelve a intentarlo.',true)}
  };
  $('login').onsubmit=async e=>{
    e.preventDefault();
    if(!allowed()||$('credentials').disabled||session)return;
    $('credentials').disabled=true;
    const password=$('pass').value,protect=stage==='setup'&&canSave&&$('remember').checked;
    try{
      if(protect&&(password.trim().length<12||password!==$('repeat').value))throw Error('Escribe la misma contraseña de al menos 12 caracteres en ambos campos.');
      authStatus('Verificando acceso…');
      const token=stage==='unlock'?await unlock(password):$('access').value.trim();
      if(protect&&password===token)throw Error('Elige una contraseña diferente del token.');
      await owner(token);
      session=token;
      if(!original||!dirty){
        try{await init()}catch{throw Error('No se pudo consultar el índice de GitHub. Comprueba la conexión y el acceso a portafolio-estadistica.')}
      }
      if(protect){
        try{await remember(password,token);saved=true}
        catch{throw Error('No se pudo guardar el acceso cifrado. Desmarca la opción para entrar solo esta vez.')}
      }
      $('forget').hidden=!saved;
      $('gate').hidden=true;$('panel').hidden=false;$('exit').hidden=false;
      $('access').value='';$('group').focus({preventScroll:true});touch();
    }catch(error){
      session='';
      authStatus(error instanceof TypeError||error.name==='TimeoutError'?'No se pudo conectar con GitHub. Comprueba la conexión.':error.message,true);
    }finally{
      $('access').value=$('pass').value=$('repeat').value='';
      $('credentials').disabled=false;
    }
  };
  async function start(){
    if(!allowed()){
      authStatus('Abre el panel desde el portafolio oficial de Isaac o desde su servidor local.',true);return;
    }
    canSave=official;
    if(canSave){
      try{saved=!!(await vault('get'))}catch{canSave=false}
    }
    switchMode(saved);$('login').hidden=false;
    if(!local&&!canSave)authStatus('El almacenamiento del navegador está bloqueado. Puedes entrar solo por esta sesión.');
  }
  start();
})();
