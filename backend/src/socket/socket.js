const { Server } = require("socket.io");
const { verifyToken } = require("../utils/jwt");
const { env } = require("../config/env");
const { isAllowedOrigin } = require("../config/origins");
const User = require("../models/User");

function userRoom(userId) {
  return `user:${String(userId)}`;
}

function createSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (isAllowedOrigin(origin)) return callback(null, true);
        return callback(new Error(`CORS blocked for origin: ${origin}`));
      },
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || "";
      if (!token) return next(new Error("UNAUTHORIZED"));
      const payload = verifyToken(token, env.JWT_SECRET);
      const user = await User.findById(payload.sub).lean();
      if (!user) return next(new Error("UNAUTHORIZED"));
      socket.user = { id: String(user._id), role: user.role, name: user.name };
      next();
    } catch (e) {
      next(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", (socket) => {
    const uid = socket.user.id;
    socket.join(userRoom(uid));
    socket.emit("connected", { userId: uid });

    socket.on("thread:join", (threadId) => {
      if (!threadId) return;
      socket.join(`thread:${String(threadId)}`);
    });
  });

  return io;
}

module.exports = { createSocketServer, userRoom };

