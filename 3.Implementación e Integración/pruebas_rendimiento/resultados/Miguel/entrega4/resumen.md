# Resumen de pruebas de rendimiento

Criterio: p95 < 2000 ms y fallos ≤ 1.0 % (RNF06).

## Integrante 2 · Inventarios y Analítica

| ID | Escenario | Tipo | Usuarios | Peticiones | Fallos % | RPS | Mediana ms | p95 ms | p99 ms | Máx ms | Cumple |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|:--:|
| P16 | Consulta de saldos y alertas | Carga normal | 20 | 2318 | 0.0 | 19.5 | 19 | 24 | 32 | 106 | SÍ |
| P17 | Consulta de bodegas y movimientos | Carga normal | 20 | 2280 | 0.0 | 19.1 | 19 | 23 | 28 | 38 | SÍ |
| P18 | Definir stock mínimo y consultar alertas | Carga normal | 20 | 2275 | 0.0 | 19.1 | 29 | 44 | 51 | 115 | SÍ |
| P19 | Movimientos de ENTRADA | Carga normal | 20 | 2235 | 0.0 | 18.8 | 56 | 73 | 82 | 107 | SÍ |
| P20 | Movimientos de SALIDA | Carga normal | 20 | 2246 | 0.0 | 18.9 | 58 | 74 | 84 | 143 | SÍ |
| P21 | Traslados entre bodegas | Carga normal | 20 | 2252 | 0.0 | 18.9 | 58 | 75 | 83 | 109 | SÍ |
| P22 | Consulta de indicadores (Analítica) | Carga normal | 20 | 2314 | 0.0 | 19.4 | 19 | 24 | 28 | 47 | SÍ |
| P23 | Reportes de inventario JSON y CSV | Carga normal | 10 | 1140 | 0.0 | 9.6 | 33 | 38 | 42 | 53 | SÍ |
| P24 | Recepción de eventos (Analítica) | Carga normal | 30 | 3438 | 0.0 | 28.9 | 22 | 35 | 43 | 230 | SÍ |
| P25 | Consulta de saldos con carga pico | Carga pico | 100 | 17331 | 0.0 | 96.7 | 19 | 35 | 48 | 148 | SÍ |
| P26 | Movimientos mixtos con carga pico | Carga pico | 80 | 23964 | 0.0 | 133.7 | 70 | 220 | 350 | 744 | SÍ |
| P27 | Recepción de eventos con carga pico | Carga pico | 150 | 25747 | 0.0 | 143.7 | 23 | 42 | 57 | 188 | SÍ |
| P28 | Reportes de inventario con carga pico | Carga pico | 60 | 10125 | 0.0 | 56.5 | 41 | 60 | 85 | 121 | SÍ |
| P29 | Estrés de movimientos concurrentes | Estrés | 200 | 31758 | 0.0 | 132.6 | 960 | 1600 | 1800 | 2453 | SÍ |
| P30 | Estrés de lectura Inventarios + Analítica | Estrés | 300 | 75215 | 0.0 | 314.0 | 380 | 840 | 950 | 1176 | SÍ |
