/* Cargador: arma la app a partir de los módulos.
   Para agregar un módulo nuevo: crea modulos/<nombre>/ con vista.html, <nombre>.js
   (y <nombre>.css si lo necesita) y agrégalo a la lista MODULOS.
   extra: otros .js de la misma carpeta que se cargan después del principal (antes: los que van primero). */
const MODULOS=[
  {id:'login',css:true},
  {id:'resumen'},
  {id:'registro'},
  {id:'cobros',css:true},
  {id:'promociones',css:true},
  {id:'acuerdos'},
  {id:'reportes',css:true,extra:['graficas']},
  {id:'reporte-bi'},
  {id:'usuarios',css:true},
  {id:'novedades'},
  {id:'chat',css:true,antes:['palabras','motor','cambios','modulos','mavi'],extra:['admin']},
  {id:'saludo',css:true},
  {id:'paseo',css:true,antes:['pasos']}
];
const CORE_JS=['util','ui','estado','api','catalogos','navegacion','segmentadores','historial','tablas','archivos','deshacer','refresco'];

(function(){
  const V='?v='+encodeURIComponent(APP_CONFIG.VERSION||'1');
  const txt=u=>fetch(u+V,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error('No se pudo cargar '+u);return r.text()});
  const css=u=>{const l=document.createElement('link');l.rel='stylesheet';l.href=u+V;document.head.appendChild(l)};
  const js=u=>new Promise((ok,ko)=>{const s=document.createElement('script');s.src=u+V;s.onload=ok;s.onerror=()=>ko(new Error('No se pudo cargar '+u));document.body.appendChild(s)});
  async function iniciar(){
    for(const m of MODULOS)if(m.css)css(`modulos/${m.id}/${m.id}.css`);
    /* 1) pantallas: las <section> van al área principal, pop ups y demás al cuerpo */
    const vistas=await Promise.all(['core/comun.html',...MODULOS.map(m=>`modulos/${m.id}/vista.html`)].map(txt));
    const main=document.querySelector('main');
    for(const h of vistas){const t=document.createElement('template');t.innerHTML=h;for(const el of [...t.content.children])(el.tagName==='SECTION'?main:document.body).appendChild(el)}
    /* 2) lógica: primero el núcleo, luego cada módulo, al final el inicio */
    for(const f of CORE_JS)await js(`core/${f}.js`);
    for(const m of MODULOS)for(const f of [...(m.antes||[]),m.id,...(m.extra||[])])await js(`modulos/${m.id}/${f}.js`);
    await js('core/inicio.js');
  }
  iniciar().catch(e=>{const s=document.getElementById('status');if(s)s.textContent='Error al cargar la app: '+e.message+'. Recarga la página.';console.error(e)});
})();
