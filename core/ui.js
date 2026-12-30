/* Interfaz común: aviso (toast), 3 puntos en botones, imágenes de marca, pop up "Guardando cambios" */
/* popover: así el aviso queda por encima de los pop ups abiertos */
const toast=t=>{const e=$('#toast'),pop=!!e.showPopover;e.textContent=t;if(pop){e.popover='manual';if(e.matches(':popover-open'))e.hidePopover();e.showPopover()}e.classList.add('show');clearTimeout(toast.t);
  toast.t=setTimeout(()=>{e.classList.remove('show');if(pop)toast.t=setTimeout(()=>e.hidePopover(),220)},3200)};
const DOTS='<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>';
const setStatus=t=>{$('#status').innerHTML=t?esc(t)+DOTS:''};
function busy(b,on){if(!b)return;if(on){if(b.classList.contains('loading'))return;b.classList.add('loading');b.setAttribute('aria-busy','true');b.insertAdjacentHTML('beforeend',DOTS)}else{b.classList.remove('loading');b.removeAttribute('aria-busy');b.querySelectorAll(':scope>.dots').forEach(d=>d.remove())}}
/* botón que disparó la acción: por clic o por envío de formulario */
let lastBtn=null,lastT=0;const inflight=new Set();
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b){lastBtn=b;lastT=Date.now()}},true);
document.addEventListener('submit',e=>{const b=e.submitter||e.target.querySelector('button[type=submit],button:not([type])');if(!b||e.target.id==='f-login'||e.target.id==='ch-f')return;lastBtn=b;lastT=Date.now();busy(b,true);setTimeout(()=>{if(!inflight.has(b))busy(b,false)},400)},true);

/* ---------- imágenes de marca (Drive público) ---------- */
function pickImg(name,id){const urls=['https://lh3.googleusercontent.com/d/'+id,'https://drive.google.com/uc?export=view&id='+id];let i=0;const t=new Image();
  t.onload=()=>document.documentElement.style.setProperty('--img-'+name,'url("'+urls[i]+'")');t.onerror=()=>{if(++i<urls.length)t.src=urls[i]};t.src=urls[0]}
pickImg('iso','1cU_AfertvW7a5knUZ17PPoL_9ScFfhR2');pickImg('av','1RlLGCAbTLpx4YccUEwl1Sbh2BHFymo47');

/* acciones que guardan algo: muestran el pop up con barra de avance */
const SAVE_RE=/^(guardar|registrar|enviar|eliminar|quitar|subir|activar|resetear|cambiar|agregar)/;
let saveN=0,fillT=null,fillV=0;
function savingShow(){const box=$('#saving');const host=document.querySelector('dialog[open]')||document.body;if(box.parentNode!==host)host.appendChild(box);
  saveN++;if(saveN>1)return;box.hidden=false;fillV=0;$('#sv-fill').style.width='0%';clearInterval(fillT);
  fillT=setInterval(()=>{fillV+=(90-fillV)*0.08;$('#sv-fill').style.width=fillV.toFixed(1)+'%'},300)}
function savingHide(){saveN=Math.max(0,saveN-1);if(saveN)return;clearInterval(fillT);$('#sv-fill').style.width='100%';setTimeout(()=>{if(!saveN)$('#saving').hidden=true},300)}
