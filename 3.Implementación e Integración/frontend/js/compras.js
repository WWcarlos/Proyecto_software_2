const paginaOrdenes = paginador("#paginas-ordenes", 20, listarOrdenes);
let ordenAbierta = null;

vistas.compras = async () => {
  await cargarNombres();
  llenarSelect($("#filtro-ordenes").elements.proveedor_id, proveedores, "Todos");
  $("#detalle-orden").hidden = true;
  await listarOrdenes();
};

async function listarOrdenes() {
  const { page, size } = paginaOrdenes;
  const ordenes = await api("/compras/ordenes" + consulta({ ...filtros($("#filtro-ordenes")), page, size }));
  llenarTabla("#tabla-ordenes", ordenes.map((o) => [
    o.numero, nombreDe(proveedores, o.proveedor_id), fecha(o.fecha_creacion), dinero(o.total), etiquetaOrden(o.estado),
    botones([["Ver", () => verOrden(o.id)]]),
  ]), "No hay órdenes de compra.");
  paginaOrdenes.mostrar(ordenes.length);
}
alFiltrar($("#filtro-ordenes"), () => { paginaOrdenes.page = 1; return listarOrdenes(); });

const etiquetaOrden = (estado) => etiqueta(legible(estado), estado === "CANCELADA" ? "estado gris" : "estado");

function agregarLinea() {
  const linea = document.createElement("div");
  linea.className = "linea";
  linea.innerHTML = `
    <label>Producto <select name="producto_id" required></select></label>
    <label>Cantidad <input name="cantidad_solicitada" type="number" min="1" step="1" required></label>
    <label>Costo por unidad <input name="costo_unitario" type="number" min="0.01" step="0.01" required></label>`;
  llenarSelect(linea.querySelector("select"), activos(productos));
  linea.append(botones([["Quitar", () => { if ($("#lineas-orden").children.length > 1) linea.remove(); }]]));
  $("#lineas-orden").append(linea);
}
$("#agregar-linea").addEventListener("click", agregarLinea);

$("#nueva-orden").addEventListener("click", () => {
  llenarSelect($("#form-orden").elements.proveedor_id, activos(proveedores));
  $("#lineas-orden").replaceChildren();
  agregarLinea();
  abrirFormulario($("#form-orden"), "Nueva orden de compra");
});

alEnviar($("#form-orden"), async ({ proveedor_id }) => {
  const detalles = [...$("#lineas-orden").children].map((linea) => Object.fromEntries(
    [...linea.querySelectorAll("select, input")].map((campo) => [campo.name, Number(campo.value)])));
  const orden = await api("/compras/ordenes", "POST", { proveedor_id: Number(proveedor_id), detalles });
  $("#form-orden").hidden = true;
  await listarOrdenes();
  await verOrden(orden.id);
});

async function verOrden(id) {
  const orden = ordenAbierta = await api(`/compras/ordenes/${id}`);
  const panel = $("#detalle-orden");
  panel.querySelector("h2").textContent = `Orden ${orden.numero}`;
  mostrarTexto(panel.querySelector(".error"), "");
  $("#resumen-orden").replaceChildren(
    etiquetaOrden(orden.estado), ` ${nombreDe(proveedores, orden.proveedor_id)} · Total ${dinero(orden.total)}`);
  llenarTabla("#tabla-detalles", orden.detalles.map((d) => [
    nombreDe(productos, d.producto_id), numero(d.cantidad_solicitada), numero(d.cantidad_recibida),
    dinero(d.costo_unitario), dinero(d.subtotal),
  ]));
  llenarTabla("#tabla-recepciones", orden.recepciones.map((r) => [
    fecha(r.fecha_recepcion), nombreDe(bodegas, r.bodega_id), r.movimientos_inventario_ids.map((m) => `#${m}`).join(", "),
  ]), "Todavía no se ha recibido mercancía.");

  const acciones = [];
  if (puede("compras.ordenes.gestionar")) {
    if (orden.estado === "BORRADOR") acciones.push(["Emitir orden", () => cambiarOrden("emitir")]);
    if (["BORRADOR", "EMITIDA"].includes(orden.estado)) acciones.push(["Cancelar orden", () => cambiarOrden("cancelar")]);
  }
  $("#acciones-orden").replaceChildren(botones(acciones));
  prepararRecepcion(orden);
  panel.hidden = false;
  panel.scrollIntoView({ block: "start" });
}

async function cambiarOrden(accion) {
  if (accion === "cancelar" && !confirm(`¿Cancelar la orden ${ordenAbierta.numero}? No se puede deshacer.`)) return;
  await api(`/compras/ordenes/${ordenAbierta.id}/${accion}`, "POST");
  await listarOrdenes();
  await verOrden(ordenAbierta.id);
}

function prepararRecepcion(orden) {
  const formulario = $("#form-recepcion");
  formulario.hidden = !puede("compras.recepciones.registrar") || !["EMITIDA", "PARCIAL"].includes(orden.estado);
  formulario.reset();
  formulario.querySelectorAll(".error, .exito").forEach((p) => mostrarTexto(p, ""));
  llenarSelect(formulario.elements.bodega_id, activos(bodegas));
  const pendientes = orden.detalles.filter((d) => d.cantidad_recibida < d.cantidad_solicitada);
  $("#lineas-recepcion").replaceChildren(...pendientes.map((d) => {
    const faltan = d.cantidad_solicitada - d.cantidad_recibida;
    const label = document.createElement("label");
    const cantidad = document.createElement("input");
    Object.assign(cantidad, { type: "number", min: 0, max: faltan, step: 1, value: faltan, required: true });
    cantidad.dataset.detalle = d.id;
    label.append(`${nombreDe(productos, d.producto_id)} (faltan ${numero(faltan)})`, cantidad);
    return label;
  }));
}

alEnviar($("#form-recepcion"), async ({ bodega_id, observaciones }) => {
  const lineas = [...$("#lineas-recepcion").querySelectorAll("input")]
    .map((campo) => ({ orden_compra_detalle_id: Number(campo.dataset.detalle), cantidad_recibida: Number(campo.value) }))
    .filter((l) => l.cantidad_recibida > 0);
  if (!lineas.length) throw new Error("Escribe la cantidad recibida de al menos un producto.");
  await api(`/compras/ordenes/${ordenAbierta.id}/recepciones`, "POST", { bodega_id: Number(bodega_id), observaciones, lineas });
  await listarOrdenes();
  await verOrden(ordenAbierta.id);
});
