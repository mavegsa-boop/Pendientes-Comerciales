/* Palabras que entiende el chat. Para enseñarle una palabra nueva, agrégala aquí.
   SINONIMOS: lo que escribe la persona -> cómo está en los datos (todo sin tildes y en minúsculas). */
const CHAT_SINONIMOS={
  'nota de credito':'nc','notas de credito':'nc','giftcard':'gift card','giftcards':'gift card','tarjeta de regalo':'gift card','tarjetas de regalo':'gift card',
  'logistica':'logistico','flete':'fletes','sobi':'saint gobain','sangoban':'saint gobain','tupemesa':'tubos y perfiles metalicos','septiembre':'setiembre',
  's/':' soles ','us$':' dolares ','$':' dolares ','€':' euros ','%':' porcentaje ','usd':'dolares','pen':'soles','eur':'euros'
};
/* Qué quiere saber: la primera que coincide manda */
const CHAT_MEDIDAS=[
  ['pct',/\b(porcentaje|avance)\b/],
  ['saldo',/\b(debe|deben|debiendo|adeud\w*|deud\w*|saldos?|faltan?|por cobrar|(pagos?|cobros?) pendientes?|cobrar|pendientes? de (cobro|pago))\b/],
  ['cobrado',/\b(cobrad[oa]s?|cobramos|cobraron|cobros?|pagad[oa]s?|pagaron|pago|pagos|abon\w+|ingres\w+|recib\w+|recaud\w+)\b/],
  ['monto',/\b(montos?|emitid\w*|registrad\w*|registramos|facturad\w*|importes?|valor)\b/]
];
/* Palabras que no filtran nada */
const CHAT_VACIAS=new Set(('a al algo alguna alguno algun ante aparece aparecen aun cada como con cual cuales cuando cuanta cuantas cuanto cuantos cuenta da dame de del desde dice dicen dime donde e el ella ellos en entre era es esa ese eso esta estan estas este esto estos fue ha haber hace hacia han hasta hay he hemos hubo la las le les lo los me mi mis muy necesito ni no nos nuestra nuestro o para pero poder por porque que quien quienes quiero quisiera saber se sea segun ser si sin sobre solo son su sus tambien te tenemos tener tengo tiene tienen todavia todo todos toda todas tu un una uno unos unas va vamos van y ya yo favor porfa ayer hoy '+
  'total totales suma sumar sumame global general general resumen registro registros reporte reportes pendiente pendientes proveedor proveedores mes meses ano anos dia dias semana area areas tipo tipos concepto conceptos moneda monedas subarea subareas clase clases numeros existen existe estado estados responsable responsables forma formas factura facturas '+
  'lista listar listame listado muestra muestrame mostrar ver detalle detalles top ranking mayor mayores menor menores mas menos maximo minimo mejor peor antiguo antiguos antigua antiguas reciente recientes ultimo ultimos ultima ultimas primer primero primeros vs versus comparar compara comparame comparado contra diferencia frente numero cantidad promedio '+
  'pasado pasada actual vencido vencidos vencida vencidas parcial parciales solucionado solucionados cancelado cancelados f0s cero ninguno ninguna vacio vacios vacia vacias revisado revisados revisar check hola buenas buenos tardes noches gracias tal bien plata dinero cliente clientes f0 ahora entonces diga digan tenga tengan descripcion descripciones puede puedes grafico graficos grafica graficas disponible disponibles esten tengo haya hayan sido checks revision marcado marcados marcada marcadas relacion filtrar filtra filtrame filtro filtros filtrado filtrados busca buscar buscame encuentra encontrar').split(' '));
/* Palabras clave que se corrigen si vienen con un error de una letra */
const CHAT_CLAVES='debe deben saldo deuda falta cobrar cobrado cobramos pagado pago pagos pendiente pendientes proveedor proveedores total cuanto cuantos cuantas vencido vencidos comparar lista estados finalizar gestion vencimiento responsable mayor menor monto registros factura porcentaje antiguo'.split(' ');
