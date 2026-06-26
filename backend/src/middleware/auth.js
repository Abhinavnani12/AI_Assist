const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_enterprise_rag_key_2026_jwt_token_auth';

/**
 * Main authentication middleware to verify JWT
 */
function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No authentication token provided.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, name, email, role }
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired authentication token.' });
  }
}

/**
 * Middleware to restrict access to Admins only
 */
function isAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access forbidden. Administrator privileges required.' });
  }

  next();
}

/**
 * Middleware to restrict access to Employees only (no admins allowed)
 */
function isEmployeeOnly(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  if (req.user.role !== 'employee') {
    return res.status(403).json({ error: 'Access forbidden. Employee privileges required.' });
  }

  next();
}

/**
 * Middleware to restrict access to Employees and Admins
 */
function isEmployee(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  const allowedRoles = ['employee', 'admin'];
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Access forbidden. Employee role required.' });
  }

  next();
}

module.exports = {
  verifyToken,
  isAdmin,
  isEmployee,
  isEmployeeOnly
};
