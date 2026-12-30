/* Conexión con Apps Script (reemplaza google.script.run).
   Cada llamada es un POST a la URL /exec con {fn, args}. Se envía como texto plano
   para que el navegador no pida permiso previo (CORS) y Apps Script lo acepte. */
/* sinHist: el historial no viaja con los registros; se descarga solo al abrirlo (F6 o chat) */
async function rpc(fn,args){
  let r;
  try{r=await fetch(APP_CONFIG.API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({fn,args:args||[],sinHist:true}),redirect:'follow'})}
  catch(e){throw new Error('Sin conexión con el servidor. Revisa tu internet.')}
  if(!r.ok)throw new Error('El servidor no respondió ('+r.status+')');
  let j;try{j=await r.json()}catch(e){throw new Error('Respuesta inválida del servidor. ¿La implementación de Apps Script tiene acceso "Cualquier usuario"?')}
  if(!j.ok)throw new Error(j.error||'Error del servidor');
  return j.data;
}

/* acción con botón en espera y, si guarda algo, pop up "Guardando cambios" */
/* ACC_N cuenta las acciones: una respuesta de refresco pedida antes de una acción se descarta */
let ACC_N=0;
function call(fn,...args){if(fn!=='videoDeshacer')ACC_N++;const sv=SAVE_RE.test(fn);if(sv)savingShow();const b=lastBtn&&Date.now()-lastT<15000&&document.contains(lastBtn)?lastBtn:null;lastBtn=null;if(b){inflight.add(b);busy(b,true)}
  const done=()=>{if(b){inflight.delete(b);busy(b,false)}};
  setStatus($('#status').textContent||'Guardando');
  return rpc(fn,args).then(r=>{setStatus('');done();if(sv)savingHide();return r},e=>{setStatus('');done();if(sv)savingHide();const m=String(e&&e.message||e);if(/Sesión vencida/.test(m))salir(true);throw new Error(m)})}
async function act(fn,...args){try{const st=await call(fn,token,...args);if(st&&st.me)load(st);return true}catch(e){toast(e.message);return false}}
/* acciones rápidas: la pantalla cambia al instante y el servidor confirma en segundo plano */
let BG_N=0;
function callQ(fn,...args){return rpc(fn,args)}
async function actBg(fn,...args){ACC_N++;BG_N++;let st=null;try{st=await callQ(fn,token,...args)}catch(e){toast(e.message);try{st=await callQ('obtenerEstado',token)}catch(_){}}finally{BG_N--}if(st&&st.me&&!BG_N)load(st)}
