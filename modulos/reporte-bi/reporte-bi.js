/* Módulo Reporte BI */
/* reporte BI: el iframe solo carga el link configurado */
function renderBI(){const u=(ST&&ST.biUrl)||'';const f=$('#bi-frame');if(!f)return;if(u){if(f.getAttribute('src')!==u)f.src=u}else f.removeAttribute('src');$('#bi-empty').hidden=!!u}
alDibujar(renderBI);
