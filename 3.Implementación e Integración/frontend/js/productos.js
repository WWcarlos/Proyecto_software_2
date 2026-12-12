let categorias = [];
const paginaProductos = paginador("#paginas-productos", 20, listarProductos);

vistas.productos = async () => {
  const [lasCategorias, unidades] = await Promise.all([
    api("/productos/categorias"), api("/productos/unidades-medida"), cargarNombres(),
  ]);
  categorias = lasCategorias;
  const formulario = $("#form-producto").elements;
  llenarSelect(formulario.categoria_id, categorias);
  llenarSelect(formulario.unidad_medida_id, unidades);
  const filtro = $("#filtro-productos").elements;
  llenarSelect(filtro.categoria_id, categorias, "Todas");
  llenarSelect(filtro.proveedor_id, proveedores, "Todos");
  mostrarCategorias();
  await listarProductos();
};

async function listarProductos() {
  const filtro = filtros($("#filtro-productos"));
  const { page, size } = paginaProductos;
  const { items } = await api("/productos/" + consulta({ ...filtro, page, size }));
  if (filtro.q !== $("#filtro-productos").elements.q.value) return;
  llenarTabla("#tabla-productos", items.map((p) => [
    p.sku, p.nombre, nombreDe(categorias, p.categoria_id),
    p.proveedor_ids.map((id) => nombreDe(proveedores, id)).join(", ") || "–",
    dinero(p.precio), etiquetaActivo(p.activo),
    botones(puede("productos.gestionar")
      ? [["Editar", () => abrirProducto(p)], ...(p.activo ? [["Dar de baja", () => darDeBaja(p)]] : [])]
      : []),
  ]), "No se encontraron productos.");
  paginaProductos.mostrar(items.length);
}
alFiltrar($("#filtro-productos"), () => { paginaProductos.page = 1; return listarProductos(); });

function abrirProducto(producto) {
  llenarOpciones($("#proveedores-producto"), "proveedor_ids",
    proveedores.filter((v) => v.activo || producto?.proveedor_ids.includes(v.id)),
    producto?.proveedor_ids, "No hay proveedores activos.");
  abrirFormulario($("#form-producto"), producto ? `Editar ${producto.nombre}` : "Nuevo producto", producto);
}
$("#nuevo-producto").addEventListener("click", () => abrirProducto());

alEnviar($("#form-producto"), async (datos) => {
  const formulario = $("#form-producto");
  aNumeros(datos, "categoria_id", "unidad_medida_id", "precio");
  datos.proveedor_ids = opcionesMarcadas(formulario, "proveedor_ids");
  await guardar(formulario, "/productos/", datos);
  formulario.hidden = true;
  await listarProductos();
});

async function darDeBaja(producto) {
  if (!confirm(`¿Dar de baja "${producto.nombre}"? Quedará inactivo, pero se conserva su historial.`)) return;
  await api(`/productos/${producto.id}`, "DELETE");
  await listarProductos();
}

function mostrarCategorias() {
  llenarTabla("#tabla-categorias", categorias.map((c) => [
    c.nombre, nombreDe(categorias, c.padre_id), etiquetaActivo(c.activa),
    botones(puede("productos.gestionar")
      ? [["Editar", () => abrirCategoria(c)], ...(c.activa ? [["Dar de baja", () => darDeBajaCategoria(c)]] : [])]
      : []),
  ]));
}

function abrirCategoria(categoria) {
  const formulario = $("#form-categoria");
  llenarSelect(formulario.elements.padre_id, categorias.filter((c) => c.id !== categoria?.id), "Ninguna (es principal)");
  abrirFormulario(formulario, categoria ? `Editar ${categoria.nombre}` : "Nueva categoría", categoria);
}
$("#nueva-categoria").addEventListener("click", () => abrirCategoria());

alEnviar($("#form-categoria"), async (datos) => {
  await guardar($("#form-categoria"), "/productos/categorias", aNumeros(datos, "padre_id"));
  $("#form-categoria").hidden = true;
  await vistas.productos();
});

async function darDeBajaCategoria(categoria) {
  if (!confirm(`¿Dar de baja la categoría "${categoria.nombre}"? Sus productos no cambian.`)) return;
  await api(`/productos/categorias/${categoria.id}`, "DELETE");
  await vistas.productos();
}
