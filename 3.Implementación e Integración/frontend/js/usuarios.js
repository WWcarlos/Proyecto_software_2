let roles = [];

vistas.usuarios = async () => {
  const [lista, losRoles, permisos] = await Promise.all([api("/usuarios/"), api("/usuarios/roles"), api("/usuarios/permisos")]);
  roles = losRoles;
  llenarTabla("#tabla-usuarios", lista.map((u) => [
    u.nombre, u.email, u.roles.join(", ") || "–", fecha(u.ultimo_acceso), etiquetaActivo(u.activo),
    botones([["Editar", () => abrirUsuario(u)],
      ...(u.id === sesion.usuario_id ? [] : [[u.activo ? "Desactivar" : "Activar", () => cambiarEstadoUsuario(u)]])]),
  ]));
  llenarTabla("#tabla-roles", roles.map((r) => [
    r.nombre, r.descripcion, r.permisos.map((codigo) => permisos.find((p) => p.codigo === codigo)?.descripcion ?? codigo).join(" · "),
  ]));
};

function abrirUsuario(usuario) {
  const formulario = $("#form-usuario");
  for (const campo of ["email", "password"]) {
    const input = formulario.elements[campo];
    input.disabled = input.closest("label").hidden = Boolean(usuario);
  }
  formulario.querySelector("fieldset").hidden = usuario?.id === sesion.usuario_id;
  llenarOpciones($("#roles-usuario"), "roles", roles, roles.filter((r) => usuario?.roles.includes(r.nombre)).map((r) => r.id));
  abrirFormulario(formulario, usuario ? `Editar ${usuario.nombre}` : "Nuevo usuario", usuario);
}
$("#nuevo-usuario").addEventListener("click", () => abrirUsuario());

alEnviar($("#form-usuario"), async ({ nombre, email }) => {
  const formulario = $("#form-usuario");
  const elegidos = opcionesMarcadas(formulario, "roles");
  const id = Number(formulario.dataset.id);
  if (id) {
    await api(`/usuarios/${id}`, "PUT", { nombre });
    if (id !== sesion.usuario_id) await api(`/usuarios/${id}/roles`, "PUT", { roles: elegidos });
  } else {
    await api("/usuarios/", "POST", { nombre, email, password: formulario.elements.password.value, roles: elegidos });
  }
  formulario.hidden = true;
  await vistas.usuarios();
});

async function cambiarEstadoUsuario(u) {
  if (u.activo && !confirm(`¿Desactivar a "${u.nombre}"? No podrá iniciar sesión.`)) return;
  await api(`/usuarios/${u.id}`, "PUT", { activo: !u.activo });
  await vistas.usuarios();
}
