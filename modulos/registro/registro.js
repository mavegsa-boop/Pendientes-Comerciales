/* Módulo Registro: formulario de pendiente (nuevo, editar, duplicar, desde promoción) */
/* editar reporte: lleva al formulario (desde Resumen o desde el modal de Cobros) */
function editReporte(id){const r=rows.find(x=>x.id===id);if(!r)return;editing=r.id;fillForm(r);openRegModal('Editar reporte · '+r.prov+' · '+r.periodo)}
/* formulario de reporte en pop up (Resumen, Cobros, Promociones); el mismo formulario vuelve a Registrar al cerrar */
let regModal=false;
function openRegModal(title){$('#rm-host').appendChild($('#f-reg'));$('#rm-title').textContent=title;regModal=true;$('#r-cancel').textContent='Cancelar';$('#regdlg').showModal();syncGift();syncArea()}
function syncArea(){const s=subsDe($('#r-area').value);$('#r-sub-l').hidden=!s.length;opts('#r-sub',s)}
$('#r-area').addEventListener('change',syncArea);
function closeRegModal(){if($('#regdlg').open)$('#regdlg').close()}
$('#regdlg').addEventListener('close',()=>{const sec=$('#v-registrar');sec.insertBefore($('#f-reg'),$('#dl-prov'));regModal=false;editing=null;fromPromo=null;$('#r-save').textContent='Guardar reporte';$('#r-cancel').textContent='Limpiar';$('#reg-title').textContent='Registrar reporte'});
$('#rm-x').onclick=closeRegModal;

/* F0 es la misma columna que se ve en Cobros. NC / Factura se registra solo en Cobros (con el servidor anterior sigue aquí) */
const conF0=()=>!!(ST&&ST.catalogos.f0Registro);
function syncF0(){$('#r-f0-l').hidden=!conF0();$('#r-fac-l').hidden=conF0()}
function resetForm(){editing=null;fromPromo=null;$('#f-reg').reset();if(ST){opts('#r-prov',provList(),'','Elige proveedor');fillCatalogs()}$('#r-fecha').value=today();setVal('#r-clase',clasesL()[0].nombre);syncClase();$('#reg-title').textContent='Registrar reporte';$('#r-save').textContent='Guardar reporte';syncGift();syncF0()}
/* duplicar: abre el formulario nuevo con los datos de la fila; no guarda hasta que se confirme */
function duplicarReporte(id){const r=rows.find(x=>x.id===id);if(!r)return;resetForm();fillForm({...r,id:'',fecha:today(),venc:'',cantidad:'',notas:'',factura:'',f0:'',pagos:[]});$('#r-fecha').value=today();$('#r-save').textContent='Guardar pendiente';openRegModal('Duplicar pendiente · '+r.prov)}
function fillForm(r){opts('#r-prov',provList(),r.prov,'Elige proveedor');setVal('#r-per',r.periodo||'');$('#r-det').value=r.detalle||r.periodo||'';setVal('#r-area',r.area||'Comercial');setVal('#r-sub',r.subarea||'');opts('#r-con',ST.catalogos.conceptos,r.concepto);$('#r-mon').value=r.moneda||'PEN';$('#r-monto').value=r.monto||'';$('#r-fecha').value=r.fecha||'';$('#r-venc').value=r.venc||'';opts('#r-clase',clasesL().map(c=>c.nombre),r.clase||clasesL()[0].nombre);syncClase();$('#r-forma').value=r.forma||'Nota de crédito';$('#r-cant').value=r.cantidad||'';syncGift();opts('#r-resp',ST.responsables,r.resp||'','Sin asignar');$('#r-notas').value=r.notas||'';$('#r-fac').value=r.factura||'';$('#r-f0').value=r.f0||'';syncF0();$('#r-save').textContent='Guardar cambios'}
$('#r-cancel').onclick=()=>{if(regModal)closeRegModal();else{resetForm();syncGift()}};
function syncGift(){const f=$('#r-forma').value,g=isGift(f);$('#r-cant-l').hidden=!g;$('#r-cant').required=g;$('#r-cant-t').textContent='Cantidad de '+uName(f)+' *';if(!g)$('#r-cant').value=''}
$('#r-forma').addEventListener('change',syncGift);
/* Clase de pendiente: Rutinario (por defecto) o Puntual. La fecha compromiso solo se pide si la clase se mide desde el compromiso (hoja Dim_Puntos). */
function clasesL(){const l=ST?.catalogos?.clases;return l&&l.length?l:[{nombre:'Rutinario',base:'registro'},{nombre:'Puntual',base:'compromiso'}]}
const conComp=()=>(clasesL().find(c=>c.nombre===$('#r-clase').value)||{}).base==='compromiso';
function syncClase(){const c=conComp();$('#r-venc-l').hidden=!c;$('#r-venc').required=c}
$('#r-clase').addEventListener('change',syncClase);
$('#r-prov').addEventListener('change',()=>{const p=(ST?.catalogos.proveedores||[]).find(x=>x.nombre===$('#r-prov').value);if(p&&p.moneda)$('#r-mon').value=p.moneda});
$('#f-reg').addEventListener('submit',async e=>{e.preventDefault();
  const prev=editing?rows.find(x=>x.id===editing):null;const monto=r2(+$('#r-monto').value);
  if(prev&&monto<prev.cobrado)return toast('El monto no puede ser menor a lo ya cobrado');
  /* sin monto se guarda como 0 (por definir) y se completa después con Editar */
  if(!(monto>0)&&!ST.catalogos.montoCero)return toast('Para guardar sin monto falta actualizar el servidor (Code.gs)');
  const d={id:prev?.id||'',promoId:fromPromo||'',prov:$('#r-prov').value,periodo:$('#r-per').value,detalle:$('#r-det').value.trim(),area:$('#r-area').value,subarea:$('#r-sub-l').hidden?'':$('#r-sub').value,concepto:$('#r-con').value,moneda:$('#r-mon').value,monto,fecha:$('#r-fecha').value,clase:$('#r-clase').value,venc:conComp()?$('#r-venc').value:(prev?.venc||''),forma:$('#r-forma').value,resp:$('#r-resp').value,notas:$('#r-notas').value.trim(),...(conF0()?{f0:$('#r-f0').value.replace(/\s+/g,' ').trim()}:{factura:$('#r-fac').value.replace(/\s+/g,' ').trim()}),cantidad:isGift($('#r-forma').value)?Math.round(+$('#r-cant').value||0):''};
  if(isGift(d.forma)&&!(d.cantidad>0))return toast('Indica cuántos '+uName(d.forma)+' se cobran');
  const antes=new Set(rows.map(x=>x.id));$('#r-save').disabled=true;const files=await readFiles($('#r-files').files);if(files.length)setStatus('Guardando y subiendo a Drive…');
  if(await act('guardarReporte',d,files)){
    /* el servidor debe devolver el F0 (o la factura) guardado; si no, avisa en vez de perderla en silencio */
    const g=rows.find(x=>prev?x.id===prev.id:!antes.has(x.id));
    toast(g&&(conF0()?String(g.f0||'')!==d.f0:String(g.factura||'')!==d.factura)?`Se guardó el pendiente, pero no ${conF0()?'el F0':'la factura'}: falta actualizar el servidor`:prev?'Reporte actualizado':'Reporte guardado');if(regModal)closeRegModal();else{resetForm();go('overview')}}
  $('#r-save').disabled=false});

/* listas del formulario */
alCargarCatalogos(c=>{
  opts('#r-mon',monList());
  opts('#r-area',c.areas.map(a=>a.nombre));opts('#r-con',c.conceptos);opts('#r-forma',[...new Set([...c.formas,...GIFTS])].filter(f=>f!=='No se cobra'));
  opts('#r-mon',c.monedas.map(m=>m.codigo));
  opts('#r-clase',clasesL().map(c=>c.nombre));syncClase();opts('#r-resp',ST.responsables,null,'Sin asignar')});
