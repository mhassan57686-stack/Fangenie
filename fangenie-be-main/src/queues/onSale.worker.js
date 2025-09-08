const { Worker } = require("bullmq");
const notificationService = require("../services/notification.service");
const Event = require("../models/Event");
const User = require("../models/User");
const { sendOnSaleEmail } = require("../utils/email");

const connection = {
  connection: {
    url: process.env.REDIS_URL,
  },
};
const onSaleWorker = new Worker(
  "onSaleQueue",
  async (job) => {
    if (job.name === "eventOnSale") {
      const { userId, eventId } = job.data;
      console.log(`Sending on-sale notification and email to user ${userId} for event ${eventId}`)
      const event = await Event.findById(eventId).populate("venueId","name");
      const user = await User.findById(userId);
      await notificationService.createEventReminderNotification(userId, event);
      await sendOnSaleEmail(user.email, event);
    }
  },
  connection
);

onSaleWorker.on("ready", () => {
  console.log("✅ Worker is ready and connected to Redis");
});

onSaleWorker.on("failed", (job, err) => {
  console.error(`Job failed: ${job.id}`, err);
});

onSaleWorker.on("completed", (job) => {
  console.log(`Job completed: ${job.id}`);
});
