<?php
// api.php - API untuk sistem kasir

// Set headers pertama kali
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header('Content-Type: application/json');

// Handle CORS preflight
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit(0);
}

// Error reporting untuk development
error_reporting(E_ALL);
ini_set('display_errors', 0);

try {
    // Include db.php
    $conn = require 'db.php';
    
    // Get action parameter
    $action = isset($_GET['action']) ? $_GET['action'] : '';
    
    if (empty($action)) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Parameter action diperlukan',
            'available_actions' => [
                'get_produk', 'add_produk', 'update_produk',
                'get_pelanggan', 'add_pelanggan',
                'add_penjualan', 'add_detail_penjualan',
                'get_penjualan_hari_ini', 'get_penjualan_terbaru', 'get_penjualan',
                'get_dashboard_summary'
            ]
        ]);
        exit();
    }
    
    // Route actions
    switch ($action) {
        // PRODUK
        case 'get_produk':
            get_produk($conn);
            break;
            
        case 'add_produk':
            add_produk($conn);
            break;
            
        case 'update_produk':
            update_produk($conn);
            break;
            
        // PELANGGAN
        case 'get_pelanggan':
            get_pelanggan($conn);
            break;
            
        case 'add_pelanggan':
            add_pelanggan($conn);
            break;
            
        // PENJUALAN
        case 'add_penjualan':
            add_penjualan($conn);
            break;
            
        case 'add_detail_penjualan':
            add_detail_penjualan($conn);
            break;
            
        // DASHBOARD - ENDPOINT BARU
        case 'get_penjualan_hari_ini':
            get_penjualan_hari_ini($conn);
            break;
            
        case 'get_penjualan_terbaru':
            get_penjualan_terbaru($conn);
            break;
            
        case 'get_penjualan':
            get_penjualan($conn);
            break;
            
        case 'get_dashboard_summary':
            get_dashboard_summary($conn);
            break;
            
        default:
            http_response_code(404);
            echo json_encode([
                'success' => false,
                'error' => 'Aksi tidak valid: ' . $action,
                'available_actions' => [
                    'get_produk', 'add_produk', 'update_produk',
                    'get_pelanggan', 'add_pelanggan',
                    'add_penjualan', 'add_detail_penjualan',
                    'get_penjualan_hari_ini', 'get_penjualan_terbaru', 'get_penjualan',
                    'get_dashboard_summary'
                ]
            ]);
            break;
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Server error: ' . $e->getMessage()
    ]);
}

// --- FUNGSI UNTUK PRODUK ---
function get_produk($conn) {
    try {
        $sql = "SELECT * FROM produk ORDER BY NamaProduk";
        $result = $conn->query($sql);
        
        if (!$result) {
            throw new Exception('Query failed: ' . $conn->error);
        }
        
        $produk = [];
        if ($result->num_rows > 0) {
            while($row = $result->fetch_assoc()) {
                $row['ProdukID'] = intval($row['ProdukID']);
                $row['Harga'] = floatval($row['Harga']);
                $row['Stok'] = intval($row['Stok']);
                $produk[] = $row;
            }
        }
        
        echo json_encode([
            'success' => true,
            'data' => $produk,
            'count' => count($produk)
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error' => 'Gagal memuat produk: ' . $e->getMessage()
        ]);
    }
}

function add_produk($conn) {
    try {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'error' => 'Metode request tidak diizinkan. Gunakan POST.']);
            return;
        }

        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        
        if (json_last_error() !== JSON_ERROR_NONE) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'JSON tidak valid: ' . json_last_error_msg()]);
            return;
        }
        
        if (empty($data['NamaProduk']) || !isset($data['Harga']) || !isset($data['Stok'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Semua field harus diisi.']);
            return;
        }

        $NamaProduk = trim($data['NamaProduk']);
        $Harga = floatval($data['Harga']);
        $Stok = intval($data['Stok']);

        if (empty($NamaProduk)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Nama produk tidak boleh kosong.']);
            return;
        }

        if ($Harga <= 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Harga harus lebih dari 0.']);
            return;
        }

        if ($Stok < 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Stok tidak boleh negatif.']);
            return;
        }

        $stmt = $conn->prepare("INSERT INTO produk (NamaProduk, Harga, Stok) VALUES (?, ?, ?)");
        
        if (!$stmt) {
            throw new Exception('Prepare statement failed: ' . $conn->error);
        }

        $stmt->bind_param("sdi", $NamaProduk, $Harga, $Stok);
        
        if ($stmt->execute()) {
            http_response_code(201);
            echo json_encode([
                'success' => true,
                'message' => 'Produk berhasil ditambahkan.', 
                'ProdukID' => $conn->insert_id
            ]);
        } else {
            throw new Exception('Gagal menyimpan produk: ' . $stmt->error);
        }
        $stmt->close();
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error' => $e->getMessage()
        ]);
    }
}

function update_produk($conn) {
    try {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'error' => 'Metode request tidak diizinkan. Gunakan POST.']);
            return;
        }

        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        
        if (json_last_error() !== JSON_ERROR_NONE) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'JSON tidak valid: ' . json_last_error_msg()]);
            return;
        }
        
        if (empty($data['ProdukID']) || empty($data['NamaProduk']) || !isset($data['Harga']) || !isset($data['Stok'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Semua field harus diisi.']);
            return;
        }

        $ProdukID = intval($data['ProdukID']);
        $NamaProduk = htmlspecialchars(strip_tags($data['NamaProduk']));
        $Harga = floatval($data['Harga']);
        $Stok = intval($data['Stok']);

        $stmt = $conn->prepare("UPDATE produk SET NamaProduk=?, Harga=?, Stok=? WHERE ProdukID=?");
        
        if (!$stmt) {
            throw new Exception('Prepare statement failed: ' . $conn->error);
        }

        $stmt->bind_param("sdii", $NamaProduk, $Harga, $Stok, $ProdukID);
        
        if ($stmt->execute()) {
            echo json_encode([
                'success' => true,
                'message' => 'Produk berhasil diperbarui.'
            ]);
        } else {
            throw new Exception('Gagal memperbarui produk: ' . $stmt->error);
        }
        $stmt->close();
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error' => $e->getMessage()
        ]);
    }
}

// --- FUNGSI UNTUK PELANGGAN ---
function get_pelanggan($conn) {
    try {
        $sql = "SELECT * FROM pelanggan ORDER BY NamaPelanggan";
        $result = $conn->query($sql);
        
        if (!$result) {
            throw new Exception('Query failed: ' . $conn->error);
        }
        
        $pelanggan = [];
        if ($result->num_rows > 0) {
            while($row = $result->fetch_assoc()) {
                $row['PelangganID'] = intval($row['PelangganID']);
                $pelanggan[] = $row;
            }
        }
        
        echo json_encode([
            'success' => true,
            'data' => $pelanggan,
            'count' => count($pelanggan)
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error' => 'Gagal memuat pelanggan: ' . $e->getMessage()
        ]);
    }
}

function add_pelanggan($conn) {
    try {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'error' => 'Metode request tidak diizinkan. Gunakan POST.']);
            return;
        }

        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        
        if (json_last_error() !== JSON_ERROR_NONE) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'JSON tidak valid: ' . json_last_error_msg()]);
            return;
        }
        
        if (empty($data['NamaPelanggan']) || empty($data['Alamat']) || empty($data['NomorTelepon'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Semua field harus diisi.']);
            return;
        }

        $NamaPelanggan = htmlspecialchars(strip_tags($data['NamaPelanggan']));
        $Alamat = htmlspecialchars(strip_tags($data['Alamat']));
        $NomorTelepon = htmlspecialchars(strip_tags($data['NomorTelepon']));

        $stmt = $conn->prepare("INSERT INTO pelanggan (NamaPelanggan, Alamat, NomorTelepon) VALUES (?, ?, ?)");
        
        if (!$stmt) {
            throw new Exception('Prepare statement failed: ' . $conn->error);
        }

        $stmt->bind_param("sss", $NamaPelanggan, $Alamat, $NomorTelepon);
        
        if ($stmt->execute()) {
            http_response_code(201);
            echo json_encode([
                'success' => true,
                'message' => 'Pelanggan berhasil ditambahkan.', 
                'PelangganID' => $conn->insert_id
            ]);
        } else {
            throw new Exception('Gagal menyimpan pelanggan: ' . $stmt->error);
        }
        $stmt->close();
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error' => $e->getMessage()
        ]);
    }
}

// --- FUNGSI UNTUK PENJUALAN ---
function add_penjualan($conn) {
    try {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'error' => 'Metode request tidak diizinkan. Gunakan POST.']);
            return;
        }

        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        
        if (json_last_error() !== JSON_ERROR_NONE) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'JSON tidak valid: ' . json_last_error_msg()]);
            return;
        }

        if (empty($data['TanggalPenjualan']) || !isset($data['TotalHarga'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Tanggal dan Total Harga harus diisi.']);
            return;
        }

        $TanggalPenjualan = $data['TanggalPenjualan'];
        $TotalHarga = floatval($data['TotalHarga']);
        $PelangganID = isset($data['PelangganID']) && !empty($data['PelangganID']) ? intval($data['PelangganID']) : NULL;

        $stmt = $conn->prepare("INSERT INTO penjualan (TanggalPenjualan, TotalHarga, PelangganID) VALUES (?, ?, ?)");
        
        if (!$stmt) {
            throw new Exception('Prepare statement failed: ' . $conn->error);
        }

        $stmt->bind_param("sdi", $TanggalPenjualan, $TotalHarga, $PelangganID);
        
        if ($stmt->execute()) {
            $penjualanID = $conn->insert_id;
            echo json_encode([
                'success' => true,
                'message' => 'Penjualan berhasil ditambahkan.', 
                'PenjualanID' => $penjualanID
            ]);
        } else {
            throw new Exception('Gagal menyimpan penjualan: ' . $stmt->error);
        }
        $stmt->close();
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error' => $e->getMessage()
        ]);
    }
}

// --- FUNGSI UNTUK DETAIL PENJUALAN ---
function add_detail_penjualan($conn) {
    try {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'error' => 'Metode request tidak diizinkan. Gunakan POST.']);
            return;
        }

        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        
        if (json_last_error() !== JSON_ERROR_NONE) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'JSON tidak valid: ' . json_last_error_msg()]);
            return;
        }

        if (empty($data['PenjualanID']) || empty($data['ProdukID']) || empty($data['JumlahProduk']) || empty($data['Subtotal'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Semua field harus diisi.']);
            return;
        }

        $PenjualanID = intval($data['PenjualanID']);
        $ProdukID = intval($data['ProdukID']);
        $JumlahProduk = intval($data['JumlahProduk']);
        $Subtotal = floatval($data['Subtotal']);

        // Mulai transaction
        $conn->begin_transaction();

        try {
            // Cek stok tersedia
            $check_stmt = $conn->prepare("SELECT Stok, NamaProduk FROM produk WHERE ProdukID = ?");
            $check_stmt->bind_param("i", $ProdukID);
            $check_stmt->execute();
            $check_result = $check_stmt->get_result();
            $product = $check_result->fetch_assoc();
            $check_stmt->close();

            if (!$product) {
                throw new Exception('Produk tidak ditemukan');
            }

            if ($product['Stok'] < $JumlahProduk) {
                throw new Exception('Stok ' . $product['NamaProduk'] . ' tidak mencukupi. Stok tersedia: ' . $product['Stok']);
            }

            // Update stok produk
            $update_stmt = $conn->prepare("UPDATE produk SET Stok = Stok - ? WHERE ProdukID = ?");
            
            if (!$update_stmt) {
                throw new Exception('Prepare update statement failed: ' . $conn->error);
            }

            $update_stmt->bind_param("ii", $JumlahProduk, $ProdukID);
            
            if (!$update_stmt->execute()) {
                throw new Exception('Gagal update stok: ' . $update_stmt->error);
            }
            $update_stmt->close();

            // Simpan detail penjualan
            $stmt = $conn->prepare("INSERT INTO detailpenjualan (PenjualanID, ProdukID, JumlahProduk, Subtotal) VALUES (?, ?, ?, ?)");
            
            if (!$stmt) {
                throw new Exception('Prepare statement failed: ' . $conn->error);
            }

            $stmt->bind_param("iiid", $PenjualanID, $ProdukID, $JumlahProduk, $Subtotal);
            
            if (!$stmt->execute()) {
                throw new Exception('Gagal menyimpan detail penjualan: ' . $stmt->error);
            }

            // Commit transaction
            $conn->commit();
            
            echo json_encode([
                'success' => true,
                'message' => 'Detail penjualan berhasil ditambahkan.', 
                'DetailID' => $conn->insert_id
            ]);
        } catch (Exception $e) {
            // Rollback transaction jika ada error
            $conn->rollback();
            throw new Exception($e->getMessage());
        }

        if (isset($stmt)) $stmt->close();
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error' => $e->getMessage()
        ]);
    }
}

// --- FUNGSI UNTUK DASHBOARD ---
function get_penjualan_hari_ini($conn) {
    try {
        $today = date('Y-m-d');
        $sql = "SELECT p.*, pl.NamaPelanggan 
                FROM penjualan p 
                LEFT JOIN pelanggan pl ON p.PelangganID = pl.PelangganID 
                WHERE p.TanggalPenjualan = ? 
                ORDER BY p.PenjualanID DESC";
        
        $stmt = $conn->prepare($sql);
        if (!$stmt) {
            throw new Exception('Prepare statement failed: ' . $conn->error);
        }
        
        $stmt->bind_param("s", $today);
        $stmt->execute();
        $result = $stmt->get_result();
        
        $penjualan = [];
        $totalPendapatan = 0;
        $jumlahTransaksi = 0;
        
        if ($result->num_rows > 0) {
            while($row = $result->fetch_assoc()) {
                $row['PenjualanID'] = intval($row['PenjualanID']);
                $row['TotalHarga'] = floatval($row['TotalHarga']);
                $penjualan[] = $row;
                $totalPendapatan += $row['TotalHarga'];
                $jumlahTransaksi++;
            }
        }
        
        echo json_encode([
            'success' => true,
            'data' => $penjualan,
            'summary' => [
                'total_pendapatan' => $totalPendapatan,
                'jumlah_transaksi' => $jumlahTransaksi
            ]
        ]);
        $stmt->close();
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error' => 'Gagal memuat penjualan hari ini: ' . $e->getMessage()
        ]);
    }
}

function get_penjualan_terbaru($conn) {
    try {
        $sql = "SELECT p.*, pl.NamaPelanggan 
                FROM penjualan p 
                LEFT JOIN pelanggan pl ON p.PelangganID = pl.PelangganID 
                ORDER BY p.PenjualanID DESC 
                LIMIT 10";
        
        $result = $conn->query($sql);
        
        if (!$result) {
            throw new Exception('Query failed: ' . $conn->error);
        }
        
        $penjualan = [];
        if ($result->num_rows > 0) {
            while($row = $result->fetch_assoc()) {
                $row['PenjualanID'] = intval($row['PenjualanID']);
                $row['TotalHarga'] = floatval($row['TotalHarga']);
                $penjualan[] = $row;
            }
        }
        
        echo json_encode([
            'success' => true,
            'data' => $penjualan,
            'count' => count($penjualan)
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error' => 'Gagal memuat penjualan terbaru: ' . $e->getMessage()
        ]);
    }
}

function get_penjualan($conn) {
    try {
        $sql = "SELECT p.*, pl.NamaPelanggan 
                FROM penjualan p 
                LEFT JOIN pelanggan pl ON p.PelangganID = pl.PelangganID 
                ORDER BY p.TanggalPenjualan DESC, p.PenjualanID DESC";
        
        $result = $conn->query($sql);
        
        if (!$result) {
            throw new Exception('Query failed: ' . $conn->error);
        }
        
        $penjualan = [];
        if ($result->num_rows > 0) {
            while($row = $result->fetch_assoc()) {
                $row['PenjualanID'] = intval($row['PenjualanID']);
                $row['TotalHarga'] = floatval($row['TotalHarga']);
                $penjualan[] = $row;
            }
        }
        
        echo json_encode([
            'success' => true,
            'data' => $penjualan,
            'count' => count($penjualan)
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error' => 'Gagal memuat penjualan: ' . $e->getMessage()
        ]);
    }
}

function get_dashboard_summary($conn) {
    try {
        $today = date('Y-m-d');
        $oneWeekAgo = date('Y-m-d', strtotime('-7 days'));
        
        // Pendapatan hari ini
        $sqlToday = "SELECT COALESCE(SUM(TotalHarga), 0) as total FROM penjualan WHERE TanggalPenjualan = ?";
        $stmtToday = $conn->prepare($sqlToday);
        $stmtToday->bind_param("s", $today);
        $stmtToday->execute();
        $resultToday = $stmtToday->get_result();
        $todayRevenue = $resultToday->fetch_assoc()['total'];
        $stmtToday->close();
        
        // Jumlah transaksi hari ini
        $sqlTodayCount = "SELECT COUNT(*) as count FROM penjualan WHERE TanggalPenjualan = ?";
        $stmtTodayCount = $conn->prepare($sqlTodayCount);
        $stmtTodayCount->bind_param("s", $today);
        $stmtTodayCount->execute();
        $resultTodayCount = $stmtTodayCount->get_result();
        $todayTransactions = $resultTodayCount->fetch_assoc()['count'];
        $stmtTodayCount->close();
        
        // Transaksi 7 hari terakhir
        $sqlWeekly = "SELECT COUNT(*) as count FROM penjualan WHERE TanggalPenjualan >= ?";
        $stmtWeekly = $conn->prepare($sqlWeekly);
        $stmtWeekly->bind_param("s", $oneWeekAgo);
        $stmtWeekly->execute();
        $resultWeekly = $stmtWeekly->get_result();
        $weeklyTransactions = $resultWeekly->fetch_assoc()['count'];
        $stmtWeekly->close();
        
        echo json_encode([
            'success' => true,
            'data' => [
                'today_revenue' => floatval($todayRevenue),
                'today_transactions' => intval($todayTransactions),
                'weekly_transactions' => intval($weeklyTransactions)
            ]
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error' => 'Gagal memuat summary dashboard: ' . $e->getMessage()
        ]);
    }
}
?>