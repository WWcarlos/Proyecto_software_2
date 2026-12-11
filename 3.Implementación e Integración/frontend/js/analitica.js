vistas.panel = async () => {
  const [resumen, alertas] = await Promise.all([
    api("/analitica/dashboard"), api("/inventarios/alertas/stock-minimo"), cargarNombres(),
  ]);
  $("#cifra-unidades").textContent = numero(resumen.unidades_totales);
  $("#cifra-valor").textContent = dinero(resumen.valor_total_inventario);
  $("#cifra-productos").textContent = numero(resumen.productos_activos);
  $("#cifra-alertas").textContent = numero(alertas.length);
  $("#tarjeta-alertas").classList.toggle("con-alerta", alertas.length > 0);

  llenarTabla("#tabla-alertas", alertas.map((a) => [
    nombreDe(productos, a.producto_id), nombreDe(bodegas, a.bodega_id),
    numero(a.cantidad_disponible), numero(a.stock_minimo),
  ]), "Ningún producto está por debajo del mínimo.");
  llenarTabla("#tabla-rotacion", resumen.mayor_rotacion.map((r) => [r.nombre, numero(r.unidades_salida)]),
    "Todavía no hay salidas registradas.");
  llenarTabla("#tabla-quiebres", resumen.quiebres_stock.map((id) => [nombreDe(productos, id), "0"]),
    "Todos los productos activos tienen existencias.");
};

const INDICADORES = {
  ROTACION_INVENTARIO: "Unidades que salieron",
  STOCK_BAJO: "Saldos con stock bajo",
  ENVIOS_DIA: "Envíos creados",
};
$("#filtro-indicador").elements.nombre.replaceChildren(
  ...Object.entries(INDICADORES).map(([codigo, nombre]) => new Option(nombre, codigo)));

vistas.reportes = async () => {
  await cargarNombres();
  llenarSelect($("#filtro-reporte").elements.bodega_id, bodegas, "Todas");
  await Promise.all([reporteInventario(), reporteValor(), reporteRotacion(), serieIndicador(), indicadoresPorDimension()]);
};

async function reporteInventario() {
  const filas = await api("/analitica/reportes/inventario" + consulta(filtros($("#filtro-reporte"))));
  llenarTabla("#tabla-reporte", filas.map((f) => [
    nombreDe(productos, f.producto_id), nombreDe(bodegas, f.bodega_id), numero(f.cantidad_disponible),
    numero(f.stock_minimo), numero(f.entradas_periodo), numero(f.salidas_periodo),
  ]));
}
alFiltrar($("#filtro-reporte"), () => Promise.all([reporteInventario(), reporteValor()]));

$("#descargar-csv").addEventListener("click", () => intentar(async () => {
  const respuesta = await pedir("/analitica/reportes/inventario"
    + consulta({ ...filtros($("#filtro-reporte")), formato: "csv" }));
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(await respuesta.blob());
  enlace.download = "reporte_inventario.csv";
  enlace.click();
  URL.revokeObjectURL(enlace.href);
}));

async function reporteValor() {
  const { bodega_id } = filtros($("#filtro-reporte"));
  const r = await api("/analitica/reportes/valorizacion" + consulta({ bodega_id }));
  $("#valor-total").textContent = dinero(r.valor_total);
  llenarTabla("#tabla-valor-producto", r.por_producto.map((p) =>
    [p.sku, p.nombre, dinero(p.precio), numero(p.cantidad), dinero(p.valor)]));
  llenarTabla("#tabla-valor-bodega", r.por_bodega.map((b) => [nombreDe(bodegas, b.bodega_id), dinero(b.valor)]));
}

async function reporteRotacion() {
  const r = await api("/analitica/reportes/rotacion");
  const filas = (lista) => lista.map((p) => [p.nombre, numero(p.unidades_salida)]);
  llenarTabla("#tabla-mayor", filas(r.mayor_rotacion));
  llenarTabla("#tabla-menor", filas(r.menor_rotacion));
}

async function serieIndicador() {
  const { nombre, desde, hasta } = filtros($("#filtro-indicador"));
  const serie = await api(`/analitica/indicadores/${nombre}` + consulta({ desde, hasta }));
  llenarTabla("#tabla-serie", serie.map((i) => [i.periodo_inicio, numero(i.valor)]), "No hay datos en esas fechas.");
}
alFiltrar($("#filtro-indicador"), serieIndicador);

async function indicadoresPorDimension() {
  const { dimension } = filtros($("#filtro-dimension"));
  const lista = { bodega: bodegas, producto: productos, cliente: [] }[dimension];
  if (dimension === "cliente") lista.push(...await api("/logistica/clientes"));
  const filas = await api("/analitica/indicadores" + consulta({ dimension }));
  llenarTabla("#tabla-dimension", filas.map((i) => [
    INDICADORES[i.nombre] ?? i.nombre, i.clave_dimension == null ? "–" : nombreDe(lista, Number(i.clave_dimension)),
    i.periodo_inicio, numero(i.valor),
  ]));
}
alFiltrar($("#filtro-dimension"), indicadoresPorDimension);
