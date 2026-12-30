/* Preguntas sobre el historial: quién cambió qué y cuándo. Usa la misma lista que F6 (historialGlobal). */
const CAMBIOS=(function(){
const nm=CHAT.nm;
const ES=/\b(historial|modific\w*|cambios?|cambiaron|cambiado|cambiada|edit(?:o|aron|ado|ada|ados|adas|ar|aste)|edicion(?:es)?|actualiz\w*|movimientos?|elimin\w*|borr(?:o|aron|ado|ada|ados|adas|ar)|deshizo|deshicieron|deshecho)\b|\bquien(?:es)? (?:lo |la |los |las |le )?(?:hizo|hicieron|registro|creo|reviso|cobro|pago(?! m)|finalizo|envio|marco|subio|puso|ingreso)\b|\b(?:que|ultim[oa]s?(?: cosas?)?(?: que)?) (?:se )?(?:hizo|hicieron|movio)\b|\bultim[oa]s? (?:accion(?:es)?|actividad(?:es)?)\b/;
/* qué clase de cambio pide: [nombre, cómo se pregunta, cómo quedó escrito en el historial] */
const CLASES=[['eliminados',/\b(elimin\w*|borr\w*)\b/,/^(elimino|quito pago)/],['deshechos',/\bdesh\w+\b/,/^deshizo/],['pagos',/\b(pagos?|cobros?|cobro|pago|cobrad[oa]s?|ingreso)\b/,/\bpago\b(?!: .*\[file)/],
 ['creados',/\b(creo|crearon|cread[oa]s?|registro|registraron|registrad[oa]s?|nuev[oa]s?)\b/,/^creo/],['Revisado',/\b(reviso|revisad[oa]s?|check)\b/,/revisado/],['gestión finalizada',/\b(finaliz\w*|gestion(?:es)?)\b/,/gestion (finalizada|reabierta)/],
 ['enviados a Cobros',/\b(envio|enviaron|enviad[oa]s?)\b/,/^envio/],['archivos',/\b(archivos?|comprobantes?|subio|adjuntos?)\b/,/^(comprobante|subio|archivo)/],['contraseñas',/\b(contrasenas?|claves?)\b/,/contrasena/]];
const CAMPOS=[['responsable',/\bresponsables?\b/],['factura',/\b(nc|facturas?)\b/],['f0',/\bf0s?\b/],['descripcion',/\bdescripcion(?:es)?\b/],['forma de cobro',/\bformas?(?: de cobro)?\b/],['area',/\bareas?\b/],['proveedor',/\bproveedor(?:es)?\b/],['monto',/\bmontos?\b/],['nota',/\bnotas?\b/],['fecha',/\bfechas?\b/],['clase',/\bclases?\b/]];
const RESTO=/\b(que|cual|cuales|fue|es|son|la|el|las|los|en|de|del|se|le|lo|al|a|por|con|hizo|hicieron|hecho|hechas?|hubo|hay|ultim[oa]s?|recientes?|mas|menos|accion(?:es)?|actividad(?:es)?|puso|marco|movio|usuarios?|quien(?:es)?|cuant[oa]s?|veces|cosas?|todos?|todas?|registros?|reportes?|pendientes?|dame|muestra\w*|lista\w*|ver|cuando|app|sistema|hoja|tiene|su)\b/g;
const es=t=>ES.test(nm(t).replace(/tipo de cambio/g,' '));
function responder(txt,filas,hist,nombre,hoy,previa){
  let t=' '+nm(txt).replace(/[¿?¡!;:()"“”,]/g,' ').replace(/\s+/g,' ')+' ';const q={fechas:[],users:[],clase:null,campo:null,dims:{},texto:[],cod:null,usuarios:/\busuarios?\b/.test(t)&&!/\bpor usuario|que usuario/.test(t),n:0},R={tipo:'hist',q,chips:[],sug:[],avisos:[]};
  let m;const cuenta=/\bcuant[oa]s\b/.test(t),rank=/\b(por (usuario|persona)|quien(es)? .*\b(mas|menos)|que usuario .*\b(mas|menos))\b/.test(t);
  if(m=/\b(\d{1,3}) (ultim|modific|cambio|movim)/.exec(t)||/\bultim[oa]s (\d{1,3})\b(?! dias| meses)/.exec(t)){q.n=+m[1];t=t.replace(m[1],' ')}else if(/\bultim[oa]\b/.test(t)&&!/ultimo mes/.test(t))q.n=1;
  /* personas que figuran en el historial */
  const us=[...new Set(hist.map(x=>x.usuario).filter(Boolean))];
  for(const u of us)for(const p of nm(nombre(u)).split(/[^a-z0-9]+/))if(p.length>=3&&new RegExp('\\b'+p+'\\b').test(t)){if(!q.users.includes(u))q.users.push(u);t=t.replace(new RegExp('\\b'+p+'\\b','g'),' ')}
  t=t.replace(new RegExp(ES.source.split('|\\bquien')[0],'g'),x=>/^(elimin|borr|desh)/.test(x)?x:' ');
  for(const[n,re,ac]of CLASES)if(re.test(t)){q.clase=[n,ac];t=t.replace(new RegExp(re.source,'g'),' ');break}
  if(!q.clase)for(const[n,re]of CAMPOS)if(re.test(t)&&!(n==='f0'&&/\bf0-\d/.test(t))){q.campo=n;t=t.replace(new RegExp(re.source,'g'),' ');break}
  const e=CHAT.entender(t.replace(/\b(ultim[oa]s?)(?! (\d+ )?(mes|dias|meses|semana))\b/g,' '),filas,null,hoy);
  Object.assign(q,{fechas:e.fechas,dims:e.dims,texto:e.texto,cod:e.cod});const nose=e.nose.filter(w=>!new RegExp('^'+RESTO.source.slice(2,-2)+'$').test(w));
  if(previa){for(const k of['fechas','users','texto'])if(!q[k].length)q[k]=previa[k];if(!Object.keys(q.dims).length)q.dims=previa.dims;if(!q.clase&&!q.campo){q.clase=previa.clase;q.campo=previa.campo}q.cod=q.cod||previa.cod;q.n=q.n||previa.n;q.rank=previa.rank;q.cuenta=previa.cuenta}
  q.rank=rank||q.rank;q.cuenta=cuenta||q.cuenta;
  const porReg=Object.keys(q.dims).length||q.texto.length||q.cod,idx=new Map(filas.map(r=>[r.id,r])),sel=porReg?new Set(CHAT.filtra(q,filas,hoy).map(r=>r.id)):null;
  const l=hist.filter(x=>{const a=nm(x.accion),d=String(x.fecha||'').slice(0,10);return(!q.users.length||q.users.includes(x.usuario))&&(!q.fechas.length||q.fechas.some(f=>d>=f.d&&d<=f.h))&&(!q.clase||q.clase[1].test(a))&&(!q.campo||a.includes(q.campo)&&a.includes('→'))&&(!q.usuarios||x.tipo==='usuario')&&(!sel||x.tipo==='reporte'&&sel.has(x.refId))});
  R.chips=['Historial de cambios'];if(q.clase)R.chips.push('Cambio: '+q.clase[0]);if(q.campo)R.chips.push('Campo: '+(q.campo==='descripcion'?'descripción':q.campo==='area'?'área':q.campo));if(q.usuarios)R.chips.push('Solo usuarios');
  if(q.users.length)R.chips.push('Hecho por: '+q.users.map(nombre).join(', '));if(q.fechas.length)R.chips.push('Fecha del cambio: '+q.fechas.map(f=>f.n).join(', '));if(q.cod)R.chips.push(q.cod.toUpperCase());for(const d in q.dims)R.chips.push(q.dims[d].join(', '));if(q.texto.length)R.chips.push('Descripción contiene: '+q.texto.join(' + '));
  if(nose.length)R.avisos.push('No encontré '+nose.map(w=>'"'+w+'"').join(' ni ')+' en los datos, así que no lo usé.');
  const c=n=>n+' '+(n===1?'cambio':'cambios');
  if(!l.length){R.tit='No hay cambios con esos datos';R.items=[];return R}
  if(q.rank){const o=new Map();for(const x of l)o.set(x.usuario,(o.get(x.usuario)||0)+1);R.tit='Cambios por usuario';R.med='n';R.col='Cambios';R.tablas=[{m:'',filas:[...o].sort((a,b)=>b[1]-a[1]).map(([k,v])=>({k:nombre(k)||'Sin usuario',v}))}];R.nota=c(l.length)+' en total';return R}
  const v=q.n&&!q.cuenta?l.slice(0,q.n):l;R.tit=q.n===1&&!q.cuenta?'La última modificación':q.n&&!q.cuenta?`Los últimos ${c(v.length)}`:c(l.length);
  R.items=v.map(x=>{const r=x.tipo==='reporte'?idx.get(x.refId):null;return{fecha:x.fecha,quien:nombre(x.usuario)||'Sin usuario',accion:String(x.accion||'').replace(/\s*\[file:[\w-]+\]\s*$/,''),de:r?r.prov+(r.detalle?' · '+r.detalle:''):x.tipo==='usuario'?'Usuario: '+(nombre(x.refId)||x.refId):x.tipo==='promo'?'Promoción':x.tipo==='acuerdo'?'Acuerdo comercial':'Registro eliminado o que no puedes ver'}});
  R.ids=[...new Set(v.map(x=>x.tipo==='reporte'&&idx.get(x.refId)).filter(Boolean))];return R}
return{es,responder}})();
