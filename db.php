<?php
// db.php - Koneksi database untuk sistem kasir

// Set headers untuk CORS
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header('Content-Type: application/json');

$host = 'localhost';
$user = 'root';
$pass = '';
$db = 'kasir_toko';

// Buat koneksi
$conn = new mysqli($host, $user, $pass, $db);

// Cek koneksi
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Koneksi database gagal: ' . $conn->connect_error,
        'details' => [
            'host' => $host,
            'user' => $user,
            'database' => $db
        ]
    ]);
    exit();
}

// Set charset
$conn->set_charset("utf8mb4");

// Return connection untuk digunakan di file lain
return $conn;
?>