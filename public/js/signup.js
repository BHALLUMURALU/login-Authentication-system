
function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePassword(password) {
  
    return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password);
}

function validatePhone(phone) {
    return /^\d{10}$/.test(phone);
}

function showError(id, message) {
    const el = document.getElementById(id);
    if (el) el.textContent = message;
}

function clearErrors() {
    ['nameError', 'contactError', 'emailError', 'passwordError', 'confirmError'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = '';
    });
}


document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('SignUp');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        clearErrors();

        const full_name       = document.getElementById('name').value.trim();
        const contact_no      = document.getElementById('contact').value.trim();
        const email           = document.getElementById('email').value.trim();
        const password        = document.getElementById('password').value;
        const confirm_password = document.getElementById('confirm-password').value;

        
        let hasError = false;

        if (!full_name || full_name.length < 2) {
            showError('nameError', 'Full name must be at least 2 characters.');
            hasError = true;
        }

        if (!validatePhone(contact_no)) {
            showError('contactError', 'Mobile number must be exactly 10 digits.');
            hasError = true;
        }

        if (!email || !validateEmail(email)) {
            showError('emailError', 'Please enter a valid email address.');
            hasError = true;
        }

        if (!validatePassword(password)) {
            showError('passwordError', 'Password needs 8+ characters, 1 uppercase, 1 lowercase, 1 digit.');
            hasError = true;
        }

        if (password !== confirm_password) {
            showError('confirmError', 'Passwords do not match.');
            hasError = true;
        }

        if (hasError) return;

        try {
            const response = await fetch('/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ full_name, contact_no, email, password, confirm_password })
            });

            const data = await response.json();

            if (!response.ok) {
                // Show server validation error under appropriate field
                const msg = data.message || 'Signup failed';
                if (msg.toLowerCase().includes('email')) {
                    showError('emailError', msg);
                } else if (msg.toLowerCase().includes('contact') || msg.toLowerCase().includes('phone')) {
                    showError('contactError', msg);
                } else if (msg.toLowerCase().includes('password')) {
                    showError('passwordError', msg);
                } else if (msg.toLowerCase().includes('name')) {
                    showError('nameError', msg);
                } else {
                    alert(msg);
                }
                return;
            }

            alert('Signup successful! Please login.');
            window.location.href = '/login';

        } catch (error) {
            console.error('Signup error:', error);
            alert('Server error. Please try again later.');
        }
    });
});
