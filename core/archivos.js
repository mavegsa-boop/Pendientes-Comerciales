/* Archivos: lectura para subir, miniaturas servidas por la app, links, Ctrl+V de screenshots en formularios */
const readFiles=list=>Promise.all([...list].map(f=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok({name:f.name,mime:f.type||'application/octet-stream',data:String(r.result).split(',')[1]});r.onerror=ko;r.readAsDataURL(f)})));

/* ---------- detalle ---------- */
const IMG_RE=/\.(png|jpe?g|gif|webp)$/i;
const thumbOf=f=>`<a class="thumb" href="#" data-view="${esc(f.driveId||'')}">${IMG_RE.test(f.nombre||'')&&f.driveId?`<img data-drv="${esc(f.driveId)}" alt="" loading="lazy">`:''}<span class="note">${esc(f.nombre)}</span></a>`;
/* miniaturas de comprobantes: se piden a la app (no a Drive) y se guardan en memoria */
const IMGC={};
async function hidratar(){for(const im of document.querySelectorAll('img[data-drv]:not([src])')){const id=im.dataset.drv;if(IMGC[id]){im.src=IMGC[id];continue}if(im.dataset.busy)continue;im.dataset.busy=1;try{IMGC[id]=await call('miniaturaPago',token,id);im.src=IMGC[id]}catch(e){im.remove()}}}
new MutationObserver(ms=>{if(ms.some(m=>m.addedNodes.length))hidratar()}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',async e=>{const a=e.target.closest('a[data-view]');if(!a)return;e.preventDefault();const id=a.dataset.view;if(!id)return;try{const u=IMGC[id]||await call('miniaturaPago',token,id);IMGC[id]=u;const b=await (await fetch(u)).blob();window.open(URL.createObjectURL(b),'_blank')}catch(err){toast(err.message)}});
const fileOf=f=>IMG_RE.test(f.nombre||'')&&f.driveId?thumbOf(f):linkOf(f);
const linkOf=f=>/^https:\/\//.test(f.url||'')?`<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.nombre)}</a>`:`<span>${esc(f.nombre)}</span>`;

/* Ctrl+V de screenshots en los pop ups de Resumen (registro) y Promociones: se agregan al campo de archivos y se suben al guardar */
const PASTE_IN=['#r-files','#p2-files'];
function stampNow(){const d=new Date();return today()+' '+[d.getHours(),d.getMinutes(),d.getSeconds()].map(x=>String(x).padStart(2,'0')).join('-')}
function prevFiles(inp){let el=inp.parentElement.querySelector('.paste-prev');if(!el){el=document.createElement('div');el.className='files paste-prev';el.style.flexBasis='100%';inp.parentElement.appendChild(el)}
  const fs=[...inp.files];el.innerHTML=fs.map((f,i)=>`<span class="pend">${/^image\//.test(f.type)?`<img src="${URL.createObjectURL(f)}" alt="" style="height:56px;border-radius:6px;border:1px solid var(--line);vertical-align:middle"> `:''}${esc(f.name)} <button type="button" class="ghost sm" data-unfile="${i}" aria-label="Quitar">✕</button></span>`).join('')}
for(const id of PASTE_IN){const inp=$(id);if(!inp)continue;
  inp.addEventListener('change',()=>prevFiles(inp));
  inp.form&&inp.form.addEventListener('reset',()=>setTimeout(()=>prevFiles(inp)));
  for(const d of document.querySelectorAll('dialog'))d.addEventListener('close',()=>setTimeout(()=>{if(!inp.closest('dialog[open]')&&inp.files.length){inp.value='';prevFiles(inp)}}));
  const n=inp.parentElement.querySelector('.note');if(n)n.insertAdjacentHTML('beforeend',' También puedes pegar un screenshot con <span class="kbd">Ctrl</span>+<span class="kbd">V</span>.');
  inp.parentElement.addEventListener('click',e=>{const b=e.target.closest('[data-unfile]');if(!b)return;const dt=new DataTransfer();[...inp.files].forEach((f,i)=>{if(i!==+b.dataset.unfile)dt.items.add(f)});inp.files=dt.files;prevFiles(inp)})}
document.addEventListener('paste',e=>{
  const inp=PASTE_IN.map(id=>$(id)).find(x=>x&&x.closest('dialog[open]'));if(!inp)return;
  const imgs=[...(e.clipboardData?.files||[])].filter(f=>/^image\//.test(f.type));if(!imgs.length)return;e.preventDefault();
  const st=stampNow(),dt=new DataTransfer();[...inp.files].forEach(f=>dt.items.add(f));const k0=[...inp.files].filter(f=>f.name.startsWith('Screenshot '+st)).length;
  imgs.forEach((f,i)=>dt.items.add(new File([f],'Screenshot '+st+(k0+i?' ('+(k0+i+1)+')':'')+'.'+((f.type.split('/')[1]||'png').replace('jpeg','jpg')),{type:f.type})));
  inp.files=dt.files;prevFiles(inp);toast('Screenshot agregado. Se sube al guardar')});
