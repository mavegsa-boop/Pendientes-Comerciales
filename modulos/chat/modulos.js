/* Preguntas sobre Promociones, Acuerdos y Usuarios. Lee lo que ya cargó la app para ese usuario: no pide nada al servidor.
   Las preguntas de montos, saldos y pendientes las sigue respondiendo motor.js con los registros de Cobros y Resumen. */
const OTROS=(function(){
const nm=CHAT.nm,PROMO=/\bpromo(?:cion(?:es)?|s)?\b/,ACU=/\bacuerdos?\b/,USU=/\b(?:usuarios?|accesos?|permisos?)\b/;
/* habla de dinero o de registros: es para motor.js */
const DINERO=/\b(debe\w*|deud\w*|adeud\w*|saldos?|cobr(?!anza)\w*|pagad\w*|pagos?|pagar\w*|montos?|facturad\w*|facturas?|pendientes?|registros?|registrad\w*|porcentaje|f0s?|vencid[oa]s de cobro|cuanto|soles|dolares|gestion)\b/;
const ALERTA=/\b(alertas?|avis(?:a|an|o|os|ar|aron)|correos?|notific\w*)\b/;
const VAC=new Set('promo promos promocion promociones acuerdo acuerdos comercial comerciales usuario usuarios acceso accesos permiso permisos modulo modulos area areas vigente vigentes vigencia activa activas activo activos activada activadas desactivada desactivadas inactiva inactivas inactivo inactivos vencida vencidas vencido vencidos vence vencen vencer venceran proxima proximas proximo proximos requiere requieren requieran reporte reportes generado generados generar falta faltan stock agotar mecanica condiciones subido subidos subida archivo archivos adjunto adjuntos nombre nombres llama llaman persona personas correo correos alerta alertas llega llegan avisa avisan aviso avisos enviar envia envio enviada manda mandan esta estan pertenece pertenecen activar activo llevame lleva abre abrir abreme ir vamos pantalla seccion seguimiento cerrada cerradas curso empieza empiezan inicia inician termina terminan acaba acaban hasta fecha fechas'.split(' '));
const plural=(n,a,b)=>n+' '+(n===1?a:b),f2=s=>s?fdate(s):'—';
const sinon=t=>{for(const[a,b]of Object.entries(CHAT_SINONIMOS))if(/^[a-z]{4}/.test(a))t=t.replace(new RegExp('\\b'+a+'\\b','g'),b);return t};
const limpia=t=>' '+sinon(nm(t).replace(/[¿?¡!;:()"“”'*,.]/g,' ').replace(/\s+/g,' ')).trim()+' ';
/* valores de una columna nombrados en la pregunta: gana el que calza con más palabras */
function halla(ws,vals){let mejor=[],top=0;for(const v of new Set(vals.filter(Boolean))){const ps=CHAT.partes(v),us=ws.filter(w=>ps.some(p=>CHAT.parecido(w,p)>=.65)),s=us.reduce((a,w)=>a+Math.max(...ps.map(p=>CHAT.parecido(w,p))),0);if(!us.length)continue;if(s>top+.01){top=s;mejor=[{v,us}]}else if(Math.abs(s-top)<=.01)mejor.push({v,us})}
  const us=new Set(mejor.flatMap(x=>x.us));return{v:mejor.map(x=>x.v),quedan:ws.filter(w=>!us.has(w))}}
const palabras=(t,usa)=>[...new Set(t.split(/[^a-z0-9]+/).filter(w=>w&&!usa.has(w)&&!VAC.has(w)&&!CHAT_VACIAS.has(w)&&!/^\d+$/.test(w)))];
const provs=()=>[...promos.map(p=>p.prov),...acs.map(a=>a.prov),...rows.map(r=>r.prov)];
const contiene=(s,w)=>(' '+nm(s).replace(/[^a-z0-9]+/g,' ')).includes(' '+(w.length>5?w.replace(/(es|s)$/,''):w));
const nuevo=tit=>({tipo:'mod',tit,chips:[],sug:[],avisos:[]});
const grupo=(l,f,tit,col)=>{const m=new Map();for(const x of l){const k=f(x)||'Sin dato';m.set(k,(m.get(k)||0)+1)}return{med:'n',col,tit,tablas:[{m:'',filas:[...m].sort((a,b)=>b[1]-a[1]).map(([k,v])=>({k,v}))}]}};
const noVi=(R,l)=>{if(l.length)R.avisos.push('No encontré '+l.map(w=>'"'+w+'"').join(' ni ')+', así que no lo usé.')};
const sinAcceso=n=>({...nuevo('No tienes acceso a '+n),chips:[]});
const archivos=l=>(l||[]).length?l.map(linkOf).join('<br>'):'—';

/* ---------- promociones ---------- */
function promociones(t,prev,hoy){
  const q=prev?{...prev}:{prov:[],tipo:[],est:'',act:'',req:null,gen:null,stock:false,seg:'',f:[],vence:false,txt:[],g:''};let m;
  const F=CHAT.fechas(t,hoy,[],true),usa=new Set(F.usa);if(F.f.length)q.f=F.f;
  if(/\b(por vencer|vence\w* pronto|proximas? a vencer)\b/.test(t))q.est='Por vencer';else if(/\bvencid[oa]s?\b/.test(t))q.est='Vencida';else if(/\bproxim[oa]s?\b/.test(t))q.est='Próxima';else if(/\b(vigentes?|en curso)\b/.test(t))q.est='Vigente';
  if(/\b(desactivad|inactiv)[oa]s?\b/.test(t))q.act='NO';else if(/\b(activ|activad)[oa]s?\b/.test(t))q.act='SI';
  q.vence=/\b(vence|vencen|venceran|termin\w+|acaban?)\b/.test(t)||q.vence&&!!prev;
  if(/\b(requier\w+|con|sin|necesitan?) (el |un )?reportes?\b/.test(t)&&!/generad|generar/.test(t))q.req=!/\b(no requier\w+|sin|no necesitan?)\b/.test(t);
  if(/\b(por generar|falta\w* (generar|reporte)|sin (el )?reporte generado|no generad\w*)\b/.test(t)){q.gen=false;q.req=true}else if(/\breportes? generad/.test(t)){q.gen=true;q.req=true}
  if(/\bstock\b/.test(t))q.stock=true;if(m=/\b(cerradas?|en seguimiento)\b/.exec(t))q.seg=/cerrad/.test(m[1])?'Cerrada':'En seguimiento';
  if(m=/\b(?:por|cada|segun) (proveedor|tipo|estado|seguimiento)\b/.exec(t))q.g=m[1];
  let ws=palabras(t,usa).filter(w=>!/^(proveedor|tipo|estado)(es|s)?$/.test(w)),h=halla(ws,provs());if(h.v.length)q.prov=h.v;h=halla(h.quedan,[...promos.map(p=>p.tipo),...(ST.catalogos.tipos||[])]);if(h.v.length)q.tipo=h.v;
  const nose=[];const tx=h.quedan.filter(w=>{const si=promos.some(p=>contiene(p.nom+' '+p.mec,w));if(!si)nose.push(w);return si});if(tx.length)q.txt=tx;
  const est=p=>pstat(p),l=promos.filter(p=>(!q.prov.length||q.prov.includes(p.prov))&&(!q.tipo.length||q.tipo.includes(p.tipo))&&(!q.est||(q.est==='Vigente'?['Vigente','Por vencer'].includes(est(p)):est(p)===q.est))&&(!q.act||(p.activa==='SI'?'SI':'NO')===q.act)&&(q.req===null||(p.req==='Sí')===q.req)&&(q.gen===null||!!p.reporteId===q.gen)&&(!q.stock||p.finStock==='SI')&&(!q.seg||(p.seg||'Pendiente')===q.seg)&&(!q.f.length||q.f.some(f=>q.vence?p.hasta>=f.d&&p.hasta<=f.h:(p.desde||'')<=f.h&&(p.hasta||p.desde)>=f.d))&&q.txt.every(w=>contiene(p.nom+' '+p.mec,w))).sort((a,b)=>(a.hasta||'').localeCompare(b.hasta||''));
  const R=nuevo(l.length?plural(l.length,'promoción','promociones'):'No hay promociones con esos datos');R.q=q;R.mod={v:'promociones',t:'Promociones',prov:q.prov.length===1?q.prov[0]:'',est:q.est};
  R.chips=['Promociones',...q.prov,...q.tipo,q.est&&({Vigente:'Vigentes',Vencida:'Vencidas','Próxima':'Próximas','Por vencer':'Por vencer'})[q.est],q.act&&(q.act==='SI'?'Activadas':'Desactivadas'),q.req!==null&&(q.req?'Requieren reporte':'Sin reporte'),q.gen!==null&&(q.gen?'Reporte generado':'Reporte por generar'),q.stock&&'Hasta agotar stock',q.seg&&'Seguimiento: '+q.seg,q.f.length&&(q.vence?'Vencen: ':'Vigencia: ')+q.f.map(f=>f.n).join(', '),q.txt.length&&'Contiene: '+q.txt.join(' + ')].filter(Boolean);
  noVi(R,nose);if(!l.length){R.vacio=true;return R}
  if(q.g){Object.assign(R,grupo(l,{proveedor:p=>p.prov,tipo:p=>p.tipo,estado:est,seguimiento:p=>p.seg||'Pendiente'}[q.g],'Promociones por '+q.g,'Promociones'));return R}
  const com=can('com');R.tarj=l.map(p=>({t:p.nom,n:est(p),s:[p.prov,p.tipo,'hasta '+f2(p.hasta)].filter(Boolean).join(' · '),ab:l.length<=2,d:[['Proveedor',esc(p.prov)],['Tipo',esc(p.tipo||'—')],['Vigencia',esc(f2(p.desde)+' al '+f2(p.hasta)+conStock(p))],['Activa',p.activa==='SI'?'Sí':'No'],...(com?[['Forma de cobro',esc(p.cobro||'—')],['¿Requiere reporte?',p.req==='Sí'?(p.reporteId?'Sí, ya generado':'Sí, por generar'):'No']]:[]),['Seguimiento',esc(p.seg||'Pendiente')],['Alerta por correo',p.alerta?'Enviada el '+esc(f2(String(p.alerta).slice(0,10))+' '+String(p.alerta).slice(11,16)):'Sin enviar'],['Mecánica',esc(p.mec||'—')],['Archivos',archivos(p.archivos)]]}));
  if(l.length>3)R.sug=[{t:'Por proveedor',otro:'promociones por proveedor',de:q},{t:'Por tipo',otro:'promociones por tipo',de:q}];
  return R}
/* a quién llega la alerta al activar una promoción */
function alertas(t){const A=ST.alertasPromo,R=nuevo('A quién llega la alerta de promociones');R.mod={v:'promociones',t:'Promociones'};R.chips=['Alertas de promociones'];
  if(!A){R.tit='No puedo ver los destinatarios';R.avisos.push('Falta actualizar el servidor de la app.');return R}
  const h=halla(palabras(t,new Set()),A.areas.map(a=>a.area)),l=h.v.length?A.areas.filter(a=>h.v.includes(a.area)):A.areas;
  R.nota='Tú eliges las áreas al activarla. Ya vienen marcadas: '+[...A.reglas.map(r=>r.tipo+' a '+r.area),'las que requieren reporte a Cobranza'].join(', ')+'.';
  R.tarj=l.map(a=>({t:a.area,n:plural(a.usuarios.length,'persona','personas'),s:a.usuarios.join(', ')||'Sin usuarios asignados',d:[['Reciben',esc(a.usuarios.join(', ')||'Nadie')]]}));return R}

/* ---------- acuerdos ---------- */
function acuerdos(t,prev,hoy){
  const q=prev?{...prev}:{prov:[],f:[],txt:[],g:'',ult:false},F=CHAT.fechas(t,hoy,[],false),usa=new Set(F.usa);if(F.f.length)q.f=F.f;let m;
  if(m=/\b(?:por|cada|segun) (proveedor|mes)\b/.exec(t))q.g=m[1];q.ult=/\bultim[oa]\b/.test(t);
  let h=halla(palabras(t,usa).filter(w=>!/^(proveedor(es)?|mes(es)?)$/.test(w)),provs());if(h.v.length)q.prov=h.v;
  const nose=[],tx=h.quedan.filter(w=>{const si=acs.some(a=>contiene(a.desc,w));if(!si)nose.push(w);return si});if(tx.length)q.txt=tx;
  let l=acs.filter(a=>(!q.prov.length||q.prov.includes(a.prov))&&(!q.f.length||q.f.some(f=>(a.mes||'')>=f.d.slice(0,7)&&(a.mes||'')<=f.h.slice(0,7)))&&q.txt.every(w=>contiene(a.desc,w))).sort((a,b)=>(b.mes||'').localeCompare(a.mes||'')||(b.creado||'').localeCompare(a.creado||''));if(q.ult)l=l.slice(0,1);
  const R=nuevo(!acs.length?'Todavía no hay acuerdos subidos':l.length?plural(l.length,'acuerdo','acuerdos'):'No hay acuerdos con esos datos');R.q=q;R.mod={v:'acuerdos',t:'Acuerdos',prov:q.prov.length===1?q.prov[0]:''};
  R.chips=['Acuerdos comerciales',...q.prov,q.f.length&&'Mes: '+q.f.map(f=>f.n).join(', '),q.txt.length&&'Contiene: '+q.txt.join(' + '),q.ult&&'El último'].filter(Boolean);
  if(rows.some(r=>ACU.test(nm(r.concepto))))R.sug.push({t:'Ver pendientes de tipo acuerdos',q:'pendientes de acuerdos comerciales'});
  noVi(R,nose);if(!l.length){R.vacio=true;return R}
  const mes=a=>a.mes?mesFolder(a.mes):'Sin mes';if(q.g){Object.assign(R,grupo(l,q.g==='mes'?mes:a=>a.prov,'Acuerdos por '+q.g,'Acuerdos'));return R}
  R.tarj=l.map(a=>({t:a.prov,n:mes(a),s:a.desc||'Sin descripción',ab:l.length<=2,d:[['Mes',esc(mes(a))],['Descripción',esc(a.desc||'—')],['Archivos',archivos(a.archivos)],['Subido',esc((a.creado||'')+(a.por?' por '+a.por:''))]]}));return R}

/* ---------- usuarios ---------- */
function usuarios(t){
  if(!can('admin'))return sinAcceso('Usuarios');
  const us=ST.usuarios||[],MN={};(ST.catalogos.modulos||[]).forEach(m=>MN[m.clave]=m.nombre);const nomM=k=>MN[k]||k,R=nuevo(''),area=u=>(u.areas||[]).join(', ');
  const act=/\b(desactivad|inactiv)[oa]s?\b/.test(t)?false:/\bactiv[oa]s?\b/.test(t)?true:null,porA=/\b(por|cada) area\b/.test(t);
  let h=halla(palabras(t,new Set()),us.map(u=>u.nombre));const nom=h.v;h=halla(h.quedan,(ST.catalogos.areas||[]).map(a=>a.nombre));const ar=h.v;h=halla(h.quedan,Object.values(MN));const mo=h.v;
  const l=us.filter(u=>(act===null||u.activo===act)&&(!nom.length||nom.includes(u.nombre))&&(!ar.length||(u.areas||[]).some(a=>ar.includes(a)))&&(!mo.length||u.modulos.some(m=>mo.includes(nomM(m)))));
  R.tit=l.length?plural(l.length,'usuario','usuarios'):'No hay usuarios con esos datos';R.mod={v:'usuarios',t:'Usuarios'};R.chips=['Usuarios',...nom,...ar.map(a=>'Área: '+a),...mo.map(m=>'Módulo: '+m),act!==null&&(act?'Activos':'Inactivos')].filter(Boolean);noVi(R,h.quedan);
  if(!l.length){R.vacio=true;return R}
  if(porA){Object.assign(R,grupo(l,u=>area(u)||'Sin área','Usuarios por área','Usuarios'));return R}
  R.tarj=l.map(u=>({t:u.nombre,n:u.activo?'Activo':'Inactivo',s:[area(u)||'Sin área',u.email].join(' · '),ab:l.length<=2,d:[['Ingresa con',esc(u.email)],['Alertas también a',esc((u.correosAlerta||'').split(',').join(', '))],['Área',esc(area(u)||'—')],['Módulos',esc(u.modulos.map(nomM).join(', '))]].filter(x=>x[1])}));return R}

/* qué módulo nombra la pregunta; null = que responda motor.js */
const LUGAR=/\b(?:llev\w+|abr\w+|ir|vamos|mand(?:a|ame)|ve) (?:me )?(?:al? |el |la )*(?:modulo |pantalla |seccion )?(?:de )?(promo\w*|acuerdos?|usuarios?|reporte bi|power bi)\b/;
let previo=null;
function responder(txt,hoy){
  const t=limpia(txt),sig=previo&&/^ (y|e|ahora|pero) /.test(t)&&!DINERO.test(t);
  let k=null;
  if(ALERTA.test(t)&&(PROMO.test(t)||/\bactiv(o|a|ar|amos)\b/.test(t))&&/\b(quien(es)?|a que|llega\w*|manda\w*|envia\w*|areas?|correos?)\b/.test(t))k='alertas';
  else if(PROMO.test(t)&&!DINERO.test(t.replace(/forma de cobro/g,' ')))k='promociones';
  else if(ACU.test(t)&&!DINERO.test(t))k='acuerdos';
  else if(USU.test(t)&&!DINERO.test(t.replace(/\b(cobros|registrar|pendientes comerciales)\b/g,' ')))k='usuarios';
  else if(/\bquien(es)? (esta|estan|son|hay|pertenecen?|trabajan?) (en|de|del|a|al) /.test(t)&&halla(palabras(t,new Set()),(ST.catalogos.areas||[]).map(a=>a.nombre)).v.length)k='usuarios';
  else if(can('admin')&&/\bcorreos? (de|del|tiene)\b/.test(t)&&halla(palabras(t,new Set()),(ST.usuarios||[]).map(u=>u.nombre)).v.length)k='usuarios';
  else if(/\b(reporte|power) bi\b/.test(t)){previo=null;if(!ok('reporte'))return sinAcceso('Reporte BI');const R=nuevo('Reporte BI');R.nota='Es un tablero de Power BI incrustado: no puedo leer sus cifras, pero te lo abro.';R.mod={v:'reporte',t:'Reporte BI'};R.ir=LUGAR.test(t);return R}
  else if(sig)k=previo.k;
  if(!k){previo=null;return null}
  if((k==='promociones'||k==='alertas')&&!ok('promociones')){previo=null;return sinAcceso('Promociones')}if(k==='acuerdos'&&!ok('acuerdos')){previo=null;return /\bpendiente|tipo\b/.test(t)?null:sinAcceso('Acuerdos')}
  const p=sig&&previo.k===k?previo.q:null,R=k==='alertas'?alertas(t):k==='promociones'?promociones(t,p,hoy):k==='acuerdos'?acuerdos(t,p,hoy):usuarios(t);
  previo=R.q?{k,q:R.q}:null;R.ir=LUGAR.test(t);return R}
const sigue=(txt,de,hoy)=>{const R=promociones(limpia(txt),{...de},hoy);previo={k:'promociones',q:R.q};return R};
return{responder,sigue,olvida:()=>{previo=null}}})();
