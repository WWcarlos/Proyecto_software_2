const CLASES = {
  ENTRADA: { tipo: "ENTRADA", destino: true },
  SALIDA: { tipo: "SALIDA", origen: true },
  TRASLADO: { tipo: "TRASLADO", origen: true, destino: true },
  AJUSTE_SUMA: { tipo: "AJUSTE", referencia: "AJUSTE_MANUAL", destino: true },
  AJUSTE_RESTA: { tipo: "AJUSTE", referencia: "AJUSTE_MANUAL", origen: true },
  DEVOLUCION_CLIENTE: { tipo: "DEVOLUCION", referencia: "DEVOLUCION_CLIENTE", destino: true },
  DEVOLUCION_PROVEEDOR: { tipo: "DEVOLUCION", referencia: "DEVOLUCION_PROVEEDOR", origen: true },
};

const paginaMovimientos = paginador("#paginas-movimientos", 10, listarMovimientos);
let nombresUsuarios = [];

vistas.inventario = async () => {
  await Promise.all([cargarNombres(), cargarUsuarios()]);
  const movimiento = $("#form-movimiento").elements;
  llenarSelect(movimiento.producto_id, activos(productos));
  llenarSelect(movimiento.bodega_origen_id, activos(bodegas));
  llenarSelect(movimiento.bodega_destino_id, activos(bodegas));
  for (const id of ["#filtro-saldos", "#filtro-movimientos"]) {
    llenarSelect($(id).elements.producto_id, productos, "Todos");
    llenarSelect($(id).elements.bodega_id, bodegas, "Todas");
  }
  $("#form-movimiento").querySelectorAll(".error, .exito").forEach((p) => mostrarTexto(p, ""));
  ajustarBodegas();
  await Promise.all([listarSaldos(), listarMovimientos()]);
};

async function cargarUsuarios() {
  nombresUsuarios = puede("usuarios.gestionar")
    ? await api("/usuarios/")
    : [{ id: sesion.usuario_id, nombre: sesion.email }];
}

async function listarSaldos() {
  const saldos = await api("/inventarios/saldos" + consulta(filtros($("#filtro-saldos"))));
  llenarTabla("#tabla-saldos", saldos.map((s) => [
    nombreDe(productos, s.producto_id), nombreDe(bodegas, s.bodega_id),
    numero(s.cantidad_disponible), numero(s.stock_minimo), s.bajo_minimo ? etiqueta("Stock bajo", "bajo") : "Normal",
  ]), "No hay existencias. Registra una entrada.");
}
alFiltrar($("#filtro-saldos"), listarSaldos);

$("#definir-minimo").addEventListener("click", () => {
  const formulario = $("#form-minimo");
  llenarSelect(formulario.elements.producto_id, activos(productos));
  llenarSelect(formulario.elements.bodega_id, bodegas);
  abrirFormulario(formulario, "Definir stock mínimo");
});

alEnviar($("#form-minimo"), async ({ producto_id, bodega_id, stock_minimo }) => {
  await api(`/inventarios/saldos/${producto_id}/${bodega_id}/stock-minimo`, "PUT", { stock_minimo: Number(stock_minimo) });
  $("#form-minimo").hidden = true;
  await listarSaldos();
});

function ajustarBodegas() {
  const { clase, bodega_origen_id: origen, bodega_destino_id: destino } = $("#form-movimiento").elements;
  const usa = CLASES[clase.value];
  origen.disabled = origen.closest("label").hidden = !usa.origen;
  destino.disabled = destino.closest("label").hidden = !usa.destino;
}
$("#form-movimiento").elements.clase.addEventListener("change", ajustarBodegas);

alEnviar($("#form-movimiento"), async ({ clase, ...datos }) => {
  const formulario = $("#form-movimiento");
  aNumeros(datos, "producto_id", "bodega_origen_id", "bodega_destino_id", "cantidad");
  datos.tipo = CLASES[clase].tipo;
  if (CLASES[clase].referencia) datos.referencia_tipo = CLASES[clase].referencia;
  await api("/inventarios/movimientos", "POST", datos);
  formulario.elements.cantidad.value = "";
  formulario.elements.motivo.value = "";
  mostrarTexto(formulario.querySelector(".exito"), "Movimiento registrado.");
  paginaMovimientos.page = 1;
  await Promise.all([listarSaldos(), listarMovimientos()]);
});

async function listarMovimientos() {
  const { page, size } = paginaMovimientos;
  const movimientos = await api("/inventarios/movimientos" + consulta({ ...filtros($("#filtro-movimientos")), page, size }));
  const referencias = {
    ORDEN_COMPRA: "Orden de compra", ENVIO: "Envío",
    DEVOLUCION_CLIENTE: "Devolución de cliente", DEVOLUCION_PROVEEDOR: "Devolución a proveedor",
  };
  llenarTabla("#tabla-movimientos", movimientos.map((m) => {
    const referencia = referencias[m.referencia_tipo];
    const origenDato = referencia && (m.referencia_id ? `${referencia} #${m.referencia_id}` : referencia);
    return [
      fecha(m.fecha), m.tipo === "DEVOLUCION" ? "Devolución" : legible(m.tipo), nombreDe(productos, m.producto_id),
      numero(m.cantidad), nombreDe(bodegas, m.bodega_origen_id), nombreDe(bodegas, m.bodega_destino_id),
      [m.motivo, origenDato].filter(Boolean).join(" · ") || "–", nombreDe(nombresUsuarios, m.usuario_id),
    ];
  }), "No hay movimientos.");
  paginaMovimientos.mostrar(movimientos.length);
}
alFiltrar($("#filtro-movimientos"), () => { paginaMovimientos.page = 1; return listarMovimientos(); });

vistas.bodegas = async () => {
  bodegas = await api("/inventarios/bodegas");
  llenarTabla("#tabla-bodegas", bodegas.map((b) => [
    b.codigo, b.nombre, b.ubicacion, etiquetaActivo(b.activa),
    botones(puede("inventarios.bodegas.gestionar") ? [
      ["Editar", () => abrirFormulario($("#form-bodega"), `Editar ${b.nombre}`, b)],
      [b.activa ? "Desactivar" : "Activar", () => cambiarEstadoBodega(b)],
    ] : []),
  ]));
};

$("#nueva-bodega").addEventListener("click", () => abrirFormulario($("#form-bodega"), "Nueva bodega"));

alEnviar($("#form-bodega"), async (datos) => {
  await guardar($("#form-bodega"), "/inventarios/bodegas", datos);
  $("#form-bodega").hidden = true;
  await vistas.bodegas();
});

async function cambiarEstadoBodega(b) {
  if (b.activa && !confirm(`¿Desactivar "${b.nombre}"? No aceptará movimientos.`)) return;
  await api(`/inventarios/bodegas/${b.id}/estado`, "PATCH", { activa: !b.activa });
  await vistas.bodegas();
}
