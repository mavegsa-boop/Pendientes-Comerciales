/* Textos del paseo. Cada paso: v = módulo donde ocurre, en = qué señala (selector), chico = qué señala en celular, t = título, d = explicación,
   si = condición opcional (permiso). Solo salen los módulos y botones que la persona tiene asignados y que se ven en pantalla. */
const PASEO_MENU=v=>`nav a[data-v="${v}"]`;
const PASOS=[
  {m:'Bienvenida',t:'Te muestro la app en un minuto',d:'Soy Mavi. Te enseño para qué sirve cada módulo que tienes asignado y sus botones principales. Puedes saltarlo cuando quieras.'},
  {m:'Menú',en:'#burger',t:'Abre y cierra el menú',d:'Con este botón ves los nombres de los módulos o dejas solo los iconos.'},

  {v:'overview',m:'Resumen',en:PASEO_MENU('overview'),t:'Resumen: todo lo registrado',d:'Aquí están todos los pendientes: lo que falta cobrar y lo que ya se solucionó.'},
  {v:'overview',m:'Resumen',en:'#nw-new',t:'Nuevo pendiente',d:'Registra lo que un proveedor nos debe. Elige el área y completa los datos. Si aún no sabes el monto, lo pones después con Editar.'},
  {v:'overview',m:'Resumen',en:'#slicers',chico:'#s-area',t:'Filtros',d:'Elige proveedor, área, año, mes o moneda. La tabla y las cifras cambian al momento.'},
  {v:'overview',m:'Resumen',en:'#s-q-l',t:'Buscar en la descripción',d:'Escribe parte del texto, por ejemplo "rebate jun", y quedan solo esos registros.'},
  {v:'overview',m:'Resumen',en:'#t-ov tbody .sw',t:'Check de Revisado',d:'Actívalo cuando el pendiente esté conforme: sin él no pasa a Cobros. El tiempo que demores impactará en tu indicador de pendientes, así que recuerda siempre activarlo. También te llegarán correos de alerta cuando alguien cree un registro a tu nombre.',si:()=>canP('resumen.revisar')},
  {v:'overview',m:'Resumen',en:'#t-ov tbody [data-cobrar]',otro:'#t-ov tbody button:disabled',t:'Cobrar',d:'Envía el pendiente ya revisado al módulo Cobros.',si:()=>can('reg')&&canP('resumen.cobrar')},
  {v:'overview',m:'Resumen',en:'#t-ov tbody [data-edit]',t:'Editar',d:'Corrige o completa el pendiente: monto, F0, responsable o archivos.'},

  {v:'promociones',m:'Promociones',en:PASEO_MENU('promociones'),t:'Promociones',d:'Las promociones de cada proveedor, su vigencia y si requieren reporte.'},
  {v:'promociones',m:'Promociones',en:'#pr-new',t:'Nueva promoción',d:'Registra la promoción con sus fechas, mecánica y archivos. Al activarla eliges a qué áreas avisar por correo.'},
  {v:'acuerdos',m:'Acuerdos comerciales',en:PASEO_MENU('acuerdos'),t:'Acuerdos comerciales',d:'Cartas, contratos y anexos por proveedor y mes, guardados en Drive.'},
  {v:'acuerdos',m:'Acuerdos comerciales',en:'#ac-new',t:'Subir acuerdo',d:'Elige proveedor y mes, adjunta el archivo y queda ordenado en su carpeta.'},

  {v:'cobros',m:'Cobros',en:PASEO_MENU('cobros'),t:'Cobros',d:'Los pendientes que ya se enviaron a cobrar, con lo cobrado y el saldo de cada uno.'},
  {v:'cobros',m:'Cobros',en:'#s-est-l',t:'Filtro de Estado',d:'Separa lo que falta cobrar, lo cobrado en parte y lo que ya se cobró.'},
  {v:'cobros',m:'Cobros',en:'#t-co tbody [data-open]',t:'Gestionar',d:'Abre el cobro: registra pagos totales o por partes, el F0, la NC / Factura y el comprobante.',si:()=>canP('cobros.pagar')},

  {v:'reportes',m:'Reportes',en:PASEO_MENU('reportes'),t:'Reportes',d:'Arma tu propia tabla dinámica con los datos de Cobros.'},
  {v:'reportes',m:'Reportes',en:'#rp-med',t:'Medidas',d:'Elige qué cifras ver: monto, cobrado, saldo y totales.'},
  {v:'reportes',m:'Reportes',en:'#rv-graf',t:'Gráfica',d:'Convierte en gráfica el mismo reporte que armaste en la tabla.'},
  {v:'reportes',m:'Reportes',en:'#rp-xls',t:'Descargar en Excel',d:'Baja el reporte tal como lo ves, con el detalle en otra hoja.'},

  {v:'reporte',m:'Reporte BI',en:PASEO_MENU('reporte'),t:'Reporte BI',d:'El tablero de Power BI, sin salir de la app.'},
  {v:'usuarios',m:'Usuarios',en:PASEO_MENU('usuarios'),t:'Usuarios',d:'Crea accesos y decide qué módulos, botones y áreas tiene cada persona.'},

  {m:'Cuenta',en:'#me summary',t:'Tu cuenta',d:'Aquí cambias tu contraseña, sales o vuelves a ver este paseo. Y con la tecla F6 ves quién cambió cada registro.'},
  {m:'Mavi',en:'#ch-btn',t:'Pregúntame directamente a mí',d:'Si tienes dudas o no quieres buscar en filtros, puedes preguntarme directamente a mí. Te ayudo y te llevo al registro que buscas.'}
];
