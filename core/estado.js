/* Estado de la app: sesión, datos cargados del servidor, permisos y refresco de pantallas */
let token=null,ST=null,rows=[],promos=[],acs=[],mods=[],editing=null,current=null,fromPromo=null,editingPromo=null,editingUser=null,ovTab='',prTab='activas';
const S={prov:'',area:'',anio:'',mes:'',mon:'',req:'',q:'',ids:null,idsT:''}; /* ids: registros que pidió el chat, idsT: su descripción */
/* acceso por módulo */
const can=a=>({reg:mods.includes('registrar'),pay:mods.includes('cobros'),admin:mods.includes('usuarios'),view:mods.includes('resumen'),com:mods.includes('registrar')||mods.includes('cobros')})[a]||false;
/* permiso por botón: sin valor en el usuario = todo lo de su módulo; con valor = solo lo marcado */
const canP=k=>{const m=(ST&&ST.me&&ST.me.permisos)||'';return m===''||m.split(',').includes(k)};

/* Cada módulo se registra aquí para dibujarse y para llenar sus listas.
   Así este archivo no necesita saber qué módulos existen. */
const RENDERS=[],LLENAR_LISTAS=[];
/* lo que se muestra al ingresar: novedades, saludo, paseo. nueva=true si acaba de poner su contraseña */
const AL_ENTRAR=[];const alEntrar=fn=>AL_ENTRAR.push(fn),entro=nueva=>{for(const fn of AL_ENTRAR)fn(nueva)};
const alDibujar=fn=>RENDERS.push(fn);
const alCargarCatalogos=fn=>LLENAR_LISTAS.push(fn);

function enrich(d){
  const pagos=d.pagos||[];const cobrado=r2(pagos.reduce((a,p)=>a+(+p.monto||0),0));
  const monto=+d.monto||0,saldo=r2(Math.max(monto-cobrado,0));
  const estado=cobrado<=0?'Pendiente':saldo<=0.004?'Cobrado':'Parcial';
  const cantidad=+d.cantidad||0,cantRec=pagos.reduce((a,p)=>a+(+p.cantidad||0),0);
  return {...d,pagos,cobrado,saldo,monto,cantidad,cantRec,estado,vencido:estado!=='Cobrado'&&d.venc&&d.venc<today(),archivos:d.archivos||[],log:d.log||[]};
}
/* Resumen, Cobros y Reportes leen la misma fila: al eliminarla sale de los tres.
   BORRADOS evita que una respuesta anterior del servidor la vuelva a mostrar */
const BORRADOS=new Set();
async function borrarReporte(id,desde){BORRADOS.add(id);
  if(await act('eliminarReporte',id,desde||'')){toast('Eliminado de Resumen y Cobros');return true}
  BORRADOS.delete(id);return false}
/* botón Eliminar de una fila: el primer clic pide confirmar */
function confirmaBorrar(b,id,desde){
  if(b.dataset.confirm!=='1'){const r=rows.find(x=>x.id===id);b.dataset.confirm='1';b.textContent=r&&r.pagos.length?'Tiene pagos. ¿Eliminar?':'¿Eliminar?';setTimeout(()=>{b.dataset.confirm='';b.textContent='Eliminar'},4000);return}
  b.dataset.confirm='';borrarReporte(id,desde)}
/* Eliminar en Cobros tiene su propio permiso. Si el servidor aún no lo conoce, vale el de Resumen */
const puedeBorrarCobro=()=>((ST&&ST.catalogos.permisos)||[]).some(m=>m.acciones.some(a=>a.clave==='cobros.eliminar'))?can('pay')&&canP('cobros.eliminar'):can('reg')&&canP('resumen.eliminar');
function load(st){setStatus('');st.reportes=st.reportes.filter(r=>!BORRADOS.has(r.id));
  /* la factura vive en una sola columna: factura (V). docCobro queda como respaldo de datos antiguos */
  for(const r of st.reportes)if(!r.factura&&r.docCobro)r.factura=r.docCobro;
  ST=st;mods=st.me.modulos;rows=st.reportes.map(enrich);promos=st.promos;acs=st.acuerdos;fillCatalogs();renderMe();route();renderAll()}
function renderAll(){fillSlicers();for(const fn of RENDERS)fn();markSel();if($('#drawer').classList.contains('open')){if(ACC_N!==drAcc&&!BG_N)drPide();renderDrawer()}}
/* cambio local inmediato (la pantalla no espera al servidor) */
function setLocal(id,patch){const r=rows.find(x=>x.id===id);if(r)Object.assign(r,patch);const o=((ST&&ST.reportes)||[]).find(x=>x.id===id);if(o)Object.assign(o,patch);renderAll()}
