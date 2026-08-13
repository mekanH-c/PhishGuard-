const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'phishguard_super_secret_jwt_access_key_2026';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'phishguard_super_secret_jwt_refresh_key_2026';

// Fallback in-memory store if DB is disconnected
const mockUsers = new Map();

const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { id: user._id || user.id, email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: '15m' }
  );

  const refreshToken = jwt.sign(
    { id: user._id || user.id },
    JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );

  return { accessToken, refreshToken };
};

const setTokenCookies = (res, accessToken, refreshToken) => {
  const isProd = process.env.NODE_ENV === 'production';
  
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 15 * 60 * 1000, // 15 mins
  });

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    let existingUser = null;
    try {
      existingUser = await User.findOne({ email: email.toLowerCase() });
    } catch (dbErr) {
      existingUser = mockUsers.get(email.toLowerCase());
    }

    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    let newUser = null;
    try {
      newUser = await User.create({
        name,
        email: email.toLowerCase(),
        passwordHash,
      });
    } catch (dbErr) {
      newUser = {
        _id: 'mock_user_' + Date.now(),
        name,
        email: email.toLowerCase(),
        passwordHash,
        createdAt: new Date(),
      };
      mockUsers.set(email.toLowerCase(), newUser);
    }

    const { accessToken, refreshToken } = generateTokens(newUser);

    try {
      if (newUser.save) {
        newUser.refreshToken = refreshToken;
        await newUser.save();
      }
    } catch (saveErr) {
      newUser.refreshToken = refreshToken;
    }

    setTokenCookies(res, accessToken, refreshToken);

    return res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: newUser._id || newUser.id,
        name: newUser.name,
        email: newUser.email,
      },
      accessToken,
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ error: 'Server error during registration' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    let user = null;
    try {
      user = await User.findOne({ email: email.toLowerCase() });
    } catch (dbErr) {
      user = mockUsers.get(email.toLowerCase());
    }

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const { accessToken, refreshToken } = generateTokens(user);

    try {
      if (user.save) {
        user.refreshToken = refreshToken;
        await user.save();
      }
    } catch (saveErr) {
      user.refreshToken = refreshToken;
    }

    setTokenCookies(res, accessToken, refreshToken);

    return res.status(200).json({
      message: 'Logged in successfully',
      user: {
        id: user._id || user.id,
        name: user.name,
        email: user.email,
      },
      accessToken,
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Server error during login' });
  }
};

const refresh = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({ error: 'Refresh token missing' });
    }

    const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
    let user = null;

    try {
      user = await User.findById(decoded.id);
    } catch (dbErr) {
      for (const u of mockUsers.values()) {
        if ((u._id || u.id) === decoded.id) {
          user = u;
          break;
        }
      }
    }

    if (!user) {
      return res.status(401).json({ error: 'Invalid refresh token payload' });
    }

    const { accessToken: newAccessToken, refreshToken: newRefreshToken } = generateTokens(user);

    try {
      if (user.save) {
        user.refreshToken = newRefreshToken;
        await user.save();
      }
    } catch (saveErr) {
      user.refreshToken = newRefreshToken;
    }

    setTokenCookies(res, newAccessToken, newRefreshToken);

    return res.status(200).json({
      accessToken: newAccessToken,
      user: {
        id: user._id || user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    return res.status(401).json({ error: 'Refresh token invalid or expired' });
  }
};

const logout = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (refreshToken) {
      try {
        const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
        const user = await User.findById(decoded.id);
        if (user) {
          user.refreshToken = null;
          await user.save();
        }
      } catch (e) {
        // Silent token decode catch on logout
      }
    }

    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');

    return res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Logout error' });
  }
};

module.exports = {
  register,
  login,
  refresh,
  logout,
};
