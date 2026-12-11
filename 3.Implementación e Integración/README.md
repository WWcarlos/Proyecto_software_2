# Sistema de Gestión de Inventarios – Implementación e Integración

Microservicios en Flask + MySQL, con un API Gateway propio como único punto de entrada.
Los contratos de cada API son los de `2.Diseño y Arquitectura/Contratos/`; cada servicio publica su copia en `/docs`.

## Arquitectura
```
cliente ─► gateway :30080 ──┬─► usuarios ──► usuarios-db       (login, JWT, roles, permisos, recuperación de contraseña)
 (entrada a los servicios)  ├─► compras ───► compras-db        (órdenes, recepciones)
                            ├─► productos ─► productos-db      (productos, precio, proveedores, categorías)
                            ├─► proveedores► proveedores-db
                            ├─► inventarios► inventarios-db    (bodegas, saldos, movimientos, devoluciones, alertas)
                            ├─► logistica ─► logistica-db      (clientes, paquetes, envíos, insumos)
                            └─► analitica ─► analitica-db      (eventos, indicadores, reportes, dashboard)
```
- El gateway valida el JWT con `usuarios` en cada petición y reenvía la identidad (`X-User-*`, `X-Usuario-Id`)
  y el `X-Service-Token`. Los tokens cerrados con logout se rechazan.
- Llamadas REST entre servicios (por el nombre de su Service en Kubernetes):
  Compras → Productos / Proveedores / Inventarios · Inventarios → Productos · Logística → Inventarios ·
  Productos → Proveedores · Analítica → Inventarios / Productos (reportes).
- Eventos de dominio, enviados por REST a `POST /analitica/eventos` (no se usa broker de mensajes):
  `movimiento.registrado` y `stock.bajo` (Inventarios), `orden.recibida` (Compras), `envio.creado` (Logística).
- Cada servicio tiene su propia base de datos, accesible solo dentro del cluster; solo se exponen el gateway (NodePort 30080) y las páginas del frontend (30081).

## Levantar
El sistema se despliega en **Kubernetes (minikube)**, desde esta carpeta:
```bash
minikube start

# Construir las imágenes
docker build -t ms-gateway:local ./ms-gateway
docker build -t ms-usuarios:local ./ms-usuarios
docker build -t ms-compras:local ./ms-compras
docker build -t ms-productos:local ./ms-productos
docker build -t ms-proveedores:local ./ms-proveedores
docker build -t ms-inventarios:local ./ms-inventarios
docker build -t ms-logistica:local ./ms-logistica
docker build -t ms-analitica:local ./ms-analitica
docker build -t ms-frontend:local ./frontend

# Cargarlas en minikube
minikube image load ms-gateway:local
minikube image load ms-usuarios:local
minikube image load ms-compras:local
minikube image load ms-productos:local
minikube image load ms-proveedores:local
minikube image load ms-inventarios:local
minikube image load ms-logistica:local
minikube image load ms-analitica:local
minikube image load ms-frontend:local

# Desplegar
kubectl apply -f k8s
kubectl get pods -w         # esperar a que todos queden Running
```
Todo entra por el gateway, en `http://<ip de minikube>:30080/<servicio>/...`, por ejemplo:
```bash
GW=http://$(minikube ip):30080
curl -s -X POST $GW/usuarios/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"admin@inventarios.com","password":"Admin12345!"}'
curl -s $GW/productos/ -H "Authorization: Bearer $TOKEN"      # TOKEN = access_token del login
```
Documentación Swagger: `http://<ip de minikube>:30080/<servicio>/docs` para los 7 servicios
(usuarios, compras, productos, proveedores, inventarios, logistica, analitica).

- Paso a paso, con cada comando explicado: [GUIA_EJECUCION.md](GUIA_EJECUCION.md).
- Manifiestos, recursos, escalado y cómo reiniciar los datos: [k8s/README.md](k8s/README.md).

La versión con Docker Compose quedó en la rama `Contenedores`.

## Frontend
Páginas en HTML, CSS y JavaScript, sin librerías, en `http://<ip de minikube>:30081`. Las entrega un contenedor de nginx, que
reenvía `/api/...` al gateway: el frontend no se conecta directamente a ningún microservicio.

| Pantalla | Servicio | Qué permite |
|---|---|---|
| Inicio de sesión · Mi cuenta | Usuarios | entrar, salir, recuperar y cambiar la contraseña |
| Panel · Reportes | Analítica | cifras, alertas de stock bajo (RF09), inventario (con CSV), valorización, rotación e indicadores |
| Productos | Productos | productos con sus proveedores, filtros y categorías |
| Proveedores | Proveedores | crear, editar, activar y desactivar |
| Inventario · Bodegas | Inventarios | saldos, stock mínimo, entradas, salidas, traslados, ajustes, devoluciones y bodegas |
| Compras | Compras | crear, emitir, cancelar y recibir órdenes |
| Logística | Logística | clientes, paquetes, envíos con su historial de estados e insumos |
| Usuarios | Usuarios | usuarios, roles y permisos (solo con `usuarios.gestionar`) |

Cada usuario ve solo las acciones que su rol permite. El código está en `frontend/js/`, un archivo por tema; `app.js` tiene lo común.

## Pruebas de rendimiento (Locust)
Cada integrante ejecuta sus 15 pruebas desde un contenedor de Locust (no hay que instalar nada), con el sistema levantado:
```bash
docker build -t locust-pruebas ./pruebas_rendimiento      # solo la primera vez
docker run --rm --network minikube -v "$PWD/pruebas_rendimiento/resultados:/pruebas/resultados" \
  locust-pruebas --host http://$(minikube ip):30080 --integrante 1 --rapido
```
Sin `--rapido` corren completas (~40 min). Detalles, reparto de las 45 pruebas y criterios en
[pruebas_rendimiento/readme](pruebas_rendimiento/readme).

## Usuarios, roles y permisos
Al arrancar, Usuarios crea dos roles y un usuario de cada uno: `admin@inventarios.com` y `bodeguero@inventarios.com`
(los correos están en `k8s/usuarios-deployment.yaml` y las contraseñas en `k8s/config.yaml`):

| Permiso | ADMIN | BODEGUERO |
|---|:-:|:-:|
| `usuarios.gestionar` | ✔ | |
| `productos.gestionar` · `proveedores.gestionar` · `inventarios.bodegas.gestionar` | ✔ | |
| `compras.ordenes.gestionar` | ✔ | |
| `compras.recepciones.registrar` · `inventarios.movimientos.crear` · `logistica.gestionar` | ✔ | ✔ |

Las consultas (GET) solo requieren sesión; las operaciones de escritura exigen el permiso (si falta: 403 `SIN_PERMISO`).

**Recuperar contraseña** (no hay servidor de correo: el envío se simula en el log de Usuarios):
```bash
curl -s -X POST $GW/usuarios/auth/recuperar -H 'Content-Type: application/json' -d '{"email":"admin@inventarios.com"}'
kubectl logs -l app=usuarios --tail=-1 | grep "CORREO SIMULADO"   # muestra el código de 6 dígitos (válido 15 min, un solo uso)
curl -s -X POST $GW/usuarios/auth/restablecer -H 'Content-Type: application/json' \
  -d '{"email":"admin@inventarios.com","codigo":"123456","password_nueva":"NuevaClave123!"}'
```
También: `POST /usuarios/auth/logout` (cierra la sesión) y `PUT /usuarios/auth/password` (cambio de contraseña).

## Funcionalidades principales (además del CRUD de cada servicio)
- **Productos:** precio, proveedores asociados (N:M), baja lógica (`DELETE`), filtros por nombre/SKU, categoría,
  proveedor y estado; categorías y subcategorías con edición y baja.
- **Inventarios:** entradas, salidas, ajustes, traslados y devoluciones (`DEVOLUCION_CLIENTE` entra a la bodega,
  `DEVOLUCION_PROVEEDOR` sale); stock mínimo y alertas; kardex con usuario y fecha; bodegas activas/inactivas.
- **Compras:** órdenes BORRADOR → EMITIDA → PARCIAL/RECIBIDA; cada recepción genera la ENTRADA en Inventarios.
- **Logística:** envíos con guía única y máquina de estados (historial con el usuario de cada cambio); el consumo
  de insumos genera la SALIDA en Inventarios.
- **Analítica:** indicadores diarios por dimensión (`/indicadores`, serie en `/indicadores/{nombre}`), reporte de
  inventario JSON/CSV, existencias, valorización, rotación (mayor y menor) y `/dashboard`.

## Escalado
Cada servicio se escala por separado con réplicas, por ejemplo `kubectl scale deployment/inventarios --replicas=4`
(ver [k8s/README.md](k8s/README.md)). Además, cada réplica atiende varias peticiones a la vez con los workers e hilos de
gunicorn (`GUNICORN_WORKERS` y `GUNICORN_THREADS`); Usuarios y Compras usan 1 worker con 8 hilos porque al arrancar crean
las tablas y los datos iniciales.

## Estructura
```
k8s/                   manifiestos de Kubernetes (configuración, secretos, bases y servicios) y su README
GUIA_EJECUCION.md      guía paso a paso para levantar y probar el sistema
docker-compose.yml     apoyo para desarrollo local, junto con .env.example; no se usa en el despliegue
ms-gateway/            API Gateway propio
ms-<servicio>/         código, Dockerfile, init.sql (si aplica) y <servicio>.yaml (contrato OpenAPI)
frontend/              páginas web, nginx.conf y su Dockerfile
pruebas_rendimiento/   pruebas con Locust, 15 por integrante, y su Dockerfile (ver su readme)
```

## Correcciones de la Entrega 3
- **Analítica escuchaba en el puerto 5000** y el resto del sistema la buscaba en el 8000: nunca quedaba "healthy"
  y el gateway no arrancaba. Ahora todos los servicios escuchan en el 8000.
- **Guía de envío única:** se calculaba con `COUNT(*)+1` y se repetía con envíos simultáneos (error 500).
  Ahora se deriva del id autoincremental.
- **Trazabilidad:** Logística no reenviaba la identidad a Inventarios y las salidas por envío quedaban con el usuario 1.
- **Swagger detrás del gateway:** cuatro servicios usaban una ruta absoluta; Usuarios y Compras no tenían `/docs`.
- **Contratos:** las respuestas de Logística y Analítica no tenían la forma definida en los contratos; ahora sí
  (validado operación por operación contra `2.Diseño y Arquitectura/Contratos/`).
- **Errores 500 corregidos:** PUT parcial de productos y proveedores, categoría o proveedor inexistente, documento o
  código de barras duplicado (ahora 422 o 409).
- **Requisitos que faltaban:** baja de productos, CRUD de categorías, precio y proveedores del producto, logout,
  cambio y recuperación de contraseña, permisos por rol en todos los servicios, devoluciones de cliente y a proveedor,
  gestión de bodegas, reportes de existencias, valorización y rotación, y dashboard.
- **Dockerfiles uniformes** con workers e hilos configurables; `debug=True` desactivado.
- **Locust en su propio contenedor** (servicio `locust`, perfil `pruebas`) y preparación de datos corregida (P43 fallaba por stock).
