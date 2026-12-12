function mostrarLogin(mensaje) {
  sessionStorage.removeItem("token");
  $("#vista-app").hidden = true;
  $("#vista-login").hidden = false;
  mostrarFormulario("form-login");
  mostrarTexto($("#form-login .error"), mensaje);
}

function mostrarFormulario(id) {
  for (const formulario of document.querySelectorAll("#vista-login form")) {
    formulario.hidden = formulario.id !== id;
    formulario.querySelectorAll(".error, .exito").forEach((p) => mostrarTexto(p, ""));
  }
}

async function entrar() {
  sesion = await api("/usuarios/auth/validar");
  $("#usuario").textContent = sesion.email;
  document.querySelectorAll("[data-permiso]").forEach((el) => { el.hidden = !puede(el.dataset.permiso); });
  document.querySelectorAll("[data-cerrar]").forEach((b) => { b.closest("form, .detalle").hidden = true; });
  $("#vista-login").hidden = true;
  $("#vista-app").hidden = false;
  await mostrarVista();
}

alEnviar($("#form-login"), async () => {
  sessionStorage.removeItem("token");
  const { access_token } = await api("/usuarios/auth/login", "POST", filtros($("#form-login")));
  sessionStorage.setItem("token", access_token);
  $("#form-login").reset();
  await entrar();
});

$("#salir").addEventListener("click", async () => {
  await api("/usuarios/auth/logout", "POST").catch(() => {});
  mostrarLogin();
});

let correoRecuperar = "";

document.querySelectorAll("[data-ir]").forEach((b) => {
  b.addEventListener("click", () => mostrarFormulario(b.dataset.ir));
});

alEnviar($("#form-recuperar"), async ({ email }) => {
  await api("/usuarios/auth/recuperar", "POST", { email });
  correoRecuperar = email;
  $("#correo-recuperar").textContent = email;
  $("#form-restablecer").reset();
  mostrarFormulario("form-restablecer");
});

alEnviar($("#form-restablecer"), async () => {
  const { codigo, password_nueva, repetir } = filtros($("#form-restablecer"));
  if (password_nueva !== repetir) throw new Error("Las contraseñas no coinciden.");
  await api("/usuarios/auth/restablecer", "POST", { email: correoRecuperar, codigo, password_nueva });
  $("#form-restablecer").reset();
  mostrarFormulario("form-login");
  $("#form-login").elements.email.value = correoRecuperar;
  mostrarTexto($("#form-login .exito"), "Contraseña cambiada. Ya puedes iniciar sesión.");
});

vistas.cuenta = async () => {
  $("#form-password").reset();
  $("#form-password").querySelectorAll(".error, .exito").forEach((p) => mostrarTexto(p, ""));
};

alEnviar($("#form-password"), async () => {
  const formulario = $("#form-password");
  const { password_actual, password_nueva, repetir } = filtros(formulario);
  if (password_nueva !== repetir) throw new Error("Las contraseñas no coinciden.");
  const { mensaje } = await api("/usuarios/auth/password", "PUT", { password_actual, password_nueva });
  formulario.reset();
  mostrarTexto(formulario.querySelector(".exito"), `${mensaje}.`);
});

async function mostrarVista() {
  if (!sessionStorage.getItem("token")) return mostrarLogin();
  let actual = location.hash.slice(1);
  if (!vistas[actual] || (actual === "usuarios" && !puede("usuarios.gestionar"))) actual = "panel";
  for (const nombre of Object.keys(vistas)) {
    $(`#${nombre}`).hidden = nombre !== actual;
    $(`nav a[href="#${nombre}"]`)?.classList.toggle("activo", nombre === actual);
  }
  window.scrollTo(0, 0);
  await intentar(vistas[actual]);
}
window.addEventListener("hashchange", mostrarVista);

window.addEventListener("DOMContentLoaded", () => {
  if (sessionStorage.getItem("token")) entrar().catch((e) => mostrarLogin(e.message));
  else mostrarLogin();
});
