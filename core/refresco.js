/* Refresco de pantallas abiertas: trae los cambios que hicieron otras personas.
   Corre al volver a la pestaña, al cambiar de módulo y cada minuto si la pestaña está a la vista.
   No interrumpe: espera si hay un pop up abierto, un campo en uso o una acción guardándose. */
let refT=0,refOn=false;
const refLibre=()=>token&&ST&&!document.hidden&&!BG_N&&!inflight.size&&!saveN&&!document.querySelector('dialog[open],[data-confirm="1"],#rp-menu:not([hidden]),body.arr')&&$('#v-usuarios').hidden&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'');
async function refrescar(min){
  if(refOn||Date.now()-refT<min||!refLibre())return;
  refOn=true;refT=Date.now();const n=ACC_N,t=token;
  try{const st=await rpc('obtenerEstado',[t]);if(t===token&&n===ACC_N&&refLibre()&&st&&st.me)load(st)}
  catch(e){if(/Sesión vencida/.test(String(e&&e.message))&&t===token)salir(true)}
  finally{refOn=false}}
addEventListener('focus',()=>refrescar(10000));
document.addEventListener('visibilitychange',()=>refrescar(10000));
addEventListener('hashchange',()=>refrescar(10000));
setInterval(()=>refrescar(55000),60000);
