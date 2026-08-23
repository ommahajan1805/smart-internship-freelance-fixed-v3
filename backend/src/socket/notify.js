const Notification = require("../models/Notification");
const { userRoom } = require("./socket");

function createNotifier(io) {
  return {
    async notify(userId, payload) {
      const doc = await Notification.create({
        userId,
        type: payload.type,
        title: payload.title,
        body: payload.body || "",
        link: payload.link || "",
      });
      io.to(userRoom(userId)).emit("notification:new", { notification: doc });
      return doc;
    },
  };
}

module.exports = { createNotifier };

