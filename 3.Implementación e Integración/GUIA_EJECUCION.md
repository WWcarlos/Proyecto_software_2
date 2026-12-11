# Guía de ejecución para la sustentación

Ciclo completo para levantar y probar el Sistema de Gestión de Inventarios en Kubernetes, desde lo más básico. Cada comando lleva una explicación de qué hace.

Todas las peticiones externas entran por el **API Gateway**, que es el único punto de entrada del sistema:
`http://<ip de minikube>:30080`.

- Credenciales del admin (sembrado automáticamente): `admin@inventarios.com` / `Admin12345!`
- Credenciales del bodeguero (también sembrado): `bodeguero@inventarios.com` / `Bodega12345!`. No puede gestionar productos ni usuarios.
- Token entre servicios: `mi-token-super-secreto` (valor por defecto)

La guía tiene dos partes:
- **Parte A:** levantar y probar el sistema en Kubernetes (minikube).
- **Parte B:** pruebas de rendimiento con Locust.

La versión con Docker Compose quedó en la rama `Contenedores`.

Trabaja siempre desde la carpeta de la implementación salvo que se diga lo contrario:
```bash
cd "3.Implementación e Integración"
```

---

# PARTE 0 · Comprobaciones previas

```bash
docker --version
```
Confirma que Docker está instalado.

```bash
minikube version
kubectl version --client
```
Confirma que minikube y kubectl están instalados.

```bash
git status
```
Muestra en qué rama estás y si hay cambios sin guardar. Úsalo para verificar que trabajas sobre la rama correcta.

```bash
git pull
```
Trae los últimos cambios del repositorio antes de empezar, para tener la versión más reciente del equipo.

---

# PARTE A · Ejecutar con Kubernetes (minikube)

Kubernetes es la orquestación del sistema (RNF04).

## A1. Arrancar el cluster

```bash
minikube start
```
Arranca el cluster local de Kubernetes. Tarda uno o dos minutos la primera vez.

```bash
minikube status
```
Comprueba que el cluster está activo (`host: Running`, `apiserver: Running`).

```bash
kubectl get nodes
```
Lista los nodos del cluster. Debe aparecer `minikube` en estado `Ready`.

## A2. Construir y cargar las imágenes

Importante: minikube usa el runtime **containerd**, así que NO se puede usar `docker build` dentro de
`minikube docker-env`. Se construye en el Docker del equipo y luego se carga en minikube.

```bash
docker build -t ms-gateway:local ./ms-gateway
docker build -t ms-usuarios:local ./ms-usuarios
docker build -t ms-compras:local ./ms-compras
docker build -t ms-productos:local ./ms-productos
docker build -t ms-proveedores:local ./ms-proveedores
docker build -t ms-inventarios:local ./ms-inventarios
docker build -t ms-logistica:local ./ms-logistica
docker build -t ms-analitica:local ./ms-analitica
docker build -t ms-frontend:local ./frontend
```
Construye la imagen de cada uno de los 8 servicios y la del frontend en el Docker del equipo. Tarda varios minutos la primera vez.

```bash
minikube image load ms-gateway:local
minikube image load ms-usuarios:local
minikube image load ms-compras:local
minikube image load ms-productos:local
minikube image load ms-proveedores:local
minikube image load ms-inventarios:local
minikube image load ms-logistica:local
minikube image load ms-analitica:local
minikube image load ms-frontend:local
```
Carga esas imágenes dentro de minikube para que el cluster las pueda usar.

```bash
minikube image ls | grep ms-
```
Lista las imágenes cargadas en minikube. Deben aparecer las 9 (`ms-gateway:local`, `ms-usuarios:local`, etc.).

## A3. Desplegar los manifiestos

```bash
cd k8s
```
Entra a la carpeta con los manifiestos de Kubernetes.

```bash
kubectl apply -f .
```
Aplica todos los archivos `.yaml` de la carpeta: crea la configuración común (ConfigMap + Secret),
las bases de datos (con su volumen y su init.sql) y los microservicios (con 2 o 3 réplicas cada uno) y sus Services.

```bash
kubectl get pods
```
Lista los pods. Espera a que todos estén `Running` y `READY 1/1` (MySQL tarda un poco en el primer arranque,
y algunos servicios pueden reiniciarse 1 o 2 veces mientras su base de datos termina de arrancar).

```bash
kubectl get pods -w
```
Igual que el anterior pero en vivo: se actualiza solo según cambian de estado. `Ctrl+C` para salir.

```bash
kubectl get svc
```
Lista los Services (los "nombres de red" internos: productos, productos-db, proveedores, etc.).

```bash
kubectl get deployments
```
Lista los Deployments y cuántas réplicas tiene cada uno.

## A4. Probar por el gateway

Todas las peticiones a los servicios entran por el gateway, en el puerto 30080 del cluster:

```bash
GW=http://$(minikube ip):30080
curl -s $GW/health
```
Guarda la dirección del gateway y pregunta por su salud. Debe responder estado `ok`.

Si esa IP no responde desde tu equipo (pasa en Windows y Mac), abre un túnel en otra terminal, déjalo abierto y usa
`GW=http://localhost:8080`:
```bash
kubectl port-forward svc/gateway 8080:8000
```

Iniciar sesión y guardar el token:
```bash
TOKEN=$(curl -s -X POST $GW/usuarios/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@inventarios.com","password":"Admin12345!"}' \
  | python3 -c 'import sys,json; print(json.load(sys.stdin)["access_token"])')
```

Consultar los servicios (ya traen datos de ejemplo):
```bash
curl -s $GW/productos/ -H "Authorization: Bearer $TOKEN"
curl -s $GW/proveedores/ -H "Authorization: Bearer $TOKEN"
curl -s $GW/logistica/paquetes -H "Authorization: Bearer $TOKEN"
curl -s $GW/inventarios/saldos -H "Authorization: Bearer $TOKEN"
curl -s $GW/inventarios/alertas/stock-minimo -H "Authorization: Bearer $TOKEN"
curl -s $GW/analitica/dashboard -H "Authorization: Bearer $TOKEN"
```
Las órdenes de compra y los envíos empiezan vacíos: se crean durante la demostración.

La documentación Swagger de cada servicio está en `http://<ip de minikube>:30080/<servicio>/docs`.

**Frontend:** abre en el navegador `http://<ip de minikube>:30081` (la IP la muestra `minikube ip`) y entra con el
administrador o el bodeguero. Tiene una pantalla por cada servicio y le pide todo al gateway. Si esa IP no responde desde tu
equipo, usa `kubectl port-forward svc/frontend 8081:8000` y abre `http://localhost:8081`.

## A5. Escalado (RNF05)

```bash
kubectl scale deployment/productos --replicas=4
```
Sube el servicio productos de 3 a 4 réplicas (copias que atienden en paralelo). Demuestra el escalado horizontal.

```bash
kubectl get pods -l app=productos
```
Muestra solo los pods de productos; deben verse las 4 réplicas.

```bash
kubectl scale deployment/productos --replicas=3
```
Vuelve a las 3 réplicas del manifiesto.

## A6. Comandos útiles de diagnóstico

```bash
kubectl describe pod NOMBRE_DEL_POD
```
Muestra el detalle de un pod (eventos, por qué no arranca, etc.). Copia el nombre exacto de `kubectl get pods`.

```bash
kubectl logs NOMBRE_DEL_POD
```
Muestra los logs de un pod (lo que imprime el servicio).

```bash
kubectl logs -l app=productos
```
Logs de todos los pods con la etiqueta productos (las últimas líneas de cada uno).

## A7. Bajar y apagar

```bash
kubectl delete -f .
```
Elimina del cluster todos los recursos creados desde la carpeta k8s (deployments, services, volúmenes, etc.).
Si quieres empezar con los datos de ejemplo limpios, revisa "Bajar todo" en [k8s/README.md](k8s/README.md): si minikube
se reinició desde el despliegue, los datos viejos quedan en el disco.

```bash
minikube stop
```
Apaga el cluster (conserva su contenido para la próxima vez).

```bash
minikube delete
```
Borra el cluster por completo (solo si quieres empezar de cero; hay que volver a cargar las imágenes después).

---

# PARTE B · Pruebas de rendimiento (Locust)

Requiere el sistema desplegado en minikube (Parte A). Locust corre en su propio contenedor, sin instalar nada, y entra
por el gateway. Los comandos se ejecutan desde la carpeta de la implementación (si estás en `k8s`, vuelve con `cd ..`).

**Ojo:** las pruebas crean bodegas, productos y millones de unidades. No las corras sobre el sistema que vas a mostrar;
si ya lo hiciste, vuelve a los datos de ejemplo con A7.

```bash
docker build -t locust-pruebas ./pruebas_rendimiento
```
Construye la imagen de Locust (solo la primera vez).

```bash
docker run --rm locust-pruebas --lista
```
Muestra la tabla de las 45 pruebas (15 por integrante) sin ejecutar nada.

```bash
docker run --rm --network minikube -v "$PWD/pruebas_rendimiento/resultados:/pruebas/resultados" \
  locust-pruebas --host http://$(minikube ip):30080 --integrante 3 --rapido
```
Corre las 15 pruebas del integrante 3 pero cortas (30 s cada una), solo para comprobar que funcionan.

```bash
docker run --rm --network minikube -v "$PWD/pruebas_rendimiento/resultados:/pruebas/resultados" \
  locust-pruebas --host http://$(minikube ip):30080 --integrante 3
```
Corre las 15 pruebas del integrante 3 completas, con las duraciones reales del documento (~40 min).
Genera la evidencia en `pruebas_rendimiento/resultados/integrante3/`: un HTML con gráficas por prueba, CSV y un
`resumen.md` con las métricas (p95, fallos, etc.) y la columna Cumple SÍ/NO (criterio RNF06: p95 < 2000 ms y fallos ≤ 1%).
Los resultados definitivos ya están en `pruebas_rendimiento/resultados/<Nombre>/`.

```bash
docker run --rm --network minikube -v "$PWD/pruebas_rendimiento/resultados:/pruebas/resultados" \
  locust-pruebas --host http://$(minikube ip):30080 --solo P31 P44
```
Corre solo algunas pruebas por su identificador. Más detalles en [pruebas_rendimiento/readme](pruebas_rendimiento/readme).

---

# Resumen rápido (el ciclo mínimo para la demo)

```bash
minikube start
cd "3.Implementación e Integración"
# construir y cargar las 9 imágenes (ver A2; solo la primera vez o si cambió el código)
cd k8s
kubectl apply -f .
kubectl get pods -w
curl -s http://$(minikube ip):30080/health
# login + consultas (ver A4)
minikube stop
```
