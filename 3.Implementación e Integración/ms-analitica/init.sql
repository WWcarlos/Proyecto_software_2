CREATE DATABASE IF NOT EXISTS bd_analitica
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bd_analitica;

-- Eventos recibidos de los otros servicios (orden.recibida, movimiento.registrado, envio.creado, stock.bajo).
-- Además del payload JSON se guardan algunos campos en columnas para poder agrupar con SQL.
CREATE TABLE IF NOT EXISTS EVENTO_RECIBIDO (
    id INT AUTO_INCREMENT PRIMARY KEY,
    evento_id VARCHAR(100) NOT NULL UNIQUE,
    tipo_evento VARCHAR(80) NOT NULL,
    origen VARCHAR(40) NULL,
    producto_id INT NULL,
    bodega_id INT NULL,
    bodega_origen_id INT NULL,
    bodega_destino_id INT NULL,
    cliente_id INT NULL,
    cantidad INT NULL,
    tipo_movimiento VARCHAR(40) NULL,
    payload JSON NOT NULL,
    recibido_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_evento_tipo_fecha (tipo_evento, recibido_en),
    INDEX idx_evento_destino (tipo_evento, bodega_destino_id, producto_id, cantidad),
    INDEX idx_evento_origen (tipo_evento, bodega_origen_id, producto_id, cantidad)
) ENGINE=InnoDB;

-- Indicadores calculados a partir de los eventos: un valor por día (periodo) y por dimensión.
-- dimension = 'general' es el total; 'bodega', 'producto' o 'cliente' llevan su id en clave_dimension.
CREATE TABLE IF NOT EXISTS INDICADOR (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL,
    dimension VARCHAR(20) NOT NULL DEFAULT 'general',
    clave_dimension VARCHAR(40) NOT NULL DEFAULT '',
    valor DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    periodo_inicio DATE NOT NULL,
    periodo_fin DATE NOT NULL,
    calculado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_indicador UNIQUE (nombre, dimension, clave_dimension, periodo_inicio)
) ENGINE=InnoDB;

-- Datos de ejemplo: los eventos e indicadores de los 6 movimientos que siembra Inventarios
-- (mov-1 a mov-6). Si se cambian alla, hay que cambiarlos tambien aqui.
INSERT INTO EVENTO_RECIBIDO (evento_id, tipo_evento, origen, producto_id, bodega_id, bodega_origen_id,
    bodega_destino_id, cantidad, tipo_movimiento, payload, recibido_en) VALUES
    ('mov-1', 'movimiento.registrado', 'inventarios', 1, 1, NULL, 1, 100, 'ENTRADA', '{"ejemplo": true}', NOW() - INTERVAL 3 DAY),
    ('mov-2', 'movimiento.registrado', 'inventarios', 2, 1, NULL, 1, 60, 'ENTRADA', '{"ejemplo": true}', NOW() - INTERVAL 3 DAY),
    ('mov-3', 'movimiento.registrado', 'inventarios', 1, 2, 1, 2, 30, 'TRASLADO', '{"ejemplo": true}', NOW() - INTERVAL 2 DAY),
    ('mov-4', 'movimiento.registrado', 'inventarios', 2, 1, 1, NULL, 20, 'SALIDA', '{"ejemplo": true}', NOW() - INTERVAL 2 DAY),
    ('mov-5', 'movimiento.registrado', 'inventarios', 1, 1, 1, NULL, 20, 'SALIDA', '{"ejemplo": true}', NOW() - INTERVAL 1 DAY),
    ('mov-6', 'movimiento.registrado', 'inventarios', 2, 1, 1, NULL, 25, 'SALIDA', '{"ejemplo": true}', NOW() - INTERVAL 1 DAY);

INSERT INTO INDICADOR (nombre, dimension, clave_dimension, valor, periodo_inicio, periodo_fin) VALUES
    ('ROTACION_INVENTARIO', 'general', '', 20, CURDATE() - INTERVAL 2 DAY, CURDATE() - INTERVAL 2 DAY),
    ('ROTACION_INVENTARIO', 'bodega', '1', 20, CURDATE() - INTERVAL 2 DAY, CURDATE() - INTERVAL 2 DAY),
    ('ROTACION_INVENTARIO', 'producto', '2', 20, CURDATE() - INTERVAL 2 DAY, CURDATE() - INTERVAL 2 DAY),
    ('ROTACION_INVENTARIO', 'general', '', 45, CURDATE() - INTERVAL 1 DAY, CURDATE() - INTERVAL 1 DAY),
    ('ROTACION_INVENTARIO', 'bodega', '1', 45, CURDATE() - INTERVAL 1 DAY, CURDATE() - INTERVAL 1 DAY),
    ('ROTACION_INVENTARIO', 'producto', '1', 20, CURDATE() - INTERVAL 1 DAY, CURDATE() - INTERVAL 1 DAY),
    ('ROTACION_INVENTARIO', 'producto', '2', 25, CURDATE() - INTERVAL 1 DAY, CURDATE() - INTERVAL 1 DAY),
    ('STOCK_BAJO', 'general', '', 1, CURDATE() - INTERVAL 1 DAY, CURDATE() - INTERVAL 1 DAY);
