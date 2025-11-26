// js/auth.js

// Check if user is already logged in
async function checkAuth() {
    try {
        const response = await fetch('api/auth.php?action=check_session');
        const result = await response.json();
        
        if (result.success && window.location.pathname.includes('login.html')) {
            // If already logged in and on login page, redirect to index
            window.location.href = 'index.html';
        }
    } catch (error) {
        // If not authenticated, stay on login page
        if (!window.location.pathname.includes('login.html')) {
            window.location.href = 'login.html';
        }
    }
}

// Login function
async function login(username, password) {
    try {
        const response = await fetch('api/auth.php?action=login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password })
        });

        const result = await response.json();
        
        if (result.success) {
            // Store user info in localStorage for quick access
            localStorage.setItem('user', JSON.stringify(result.user));
            localStorage.setItem('token', 'logged_in'); // Simple token for demo
            
            // Redirect to main application
            window.location.href = 'index.html';
        } else {
            throw new Error(result.error);
        }
    } catch (error) {
        throw error;
    }
}

// Logout function
async function logout() {
    try {
        const response = await fetch('api/auth.php?action=logout');
        const result = await response.json();
        
        if (result.success) {
            // Clear stored data
            localStorage.removeItem('user');
            localStorage.removeItem('token');
            
            // Redirect to login page
            window.location.href = 'login.html';
        }
    } catch (error) {
        console.error('Logout error:', error);
        // Still clear local storage and redirect
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        window.location.href = 'login.html';
    }
}

// Get current user info
function getCurrentUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
}

// Check if user is authenticated
function isAuthenticated() {
    return localStorage.getItem('token') === 'logged_in';
}

// Initialize login form
function initializeLoginForm() {
    const loginForm = document.getElementById('loginForm');
    const loginBtn = document.getElementById('loginBtn');
    const errorMessage = document.getElementById('errorMessage');
    
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;
            
            if (!username || !password) {
                showError('Username dan password harus diisi.');
                return;
            }
            
            // Show loading state
            const btnText = loginBtn.querySelector('.btn-text');
            const btnLoading = loginBtn.querySelector('.btn-loading');
            btnText.style.display = 'none';
            btnLoading.style.display = 'inline';
            loginBtn.disabled = true;
            
            try {
                await login(username, password);
            } catch (error) {
                showError(error.message);
                // Add shake animation to form
                loginForm.classList.add('shake');
                setTimeout(() => loginForm.classList.remove('shake'), 500);
            } finally {
                // Reset button state
                btnText.style.display = 'inline';
                btnLoading.style.display = 'none';
                loginBtn.disabled = false;
            }
        });
    }
}

// Show error message
function showError(message) {
    const errorMessage = document.getElementById('errorMessage');
    if (errorMessage) {
        errorMessage.textContent = message;
        errorMessage.style.display = 'block';
        
        // Auto hide after 5 seconds
        setTimeout(() => {
            errorMessage.style.display = 'none';
        }, 5000);
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('login.html')) {
        initializeLoginForm();
        checkAuth(); // Redirect if already logged in
    } else {
        // For other pages, check authentication
        if (!isAuthenticated()) {
            window.location.href = 'login.html';
        }
    }
});