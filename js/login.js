// ═══════════════════════════════════════════
//  LOGIN PANEL — OTP & Google Sign-In
// ═══════════════════════════════════════════

// ─── Google Client ID ───
// IMPORTANT: Replace the value below with your real Google OAuth 2.0 Client ID
// Get one at: https://console.cloud.google.com/apis/credentials
// Authorized JavaScript origins must include: http://localhost:8000
const GOOGLE_CLIENT_ID = '428584623688-9us3bpdn18tv6qhg0o01hbim57i3r3vp.apps.googleusercontent.com';  // ← PASTE YOUR CLIENT ID HERE

// ─── State ───
let isLoggedIn = false;

// ═══════════════════════════════════════════
//  Panel Toggle
// ═══════════════════════════════════════════

function toggleLoginPanel() {
    const panel = document.getElementById('loginPanel');
    const overlay = document.getElementById('loginOverlay');
    const isOpen = panel.classList.contains('open');

    if (isOpen) {
        closeLoginPanel();
    } else {
        panel.classList.add('open');
        overlay.classList.add('active');
        initGoogleButton();
    }
}

function closeLoginPanel() {
    document.getElementById('loginPanel').classList.remove('open');
    document.getElementById('loginOverlay').classList.remove('active');
    clearStatus();
}

// ═══════════════════════════════════════════
//  Google Sign-In
// ═══════════════════════════════════════════

let googleInitialized = false;

function initGoogleButton() {
    if (googleInitialized) return;
    if (typeof google === 'undefined' || !google.accounts) {
        // Google library not yet loaded — show fallback
        const wrapper = document.getElementById('googleSignInBtn');
        if (!wrapper.querySelector('.google-signin-btn')) {
            wrapper.innerHTML = `
                <button class="google-signin-btn" onclick="alert('Google Sign-In library is still loading. Please wait a moment and try again.')">
                    <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="G">
                    Sign in with Google
                </button>`;
        }
        // Retry in 1 second
        setTimeout(initGoogleButton, 1000);
        return;
    }

    google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleResponse,
        auto_select: false
    });

    const wrapper = document.getElementById('googleSignInBtn');
    wrapper.innerHTML = '';
    google.accounts.id.renderButton(wrapper, {
        type: 'standard',
        shape: 'rectangular',
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        width: 340
    });

    googleInitialized = true;
}

async function handleGoogleResponse(response) {
    showStatus('Verifying Google login...', 'loading');

    try {
        const res = await fetch('google_auth.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ credential: response.credential })
        });

        const data = await res.json();

        if (!res.ok) {
            showStatus(data.error || 'Google login failed', 'error');
            return;
        }

        // Login successful
        setLoggedIn(data.user.email, data.user.name, data.user.picture);
        showStatus('Login successful!', 'success');
        setTimeout(closeLoginPanel, 800);

    } catch (err) {
        showStatus('Network error. Please try again.', 'error');
    }
}

// ═══════════════════════════════════════════
//  Email OTP
// ═══════════════════════════════════════════

async function sendOtp() {
    const emailInput = document.getElementById('otpEmail');
    const email = emailInput.value.trim();

    if (!email || !email.includes('@')) {
        showStatus('Please enter a valid email address', 'error');
        emailInput.focus();
        return;
    }

    const btn = document.getElementById('sendOtpBtn');
    btn.disabled = true;
    btn.textContent = 'Sending...';
    showStatus('Sending OTP...', 'loading');

    try {
        const res = await fetch('send_otp.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });

        const data = await res.json();

        if (!res.ok) {
            showStatus(data.error || 'Failed to send OTP', 'error');
            btn.disabled = false;
            btn.textContent = 'Send OTP';
            return;
        }

        // Show OTP input step
        document.getElementById('otpStep1').style.display = 'none';
        document.getElementById('otpStep2').style.display = 'block';
        document.getElementById('otpSentEmail').textContent = email;
        document.getElementById('otpCode').focus();
        showStatus('OTP sent! Check your inbox.', 'success');

    } catch (err) {
        showStatus('Network error. Please try again.', 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Send OTP';
    }
}

async function verifyOtp() {
    const email = document.getElementById('otpEmail').value.trim();
    const otp = document.getElementById('otpCode').value.trim();

    if (!otp || otp.length !== 6) {
        showStatus('Please enter the 6-digit OTP', 'error');
        document.getElementById('otpCode').focus();
        return;
    }

    const btn = document.getElementById('verifyOtpBtn');
    btn.disabled = true;
    btn.innerHTML = 'Verifying...';
    showStatus('Verifying OTP...', 'loading');

    try {
        const res = await fetch('verify_otp.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, otp })
        });

        const data = await res.json();

        if (!res.ok) {
            showStatus(data.error || 'Invalid OTP', 'error');
            btn.disabled = false;
            btn.innerHTML = 'Verify &amp; Login';
            return;
        }

        setLoggedIn(email, email.split('@')[0]);
        showStatus('Login successful!', 'success');
        setTimeout(closeLoginPanel, 800);

    } catch (err) {
        showStatus('Network error. Please try again.', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = 'Verify &amp; Login';
    }
}

function backToEmail() {
    document.getElementById('otpStep1').style.display = 'block';
    document.getElementById('otpStep2').style.display = 'none';
    document.getElementById('otpCode').value = '';
    clearStatus();
}

// ═══════════════════════════════════════════
//  Auth State Management
// ═══════════════════════════════════════════

function setLoggedIn(email, name, picture) {
    isLoggedIn = true;
    localStorage.setItem('user', JSON.stringify({ email, name, picture }));

    document.getElementById('loginBtn').style.display = 'none';

    const userInfo = document.getElementById('userInfo');
    userInfo.style.display = 'flex';
    document.getElementById('userName').textContent = name || email;

    const avatar = document.getElementById('userAvatar');
    if (picture) {
        avatar.src = picture;
        avatar.style.display = 'block';
    } else {
        avatar.style.display = 'none';
    }
}

function logout() {
    isLoggedIn = false;
    localStorage.removeItem('user');
    document.getElementById('loginBtn').style.display = 'inline-flex';
    document.getElementById('userInfo').style.display = 'none';
    // Reset OTP form
    backToEmail();
    document.getElementById('otpEmail').value = '';
}

function restoreSession() {
    const saved = localStorage.getItem('user');
    if (saved) {
        try {
            const user = JSON.parse(saved);
            setLoggedIn(user.email, user.name, user.picture);
        } catch {
            localStorage.removeItem('user');
        }
    }
}

// ═══════════════════════════════════════════
//  Status Helpers
// ═══════════════════════════════════════════

function showStatus(msg, type) {
    const el = document.getElementById('loginStatus');
    el.textContent = msg;
    el.className = 'login-status ' + type;
}

function clearStatus() {
    const el = document.getElementById('loginStatus');
    el.textContent = '';
    el.className = 'login-status';
}

// ═══════════════════════════════════════════
//  Enter-key support for OTP field
// ═══════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
    restoreSession();

    const otpEmailInput = document.getElementById('otpEmail');
    if (otpEmailInput) {
        otpEmailInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') sendOtp();
        });
    }

    const otpCodeInput = document.getElementById('otpCode');
    if (otpCodeInput) {
        otpCodeInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') verifyOtp();
        });
    }
});
