const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bodyParser = require('body-parser');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3002;

app.use(express.json());
app.use(cors());
app.use(express.static('public'));
app.use(bodyParser.json());
app.use(express.urlencoded({ extended: true }));

// ─── PostgreSQL Connection ────────────────────────────────────────────────────
const db = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME     || 'user_db',
  port:     parseInt(process.env.DB_PORT || '5432'),
});

db.connect()
  .then(() => console.log('PostgreSQL connected...'))
  .catch(err => {
    console.error('PostgreSQL connection error:', err);
    process.exit(1);
  });

const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_jwt_key_change_in_production';

// ─── Server-Side Validation Helpers ──────────────────────────────────────────
function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePassword(password) {
  // At least 8 chars, 1 uppercase, 1 lowercase, 1 digit
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password);
}

function validatePhone(phone) {
  return /^\d{10}$/.test(phone);
}

function validateName(name) {
  return name && name.trim().length >= 2;
}

// ─── JWT Middleware ───────────────────────────────────────────────────────────
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}

// ─── Routes ──────────────────────────────────────────────────────────────────

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/signup', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'signup.html'));
});

// ── DASHBOARD PAGE (serves the HTML) ─────────────────────────────────────────
app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// ── SIGNUP ────────────────────────────────────────────────────────────────────
app.post('/signup', async (req, res) => {
  try {
    const { full_name, contact_no, email, password, confirm_password } = req.body;
    console.log(full_name, contact_no, email, password, confirm_password);
    // Server-side validation
    if (!full_name || !contact_no || !email || !password || !confirm_password) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    if (!validateName(full_name)) {
      return res.status(400).json({ message: 'Full name must be at least 2 characters' });
    }

    if (!validatePhone(contact_no)) {
      return res.status(400).json({ message: 'Contact number must be exactly 10 digits' });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters with 1 uppercase, 1 lowercase, and 1 digit'
      });
    }

    if (password !== confirm_password) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    // Check if email already exists
    const checkResult = await db.query(
      'SELECT email FROM signup_details WHERE email = $1',
      [email]
    );

    if (checkResult.rows.length > 0) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    // Hash password with bcrypt
    const hashedPassword = await bcrypt.hash(password, 12);

    // Insert new user
    await db.query(
      'INSERT INTO signup_details (fullname, contact_no, email, password) VALUES ($1, $2, $3, $4)',
      [full_name.trim(), contact_no, email.toLowerCase(), hashedPassword]
    );

    res.status(201).json({ success: true, message: 'Signup successful' });

  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ── LOGIN ─────────────────────────────────────────────────────────────────────
app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Server-side validation
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }

    if (!password || password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }

    // Fetch user from DB
    const result = await db.query(
      'SELECT id, fullname, email, password FROM signup_details WHERE email = $1',
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const user = result.rows[0];

    // Compare with bcrypt
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Sign JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.fullname },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: { name: user.fullname, email: user.email }
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ── FORGOT PASSWORD – verify email ────────────────────────────────────────────
app.post('/forgotPasswordForm', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !validateEmail(email)) {
      return res.status(400).json({ success: false, message: 'Valid email is required' });
    }

    const result = await db.query(
      'SELECT email FROM signup_details WHERE email = $1',
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Email not found in our records' });
    }

    res.json({ success: true, message: 'Email verified, redirecting to reset password' });

  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ── RESET PASSWORD ────────────────────────────────────────────────────────────
app.post('/reset-password', async (req, res) => {
  try {
    const { email, confirm_Password } = req.body;

    if (!email || !confirm_Password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email' });
    }

    if (!validatePassword(confirm_Password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters with 1 uppercase, 1 lowercase, and 1 digit'
      });
    }

    const hashedPassword = await bcrypt.hash(confirm_Password, 12);

    const result = await db.query(
      'UPDATE signup_details SET password = $1 WHERE email = $2',
      [hashedPassword, email.toLowerCase()]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Email not found' });
    }

    res.json({ success: true, message: 'Password updated successfully!' });

  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ── PROTECTED ROUTE EXAMPLE ───────────────────────────────────────────────────
app.get('/api/dashboard', authenticateToken, (req, res) => {
  res.json({
    success: true,
    message: `Welcome, ${req.user.name}!`,
    user: req.user
  });
});






app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
