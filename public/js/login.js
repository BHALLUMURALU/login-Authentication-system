
function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePassword(password) {
    return password.length >= 8;
}

function showError(id, message) {
    const el = document.getElementById(id);
    if (el) el.textContent = message;
}

function clearErrors() {
    ['emailError', 'passwordError'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = '';
    });
}

const loginForm = document.getElementById('loginForm');

loginForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    clearErrors();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    let hasError = false;

    if (!email) {
        showError('emailError', 'Email is required.');
        hasError = true;
    } else if (!validateEmail(email)) {
        showError('emailError', 'Please enter a valid email address.');
        hasError = true;
    }

    if (!password) {
        showError('passwordError', 'Password is required.');
        hasError = true;
    } else if (!validatePassword(password)) {
        showError('passwordError', 'Password must be at least 8 characters.');
        hasError = true;
    }

    if (hasError) return;

    try {
        const response = await fetch('/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            if (response.status === 400) {
                showError('emailError', data.message);
            } else if (response.status === 401) {
                showError('passwordError', data.message || 'Invalid email or password.');
            } else {
                alert(data.message || 'Login failed. Please try again.');
            }
            return;
        }

       
        localStorage.setItem('authToken', data.token);
        localStorage.setItem('userEmail', data.user.email);
        localStorage.setItem('userName', data.user.name);

      
        window.location.href = '/dashboard';

    } catch (error) {
        console.error('Login error:', error);
        alert('Server error. Please try again later.');
    }
});