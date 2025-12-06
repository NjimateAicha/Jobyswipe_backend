// utils/tokens.js
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcrypt');

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET;
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
const ACCESS_EXPIRES = process.env.ACCESS_TOKEN_EXPIRES_IN || '15m';
const REFRESH_EXPIRES = process.env.REFRESH_TOKEN_EXPIRES_IN || '30d';

function signAccessToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, ACCESS_SECRET, { expiresIn: ACCESS_EXPIRES });
}

function signRefreshToken(user) {
  // tid can help with rotation & invalidation
  return jwt.sign({ sub: user.id, tid: uuidv4() }, REFRESH_SECRET, { expiresIn: REFRESH_EXPIRES });
}

// optional: hash refresh token before storing
async function hashToken(token) {
  return await bcrypt.hash(token, 10);
}
async function compareToken(token, hash) {
  return await bcrypt.compare(token, hash);
}

module.exports = { signAccessToken, signRefreshToken, hashToken, compareToken };
