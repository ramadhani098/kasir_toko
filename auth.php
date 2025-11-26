<?php
// api/auth.php - API untuk authentication

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header('Content-Type: application/json');

// Handle CORS preflight
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit(0);
}

error_reporting(E_ALL);
ini_set('display_errors', 0);

try {
    $conn = require 'db.php';
    
    $action = isset($_GET['action']) ? $_GET['action'] : '';
    
    if (empty($action)) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Parameter action diperlukan',
            'available_actions' => ['login', 'check_session', 'logout']
        ]);
        exit();
    }
    
    switch ($action) {
        case 'login':
            login($conn);
            break;
            
        case 'check_session':
            check_session($conn);
            break;
            
        case 'logout':
            logout();
            break;
            
        default:
            http_response_code(404);
            echo json_encode([
                'success' => false,
                'error' => 'Aksi tidak valid: ' . $action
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

function login($conn) {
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
        
        if (empty($data['username']) || empty($data['password'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Username dan password harus diisi.']);
            return;
        }

        $username = trim($data['username']);
        $password = $data['password'];

        // Cari user berdasarkan username
        $stmt = $conn->prepare("SELECT UserID, Username, Password, NamaLengkap, Role FROM users WHERE Username = ?");
        
        if (!$stmt) {
            throw new Exception('Prepare statement failed: ' . $conn->error);
        }

        $stmt->bind_param("s", $username);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows === 0) {
            http_response_code(401);
            echo json_encode(['success' => false, 'error' => 'Username atau password salah.']);
            $stmt->close();
            return;
        }

        $user = $result->fetch_assoc();
        
        // Verifikasi password (gunakan password_verify untuk production)
        // Untuk demo, kita gunakan password sederhana 'password'
        if ($password === 'password' || password_verify($password, $user['Password'])) {
            // Start session
            session_start();
            $_SESSION['user_id'] = $user['UserID'];
            $_SESSION['username'] = $user['Username'];
            $_SESSION['nama_lengkap'] = $user['NamaLengkap'];
            $_SESSION['role'] = $user['Role'];
            $_SESSION['logged_in'] = true;
            
            echo json_encode([
                'success' => true,
                'message' => 'Login berhasil.',
                'user' => [
                    'UserID' => $user['UserID'],
                    'Username' => $user['Username'],
                    'NamaLengkap' => $user['NamaLengkap'],
                    'Role' => $user['Role']
                ]
            ]);
        } else {
            http_response_code(401);
            echo json_encode(['success' => false, 'error' => 'Username atau password salah.']);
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

function check_session($conn) {
    try {
        session_start();
        
        if (isset($_SESSION['logged_in']) && $_SESSION['logged_in'] === true) {
            echo json_encode([
                'success' => true,
                'user' => [
                    'UserID' => $_SESSION['user_id'],
                    'Username' => $_SESSION['username'],
                    'NamaLengkap' => $_SESSION['nama_lengkap'],
                    'Role' => $_SESSION['role']
                ]
            ]);
        } else {
            http_response_code(401);
            echo json_encode([
                'success' => false,
                'error' => 'Not authenticated'
            ]);
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error' => $e->getMessage()
        ]);
    }
}

function logout() {
    try {
        session_start();
        session_destroy();
        
        echo json_encode([
            'success' => true,
            'message' => 'Logout berhasil.'
        ]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'error' => $e->getMessage()
        ]);
    }
}
?>