# Resumen de pruebas de rendimiento

Criterio: p95 < 2000 ms y fallos ≤ 1.0 % (RNF06).

## Integrante 3 · Productos, Proveedores y Logística

| ID | Escenario | Tipo | Usuarios | Peticiones | Fallos % | RPS | Mediana ms | p95 ms | p99 ms | Máx ms | Cumple |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|:--:|
| P31 | Listado de productos, categorías y unidades | Carga normal | 20 | 2313 | 0.0 | 19.4 | 17 | 21 | 26 | 43 | SÍ |
| P32 | Detalle y búsqueda de productos | Carga normal | 20 | 2330 | 0.0 | 19.6 | 17 | 21 | 24 | 42 | SÍ |
| P33 | Creación de productos | Carga normal | 20 | 2311 | 0.0 | 19.4 | 19 | 23 | 26 | 48 | SÍ |
| P34 | Actualización de productos | Carga normal | 20 | 2316 | 0.0 | 19.5 | 19 | 24 | 29 | 50 | SÍ |
| P35 | Consulta de proveedores | Carga normal | 20 | 2317 | 0.0 | 19.5 | 16 | 20 | 23 | 33 | SÍ |
| P36 | Crear, actualizar y desactivar proveedores | Carga normal | 20 | 6630 | 0.0 | 55.7 | 18 | 28 | 32 | 67 | SÍ |
| P37 | Consulta de clientes, paquetes y envíos | Carga normal | 20 | 2295 | 0.0 | 19.3 | 16 | 21 | 25 | 41 | SÍ |
| P38 | Creación de envíos | Carga normal | 30 | 9793 | 0.0 | 82.2 | 19 | 37 | 67 | 1065 | SÍ |
| P39 | Ciclo de vida completo de un envío | Carga normal | 20 | 15183 | 0.0 | 84.7 | 18 | 32 | 45 | 162 | SÍ |
| P40 | Listado de productos con carga pico | Carga pico | 100 | 17436 | 0.0 | 97.3 | 16 | 22 | 32 | 107 | SÍ |
| P41 | Consulta de proveedores con carga pico | Carga pico | 100 | 17163 | 0.0 | 95.8 | 28 | 70 | 110 | 291 | SÍ |
| P42 | Creación de envíos con carga pico | Carga pico | 80 | 38139 | 0.0 | 212.8 | 31 | 75 | 120 | 218 | SÍ |
| P43 | Envíos con insumos (Logística → Inventarios) | Carga pico | 50 | 16491 | 0.0 | 92.1 | 31 | 62 | 83 | 187 | SÍ |
| P44 | Estrés de creación de productos | Estrés | 150 | 25716 | 0.0 | 143.5 | 18 | 31 | 51 | 166 | SÍ |
| P45 | Estrés mixto: lectura 80 % + escritura 20 % | Estrés | 300 | 15751 | 0.0 | 52.6 | 5000 | 7200 | 8100 | 9698 | NO |
