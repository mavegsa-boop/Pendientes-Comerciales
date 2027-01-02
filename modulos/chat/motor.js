/* Motor del chat: entiende la pregunta y calcula con los registros ya cargados. No usa IA ni internet.
   1) normaliza  2) detecta qué se pide y la operación  3) reconoce valores de la hoja, fechas y texto  4) calcula.
   Nunca suma monedas distintas y nunca inventa: si no reconoce una palabra, lo dice. */
const CHAT=(function(){
const nm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const red=n=>Math.round(n*100)/100,pad=n=>String(n).padStart(2,'0');
const MESN=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','setiembre','octubre','noviembre','diciembre'];
const MEDN={saldo:'Saldo por cobrar',cobrado:'Cobrado',monto:'Monto emitido',pct:'Porcentaje cobrado',n:'Registros'};
const DIMS={prov:['Proveedor',r=>r.prov],area:['Área',r=>r.area||'Comercial'],sub:['Subárea',r=>r.subarea],concepto:['Tipo de pendiente',r=>r.concepto],forma:['Forma de cobro',r=>r.forma],resp:['Responsable',r=>r.resp],clase:['Clase',r=>r.clase]};
const GRUPO={proveedor:'prov',proveedores:'prov',mes:'mes',meses:'mes',area:'area',areas:'area',tipo:'concepto',tipos:'concepto',concepto:'concepto',conceptos:'concepto',estado:'estado',estados:'estado',responsable:'resp',responsables:'resp',forma:'forma',formas:'forma',subarea:'sub',subareas:'sub',moneda:'moneda',monedas:'moneda',clase:'clase',clases:'clase'};
const PL={prov:'proveedores',mes:'meses',area:'áreas',sub:'subáreas',concepto:'tipos',estado:'estados',resp:'responsables',forma:'formas de cobro',moneda:'monedas',clase:'clases'};
const CAMPOS='proveedor(?:es)?|mes(?:es)?|areas?|subareas?|tipos?|conceptos?|estados?|responsables?|formas?|monedas?|clases?';
const GN={prov:'proveedor',mes:'mes',area:'área',sub:'subárea',concepto:'tipo',estado:'estado',resp:'responsable',forma:'forma de cobro',moneda:'moneda',clase:'clase'};
const LEGAL=new Set('s a c sac sa srl sa cv gmbh inc de del la el y los las por'.split(' '));
const partes=s=>nm(s).split(/[^a-z0-9]+/).filter(w=>w&&!LEGAL.has(w));

/* distancia de edición con intercambio de letras, cortada en max */
function dist(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;let p2,p=[...Array(b.length+1).keys()];
  for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])c[j]=Math.min(c[j],p2[j-2]+1)}p2=p;p=c}
  return p[b.length]}
/* qué tanto se parece la palabra escrita (q) a una de la hoja (v): 1 igual, 0 nada */
function parecido(q,v){if(q===v)return 1;const n=Math.min(q.length,v.length);
  if(n>=4&&(v.startsWith(q)||q.startsWith(v)))return .9-Math.min(.2,Math.abs(q.length-v.length)*.03);
  const mx=q.length>=8?2:q.length>=5?1:0;if(!mx||n<4)return 0;const d=dist(q,v,mx);return d<=mx?.75-.1*d:0}

/* la descripción tiene una palabra que empieza así */
const dice=(r,w)=>(' '+nm(r.detalle).replace(/[^a-z0-9]+/g,' ')).includes(' '+w);

/* ---------- fechas ---------- */
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const finMes=(y,m)=>y+'-'+pad(m)+'-'+pad(new Date(y,m,0).getDate());
function fechas(t,hoy,filas,futuro){
  const out=[],usa=[],H=new Date(hoy+'T12:00:00'),y0=H.getFullYear(),m0=H.getMonth()+1;let m;
  const pon=(d,h,n,w,mes)=>{out.push({d,h,n,mes});usa.push(...w.split(/\s+/))},mesDe=(y,k,w)=>pon(y+'-'+pad(k)+'-01',finMes(y,k),MESN[k-1]+' '+y,w,k);
  if(m=/\b(?:ultimos?|hace menos de) (\d+) dias\b/.exec(t)){const d=new Date(H);d.setDate(d.getDate()-m[1]);pon(iso(d),hoy,'últimos '+m[1]+' días',m[0])}
  else if(m=/\bultimos? (\d+) meses\b/.exec(t)){const d=new Date(y0,m0-m[1],1);pon(iso(d),hoy,'últimos '+m[1]+' meses',m[0])}
  if(m=/\b(este mes|mes actual)\b/.exec(t))mesDe(y0,m0,m[0]);
  if(m=/\b(mes (pasado|anterior)|ultimo mes)\b/.exec(t)){const d=new Date(y0,m0-2,1);mesDe(d.getFullYear(),d.getMonth()+1,m[0])}
  if(m=/\bhoy\b/.exec(t))pon(hoy,hoy,'hoy',m[0]);
  if(m=/\bayer\b/.exec(t)){const d=new Date(H);d.setDate(d.getDate()-1);pon(iso(d),iso(d),'ayer',m[0])}
  if(m=/\besta semana\b/.exec(t)){const d=new Date(H);d.setDate(d.getDate()-(d.getDay()+6)%7);pon(iso(d),hoy,'esta semana',m[0])}
  if(m=/\bsemana pasada\b/.exec(t)){const d=new Date(H);d.setDate(d.getDate()-(d.getDay()+6)%7-7);const e=new Date(d);e.setDate(e.getDate()+6);pon(iso(d),iso(e),'semana pasada',m[0])}
  if(m=/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(t)){const y=m[3]?(m[3].length===2?'20'+m[3]:m[3]):y0,d=y+'-'+pad(m[2])+'-'+pad(m[1]);if(+m[2]>=1&&+m[2]<=12&&+m[1]>=1&&+m[1]<=31)pon(d,d,pad(m[1])+'/'+pad(m[2])+'/'+y,m[0])}
  /* año escrito, o "este año" / "año pasado" */
  let y=(m=/\b(20\d\d)\b/.exec(t))?+m[1]:0;if(y)usa.push(String(y));
  if(!y&&(m=/\b(este ano|ano actual)\b/.exec(t)))y=y0;if(!y&&(m=/\bano (pasado|anterior)\b/.exec(t)))y=y0-1;
  /* meses: nombre completo, abreviado o con un error de escritura */
  const ws=t.split(/[^a-z0-9]+/),ms=[];ws.forEach((w,i)=>{let k=MESN.findIndex(x=>x===w||(w.length===3&&x.startsWith(w)&&!(w==='mar'&&ws[i+1]==='del'))||(w==='sept'&&x==='setiembre'));
    if(k<0&&w.length>=6&&!CHAT_VACIAS.has(w))k=MESN.findIndex(x=>x.length>=6&&dist(w,x,1)<=1);if(k>=0){ms.push([k+1,i]);usa.push(w)}});
  /* sin año: el más reciente de ese mes que ya empezó */
  const an=k=>y||(futuro?(k>=m0?y0:y0+1):k<=m0?y0:y0-1);
  if(ms.length===2&&/^(a|al|hasta)$/.test(ws[ms[1][1]-1]||'')&&ms[1][1]-ms[0][1]===2){const b=an(ms[1][0]),a=ms[0][0]<=ms[1][0]?b:b-1;out.push({d:a+'-'+pad(ms[0][0])+'-01',h:finMes(b,ms[1][0]),n:MESN[ms[0][0]-1]+' a '+MESN[ms[1][0]-1]+' '+b})}
  else if(ms.length)for(const[k]of ms)mesDe(an(k),k,'');
  else if(y)out.push({d:y+'-01-01',h:y+'-12-31',n:String(y)});
  return{f:out,usa}}

/* ---------- entender ---------- */
const REV_NO=new RegExp('\\b(?:no|sin|falta\\w*|aun no|todavia no)(?: (?:se|ha|han|sido|fue|fueron|esta|estan|este|esten|tiene|tienen|tenga|tengan|hay|hayan|haya|cuenta|cuentan|cuenten|con|dado|dieron|dar|darles?|pas\\w+|marca\\w*|puesto|pusieron|poner|como|el|la|su|de|por|ningun|filtrar))* (?:revisad[oa]s?|revisar|revision|checks?)\\b'+
  '|\\b(?:por|para|debo|deben?|toca|(?:tengo|tenemos|hay) que|pendientes? de) (?:revisar|revision|checks?|(?:dar|poner)(?:les?)?(?: el)? (?:check|revisado))\\b|\\b(?:revisad[oa]s?|checks?) (?:en |esta |= ?)?(?:vaci[oa]s?|apagad[oa]s?|desactivad[oa]s?|desmarcad[oa]s?|no(?= *$))');
function entender(txt,filas,ctx,hoy){
  const q={txt,med:null,op:null,g:null,n:0,asc:false,dims:{},fechas:[],mon:[],est:null,venc:false,f0:null,fac:null,fin:null,porv:false,prom:false,texto:[],cod:null,dias:0,rev:null,nose:[],dudas:[],seg:false};
  let t=' '+nm(txt).replace(/[¿?¡!;:()]/g,' ').replace(/,/g,' ')+' ';
  /* texto entre comillas: se busca tal cual en la descripción */
  t=t.replace(/["“”']([^"“”']{2,})["“”']/g,(_,x)=>{q.texto.push(x.trim().replace(/[^a-z0-9]+/g,' '));return' '});
  for(const[a,b]of Object.entries(CHAT_SINONIMOS))t=/^[a-z]/.test(a)?t.replace(new RegExp('(^|[^a-z0-9])'+a+'(?=[^a-z0-9]|$)','g'),'$1'+b):t.split(a).join(b);
  t=t.replace(/\b(?:muestr|mostr)[a-z]+/g,'muestra').replace(/\s+/g,' ').replace(/\b(tipos?|formas?|estados?|clases?|areas?) (de |del |de los )?(pendientes?|cobros?|pagos?|registros?)\b/g,'$1');
  /* códigos: F0-146, F055-157050; "f066" es F0-66 si existe */
  t=t.replace(/\bf0(\d{1,5})\b/g,(x,n)=>filas.some(r=>nm(r.f0||'')==='f0-'+n)?'f0-'+n:x);
  const c=/\b([a-z]{1,3}\d{0,4}-\d{1,9})\b/.exec(t);if(c&&filas.some(r=>nm([r.f0,r.factura,...r.pagos.map(p=>p.doc)].join(' ')).includes(c[1]))){q.cod=c[1];t=t.replace(c[1],' ')}
  else if(c&&/^f\d/.test(c[1])){q.cod=c[1];t=t.replace(c[1],' ')}
  /* palabras clave mal escritas ("deve", "provedor"): se corrigen solo si no son un dato de la hoja */
  const enHoja=new Set(filas.flatMap(r=>[...Object.values(DIMS).flatMap(([,f])=>partes(f(r))),...partes(r.detalle)]));
  t=t.replace(/[a-z]{4,}/g,w=>{if(CHAT_VACIAS.has(w)||enHoja.has(w)||MESN.includes(w)||CHAT_MEDIDAS.some(([,re])=>re.test(w)))return w;const k=CHAT_CLAVES.find(c=>c.length>=4&&dist(w,c,1)<=1);return k||w});
  const F=fechas(t,hoy,filas,/\bvenc(e|en|er|era|eran|imientos?)\b/.test(t));q.fechas=F.f;const usa=new Set(F.usa);
  for(const[k,re]of[['PEN',/\bsol(es)?\b/],['USD',/\bdolar(es)?\b/],['EUR',/\beuros?\b/]])if(re.test(t))q.mon.push(k);
  ['sol','soles','dolar','dolares','euro','euros'].forEach(w=>usa.add(w));
  let m;
  /* estado */
  if(/\bvencid[oa]s?\b/.test(t))q.venc=true;
  if(/\bparcial(es)?\b/.test(t))q.est='parcial';
  else if(/\b(solucionad|cancelad)[oa]s?\b/.test(t))q.est='cobrado';
  /* check Revisado: "sin check", "que no tengan check", "no están revisados", "por revisar"; lo que coincide se quita para que "falta" no se lea como saldo */
  if(REV_NO.test(t)){q.rev=false;t=t.replace(REV_NO,' ')}else if(/\b(revisad[oa]s?|checks?)\b/.test(t))q.rev=true;
  /* tiene o no tiene F0 y NC / Factura */
  const no='(?:sin|no tienen?|falta(?:n)?|0|cero|ningun[oa]?)(?: el| la| su| numero(?: de)?)?';
  if(new RegExp('\\b'+no+' f0s?\\b|\\bf0s? (?:0|cero|vaci[oa]s?)\\b').test(t))q.f0=false;else if(/\bf0s?\b/.test(t))q.f0=true;
  if(new RegExp('\\b'+no+' (?:nc|facturas?)\\b|\\bfacturas? (?:en )?(?:0|cero|vaci[oa]s?)\\b').test(t)){q.fac=false;usa.add('nc')}else if(/\bfacturas?\b/.test(t)){q.fac=true;usa.add('nc')}
  /* gestión: la misma regla que el filtro FINALIZAR GESTIÓN de Cobros */
  if(/\b(gestion(es)?|finaliz\w*)\b/.test(t)){q.fin=/\bfinalizad[oa]s?\b/.test(t)&&!/\b(no|sin|falta\w*) (\w+ )?finaliz/.test(t)?'si':'por';t=t.replace(/\b(gestion(es)?|finaliz\w*|falta\w*|pendientes?|por)\b/g,' ')}
  if(/\b(vence|vencen|vencer|vencera|venceran|vencimientos?)\b/.test(t)){q.porv=true;['vence','vencen','vencer','vencera','venceran','vencimiento','vencimientos'].forEach(w=>usa.add(w))}
  if(/\bpromedio\b/.test(t))q.prom=true;
  if(m=/\b(?:mas de|mayor(?:es)? (?:a|de)|hace|con) (\d+) dias\b/.exec(t)){q.dias=+m[1];t=t.replace(m[0],' ')}
  /* operación */
  const cuenta=/\b(cuant[oa]s(?! (soles|dolares|euros))|cantidad|numero de)\b/.test(t)||/\bcuantos\b/.test(t)&&!q.mon.length;
  const sumar=/\b(cuanto|cuanta|total|suma\w*)\b/.test(t);
  const viejo=/\b(mas antigu[oa]s?|mas viej[oa]s?)\b/.test(t),nuevo=/\b(mas recientes?|ultim[oa]s?)\b/.test(t)&&!q.fechas.some(f=>/ltimo/.test(f.n))&&!/\bultimo mes\b/.test(t);
  const sup=/\b(top|ranking|mayor(es)?|mas|menor(es)?|menos|maximo|minimo|mejor|peor)\b/.test(t)&&!viejo&&!/\bmas recientes?\b/.test(t);
  if(m=/\b(?:top|los|las|ultim[oa]s|primer[oa]s) (\d{1,3})\b/.exec(t)||/\b(\d{1,3}) (?:proveedor|registro|mayor|menor|mas|ultim|pendiente|reporte|pago)/.exec(t))q.n=+m[1];
  if(m=/\b(?:por|cada|segun) (proveedor|mes|area|subarea|tipo|concepto|moneda|estado|responsable|forma|clase)\b/.exec(t))q.g=GRUPO[m[1]];
  const indiv=/\b(registros?|reportes?|pendientes?|facturas?|pagos?)\b/.test(t);
  if(/\b(vs|versus|compar\w*|contra|diferencia|frente a)\b/.test(t))q.op='comparar';
  else if(viejo||nuevo&&indiv){q.op='listar';q.ord=viejo?'viejo':'nuevo';if(!q.n)q.n=/\b(ultimo|ultima|mas antiguo|mas antigua|mas reciente)\b/.test(t)?1:5}
  else if(sup||/\bquien(es)?\b/.test(t)||/\bque (proveedor(es)?|mes(es)?|areas?|subareas?|tipos?|conceptos?|responsables?|formas?|estados?|monedas?)\b/.test(t)){
    q.asc=/\b(menor(es)?|menos|minimo)\b/.test(t);m=/\b(?:que|cual|cuales|en que|los \d+|las \d+|top \d+|de los|son los|es el) (proveedor(?:es)?|mes(?:es)?|areas?|subareas?|tipos?|conceptos?|estados?|responsables?|formas?|monedas?)\b/.exec(t);
    if(m)q.g=q.g||GRUPO[m[1]];
    if(!q.g&&sup&&indiv&&!/\bquien/.test(t)&&!/\bproveedor/.test(t)&&!cuenta){q.op='listar';q.ord=q.asc?'menor':'mayor';q.n=q.n||5}
    else{q.op='ranking';q.g=q.g||'prov'}
    if(q.op==='ranking'&&(cuenta&&!q.pagos)||q.op==='ranking'&&/\b(mas|menos) (registros|pendientes|reportes)\b/.test(t))q.med='n'}
  else if(q.g){q.op='ranking';if(cuenta)q.med='n'}
  else if(cuenta)q.op='contar';
  else if(!sumar&&/\b(lista\w*|muestra\w*|mostrar|cuales|detalles?|ver|dame|que (registros|pendientes|reportes|pagos|facturas))\b/.test(t))q.op='listar';
  else if(sumar)q.op='total';
  /* solo nombra un campo ("estados", "proveedores de marketing", "cuántas áreas hay"): lo desglosa */
  if((!q.op||q.op==='contar'||q.op==='listar'&&!q.ord)&&!indiv&&!CHAT_MEDIDAS.some(([,re])=>re.test(t))&&(m=new RegExp('\\b('+CAMPOS+')\\b').exec(t))&&!(m[1]==='mes'&&/\b(este|pasado|ultimo) ?mes|mes (pasado|actual)/.test(t))){q.op='ranking';q.g=GRUPO[m[1]];q.med='n'}
  else if(q.op==='total'&&(m=/\b(proveedores|meses|areas|subareas|tipos|conceptos|estados|responsables|formas|monedas)\b/.exec(t))&&!q.dims[GRUPO[m[1]]]){q.op='ranking';q.g=GRUPO[m[1]]}
  else if(q.op==='ranking'&&!sup&&/\bque\b/.test(t)&&!CHAT_MEDIDAS.some(([,re])=>re.test(t)))q.med='n';
  if(!q.op&&!CHAT_MEDIDAS.some(([,re])=>re.test(t))&&(q.fac!==null||q.f0!==null||q.rev!==null||q.fin||q.porv))q.op='listar';
  /* medida */
  const pagos=/\bpagos?\b/.test(t);
  if(!q.med)for(const[k,re]of CHAT_MEDIDAS)if(re.test(t)){q.med=k;break}
  if((q.op==='contar'||q.op==='listar')&&/\b(cobrad|pagad)[oa]s?\b/.test(t)&&!pagos){q.est=q.est||'cobrado';q.med=null}
  if((q.op==='contar'||q.op==='listar')&&q.med==='saldo'){q.est=q.est||'abierto'}
  if(!q.est&&/\bpendientes?\b/.test(t)&&!/\b(registrad|emitid)\w*/.test(t)&&q.med!=='cobrado'&&q.med!=='monto'){q.est='abierto';if(!q.med&&q.op!=='contar'&&q.op!=='listar')q.med='saldo'}
  q.pagos=pagos&&(q.op==='contar'||q.op==='listar')&&q.med==='cobrado';
  /* palabras que quedan: valores de la hoja, luego texto de la descripción */
  let ws=t.split(/[^a-z0-9]+/).filter(w=>w&&!usa.has(w)&&!CHAT_VACIAS.has(w)&&!/^\d+$/.test(w)&&!CHAT_MEDIDAS.some(([,re])=>re.test(w)));
  ws=[...new Set(ws)];
  const cand=[];for(const[d,[,f]]of Object.entries(DIMS))for(const v of new Set(filas.map(f).filter(Boolean))){const ps=partes(v),us=[];let s=0,duda=0;
    for(const w of ws){let b=0;for(const p of ps)b=Math.max(b,parecido(w,p));if(b){us.push(w);s+=b;if(b<.7)duda=1}}
    if(us.length)cand.push({d,v,us,s,cob:us.length/ps.length,duda})}
  let quedan=new Set(ws);
  while(quedan.size){let best=null;for(const c of cand){if(c.fuera)continue;const us=c.us.filter(w=>quedan.has(w));if(!us.length){c.fuera=1;continue}
      let s=0;for(const w of us)s+=Math.max(...partes(c.v).map(p=>parecido(w,p)));c.now=us;c.val=s+Math.min(1,us.length/partes(c.v).length)*.3+(c.d==='prov'?.05:0);if(!best||c.val>best.val+1e-9)best=c}
    if(!best)break;
    /* empate: la misma palabra está en varios valores de la misma columna, se toman todos */
    const ig=cand.filter(c=>!c.fuera&&c.d===best.d&&c.now.join()===best.now.join()&&Math.abs(c.s-best.s)<.21&&(best.cob<1||c===best));
    /* una palabra suelta y poco específica que además sale en la descripción de otros se queda como valor de la hoja */
    (q.dims[best.d]=q.dims[best.d]||[]).push(...ig.map(c=>c.v));(q.pal=q.pal||{})[best.d]=[...((q.pal||{})[best.d]||[]),...best.now];if(best.duda)q.dudas.push([best.now.join(' '),best.v]);
    best.now.forEach(w=>quedan.delete(w));ig.forEach(c=>c.fuera=1)}
  for(const d in q.dims)q.dims[d]=[...new Set(q.dims[d])];
  for(const w of quedan){const raiz=w.length>5?w.replace(/(es|s)$/,''):w;if(w.length>=3&&filas.some(r=>dice(r,raiz)))q.texto.push(raiz);else q.nose.push(w)}
  /* seguimiento: "¿y en noviembre?" usa la pregunta anterior y cambia solo lo nuevo */
  if(ctx&&/^\s*(y|e|ahora|entonces|pero|solo|en|de)\b/.test(nm(txt).replace(/[¿?¡!]/g,''))&&!q.cod&&!(q.op&&q.med)){
    const h={...ctx,txt,nose:q.nose,dudas:q.dudas,seg:true,dims:{...ctx.dims,...q.dims}};
    if(q.fechas.length)h.fechas=q.fechas;if(q.mon.length)h.mon=q.mon;if(q.est)h.est=q.est;if(q.venc)h.venc=true;for(const k of['f0','fac','rev'])if(q[k]!==null)h[k]=q[k];if(q.fin){h.fin=q.fin;h.est=null}if(q.porv)h.porv=true;if(q.texto.length)h.texto=q.texto;if(q.med){h.med=q.med;if(q.med!=='saldo'&&ctx.est==='abierto')h.est=null}if(q.op){h.op=q.op;h.g=q.g||h.g;h.n=q.n;h.asc=q.asc;h.ord=q.ord}
    if(h.op==='comparar'&&!q.op)h.op='total';h.cod=null;return h}
  /* dos valores de lo mismo sin pedir otra cosa: comparar */
  if((q.op==='total'||!q.op)&&(q.fechas.length>1||(q.dims.prov||[]).length>1&&/ (y|o|con) /.test(t)&&q.dims.prov.length<=4))q.op='comparar';
  return q}

/* ---------- calcular ---------- */
const enF=(s,fs)=>!fs.length||fs.some(f=>s&&s.slice(0,10)>=f.d&&s.slice(0,10)<=f.h);
const edad=(r,hoy)=>Math.floor((Date.parse(hoy)-Date.parse(r.fecha))/864e5);
function pasa(r,q,hoy,sinF){
  for(const d in q.dims)if(!q.dims[d].includes(DIMS[d][1](r)))return false;
  if(q.mon.length&&!q.mon.includes(r.moneda))return false;
  if(q.est==='abierto'&&r.estado==='Cobrado'||q.est==='parcial'&&r.estado!=='Parcial'||q.est==='cobrado'&&r.estado!=='Cobrado')return false;
  if(q.venc&&!r.vencido)return false;if(q.rev!==null&&!!r.revisado!==q.rev)return false;
  if(q.f0!==null&&!!r.f0!==q.f0)return false;if(q.fac!==null&&!!(r.factura||r.pagos.some(p=>p.doc))!==q.fac)return false;
  if(q.fin){const con=r.f0&&(r.reqF0==='SI'||!r.reqF0),si=r.gestionFin==='SI';if(q.fin==='si'?!si:!(con&&r.estado==='Cobrado'&&!si))return false}
  if(q.porv){if(!r.venc||!enF(r.venc,q.fechas))return false;sinF=1}
  if(q.dias&&!(edad(r,hoy)>q.dias))return false;
  if(!q.texto.every(w=>dice(r,w)))return false;
  return sinF||enF(r.fecha,q.fechas)}
/* hechos: una línea por registro, o por pago si se pregunta por lo cobrado en una fecha o agrupado por mes */
function hechos(q,filas,hoy){
  const porPago=q.med==='cobrado'&&(q.fechas.length||q.g==='mes'||q.pagos);
  if(!porPago)return filas.filter(r=>pasa(r,q,hoy)).map(r=>({r,f:r.fecha,cob:r.cobrado}));
  return filas.filter(r=>pasa(r,q,hoy,1)).flatMap(r=>r.pagos.filter(p=>+p.monto&&enF(p.fecha,q.fechas)).map(p=>({r,p,f:p.fecha,cob:+p.monto})))}
function suma(hs){const o={};for(const h of hs){const m=o[h.r.moneda]||(o[h.r.moneda]={monto:0,cobrado:0,saldo:0,n:0});m.n++;m.cobrado+=h.cob;m.monto+=h.r.monto;m.saldo+=h.r.saldo}
  for(const m in o){for(const k of['monto','cobrado','saldo'])o[m][k]=red(o[m][k]);o[m].pct=o[m].monto?o[m].cobrado/o[m].monto*100:0}return o}
const ORD=['PEN','USD','EUR'],ordM=l=>[...l].sort((a,b)=>(ORD.indexOf(a)+99)%99-(ORD.indexOf(b)+99)%99);
const mesT=k=>k?MESN[+k.slice(5,7)-1][0].toUpperCase()+MESN[+k.slice(5,7)-1].slice(1)+' '+k.slice(0,4):'Sin fecha';
const clave=(h,g)=>g==='mes'?(h.f||'').slice(0,7):g==='moneda'?({PEN:'Soles',USD:'Dólares',EUR:'Euros'})[h.r.moneda]||h.r.moneda:g==='estado'?h.r.estado:DIMS[g][1](h.r)||'Sin '+GN[g];

function responder(txt,filas,ctx,hoy,hecha){
  const lim=nm(txt).replace(/[¿?¡!.]/g,'').trim();
  if(!lim)return null;
  if(/^(hola|buen[oa]s?( dias| tardes| noches)?|ayuda|que puedes hacer|que sabes hacer|como funcionas?)$/.test(lim))return{tipo:'ayuda',ctx};
  if(/^(gracias|muchas gracias|ok|listo|perfecto)$/.test(lim))return{tipo:'gracias',ctx};
  const q=hecha||entender(txt,filas,ctx,hoy),R={tipo:'dato',q,ctx:q,chips:[],sug:[],avisos:[]};
  /* registro por código */
  if(q.cod){const l=filas.filter(r=>nm([r.f0,r.factura,...r.pagos.map(p=>p.doc)].join(' ')).split(/[^a-z0-9-]+/).includes(q.cod));
    R.tit=l.length?(l.length===1?'Registro con ':l.length+' registros con ')+q.cod.toUpperCase():'No encontré '+q.cod.toUpperCase();R.lista=R.ids=l;R.chips=[q.cod.toUpperCase()];R.ficha=l.length===1;R.vacio=!l.length;if(!l.length)R.avisos.push('Revisa el número: no está como F0 ni como NC / Factura.');R.ctx=ctx;return R}
  const hayF=Object.keys(q.dims).length||q.fechas.length||q.mon.length||q.est||q.venc||q.texto.length||q.dias||q.rev!==null||q.f0!==null||q.fac!==null||q.fin||q.porv;
  if(!q.op&&!q.med&&!hayF)return{tipo:'nose',palabras:q.nose,ctx};
  /* la única palabra que filtraba no existe en los datos: mejor avisar que dar un total que no es lo pedido */
  if(q.nose.length&&!Object.keys(q.dims).length&&!q.texto.length)return{tipo:'noesta',palabras:q.nose,ctx,sug:[{t:'Ver la respuesta sin ese dato',ctx:{...q,op:q.op||'total'}}]};
  if(!q.op)q.op='total';if(q.prom&&!q.med)q.med='monto';
  if(q.rev!==null&&!filas.some(r=>'revisado' in r)){q.rev=null;R.avisos.push('Esta copia de los datos no trae el check Revisado, así que no lo usé.')}
  if(q.op==='comparar'){const d=q.fechas.length>1?'mes':Object.keys(q.dims).find(k=>q.dims[k].length>1);if(d){q.cg=d;if(d!=='mes'){const pos=v=>Math.min(...partes(v).map(p=>{const i=nm(txt).split(/[^a-z0-9]+/).findIndex(w=>parecido(w,p));return i<0?99:i}));q.dims[d].sort((a,b)=>pos(a)-pos(b))}}else{q.op='ranking';q.g=q.g||(q.fechas.length||/\bmes/.test(nm(txt))?'mes':'prov')}}
  const todo=!q.med&&(q.op==='total'||q.op==='comparar');
  if(!q.med)q.med=q.op==='contar'?'n':q.op==='listar'?(q.est==='cobrado'||q.fin?'monto':'saldo'):q.op==='ranking'?(q.est==='abierto'?'saldo':'monto'):q.op==='comparar'?'monto':'saldo';
  if(q.op==='listar'&&(q.ord==='viejo')&&!q.est)q.est='abierto';
  let hs=hechos(q,filas,hoy);
  /* "rebate klar 5to bimestre": si como tipo o área no hay nada, esas palabras se buscan en la descripción */
  if(!hs.length&&q.pal)for(const ds of[['concepto'],['area'],['concepto','area']]){const d=ds.filter(d=>q.dims[d]&&q.pal[d]);if(!d.length||hs.length)continue;
    const z={...q.dims};d.forEach(k=>delete z[k]);const q2={...q,dims:z,texto:[...q.texto,...d.flatMap(k=>q.pal[k])]},h2=hechos(q2,filas,hoy);if(h2.length){hs=h2;q.dims=z;q.texto=q2.texto}}
  const S=suma(hs),ms=ordM(Object.keys(S));
  /* lo que entendió */
  R.chips=[q.op==='contar'?(q.pagos?'Cantidad de pagos':'Cantidad de registros'):todo&&q.op==='total'?'Resumen':MEDN[q.med]];
  for(const d in q.dims)R.chips.push(DIMS[d][0]+': '+q.dims[d].join(', '));
  if(q.fechas.length)R.chips.push(q.porv?'Vence: '+q.fechas.map(f=>f.n).join(', '):(hs.length&&hs[0].p||q.med==='cobrado'?'Fecha de pago: ':'Fecha de registro: ')+q.fechas.map(f=>f.n).join(', '));
  if(q.mon.length)R.chips.push('Moneda: '+q.mon.map(m=>({PEN:'soles',USD:'dólares',EUR:'euros'})[m]).join(', '));
  if(q.est)R.chips.push('Estado: '+({abierto:'pendientes y parciales',parcial:'parciales',cobrado:'cobrados'})[q.est]);
  if(q.venc)R.chips.push('Vencidos');if(q.dias)R.chips.push('Más de '+q.dias+' días');if(q.rev!==null)R.chips.push(q.rev?'Revisados':'Sin revisar');if(q.f0!==null)R.chips.push(q.f0?'Con F0':'Sin F0');if(q.fac!==null)R.chips.push(q.fac?'Con NC / Factura':'Sin NC / Factura');if(q.fin)R.chips.push(q.fin==='si'?'Gestión finalizada':'Por finalizar gestión');if(q.porv&&!q.fechas.length)R.chips.push('Con fecha de vencimiento');
  if(q.texto.length)R.chips.push('Descripción contiene: '+q.texto.join(' + '));
  for(const[a,b]of q.dudas)R.avisos.push(`Tomé "${a}" como ${b.replace(/\.$/,'')}.`);
  if(q.nose.length)R.avisos.push(`No encontré ${q.nose.map(w=>'"'+w+'"').join(' ni ')} en los datos, así que no lo usé.`);
  /* el mes puede estar en la descripción y no en la fecha */
  if(q.fechas.length===1&&q.fechas[0].mes){const w=MESN[q.fechas[0].mes-1],k=filas.filter(r=>pasa(r,{...q,texto:[...q.texto,w]},hoy,1)).length;
    if(k)R.sug.push({t:`Ver los que dicen "${w}" en la descripción (${k})`,q:null,ctx:{...q,fechas:[],texto:[...q.texto,w],op:'listar',ord:null,n:0,g:null,med:q.med==='n'?'saldo':q.med,est:null,pagos:false}})}
  const ids=[...new Set(hs.map(h=>h.r))];
  /* registros que se abren en el módulo: los que explican la cifra (con saldo, o con algo cobrado) */
  const util=!todo&&q.op!=='contar'&&(q.med==='saldo'||q.med==='cobrado')?ids.filter(r=>r[q.med]>0):ids;R.ids=util.length?util:ids;R.total=ids.length;
  const que=q.rev!==null&&!q.fin?(q.rev?' con':' sin')+' check Revisado':q.fin==='por'?' por finalizar gestión':q.fin==='si'?' con gestión finalizada':q.fac!==null?(q.fac?' con':' sin')+' NC / Factura':q.f0!==null?(q.f0?' con':' sin')+' F0':'';
  if(!hs.length){R.vacio=true;R.tit=q.venc?'No hay registros vencidos':'No hay registros'+(que||' con esos datos');const f=filas.map(r=>r.fecha).filter(Boolean).sort();if(q.fechas.length&&f.length)R.avisos.push('Los registros van del '+f[0].split('-').reverse().join('/')+' al '+f[f.length-1].split('-').reverse().join('/')+'.');return R}
  const cif=(o,k)=>ordM(Object.keys(o)).map(m=>({m,v:o[m][k],k})).filter(x=>k==='pct'||x.v);
  if(q.op==='contar'){R.tit=q.pagos?`${hs.length} ${hs.length===1?'pago':'pagos'}`:`${ids.length} ${ids.length===1?'registro':'registros'}${que}`;R.sub=[ms.map(m=>({m,k:'',v:S[m][q.pagos?'cobrado':q.fin?'monto':'saldo']})).filter(x=>x.v),q.pagos?'cobrados':q.fin?'de monto':'por cobrar'];R.ver=ids}
  else if(q.op==='listar'){let l=q.pagos?hs.slice():ids.slice();const v=x=>x.r?x.cob:q.med==='monto'?x.monto:q.med==='cobrado'?x.cobrado:x.saldo,f=x=>x.r?x.f:x.fecha;
    if(q.ord==='viejo')l.sort((a,b)=>f(a).localeCompare(f(b)));else if(q.ord==='mayor'||q.ord==='menor'){l=l.filter(v);l.sort((a,b)=>((x,y)=>x-y)(ORD.indexOf((a.r||a).moneda),ORD.indexOf((b.r||b).moneda))||(q.ord==='mayor'?v(b)-v(a):v(a)-v(b)));const c={};if(q.n)l=l.filter(x=>{const m=(x.r||x).moneda;return(c[m]=(c[m]||0)+1)<=q.n})}
    else l.sort((a,b)=>f(b).localeCompare(f(a)));
    const tot=l.length;if(q.n&&q.ord!=='mayor'&&q.ord!=='menor')l=l.slice(0,q.n);
    R.tit=q.ord==='viejo'?(l.length===1?'El pendiente más antiguo':`Los ${l.length} pendientes más antiguos`):q.ord==='nuevo'?(l.length===1?'El más reciente':`Los ${l.length} más recientes`):q.ord?`Los ${q.n} de ${q.ord} ${MEDN[q.med].toLowerCase()}`+(ms.length>1?', en cada moneda':''):`${tot} ${q.pagos?(tot===1?'pago':'pagos'):(tot===1?'registro':'registros')+que}`;
    if(!q.ord)R.sub=[cif(S,q.med),MEDN[q.med].toLowerCase()];if(q.pagos)R.pagos=l;else R.lista=l;R.ids=[...new Set(l.map(x=>x.r||x))]}
  else if(q.op==='ranking'||q.op==='comparar'){
    const g=q.op==='comparar'?q.cg:q.g,gs=new Map();
    const de=h=>g==='mes'&&q.op==='comparar'?q.fechas.filter(f=>h.f>=f.d&&h.f.slice(0,10)<=f.h).map(f=>f.n[0].toUpperCase()+f.n.slice(1)):[clave(h,g)];
    if(q.op==='comparar')(g==='mes'?q.fechas.map(f=>f.n[0].toUpperCase()+f.n.slice(1)):q.dims[g]).forEach(k=>gs.set(k,[]));
    for(const h of hs)for(const k of de(h)){if(!gs.has(k))gs.set(k,[]);gs.get(k).push(h)}
    let l=[...gs].map(([k,x])=>({k,o:suma(x),n:new Set(x.map(h=>h.r)).size}));const med=q.med;
    if(med==='n'){l.sort((a,b)=>g==='mes'&&!/\b(mas|menos)\b/.test(nm(txt))?a.k.localeCompare(b.k):q.asc?a.n-b.n:b.n-a.n);R.cols=[['n','Registros']]}
    else{R.cols=ms.filter(m=>med==='pct'||S[m][med]).map(m=>[m,m]);l=l.filter(x=>q.op==='comparar'||R.cols.some(([m])=>x.o[m]&&(med==='pct'||x.o[m][med])));
      const val=(x,m)=>x.o[m]?x.o[m][med]:0,mm=R.cols.length?R.cols[0][0]:'';
      if(q.op==='ranking'){if(g==='mes'&&!/\b(top|mayor|mas|menor|menos|mejor|peor|que mes)\b/.test(nm(txt)))l.sort((a,b)=>a.k.localeCompare(b.k));
        else{R.porMon=R.cols.length>1;l.sort((a,b)=>q.asc?val(a,mm)-val(b,mm):val(b,mm)-val(a,mm))}}}
    const cn=q.op==='ranking'&&/\b(top|mayor(es)?|mas|menor(es)?|menos|mejor|peor|maximo|minimo)\b/.test(nm(txt)),n=q.n||(cn?5:0);
    const nom=x=>g==='mes'&&q.op!=='comparar'?mesT(x.k):x.k;
    R.tit=(med==='n'?'Registros':MEDN[med])+' por '+GN[g];if(med==='n'&&l.length>1)R.nota=l.length+' '+PL[g];
    /* con varias monedas, un ranking por moneda: no se mezclan */
    if(R.porMon){R.tablas=R.cols.map(([m])=>({m,filas:l.filter(x=>x.o[m]&&(med==='pct'||x.o[m][med])).sort((a,b)=>(q.asc?1:-1)*(a.o[m][med]-b.o[m][med])).slice(0,n||undefined).map(x=>({k:nom(x),v:x.o[m][med]}))}))}
    else if(med==='n')R.tablas=[{m:'',filas:l.slice(0,n||undefined).map(x=>({k:nom(x),v:x.n}))}];
    else R.tablas=R.cols.map(([m])=>({m,filas:l.slice(0,n||undefined).map(x=>({k:nom(x),v:x.o[m]?x.o[m][med]:0}))}));
    R.med=med;
    /* frase con el primero, o la diferencia si son dos */
    const a=R.tablas[0];if(q.op==='comparar'&&med!=='pct')R.dif=R.tablas.filter(t=>t.filas.length===2&&t.filas.every(f=>f.v)).map(t=>({m:t.m,a:t.filas[0],b:t.filas[1],d:red(t.filas[1].v-t.filas[0].v)}));else if(cn&&a&&a.filas.length)R.gana=R.tablas.map(t=>({m:t.m,...t.filas[0]})).filter(x=>x.k)}
  else{ /* total */
    R.med=q.med;R.cifras=cif(S,q.med);
    if(todo){R.tit='Resumen';R.tres=ms.map(m=>({m,...S[m]}));R.cifras=[]}
    else{R.tit=MEDN[q.med];if(!R.cifras.length)R.cifras=ms.map(m=>({m,v:0,k:q.med}));
      if(q.med==='saldo'||q.med==='pct')R.cifras.forEach(c=>c.de=S[c.m].monto)}
    if(q.prom&&q.med!=='pct'&&!todo){R.tit+=': promedio por registro';R.cifras.forEach(c=>{c.v=red(c.v/new Set(hs.filter(h=>h.r.moneda===c.m).map(h=>h.r)).size);delete c.de})}
    R.nreg=ids.length;R.ver=R.ids}
  if(R.ver&&R.ver.length>1&&q.op==='total'&&!(q.dims.prov&&q.dims.prov.length===1))R.sug.push({t:'Ver por proveedor',ctx:{...q,op:'ranking',g:'prov',med:q.med}});
  if(q.op==='total'&&!q.fechas.length)R.sug.push({t:'Ver por mes',ctx:{...q,op:'ranking',g:'mes'}});
  if(q.op==='ranking')for(const k of['monto','cobrado','saldo'])if(k!==q.med)R.sug.push({t:MEDN[k],ctx:{...q,med:k,est:k==='saldo'?q.est:null}});
  return R}
/* responde desde un entendimiento ya armado (botones de sugerencia) */
const seguir=(c,filas,hoy)=>responder(c.op==='listar'?'lista':'por '+(c.g||''),filas,null,hoy,{...c,nose:[],dudas:[]});
/* "llévame a Cobros con las F0 por finalizar": separa la orden de la pregunta. null si no pide abrir nada */
const ORDEN=/\b(?:me |lo |los )?(?:llev\w+|mand\w+|envi(?:a|ame|es|e)|abr(?:e|eme|elo|elos|ir|irlo|irlos|as|a)|dirig\w+|redirig\w+|ir|vamos|pas(?:ame|es)|ve|ver|verlo|verlos|muestr\w+|filtr(?:a|ame|alo|alos|ar))\b/;
const LUGAR=/\b(?:(?:a|al|en|el|hacia|del) )*(?:(?:modulo|pantalla|seccion)(?: de)?(?: (cobros|resumen|reportes))?|(?:a|en|al) (cobros|resumen|reportes))\b/;
function orden(txt){let t=nm(txt).replace(/[¿?¡!.,]/g,' ').replace(/\s+/g,' ').trim();
  const l=LUGAR.exec(t),o=ORDEN.exec(t),f=/^(?:me )?filtr(?:a|ame|alo|alos|ar)\b/.test(t);if(!o||!l&&!f)return null;
  t=t.replace(l?l[0]:/$^/,' ').replace(ORDEN,' ').replace(/\b(si|te|le|pidiera|pido|puedes|podrias|quiero|que|por favor|porfa|con|el|la|los|las|eso|esos|esas|ese|esa|esto|estos|filtros?|filtrad[oa]s?|aplicad[oa]s?|realizad[oa]s?|hech[oa]s?|hice|pregunta|respuesta|registros|resultados?|ya|ahi|alli|de|en|un|una|se|y)\b/g,m=>/^(de|con|que|en|y|la|los|las|el)$/.test(m)?m:' ').replace(/\s+/g,' ').trim();
  const queda=t.split(' ').some(w=>w&&!CHAT_VACIAS.has(w)||/^(estados?|proveedor(es)?|facturas?|f0|vencid[oa]s?|parciales?|pendientes?)$/.test(w));
  return{dest:l&&(l[1]||l[2])||'',resto:queda?t:''}}
/* registros que cumplen los filtros de una pregunta, sin fechas (lo usa cambios.js) */
const filtra=(q,filas,hoy)=>q.cod?filas.filter(r=>nm([r.f0,r.factura,...r.pagos.map(p=>p.doc)].join(' ')).split(/[^a-z0-9-]+/).includes(q.cod)):filas.filter(r=>pasa(r,{mon:[],est:null,rev:null,f0:null,fac:null,...q,fechas:[]},hoy,1));
/* palabras agregadas por el administrador (hoja Dim_Chat): reemplaza cada una por su significado */
const traduce=(txt,l)=>{if(!l||!l.length)return txt;let t=nm(txt);const o=t;
  for(const x of[...l].sort((a,b)=>b.palabra.length-a.palabra.length)){const p=nm(x.palabra).trim(),s=nm(x.significa).trim();if(!p)continue;
    t=t.replace(new RegExp('(^|[^a-z0-9])'+p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?=[^a-z0-9]|$)','g'),(m,a)=>a+(s==='ignorar'?'':s))}
  return t===o?txt:t.replace(/ +/g,' ').trim()};
return{responder,seguir,orden,entender,filtra,nm,traduce,fechas,partes,parecido}})();
