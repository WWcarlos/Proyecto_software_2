const $ = (selector) => document.querySelector(selector);

const vistas = {};
let sesion = { permisos: [] };

let productos = [];
let bodegas = [];
let proveedores = [];

async function pedir(ruta, metodo = "GET", cuerpo) {
  const token = sessionStorage.getItem("token");
  const opciones = { method: metodo, headers: {} };
  if (token) opciones.headers.Authorization = `Bearer ${token}`;
  if (cuerpo) {
    opciones.headers["Content-Type"] = "application/json";
    opciones.body = JSON.stringify(cuerpo);
  }

  let respuesta;
  try {
    respuesta = await fetch(`/api${ruta}`, opciones);
  } catch {
    throw new Error("No hay conexión con el sistema. Inténtalo de nuevo.");
  }
  if (respuesta.ok) return respuesta;

  const error = await respuesta.json().catch(() => ({}));
  if (error.codigo === "TOKEN_INVALIDO" || error.codigo === "NO_AUTENTICADO") {
    const mensaje = "Tu sesión terminó. Vuelve a iniciar sesión.";
    mostrarLogin(mensaje);
    throw new Error(mensaje);
  }
  const campos = (error.detalles || []).filter((d) => d.campo).map((d) => d.campo);
  throw new Error((error.mensaje || `El sistema respondió con el error ${respuesta.status}.`)
    + (campos.length ? ` Revisa: ${campos.join(", ")}.` : ""));
}

const api = async (...argumentos) => (await pedir(...argumentos)).json();

function consulta(filtros) {
  const usados = Object.entries(filtros).filter(([, valor]) => valor !== "" && valor != null);
  return usados.length ? "?" + new URLSearchParams(usados) : "";
}

const puede = (permiso) => sesion.permisos.includes(permiso);

async function cargarNombres() {
  const [p, b, v] = await Promise.all([api("/productos/?size=100"), api("/inventarios/bodegas"), api("/proveedores/")]);
  productos = p.items;
  bodegas = b;
  proveedores = v.map((x) => ({ ...x, nombre: x.razon_social }));
}
const activos = (lista) => lista.filter((x) => x.activo ?? x.activa);

const numero = (n) => Number(n).toLocaleString("es-CO");
const dinero = (n) => "$" + Number(n).toLocaleString("es-CO", { maximumFractionDigits: 2 });
const nombreDe = (lista, id) => (id == null ? "–" : lista.find((x) => x.id === id)?.nombre ?? `#${id}`);

function fecha(f) {
  if (!f) return "–";
  return new Date(f.endsWith("Z") ? f : f + "Z").toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });
}

const legible = (codigo) => (codigo[0] + codigo.slice(1).toLowerCase()).replaceAll("_", " ");

function mostrarTexto(elemento, texto) {
  elemento.textContent = texto || "";
  elemento.hidden = !texto;
}

function llenarTabla(selector, filas, mensajeVacio = "No hay datos.") {
  const cuerpo = $(selector);
  const encabezados = cuerpo.closest("table").querySelectorAll("th");
  cuerpo.replaceChildren();
  if (!filas.length) filas = [[mensajeVacio]];
  for (const fila of filas) {
    const tr = cuerpo.insertRow();
    fila.forEach((valor, i) => {
      const td = tr.insertCell();
      if (fila.length === 1) td.colSpan = encabezados.length;
      else td.className = encabezados[i].className;
      td.append(valor ?? "–");
    });
  }
}

function llenarSelect(select, lista, vacio) {
  const elegido = select.value;
  select.replaceChildren(...lista.map((x) => new Option(x.nombre, x.id)));
  if (vacio) select.prepend(new Option(vacio, ""));
  select.value = elegido;
  if (select.selectedIndex < 0) select.selectedIndex = 0;
}

function etiqueta(texto, clase = "estado") {
  const span = document.createElement("span");
  span.className = clase;
  span.textContent = texto;
  return span;
}
const etiquetaActivo = (activo) => etiqueta(activo ? "Activo" : "Inactivo", activo ? "estado" : "estado gris");

function botones(lista) {
  const grupo = document.createDocumentFragment();
  for (const [texto, accion] of lista) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "secundario";
    b.textContent = texto;
    b.addEventListener("click", () => intentar(accion));
    grupo.append(b);
  }
  return grupo;
}

function llenarOpciones(contenedor, nombreCampo, lista, marcados = [], mensajeVacio = "") {
  contenedor.replaceChildren(...lista.map((x) => {
    const label = document.createElement("label");
    const casilla = document.createElement("input");
    casilla.type = "checkbox";
    casilla.name = nombreCampo;
    casilla.value = x.id;
    casilla.defaultChecked = marcados.includes(x.id);
    label.append(casilla, x.nombre);
    return label;
  }));
  if (!lista.length) contenedor.append(mensajeVacio);
}
const opcionesMarcadas = (formulario, campo) => new FormData(formulario).getAll(campo).map(Number);

async function intentar(accion) {
  mostrarTexto($("#error-general"), "");
  try {
    await accion();
  } catch (e) {
    mostrarTexto($("#error-general"), e.message);
    $("#error-general").scrollIntoView({ block: "center" });
  }
}

function alEnviar(formulario, accion) {
  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const enviar = formulario.querySelector("[type=submit]");
    formulario.querySelectorAll(".error, .exito").forEach((p) => mostrarTexto(p, ""));
    enviar.disabled = true;
    try {
      const datos = Object.fromEntries(new FormData(formulario));
      for (const campo in datos) datos[campo] = datos[campo].trim() || null;
      await accion(datos);
    } catch (e) {
      mostrarTexto(formulario.querySelector(".error"), e.message);
    } finally {
      enviar.disabled = false;
    }
  });
}

function aNumeros(datos, ...campos) {
  for (const campo of campos) if (datos[campo] != null) datos[campo] = Number(datos[campo]);
  return datos;
}

function abrirFormulario(formulario, titulo, registro = {}) {
  formulario.reset();
  formulario.dataset.id = registro.id ?? "";
  formulario.querySelectorAll(".error, .exito").forEach((p) => mostrarTexto(p, ""));
  formulario.querySelector("h2").textContent = titulo;
  for (const campo of formulario.elements) {
    if (campo.name && campo.type !== "checkbox" && campo.name in registro) campo.value = registro[campo.name] ?? "";
  }
  formulario.hidden = false;
  formulario.scrollIntoView({ block: "center" });
  formulario.querySelector("input, select").focus({ preventScroll: true });
}

const guardar = (formulario, ruta, datos) => {
  const { id } = formulario.dataset;
  return id ? api(`${ruta.replace(/\/$/, "")}/${id}`, "PUT", datos) : api(ruta, "POST", datos);
};

document.querySelectorAll("[data-cerrar]").forEach((b) => {
  b.addEventListener("click", () => { b.closest("form, .detalle").hidden = true; });
});

function alFiltrar(formulario, recargar) {
  formulario.addEventListener("submit", (evento) => evento.preventDefault());
  formulario.addEventListener("input", () => intentar(recargar));
}
const filtros = (formulario) => Object.fromEntries(new FormData(formulario));

function paginador(selector, size, recargar) {
  const [anteriores, siguientes] = $(selector).querySelectorAll("button");
  const p = {
    page: 1,
    size,
    mostrar(cantidad) {
      $(selector).hidden = p.page === 1 && cantidad < size;
      $(selector).querySelector("span").textContent = `Página ${p.page}`;
      anteriores.disabled = p.page === 1;
      siguientes.disabled = cantidad < size;
    },
  };
  anteriores.addEventListener("click", () => { p.page -= 1; intentar(recargar); });
  siguientes.addEventListener("click", () => { p.page += 1; intentar(recargar); });
  return p;
}
