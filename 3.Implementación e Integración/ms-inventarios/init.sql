CREATE DATABASE IF NOT EXISTS bd_inventarios
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bd_inventarios;

CREATE TABLE IF NOT EXISTS BODEGA (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(50) NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL,
    ubicacion VARCHAR(255) NULL,
    activa BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS SALDO (
    id INT AUTO_INCREMENT PRIMARY KEY,
    producto_id INT NOT NULL,
    bodega_id INT NOT NULL,
    cantidad_disponible INT NOT NULL DEFAULT 0,
    stock_minimo INT NOT NULL DEFAULT 0,
    actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_saldo_producto_bodega UNIQUE (producto_id, bodega_id),
    CONSTRAINT fk_saldo_bodega FOREIGN KEY (bodega_id) REFERENCES BODEGA(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS MOVIMIENTO (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tipo ENUM('ENTRADA', 'SALIDA', 'AJUSTE', 'TRASLADO', 'DEVOLUCION') NOT NULL,
    producto_id INT NOT NULL,
    cantidad INT NOT NULL,
    bodega_origen_id INT NULL,
    bodega_destino_id INT NULL,
    motivo VARCHAR(255) NULL,
    referencia_tipo ENUM('ORDEN_COMPRA', 'ENVIO', 'AJUSTE_MANUAL', 'DEVOLUCION_CLIENTE', 'DEVOLUCION_PROVEEDOR') NULL,
    referencia_id INT NULL,
    usuario_id INT NOT NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_mov_bodega_origen FOREIGN KEY (bodega_origen_id) REFERENCES BODEGA(id),
    CONSTRAINT fk_mov_bodega_destino FOREIGN KEY (bodega_destino_id) REFERENCES BODEGA(id)
) ENGINE=InnoDB;

-- Datos de ejemplo. Los productos 1 y 2 son los que siembra el servicio de Productos
-- y el usuario 1 es el administrador. Cada saldo es el resultado de los movimientos de abajo.
INSERT INTO BODEGA (codigo, nombre, ubicacion) VALUES
    ('BOD-PRIN', 'Bodega principal', 'Zona industrial'),
    ('BOD-NORTE', 'Bodega norte', 'Sede norte');

-- El producto 2 queda bajo el minimo (15 de 25) para que se vea una alerta de stock
INSERT INTO SALDO (producto_id, bodega_id, cantidad_disponible, stock_minimo) VALUES
    (1, 1, 50, 20),
    (1, 2, 30, 10),
    (2, 1, 15, 25);

INSERT INTO MOVIMIENTO (tipo, producto_id, cantidad, bodega_origen_id, bodega_destino_id, motivo, usuario_id, fecha) VALUES
    ('ENTRADA', 1, 100, NULL, 1, 'Inventario inicial', 1, NOW() - INTERVAL 3 DAY),
    ('ENTRADA', 2, 60, NULL, 1, 'Inventario inicial', 1, NOW() - INTERVAL 3 DAY),
    ('TRASLADO', 1, 30, 1, 2, 'Abastecer bodega norte', 1, NOW() - INTERVAL 2 DAY),
    ('SALIDA', 2, 20, 1, NULL, 'Consumo', 1, NOW() - INTERVAL 2 DAY),
    ('SALIDA', 1, 20, 1, NULL, 'Consumo', 1, NOW() - INTERVAL 1 DAY),
    ('SALIDA', 2, 25, 1, NULL, 'Consumo', 1, NOW() - INTERVAL 1 DAY);
