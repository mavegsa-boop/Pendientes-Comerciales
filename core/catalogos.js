/* Catálogos (hojas Dim_ de la Sheet): listas desplegables y botón + para agregar */
const provList=()=>(ST?.catalogos.proveedores||[]).map(p=>p.nombre);
function opts(id,list,v,first){const el=$(id);if(!el)return;const cur=v??el.value;el.innerHTML=(first?`<option value="">${first}</option>`:'')+list.map(x=>`<option>${esc(x)}</option>`).join('');if(cur&&!list.includes(cur)&&cur!=='')el.insertAdjacentHTML('beforeend',`<option>${esc(cur)}</option>`);el.value=cur||(first?'':list[0]||'')}
/* valor en un select; si no está en la lista (dato anterior), lo agrega */
function setVal(id,v){const el=$(id);if(v&&![...el.options].some(o=>o.value===v))el.add(new Option(v,v));el.value=v||''}
function subsDe(a){return((ST&&ST.catalogos.areas)||[]).filter(x=>x.nombre===a)[0]?.subs||[]}
/* monedas comunes; luego cada módulo llena sus propias listas (alCargarCatalogos) */
function fillCatalogs(){const c=ST.catalogos;
  for(const m of (c.monedas||[]))if(m.codigo){sym[m.codigo]=m.simbolo||sym[m.codigo]||m.codigo;MONN[m.codigo]=m.nombre||MONN[m.codigo]||m.codigo}
  if(/^US\$$/.test(sym.USD||''))sym.USD='$';
  opts('#cat-mon',monList());
  for(const fn of LLENAR_LISTAS)fn(c)}

/* ---------- agregar opciones a las listas (botón +) ---------- */
const CAT_NOM={area:'Área',concepto:'Tipo de Pendiente',proveedor:'Proveedor',forma:'Forma de cobro',tipo:'Tipo de promoción'};
let catTarget=null,catTipo=null;
document.addEventListener('click',e=>{const b=e.target.closest('.add[data-cat]');if(!b)return;catTipo=b.dataset.cat;catTarget=b.dataset.target;
  $('#cat-title').textContent='Agregar '+CAT_NOM[catTipo].toLowerCase();$('#cat-lab').textContent=CAT_NOM[catTipo]+' *';$('#cat-mon-l').hidden=catTipo!=='proveedor';$('#cat-val').value='';$('#catdlg').showModal();$('#cat-val').focus()});
$('#cat-x').onclick=$('#cat-cancel').onclick=()=>$('#catdlg').close();
$('#f-cat').addEventListener('submit',async e=>{e.preventDefault();const v=$('#cat-val').value.trim();if(!v)return;
  if(await act('agregarCatalogo',catTipo,v,$('#cat-mon').value)){$('#catdlg').close();if(catTarget)setVal(catTarget,v);toast('Agregado a la lista')}});
