/* Inicio: si hay una sesión guardada en esta pestaña, entra directo. Se carga al final. */
(function(){let saved=null;try{saved=sessionStorage.getItem('rb-t')}catch(x){}
  if(saved){token=saved;rpc('obtenerEstado',[token]).then(st=>{$('#login').hidden=true;load(st);verNovedades(false)}).catch(()=>salir(true))}
  else setStatus('')})();
