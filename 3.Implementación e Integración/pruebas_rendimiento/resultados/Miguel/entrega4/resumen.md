# Resumen de pruebas de rendimiento

Criterio: p95 < 2000 ms y fallos ≤ 1.0 % (RNF06).

## Integrante 2 · Inventarios y Analítica

| ID | Escenario | Tipo | Usuarios | Peticiones | Fallos % | RPS | Mediana ms | p95 ms | p99 ms | Máx ms | Cumple |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|:--:|
| P16 | Consulta de saldos y alertas | Carga normal | 20 | 2264 | 0.0 | 19.0 | 33 | 40 | 45 | 66 | SÍ |
| P17 | Consulta de bodegas y movimientos | Carga normal | 20 | 2273 | 0.0 | 19.1 | 35 | 53 | 58 | 77 | SÍ |
| P18 | Definir stock mínimo y consultar alertas | Carga normal | 20 | 2199 | 0.0 | 18.5 | 63 | 260 | 450 | 780 | SÍ |
| P19 | Movimientos de ENTRADA | Carga normal | 20 | 2125 | 0.0 | 17.8 | 110 | 140 | 170 | 256 | SÍ |
| P20 | Movimientos de SALIDA | Carga normal | 20 | 2121 | 0.0 | 17.8 | 110 | 150 | 190 | 409 | SÍ |
| P21 | Traslados entre bodegas | Carga normal | 20 | 2073 | 0.0 | 17.4 | 110 | 330 | 550 | 835 | SÍ |
| P22 | Consulta de indicadores (Analítica) | Carga normal | 20 | 2278 | 0.0 | 19.1 | 33 | 39 | 43 | 55 | SÍ |
| P23 | Reportes de inventario JSON y CSV | Carga normal | 10 | 1069 | 0.0 | 9.0 | 73 | 99 | 110 | 114 | SÍ |
| P24 | Recepción de eventos (Analítica) | Carga normal | 30 | 3328 | 0.0 | 27.9 | 43 | 94 | 180 | 367 | SÍ |
| P25 | Consulta de saldos con carga pico | Carga pico | 100 | 17224 | 0.0 | 96.1 | 25 | 46 | 94 | 259 | SÍ |
| P26 | Movimientos mixtos con carga pico | Carga pico | 80 | 6488 | 0.0 | 36.2 | 1100 | 5800 | 9400 | 12399 | NO |
| P27 | Recepción de eventos con carga pico | Carga pico | 150 | 16543 | 0.0 | 92.3 | 570 | 1200 | 1500 | 2183 | SÍ |
| P28 | Reportes de inventario con carga pico | Carga pico | 60 | 5703 | 0.0 | 31.8 | 770 | 1600 | 1800 | 2169 | SÍ |
| P29 | Estrés de movimientos concurrentes | Estrés | 200 | 8426 | 0.01 | 35.2 | 3700 | 16000 | 22000 | 26982 | NO |
| P30 | Estrés de lectura Inventarios + Analítica | Estrés | 300 | 25912 | 0.01 | 108.2 | 1900 | 4600 | 6500 | 8890 | NO |
