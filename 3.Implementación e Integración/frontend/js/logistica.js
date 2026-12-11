const SIGUIENTES = {
  CREADO: ["EN_PREPARACION", "FALLIDO"],
  EN_PREPARACION: ["DESPACHADO", "FALLIDO"],
  DESPACHADO: ["EN_RUTA", "FALLIDO"],
  EN_RUTA: ["ENTREGADO", "FALLIDO"],
  ENTREGADO: [],
  FALLIDO: [],
};
const NOMBRES_ESTADO = {
  CREADO: "Creado", EN_PREPARACION: "En preparación", DESPACHADO: "Despachado",
  EN_RUTA: "En ruta", ENTREGADO: "Entregado", FALLIDO: "Fallido",
};
const opcionesEstado = (estados) => estados.map((id) => ({ id, nombre: NOMBRES_ESTADO[id] }));
const etiquetaEnvio = (estado) =>
  etiqueta(NOMBRES_ESTADO[estado], { FALLIDO: "bajo", ENTREGADO: "estado gris" }[estado] ?? "estado");

let clientes = [];
let paquetes = [];
let envioAbierto = null;

llenarSelect($("#filtro-envios").elements.estado, opcionesEstado(Object.keys(SIGUIENTES)), "Todos");

vistas.logistica = async () => {
  await Promise.all([cargarNombres(), cargarUsuarios(), cargarClientesYPaquetes()]);
  $("#detalle-envio").hidden = true;
  await listarEnvios();
};

async function cargarClientesYPaquetes() {
  [clientes, paquetes] = await Promise.all([api("/logistica/clientes"), api("/logistica/paquetes")]);
  llenarTabla("#tabla-clientes", clientes.map((c) =>
    [`${c.tipo_documento} ${c.numero_documento}`, c.nombre, c.direccion, c.telefono, c.email]));
  llenarTabla("#tabla-paquetes", paquetes.map((p) => [
    p.codigo_barras, nombreDe(clientes, p.cliente_id), p.descripcion, p.peso_kg == null ? "–" : numero(p.peso_kg),
    etiqueta(legible(p.estado)),
  ]));
}

$("#nuevo-cliente").addEventListener("click", () => abrirFormulario($("#form-cliente"), "Nuevo cliente"));
alEnviar($("#form-cliente"), async (datos) => {
  await api("/logistica/clientes", "POST", datos);
  $("#form-cliente").hidden = true;
  await cargarClientesYPaquetes();
});

$("#nuevo-paquete").addEventListener("click", () => {
  llenarSelect($("#form-paquete").elements.cliente_id, clientes);
  abrirFormulario($("#form-paquete"), "Nuevo paquete");
});
alEnviar($("#form-paquete"), async (datos) => {
  await api("/logistica/paquetes", "POST", aNumeros(datos, "cliente_id", "peso_kg"));
  $("#form-paquete").hidden = true;
  await cargarClientesYPaquetes();
});

async function listarEnvios() {
  const envios = await api("/logistica/envios" + consulta(filtros($("#filtro-envios"))));
  envios.reverse();
  llenarTabla("#tabla-envios", envios.map((e) => [
    e.guia_numero, nombreDe(clientes, e.cliente_id), e.destino, fecha(e.fecha_creacion), etiquetaEnvio(e.estado_actual),
    botones([["Ver", () => verEnvio(e.id)]]),
  ]), "No hay envíos.");
}
alFiltrar($("#filtro-envios"), listarEnvios);

function mostrarPaquetesDelCliente() {
  const cliente = Number($("#form-envio").elements.cliente_id.value);
  const libres = paquetes.filter((p) => p.cliente_id === cliente && p.estado !== "DESPACHADO");
  llenarOpciones($("#paquetes-envio"), "paquetes",
    libres.map((p) => ({ id: p.id, nombre: [p.codigo_barras, p.descripcion].filter(Boolean).join(" · ") })),
    [], "Este cliente no tiene paquetes disponibles. Crea uno primero.");
}
$("#form-envio").elements.cliente_id.addEventListener("change", mostrarPaquetesDelCliente);

$("#nuevo-envio").addEventListener("click", () => {
  const formulario = $("#form-envio");
  llenarSelect(formulario.elements.cliente_id, clientes);
  llenarSelect(formulario.elements.bodega_origen_id, activos(bodegas));
  abrirFormulario(formulario, "Nuevo envío");
  mostrarPaquetesDelCliente();
});

alEnviar($("#form-envio"), async (datos) => {
  const formulario = $("#form-envio");
  aNumeros(datos, "cliente_id", "bodega_origen_id");
  datos.paquetes = opcionesMarcadas(formulario, "paquetes");
  if (!datos.paquetes.length) throw new Error("Elige al menos un paquete.");
  const envio = await api("/logistica/envios", "POST", datos);
  formulario.hidden = true;
  await Promise.all([listarEnvios(), cargarClientesYPaquetes()]);
  await verEnvio(envio.id);
});

async function verEnvio(id) {
  const envio = envioAbierto = await api(`/logistica/envios/${id}`);
  const panel = $("#detalle-envio");
  panel.querySelector("h2").textContent = `Envío ${envio.guia_numero}`;
  $("#resumen-envio").replaceChildren(etiquetaEnvio(envio.estado_actual),
    ` ${nombreDe(clientes, envio.cliente_id)} · De ${nombreDe(bodegas, envio.bodega_origen_id)} a ${envio.destino}`);
  llenarTabla("#tabla-historial", envio.historial_estados.map((h) =>
    [fecha(h.fecha), NOMBRES_ESTADO[h.estado], h.observacion, nombreDe(nombresUsuarios, h.usuario_id)]));
  llenarTabla("#tabla-paquetes-envio", envio.paquetes.map((p) =>
    [p.codigo_barras, p.descripcion, p.peso_kg == null ? "–" : numero(p.peso_kg)]));
  llenarTabla("#tabla-insumos", envio.insumos.map((i) =>
    [nombreDe(productos, i.producto_id), numero(i.cantidad), `#${i.movimiento_salida_id}`]), "No se han usado insumos.");

  const siguientes = SIGUIENTES[envio.estado_actual];
  const estado = $("#form-estado");
  estado.reset();
  estado.hidden = !puede("logistica.gestionar") || !siguientes.length;
  llenarSelect(estado.elements.estado, opcionesEstado(siguientes));
  estado.elements.estado.selectedIndex = 0;
  const insumo = $("#form-insumo").elements;
  llenarSelect(insumo.producto_id, activos(productos));
  llenarSelect(insumo.bodega_id, activos(bodegas));
  panel.querySelectorAll(".error, .exito").forEach((p) => mostrarTexto(p, ""));
  panel.hidden = false;
  panel.scrollIntoView({ block: "start" });
}

alEnviar($("#form-estado"), async (datos) => {
  await api(`/logistica/envios/${envioAbierto.id}/estado`, "POST", datos);
  await listarEnvios();
  await verEnvio(envioAbierto.id);
});

alEnviar($("#form-insumo"), async (datos) => {
  const insumo = aNumeros(datos, "producto_id", "bodega_id", "cantidad");
  await api(`/logistica/envios/${envioAbierto.id}/insumos`, "POST", { insumos: [insumo] });
  $("#form-insumo").reset();
  await verEnvio(envioAbierto.id);
});
