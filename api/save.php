<?php
/**
 * ==========================================================================
 * API — GUARDAR DATOS DEL MENÚ
 * Recibe JSON vía POST y lo guarda en data/menu.json
 * ==========================================================================
 */

// Cabeceras
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Manejar preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Solo aceptar POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Método no permitido']);
    exit;
}

// Leer el body
$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (!$data) {
    http_response_code(400);
    echo json_encode(['error' => 'JSON inválido']);
    exit;
}

// Ruta del archivo
$filePath = __DIR__ . '/../data/menu.json';

// Crear directorio si no existe
$dir = dirname($filePath);
if (!is_dir($dir)) {
    mkdir($dir, 0755, true);
}

// Hacer backup antes de guardar
$backupDir = $dir . '/backups';
if (!is_dir($backupDir)) {
    mkdir($backupDir, 0755, true);
}

if (file_exists($filePath)) {
    $backupName = $backupDir . '/menu_' . date('Y-m-d_H-i-s') . '.json';
    copy($filePath, $backupName);

    // Mantener solo los últimos 10 backups
    $backups = glob($backupDir . '/menu_*.json');
    if (count($backups) > 10) {
        usort($backups, function ($a, $b) {
            return filemtime($a) - filemtime($b);
        });
        $toDelete = array_slice($backups, 0, count($backups) - 10);
        foreach ($toDelete as $old) {
            unlink($old);
        }
    }
}

// Guardar con formato legible
$result = file_put_contents(
    $filePath,
    json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
);

if ($result === false) {
    http_response_code(500);
    echo json_encode(['error' => 'No se pudo guardar el archivo']);
    exit;
}

echo json_encode([
    'success' => true,
    'message' => 'Datos guardados correctamente',
    'timestamp' => date('c')
]);
