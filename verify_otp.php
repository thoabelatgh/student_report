<?php
/**
 * Verify OTP
 * POST: { "email": "user@example.com", "otp": "123456" }
 */
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

session_start();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
$email = filter_var($input['email'] ?? '', FILTER_VALIDATE_EMAIL);
$otp   = trim($input['otp'] ?? '');

if (!$email || !$otp) {
    http_response_code(400);
    echo json_encode(['error' => 'Email and OTP are required']);
    exit;
}

// Check if OTP exists and matches
if (
    !isset($_SESSION['otp'], $_SESSION['otp_email'], $_SESSION['otp_expires']) ||
    $_SESSION['otp_email'] !== $email
) {
    http_response_code(400);
    echo json_encode(['error' => 'No OTP found for this email. Please request a new one.']);
    exit;
}

// Check expiry
if (time() > $_SESSION['otp_expires']) {
    unset($_SESSION['otp'], $_SESSION['otp_email'], $_SESSION['otp_expires']);
    http_response_code(400);
    echo json_encode(['error' => 'OTP has expired. Please request a new one.']);
    exit;
}

// Constant-time comparison to prevent timing attacks
if (!hash_equals($_SESSION['otp'], $otp)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid OTP']);
    exit;
}

// OTP verified — clear session OTP data
$_SESSION['authenticated'] = true;
$_SESSION['user_email'] = $email;
unset($_SESSION['otp'], $_SESSION['otp_email'], $_SESSION['otp_expires']);

echo json_encode([
    'success' => true,
    'message' => 'Login successful',
    'email'   => $email
]);
