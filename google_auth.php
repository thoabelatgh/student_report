<?php
/**
 * Verify Google ID token from Google Sign-In
 * POST: { "credential": "google_id_token_string" }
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
$credential = $input['credential'] ?? '';

if (empty($credential)) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing Google credential']);
    exit;
}

// ─── Replace with YOUR Google Client ID (must match js/login.js) ───
$googleClientId = '428584623688-9us3bpdn18tv6qhg0o01hbim57i3r3vp.apps.googleusercontent.com';  // ← PASTE YOUR CLIENT ID HERE

// Verify the token with Google's tokeninfo endpoint
$verifyUrl = 'https://oauth2.googleapis.com/tokeninfo?id_token=' . urlencode($credential);

$ch = curl_init($verifyUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 10);
$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($httpCode !== 200) {
    http_response_code(401);
    echo json_encode(['error' => 'Invalid Google token']);
    exit;
}

$payload = json_decode($response, true);

// Validate audience matches your client ID
if (($payload['aud'] ?? '') !== $googleClientId) {
    http_response_code(401);
    echo json_encode(['error' => 'Token audience mismatch']);
    exit;
}

// Extract user info
$email   = $payload['email'] ?? '';
$name    = $payload['name'] ?? '';
$picture = $payload['picture'] ?? '';

if (empty($email)) {
    http_response_code(401);
    echo json_encode(['error' => 'Could not retrieve email from Google']);
    exit;
}

// Login successful
$_SESSION['authenticated'] = true;
$_SESSION['user_email']    = $email;
$_SESSION['user_name']     = $name;
$_SESSION['user_picture']  = $picture;
$_SESSION['login_method']  = 'google';

echo json_encode([
    'success' => true,
    'message' => 'Google login successful',
    'user'    => [
        'email'   => $email,
        'name'    => $name,
        'picture' => $picture
    ]
]);
