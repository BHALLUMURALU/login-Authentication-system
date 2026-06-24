
function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePassword(password) {
    return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password);
}

function showError(id, message) {
    const el = document.getElementById(id);
    if (el) el.textContent = message;
}


document.addEventListener('DOMContentLoaded', function () {
    const forgotPasswordForm = document.getElementById('forgot-password-form');
    const resetFields        = document.getElementById('reset-fields');
    const resetForm          = document.getElementById('reset-form');

    let verifiedEmail = ''; 

    forgotPasswordForm.addEventListener('submit', async function (event) {
        event.preventDefault();
        showError('emailError', '');

        const email = document.getElementById('email').value.trim();

        if (!email) {
            showError('emailError', 'Email is required.');
            return;
        }

        if (!validateEmail(email)) {
            showError('emailError', 'Please enter a valid email address.');
            return;
        }

        try {
            const response = await fetch('/forgotPasswordForm', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                showError('emailError', data.message || 'Email not found.');
                return;
            }

            verifiedEmail = email;

            
            resetFields.style.display = 'block';
            forgotPasswordForm.style.display = 'none';

        } catch (error) {
            console.error('Forgot password error:', error);
            alert('There was an error processing your request.');
        }
    });

    
    resetForm.addEventListener('submit', async function (event) {
        event.preventDefault();
        showError('newPasswordError', '');
        showError('confirmPasswordError', '');

        const newPassword     = document.getElementById('new-password').value;
        const confirmPassword = document.getElementById('confirm-password').value;

        
        if (!validatePassword(newPassword)) {
            showError('newPasswordError', 'Password needs 8+ characters, 1 uppercase, 1 lowercase, 1 digit.');
            return;
        }

        if (newPassword !== confirmPassword) {
            showError('confirmPasswordError', 'Passwords do not match.');
            return;
        }

        try {
            const response = await fetch('/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: verifiedEmail, confirm_Password: confirmPassword })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                showError('newPasswordError', data.message || 'Failed to update password.');
                return;
            }

            alert('Password updated successfully!');
            window.location.href = '/login';

        } catch (error) {
            console.error('Reset password error:', error);
            alert('There was an error processing your request.');
        }
    });
});
