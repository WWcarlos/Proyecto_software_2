# Resumen de pruebas de rendimiento

Criterio: p95 < 2000 ms y fallos ≤ 1.0 % (RNF06).

## Integrante 3 · Productos, Proveedores y Logística

| ID | Escenario | Tipo | Usuarios | Peticiones | Fallos % | RPS | Mediana ms | p95 ms | p99 ms | Máx ms | Cumple |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|:--:|
| P31 | Listado de productos, categorías y unidades | Carga normal | 20 | 2339 | 0.0 | 19.6 | 17 | 20 | 26 | 42 | SÍ |
| P32 | Detalle y búsqueda de productos | Carga normal | 20 | 2328 | 0.0 | 19.6 | 17 | 20 | 24 | 49 | SÍ |
| P33 | Creación de productos | Carga normal | 20 | 2293 | 0.0 | 19.3 | 19 | 27 | 50 | 68 | SÍ |
| P34 | Actualización de productos | Carga normal | 20 | 2333 | 0.0 | 19.6 | 19 | 40 | 54 | 74 | SÍ |
| P35 | Consulta de proveedores | Carga normal | 20 | 2319 | 0.0 | 19.5 | 16 | 20 | 26 | 31 | SÍ |
| P36 | Crear, actualizar y desactivar proveedores | Carga normal | 20 | 6645 | 0.0 | 55.8 | 19 | 31 | 42 | 84 | SÍ |
| P37 | Consulta de clientes, paquetes y envíos | Carga normal | 20 | 2315 | 0.0 | 19.4 | 16 | 20 | 25 | 41 | SÍ |
| P38 | Creación de envíos | Carga normal | 30 | 9810 | 0.0 | 82.4 | 21 | 41 | 52 | 133 | SÍ |
| P39 | Ciclo de vida completo de un envío | Carga normal | 20 | 15051 | 0.0 | 84.0 | 19 | 34 | 46 | 137 | SÍ |
| P40 | Listado de productos con carga pico | Carga pico | 100 | 17396 | 0.0 | 97.1 | 17 | 24 | 41 | 150 | SÍ |
| P41 | Consulta de proveedores con carga pico | Carga pico | 100 | 17214 | 0.0 | 96.1 | 28 | 49 | 77 | 170 | SÍ |
| P42 | Creación de envíos con carga pico | Carga pico | 80 | 37893 | 0.0 | 211.4 | 36 | 79 | 110 | 220 | SÍ |
| P43 | Envíos con insumos (Logística → Inventarios) | Carga pico | 50 | 16484 | 0.01 | 92.0 | 32 | 65 | 89 | 167 | SÍ |
| P44 | Estrés de creación de productos | Estrés | 150 | 25667 | 0.01 | 143.2 | 19 | 34 | 60 | 140 | SÍ |
| P45 | Estrés mixto: lectura 80 % + escritura 20 % | Estrés | 300 | 28327 | 0.0 | 94.5 | 2500 | 4400 | 5500 | 7467 | NO |
