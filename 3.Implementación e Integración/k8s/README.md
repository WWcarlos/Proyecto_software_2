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
