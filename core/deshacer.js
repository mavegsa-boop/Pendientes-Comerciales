/* Ctrl+Z: deshace la última acción guardada por este usuario */
/* Ctrl+Z: deshace la última acción guardada por este usuario (fuera de los campos de texto) */
let UNDO_BUSY=false;
addEventListener('keydown',async e=>{if(!(e.ctrlKey||e.metaKey)||e.shiftKey||e.altKey||e.key.toLowerCase()!=='z')return;
  const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
  if(!token||UNDO_BUSY)return;e.preventDefault();UNDO_BUSY=true;
  const t0=Date.now();undoShow();
  try{const st=await call('deshacer',token);const w=1500-(Date.now()-t0);if(w>0)await new Promise(r=>setTimeout(r,w));undoHide();BORRADOS.clear();if(st&&st.me)load(st);toast('Deshecho: '+(st&&st.deshecho||'último cambio'))}catch(err){undoHide();toast(err.message)}finally{UNDO_BUSY=false}});
/* pop up "Deshaciendo cambios" con el video (se descarga una vez y queda en memoria) */
let UNDO_VID=null,udT=null;
function undoVideo(){if(!UNDO_VID)UNDO_VID=call('videoDeshacer',token).then(async u=>URL.createObjectURL(await (await fetch(u)).blob())).catch(()=>{UNDO_VID=null;return null});return UNDO_VID}
function undoShow(){const box=$('#undoing');const host=document.querySelector('dialog[open]')||document.body;if(box.parentNode!==host)host.appendChild(box);box.hidden=false;
  const v=$('#ud-vid');undoVideo().then(u=>{if(u&&!box.hidden){if(v.src!==u)v.src=u;v.play().catch(()=>{})}});
  let f=0;$('#ud-fill').style.width='0%';clearInterval(udT);udT=setInterval(()=>{f+=(90-f)*0.1;$('#ud-fill').style.width=f.toFixed(1)+'%'},250)}
function undoHide(){clearInterval(udT);$('#ud-fill').style.width='100%';setTimeout(()=>{$('#undoing').hidden=true;$('#ud-vid').pause()},250)}
/* precarga el video en segundo plano unos segundos después de entrar, para que salga al instante */
let udTry=0;const udPre=setInterval(()=>{if(udTry>=3||UNDO_VID){clearInterval(udPre);return}if(token&&!document.hidden){udTry++;undoVideo()}},8000);
