const User = require("../models/User");
const firebase = require("firebase-admin");

const sendNotification = async ({ userId, title, description }) => {
  console.log("notfication message", { userId, title, description });
  try {
    const user = await User.findById(userId);
    console.log(user);
    if (!user) {
      console.error(`User not found: ${userId}`);
      return;
    }

    const deviceToken = user.mobileDeviceToken;
    console.log("deviceToken", deviceToken);
    if (!deviceToken) {
      console.error(`Device token not available for user: ${userId}`);
      return;
    }
    const message = {
      token: deviceToken,
      notification: {
        title: title,
        body: description,
      },
      android: {
        priority: "high",
      },
      //for IOS
      apns: {
        payload: {
          aps: {
            alert: {
              title: title,
              body: description,
            },
            sound: "default",
          },
        },
      },
    };
    const response = await firebase.messaging().send(message);
    console.log("Successfully sent message to user:", userId, response);
  } catch (error) {
    console.error("Error sending message to user:", userId, error.message);
  }
};

module.exports = {
  sendNotification,
};
