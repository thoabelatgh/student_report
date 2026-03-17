<?php
/**
 * Send OTP via SMTP using PHPMailer
 * POST: { "email": "user@example.com" }
 */
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require __DIR__ . '/vendor/autoload.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;
use PHPMailer\PHPMailer\Exception;

session_start();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
$email = filter_var($input['email'] ?? '', FILTER_VALIDATE_EMAIL);

if (!$email) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid email address']);
    exit;
}

// Generate a 6-digit OTP
$otp = str_pad(random_int(100000, 999999), 6, '0', STR_PAD_LEFT);

// Store OTP in session with expiry (5 minutes)
$_SESSION['otp'] = $otp;
$_SESSION['otp_email'] = $email;
$_SESSION['otp_expires'] = time() + 300;

// Send OTP via SMTP
$mail = new PHPMailer(true);

try {
    // SMTP configuration
    $mail->isSMTP();
    $mail->Host       = 'mail.atozas.com';
    $mail->SMTPAuth   = true;
    $mail->Username   = 'no-reply@atozas.com';
    $mail->Password   = 'YYiPNiLm]tx4';  // Replace with actual password
    $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
    $mail->Port       = 465;

    // Sender & recipient
    $mail->setFrom('no-reply@atozas.com', 'Student Management System');
    $mail->addAddress($email);

    // Email content
    $mail->isHTML(true);
    $mail->Subject = 'Your Login OTP - Student Management System';
    $mail->Body    = '
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:12px;">
            <h2 style="color:#4f46e5;margin-bottom:16px;">&#127891; Student Management System</h2>
            <p style="color:#334155;font-size:15px;">Your One-Time Password (OTP) for login is:</p>
            <div style="background:#4f46e5;color:#fff;font-size:32px;font-weight:bold;letter-spacing:8px;text-align:center;padding:18px;border-radius:10px;margin:20px 0;">
                ' . htmlspecialchars($otp, ENT_QUOTES, 'UTF-8') . '
            </div>
            <p style="color:#64748b;font-size:13px;">This OTP expires in <strong>5 minutes</strong>. Do not share it with anyone.</p>
        </div>';
    $mail->AltBody = "Your OTP is: $otp (expires in 5 minutes)";

    $mail->send();

    echo json_encode(['success' => true, 'message' => 'OTP sent successfully']);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to send OTP. Please try again.']);
}
