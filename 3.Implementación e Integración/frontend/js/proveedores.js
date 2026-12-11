vistas.proveedores = async () => {
  const filtro = filtros($("#filtro-proveedores"));
  const lista = await api("/proveedores/" + consulta(filtro));
  if (filtro.q !== $("#filtro-proveedores").elements.q.value) return;
  llenarTabla("#tabla-proveedores", lista.map((p) => [
    p.nit, p.razon_social, [p.contacto_nombre, p.telefono, p.email].filter(Boolean).join(" · ") || "–",
    p.condiciones_pago, p.plazo_entrega_dias == null ? "–" : `${p.plazo_entrega_dias} días`, etiquetaActivo(p.activo),
    botones(puede("proveedores.gestionar") ? [
      ["Editar", () => abrirFormulario($("#form-proveedor"), `Editar ${p.razon_social}`, p)],
      [p.activo ? "Desactivar" : "Activar", () => cambiarEstadoProveedor(p)],
    ] : []),
  ]), "No se encontraron proveedores.");
};
alFiltrar($("#filtro-proveedores"), () => vistas.proveedores());

$("#nuevo-proveedor").addEventListener("click", () => abrirFormulario($("#form-proveedor"), "Nuevo proveedor"));

alEnviar($("#form-proveedor"), async (datos) => {
  await guardar($("#form-proveedor"), "/proveedores/", aNumeros(datos, "plazo_entrega_dias"));
  $("#form-proveedor").hidden = true;
  await vistas.proveedores();
});

async function cambiarEstadoProveedor(p) {
  if (p.activo && !confirm(`¿Desactivar a "${p.razon_social}"?`)) return;
  await api(`/proveedores/${p.id}/estado`, "PATCH", { activo: !p.activo });
  await vistas.proveedores();
}
