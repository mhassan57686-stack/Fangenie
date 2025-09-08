const onSaleQueue = require("../queues/onSale.queue");

async function scheduleEventOnSaleNotification(userId, event) {
  const delay = new Date(event.onSaleDate) - Date.now();

  if (delay <= 0) {
    console.log("Event already on sale, skipping scheduling.");
    return;
  }

  await onSaleQueue.add(
    "eventOnSale",
    { userId, eventId: event._id },
    {
      delay,
      jobId: `${userId}_${event._id}`,
      removeOnComplete: true,
      removeOnFail: false,
    }
  );
  console.log(
    `Scheduled notification for user ${userId} and event ${event._id}`
  );
}

async function cancelEventOnSaleNotification(userId, eventId) {
  const job = await onSaleQueue.getJob(`${userId}_${eventId}`);

  if (job) {
    await job.remove();
    console.log(
      `Cancelled notification for user ${userId} and event ${eventId}`
    );
  } else {
    console.log(
      `No scheduled notification found for user ${userId} and event ${eventId}`
    );
  }
  // await onSaleQueue.remove([`${userId}_${eventId}`]);
  // console.log(`Cancelled notification for user ${userId} and event ${eventId}`);
}

module.exports = {
  scheduleEventOnSaleNotification,
  cancelEventOnSaleNotification,
};
