# Despliegue en Kubernetes (minikube)

Manifiestos de Kubernetes del Sistema de Gestion de Inventarios.
Docker Compose se mantiene para desarrollo local; Kubernetes es la orquestacion de la Entrega 4 (RNF04).

## Plantilla de referencia: servicio `productos`

Esta carpeta contiene **un servicio completo y funcional** (`productos` + su base de datos MySQL)
como patron para que cada integrante replique los suyos. Un archivo por objeto de Kubernetes
(deployment y service por separado), igual que el estilo visto en clase.

| Archivo | Objeto | Para que sirve |
|---|---|---|
| `config.yaml` | ConfigMap + Secret | Configuracion y secretos comunes (token, contrasenas, JWT). Se aplica una vez; lo usan todos. |
| `productos-db-deployment.yaml` | ConfigMap + PVC + Deployment | Base de datos MySQL: el init.sql, el volumen persistente y el pod de MySQL. |
| `productos-db-service.yaml` | Service | Nombre DNS `productos-db` para que el servicio se conecte a la BD. |
| `productos-deployment.yaml` | Deployment | El microservicio Flask (2 replicas). |
| `productos-service.yaml` | Service | Nombre DNS `productos` (ClusterIP) para el gateway y otros servicios. |

## Como replicar para otro servicio

1. Copia los 4 archivos `productos-*` y cambia `productos` por el nombre del servicio
   (`proveedores`, `logistica`, `inventarios`, ...) en nombres, labels y selectores.
2. En `*-db-deployment.yaml`, pega el `init.sql` del servicio dentro del ConfigMap `*-db-init`
   y ajusta `DB_NAME`.
3. En `*-deployment.yaml`, ajusta las variables (`DB_NAME`, URLs a otros servicios, etc.)
   segun el `docker-compose.yml` de ese servicio.
4. `config.yaml` ya sirve para todos; no hay que duplicarlo.

## Levantar (minikube)

```bash
# 1) Arrancar el cluster
minikube start

# 2) Construir la imagen en el host y cargarla en minikube
#    (minikube usa containerd: NO uses "docker build" dentro de minikube docker-env)
docker build -t ms-productos:local ../ms-productos
minikube image load ms-productos:local

# 3) Aplicar los manifiestos (toda la carpeta de una vez)
kubectl apply -f .

# 4) Ver que todo quede Running
kubectl get pods -w
```

## Probar

```bash
# Reenviar el puerto del servicio al host
kubectl port-forward svc/productos 8000:8000

# En otra terminal (productos exige X-Service-Token, igual que detras del gateway)
curl -s localhost:8000/health
curl -s localhost:8000/ -H "X-Service-Token: mi-token-super-secreto"
```

En el sistema completo, productos NO se expone directamente: entra por el gateway.
Este `port-forward` es solo para probar la plantilla de forma aislada.

## Escalado (RNF05)

```bash
kubectl scale deployment/productos --replicas=4
kubectl get pods -l app=productos
```

## Bajar todo

```bash
kubectl delete -f .
```

## Usuarios, Compras y Gateway

Mismo patron que la plantilla (`*-deployment`, `*-service`, `*-db-*`), con estas diferencias:

- `usuarios-db` y `compras-db` no llevan `init.sql`: cada servicio crea sus tablas al arrancar.
- `usuarios` y `compras` se conectan con `DATABASE_URL`, armada con la contrasena del Secret.
- `config.yaml` agrega `ADMIN_PASSWORD` para el administrador inicial.
- `gateway` no tiene base de datos y es el unico Service expuesto (NodePort 30080).

```bash
# Construir y cargar las imagenes (desde esta carpeta)
for s in usuarios compras gateway; do
  docker build -t ms-$s:local ../ms-$s && minikube image load ms-$s:local
done

kubectl apply -f .
kubectl get pods -w

# Entrar al sistema por el gateway
kubectl port-forward svc/gateway 8080:8000

# En otra terminal
curl -s localhost:8080/health
curl -s -X POST localhost:8080/usuarios/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"admin@inventarios.com","password":"Admin12345!"}'
```

`kubectl apply -f .` aplica toda la carpeta, asi que tambien necesita cargadas las imagenes de
`productos`, `proveedores`, `logistica`, `inventarios` y `analitica`.

## Inventarios y Analitica

Mismo patron que la plantilla (`*-deployment`, `*-service`, `*-db-*`), con estas diferencias:

- `inventarios-db` y `analitica-db` llevan una copia de su `init.sql` en el ConfigMap `*-db-init`
  (si cambia el `init.sql` del servicio, hay que actualizar esa copia).
- `inventarios` tiene `VALIDAR_PRODUCTO=true`: antes de registrar un movimiento pregunta a `productos`
  si el producto existe, y luego publica los eventos `movimiento.registrado` y `stock.bajo` en `analitica`.
- `analitica` consulta a `inventarios` y `productos` para los reportes y el dashboard.

```bash
# Construir y cargar las imagenes (desde esta carpeta)
for s in inventarios analitica; do
  docker build -t ms-$s:local ../ms-$s && minikube image load ms-$s:local
done

kubectl apply -f .
kubectl get pods -l app=inventarios
kubectl get pods -l app=analitica
```

Para probar que estan conectados, con el `port-forward` del gateway y un token del login:
```bash
curl -s localhost:8080/inventarios/bodegas -H "Authorization: Bearer $TOKEN"
curl -s localhost:8080/analitica/indicadores -H "Authorization: Bearer $TOKEN"
```
Al registrar una SALIDA en `/inventarios/movimientos`, el indicador `ROTACION_INVENTARIO` de analitica sube.

### Escalado de inventarios (RNF05)

Inventarios es el servicio de consulta de stock, el de mayor carga, y se escala por separado sin tocar
los demas. El Service `inventarios` reparte las peticiones entre todas las replicas.

```bash
kubectl scale deployment/inventarios --replicas=4    # subir a 4 replicas
kubectl get pods -l app=inventarios                  # ver las 4 en Running
kubectl scale deployment/inventarios --replicas=2    # volver a las 2 del manifiesto
```
`kubectl scale` cambia las replicas mientras el cluster esta corriendo; si se vuelve a hacer
`kubectl apply -f .`, se usan las del manifiesto (`replicas: 2`).
