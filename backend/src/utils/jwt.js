const jwt = require("jsonwebtoken");

function signToken({ userId, role }, secret) {
  return jwt.sign({ sub: userId, role }, secret, { expiresIn: "7d" });
}

function verifyToken(token, secret) {
  return jwt.verify(token, secret);
}

module.exports = { signToken, verifyToken };

