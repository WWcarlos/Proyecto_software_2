# Resumen de pruebas de rendimiento

Criterio: p95 < 2000 ms y fallos ≤ 1.0 % (RNF06).

## Integrante 1 · Gateway, Usuarios y Compras

| ID | Escenario | Tipo | Usuarios | Peticiones | Fallos % | RPS | Mediana ms | p95 ms | p99 ms | Máx ms | Cumple |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|:--:|
| P09 | Gateway con token: lecturas a 4 servicios | Carga pico | 150 | 4382 | 0.0 | 150.8 | 350 | 780 | 960 | 1095 | SÍ |
| P11 | Consulta de órdenes con carga pico | Carga pico | 100 | 2532 | 0.0 | 87.3 | 44 | 190 | 300 | 450 | SÍ |
