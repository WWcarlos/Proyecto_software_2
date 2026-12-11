# Resumen de pruebas de rendimiento

Criterio: p95 < 2000 ms y fallos ≤ 1.0 % (RNF06).

## Integrante 1 · Gateway, Usuarios y Compras

| ID | Escenario | Tipo | Usuarios | Peticiones | Fallos % | RPS | Mediana ms | p95 ms | p99 ms | Máx ms | Cumple |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|:--:|
| P01 | Gateway: salud, rechazo sin token y ruta inexistente | Carga normal | 30 | 6935 | 0.0 | 58.2 | 1 | 2 | 2 | 20 | SÍ |
| P02 | Inicio de sesión (Usuarios) | Carga normal | 10 | 741 | 0.0 | 6.2 | 480 | 1100 | 1300 | 1394 | SÍ |
| P03 | Validación de sesión (/auth/validar) | Carga normal | 20 | 2316 | 0.0 | 19.4 | 12 | 16 | 21 | 32 | SÍ |
| P04 | Consulta de usuarios, roles y permisos | Carga normal | 20 | 2287 | 0.0 | 19.2 | 21 | 62 | 87 | 146 | SÍ |
| P05 | Consulta de órdenes de compra | Carga normal | 20 | 2313 | 0.0 | 19.4 | 21 | 35 | 55 | 72 | SÍ |
| P06 | Creación de órdenes de compra | Carga normal | 20 | 2213 | 0.0 | 18.6 | 50 | 69 | 79 | 114 | SÍ |
| P07 | Flujo de compra extremo a extremo | Carga normal | 20 | 8048 | 0.0 | 44.9 | 48 | 150 | 170 | 230 | SÍ |
| P08 | Creación de usuarios (bcrypt + escritura) | Carga normal | 10 | 537 | 0.0 | 4.5 | 610 | 1400 | 1600 | 1812 | SÍ |
| P09 | Gateway con token: lecturas a 4 servicios | Carga pico | 150 | 23191 | 0.0 | 129.2 | 600 | 1100 | 1400 | 1842 | SÍ |
| P10 | Inicio de sesión con carga pico | Carga pico | 50 | 739 | 0.0 | 6.2 | 6300 | 10000 | 11000 | 12671 | NO |
| P11 | Consulta de órdenes con carga pico | Carga pico | 100 | 16675 | 0.01 | 93.0 | 47 | 140 | 220 | 399 | SÍ |
| P12 | Crear y cancelar órdenes con carga pico | Carga pico | 60 | 17815 | 0.02 | 99.3 | 86 | 220 | 310 | 478 | SÍ |
| P13 | Flujo de compra con carga pico | Carga pico | 50 | 14749 | 0.01 | 82.2 | 160 | 620 | 800 | 1348 | SÍ |
| P14 | Estrés de inicio de sesión | Estrés | 200 | 1249 | 9.85 | 7.0 | 22000 | 52000 | 71000 | 75266 | NO |
| P15 | Estrés del flujo de compra | Estrés | 100 | 21152 | 0.02 | 88.3 | 700 | 1400 | 1600 | 2213 | SÍ |
