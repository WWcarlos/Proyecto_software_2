# Guía de ejecución para la sustentación

Ciclo completo para levantar y probar el Sistema de Gestión de Inventarios, desde lo más básico
hasta el despliegue en Kubernetes. Cada comando lleva una explicación de qué hace.

Todas las peticiones externas entran por el **API Gateway** en `http://localhost:8080`, que es el
único punto de entrada del sistema.

- Credenciales del admin (sembrado automáticamente): `admin@inventarios.com` / `Admin12345!`
- Token entre servicios: `mi-token-super-secreto` (valor por defecto)

Hay dos formas de ejecutar el sistema:
- **Parte A — Docker Compose:** rápido, para desarrollo y para las pruebas de rendimiento.
- **Parte B — Kubernetes (minikube):** la orquestación de la Entrega 4.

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
docker compose version
```
Confirma que el plugin de Docker Compose está disponible.

```bash
git status
```
Muestra en qué rama estás y si hay cambios sin guardar. Úsalo para verificar que trabajas sobre la rama correcta.

```bash
git pull
```
Trae los últimos cambios del repositorio antes de empezar, para tener la versión más reciente del equipo.

---

# PARTE A · Ejecutar con Docker Compose

## A1. Preparar variables de entorno

```bash
cp .env.example .env
```
Crea el archivo `.env` (con secretos y credenciales) a partir de la plantilla. El `.env` no se sube a GitHub.
Sin este archivo, el compose usa valores por defecto igualmente, pero es la forma correcta.

```bash
cat .env
```
Muestra los valores cargados: el admin es `admin@inventarios.com` / `Admin12345!`.

## A2. Levantar todo el sistema

```bash
docker compose up --build
```
Construye las imágenes de los 8 servicios y levanta los 15 contenedores (8 microservicios + 7 bases de datos MySQL).
La primera vez tarda varios minutos (descarga MySQL y Python). Deja esta terminal abierta: muestra los logs.

Para levantarlo en segundo plano (y seguir usando la terminal):
```bash
docker compose up --build -d
```
La `-d` ("detached") lo ejecuta en segundo plano.

## A3. Verificar que está arriba

```bash
docker compose ps
```
Lista los contenedores y su estado. Todos deben aparecer como `running` y los que tienen healthcheck como `healthy`.

```bash
curl -s localhost:8080/health
```
Pregunta por la salud del gateway. Debe responder con estado `ok`. Si falla, el sistema aún no terminó de levantar.

## A4. Probar los endpoints por el gateway

```bash
curl -s -X POST localhost:8080/usuarios/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@inventarios.com","password":"Admin12345!"}'
```
Inicia sesión como admin. Devuelve un `access_token` (JWT) que se usa en las demás peticiones.

Para guardar el token en una variable automáticamente:
```bash
TOKEN=$(curl -s -X POST localhost:8080/usuarios/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@inventarios.com","password":"Admin12345!"}' \
  | python3 -c 'import sys,json; print(json.load(sys.stdin)["access_token"])')
echo "$TOKEN"
```
El `echo` confirma que el token no está vacío.

Consultas a los servicios (todas con el token en la cabecera `Authorization`):
```bash
curl -s localhost:8080/productos/   -H "Authorization: Bearer $TOKEN"
```
Lista los productos. Es el servicio del integrante 3.

```bash
curl -s localhost:8080/proveedores/ -H "Authorization: Bearer $TOKEN"
```
Lista los proveedores.

```bash
curl -s localhost:8080/logistica/envios -H "Authorization: Bearer $TOKEN"
```
Lista los envíos de logística.

```bash
curl -s localhost:8080/inventarios/saldos -H "Authorization: Bearer $TOKEN"
```
Consulta los saldos de inventario (servicio del integrante 2).

```bash
curl -s localhost:8080/compras/ordenes -H "Authorization: Bearer $TOKEN"
```
Lista las órdenes de compra (servicio del integrante 1).

Documentación Swagger de cada servicio (abrir en el navegador):
```
http://localhost:8080/productos/docs
http://localhost:8080/proveedores/docs
http://localhost:8080/logistica/docs
http://localhost:8080/inventarios/docs
http://localhost:8080/analitica/docs
```

## A5. Comandos útiles mientras corre

```bash
docker compose logs -f gateway
```
Muestra en vivo los logs del gateway (cambia `gateway` por otro servicio). `Ctrl+C` para salir del visor.

```bash
docker compose logs productos
```
Logs de un servicio concreto (sin seguimiento en vivo).

```bash
docker stats
```
Uso de CPU y memoria de cada contenedor en tiempo real. Útil para mostrar carga durante las pruebas.

## A6. Apagar

```bash
docker compose down
```
Detiene y elimina los contenedores, pero **conserva** los datos de las bases (volúmenes).

```bash
docker compose down -v
```
Igual que el anterior pero **borra también los volúmenes**: las bases quedan vacías y al volver a levantar
se recrean desde los `init.sql` (datos de ejemplo limpios). Útil para empezar de cero antes de medir rendimiento.

---

# PARTE B · Pruebas de rendimiento (Locust)

Requiere el sistema levantado (Parte A) y respondiendo en `http://localhost:8080`.

```bash
cd pruebas_rendimiento
```
Entra a la carpeta de las pruebas.

```bash
python3 -m venv .venv
```
Crea un entorno virtual de Python aislado (para no mezclar dependencias con el sistema).

```bash
source .venv/bin/activate
```
Activa el entorno. El prompt mostrará `(.venv)`. A partir de aquí `python` y `pip` apuntan al entorno.

```bash
pip install -r requirements.txt
```
Instala Locust (la herramienta de pruebas de carga).

```bash
python ejecutar_pruebas.py --lista
```
Muestra la tabla de las 45 pruebas (15 por integrante) sin ejecutar nada.

```bash
python ejecutar_pruebas.py --integrante 3 --rapido
```
Corre las 15 pruebas del integrante 3 pero cortas (30 s cada una), solo para comprobar que funcionan.

```bash
python ejecutar_pruebas.py --integrante 3
```
Corre las 15 pruebas del integrante 3 completas, con las duraciones reales del documento (~40 min).
Genera la evidencia en `resultados/integrante3/`: un HTML con gráficas por prueba, CSV y un `resumen.md`
con las métricas (p95, fallos, etc.) y la columna Cumple SÍ/NO (criterio RNF06: p95 < 2000 ms y fallos ≤ 1%).

```bash
python ejecutar_pruebas.py --solo P31 P44
```
Corre solo algunas pruebas por su identificador.

Interfaz gráfica de Locust (en el navegador), para una prueba concreta:
```bash
locust -f locustfile.py --host http://localhost:8080 ProductosLectura
```
Luego abrir `http://localhost:8089`, poner número de usuarios y velocidad, y pulsar Start.
`ProductosLectura` es el nombre de la clase del escenario; se puede cambiar por otro.

```bash
deactivate
```
Sale del entorno virtual cuando termines.

---

# PARTE C · Ejecutar con Kubernetes (minikube)

Kubernetes es la orquestación de la Entrega 4 (RNF04). Docker Compose solo es apoyo local.

## C1. Arrancar el cluster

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

## C2. Construir y cargar las imágenes

Importante: minikube usa el runtime **containerd**, así que NO se puede usar `docker build` dentro de
`minikube docker-env`. Se construye en el Docker del equipo y luego se carga en minikube.

```bash
docker build -t ms-productos:local ./ms-productos
```
Construye la imagen del servicio productos en el Docker del equipo.

```bash
minikube image load ms-productos:local
```
Carga esa imagen dentro de minikube para que el cluster la pueda usar.

Repetir para los otros dos servicios del integrante 3:
```bash
docker build -t ms-proveedores:local ./ms-proveedores
minikube image load ms-proveedores:local
docker build -t ms-logistica:local ./ms-logistica
minikube image load ms-logistica:local
```

```bash
minikube image ls | grep ms-
```
Lista las imágenes cargadas en minikube. Deben aparecer `ms-productos:local`, `ms-proveedores:local` y `ms-logistica:local`.

## C3. Desplegar los manifiestos

```bash
cd k8s
```
Entra a la carpeta con los manifiestos de Kubernetes.

```bash
kubectl apply -f .
```
Aplica todos los archivos `.yaml` de la carpeta: crea la configuración común (ConfigMap + Secret),
las bases de datos (con su volumen y su init.sql) y los microservicios (con 2 réplicas cada uno) y sus Services.

```bash
kubectl get pods
```
Lista los pods. Espera a que todos estén `Running` y `READY 1/1` (MySQL tarda un poco en el primer arranque).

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

## C4. Probar un servicio

Como los servicios son internos (ClusterIP), se reenvía su puerto al equipo para probarlos de forma aislada.

```bash
kubectl port-forward svc/productos 8000:8000
```
Conecta el puerto 8000 del equipo con el Service productos del cluster.
Este comando se queda ocupando la terminal mientras el túnel está abierto; deja esa terminal abierta.

En OTRA terminal:
```bash
curl -s localhost:8000/health
```
Salud del servicio productos. Debe responder estado `ok`.

```bash
curl -s localhost:8000/ -H "X-Service-Token: mi-token-super-secreto"
```
Lista los productos leídos de su base de datos MySQL. Dentro del cluster los servicios se autentican
con el token de servicio en la cabecera `X-Service-Token`.

Para probar los otros dos (cada uno en su propio port-forward):
```bash
kubectl port-forward svc/proveedores 8001:8000
# en otra terminal:
curl -s localhost:8001/health
curl -s localhost:8001/ -H "X-Service-Token: mi-token-super-secreto"
```
```bash
kubectl port-forward svc/logistica 8002:8000
# en otra terminal:
curl -s localhost:8002/health
curl -s localhost:8002/clientes -H "X-Service-Token: mi-token-super-secreto"
```
Para cerrar un port-forward, `Ctrl+C` en su terminal.

## C5. Escalado (RNF05)

```bash
kubectl scale deployment/productos --replicas=4
```
Sube el servicio productos de 2 a 4 réplicas (copias que atienden en paralelo). Demuestra el escalado horizontal.

```bash
kubectl get pods -l app=productos
```
Muestra solo los pods de productos; deben verse las 4 réplicas.

```bash
kubectl scale deployment/productos --replicas=2
```
Vuelve a 2 réplicas.

## C6. Comandos útiles de diagnóstico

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
Logs de todos los pods con la etiqueta productos.

## C7. Bajar y apagar

```bash
kubectl delete -f .
```
Elimina del cluster todos los recursos creados desde la carpeta k8s (deployments, services, configmaps, etc.).

```bash
minikube stop
```
Apaga el cluster (conserva su contenido para la próxima vez).

```bash
minikube delete
```
Borra el cluster por completo (solo si quieres empezar de cero; hay que volver a cargar las imágenes después).

---

# Resumen rápido (el ciclo mínimo para la demo)

**Docker Compose:**
```bash
cd "3.Implementación e Integración"
cp .env.example .env
docker compose up --build -d
curl -s localhost:8080/health
# login + consultas (ver A4)
docker compose down
```

**Kubernetes:**
```bash
minikube start
cd "3.Implementación e Integración"
docker build -t ms-productos:local ./ms-productos && minikube image load ms-productos:local
docker build -t ms-proveedores:local ./ms-proveedores && minikube image load ms-proveedores:local
docker build -t ms-logistica:local ./ms-logistica && minikube image load ms-logistica:local
cd k8s
kubectl apply -f .
kubectl get pods -w
# probar con port-forward (ver C4)
kubectl delete -f .
minikube stop
```
