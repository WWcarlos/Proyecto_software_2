# Despliegue en Kubernetes (minikube)

Manifiestos de Kubernetes del Sistema de Gestion de Inventarios.
Kubernetes es la orquestacion del sistema (RNF04). La version con Docker Compose quedo en la rama `Contenedores`.

## Archivos

Cada microservicio tiene sus propios archivos, un objeto de Kubernetes por archivo (deployment y service por
separado), igual que el estilo visto en clase:

| Archivo | Objeto | Para que sirve |
|---|---|---|
| `config.yaml` | ConfigMap + Secret | Configuracion y secretos comunes (token, contrasenas, JWT). Lo usan todos. |
| `<servicio>-deployment.yaml` | Deployment | El microservicio Flask con sus replicas, variables y recursos. |
| `<servicio>-service.yaml` | Service | Nombre DNS `<servicio>` (ClusterIP) para el gateway y los otros servicios. |
| `<servicio>-db-deployment.yaml` | ConfigMap + PVC + Deployment | Base de datos MySQL: el init.sql (si tiene), el volumen persistente y el pod. |
| `<servicio>-db-service.yaml` | Service | Nombre DNS `<servicio>-db` para que el servicio se conecte a su BD. |

Servicios: `gateway` (sin BD), `usuarios`, `compras`, `productos`, `proveedores`, `inventarios`, `logistica`
y `analitica`. Ademas, `frontend` (sin BD): paginas web servidas con nginx.

## Levantar todo

```bash
# 1) Arrancar el cluster
minikube start

# 2) Construir las imagenes en el host y cargarlas en minikube (desde esta carpeta)
#    (minikube usa containerd: NO uses "docker build" dentro de minikube docker-env)
docker build -t ms-gateway:local ../ms-gateway
docker build -t ms-usuarios:local ../ms-usuarios
docker build -t ms-compras:local ../ms-compras
docker build -t ms-productos:local ../ms-productos
docker build -t ms-proveedores:local ../ms-proveedores
docker build -t ms-inventarios:local ../ms-inventarios
docker build -t ms-logistica:local ../ms-logistica
docker build -t ms-analitica:local ../ms-analitica
docker build -t ms-frontend:local ../frontend

minikube image load ms-gateway:local
minikube image load ms-usuarios:local
minikube image load ms-compras:local
minikube image load ms-productos:local
minikube image load ms-proveedores:local
minikube image load ms-inventarios:local
minikube image load ms-logistica:local
minikube image load ms-analitica:local
minikube image load ms-frontend:local

# 3) Aplicar todos los manifiestos de una vez
kubectl apply -f .

# 4) Esperar a que todo quede Running (usuarios y compras pueden reiniciarse 1 o 2 veces mientras arranca su BD)
kubectl get pods -w
```

## Probar por el gateway

El gateway (NodePort 30080) es la unica entrada a los microservicios, que solo se alcanzan dentro del cluster.
El frontend se abre en el NodePort 30081 y reenvia sus peticiones al gateway.

```bash
kubectl port-forward svc/gateway 8080:8000

# En otra terminal
curl -s localhost:8080/health
curl -s -X POST localhost:8080/usuarios/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"admin@inventarios.com","password":"Admin12345!"}'

# Con el access_token del login
curl -s localhost:8080/inventarios/bodegas -H "Authorization: Bearer $TOKEN"
curl -s localhost:8080/analitica/indicadores -H "Authorization: Bearer $TOKEN"
```
Al registrar una SALIDA en `/inventarios/movimientos`, el indicador `ROTACION_INVENTARIO` de analitica sube.

## Detalles por servicio

Todos siguen el mismo patron, con estas diferencias:

- `gateway` no tiene base de datos. El y `frontend` son los unicos Services tipo NodePort.
- `usuarios-db` y `compras-db` no llevan `init.sql`: cada servicio crea sus tablas al arrancar.
  `usuarios` y `compras` se conectan con `DATABASE_URL`, armada con la contrasena del Secret.
- `config.yaml` incluye `ADMIN_PASSWORD` y `BODEGUERO_PASSWORD` para los dos usuarios iniciales (los usa `usuarios`).
- Las demas BD llevan una copia de su `init.sql` en el ConfigMap `<servicio>-db-init`
  (si cambia el `init.sql` del servicio, hay que actualizar esa copia).
- `inventarios` tiene `VALIDAR_PRODUCTO=true`: antes de registrar un movimiento pregunta a `productos`
  si el producto existe, y luego publica los eventos `movimiento.registrado` y `stock.bajo` en `analitica`.
- `analitica` consulta a `inventarios` y `productos` para los reportes y el dashboard.
- `logistica` usa `INVENTARIOS_MODE=http` para descontar el stock en `inventarios` y publica `envio.creado`.

## Escalado (RNF05)

Cada servicio se escala por separado sin tocar los demas; su Service reparte las peticiones entre todas las
replicas. Ejemplo con inventarios, el servicio de consulta de stock:

```bash
kubectl scale deployment/inventarios --replicas=4    # subir a 4 replicas
kubectl get pods -l app=inventarios                  # ver las 4 en Running
kubectl scale deployment/inventarios --replicas=3    # volver a las 3 del manifiesto
```
`kubectl scale` cambia las replicas mientras el cluster esta corriendo; si se vuelve a hacer
`kubectl apply -f .`, se usan las del manifiesto.

## Distribucion de recursos

Al principio todos los microservicios tenian lo mismo (2 replicas, CPU 50m pedida / 500m de limite). En las
pruebas de carga pico y estres (Locust) el gateway llegaba a su limite de CPU, `/health` tardaba mas de 1 s y
la `livenessProbe` (que por defecto espera 1 s) lo reiniciaba: las 2 replicas a la vez, y el sistema dejaba de
responder unos segundos. Por eso se repartio segun la carga de cada servicio:

| Servicio | Replicas | CPU pedida / limite | Por que |
|---|---|---|---|
| gateway | 3 | 200m / 1 | todas las peticiones pasan por el |
| inventarios | 3 | 100m / 1 | consulta de stock, el de mayor carga (RNF05) |
| analitica | 2 | 100m / 1 | reportes y dashboard pesados |
| usuarios | 2 | 50m / 1 | el login (bcrypt) gasta mucha CPU |
| compras | 3 | 100m / 1 | listado de órdenes paginado y pruebas de carga pico |
| productos, proveedores, logistica | 3 | 100m / 1 | más capacidad bajo carga |
| frontend | 2 | 50m / 500m | solo entrega archivos y reenvia al gateway |
| bases de datos | 1 | sin limites | para no frenar las consultas |

- La memoria es igual para todos (64Mi pedida / 256Mi de limite).
- Todos los microservicios y el frontend tienen `timeoutSeconds: 5` y `failureThreshold: 6` en la `livenessProbe`: con carga,
  `/health` puede tardar mas de 1 s y eso no significa que el servicio este colgado. Solo se reinicia si `/health`
  no responde durante 1 minuto seguido (6 intentos cada 10 s).
- `GET /inventarios/movimientos` esta paginado (`page`, `size`; 50 por defecto, maximo 100). Sin paginar devolvia
  todos los movimientos y, con 300 usuarios, el gateway pasaba su limite de 256Mi y Kubernetes lo mataba (OOMKilled).
- Lo pedido (`requests`) suma 2,5 nucleos en total, asi que el sistema arranca aunque minikube tenga solo 4 CPU;
  los limites son solo topes.

## Bajar todo

```bash
kubectl delete -f .     # borra todo, incluidos los volumenes (PVC)
kubectl get pv          # si dice "No resources found", los datos tambien se borraron
```

**Si aparecen volumenes en estado `Released`**, los datos siguen en el disco: minikube solo borra los volumenes creados
desde su ultimo arranque. Si se vuelve a desplegar asi, aparecen los datos viejos y no se carga el `init.sql`.
Para borrarlos a mano (**borra los datos de todas las bases del cluster**), despues del `kubectl delete -f .`:

```bash
kubectl delete pv --all
minikube ssh -- "sudo rm -rf /tmp/hostpath-provisioner/default"
```

Al volver a hacer `kubectl apply -f .`, las bases se crean de nuevo con los datos de ejemplo.
