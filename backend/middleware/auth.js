const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'phishguard_super_secret_jwt_access_key_2026';

const protect = async (req, res, next) => {
  let token = null;

  // 1. Check Authorization header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  // 2. Fallback to accessToken cookie if present
  else if (req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }

  if (!token) {
    return res.status(401).json({ error: 'Not authorized, access token missing' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = { id: decoded.id, email: decoded.email, name: decoded.name };
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token expired or invalid. Please refresh or login again.' });
  }
};

module.exports = { protect };
