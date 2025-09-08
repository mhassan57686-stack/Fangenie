const { Queue } = require("bullmq");

const connection = {
  connection: {
    url: process.env.REDIS_URL,
  },
};
const onSaleQueue = new Queue("onSaleQueue", connection);

module.exports = onSaleQueue;
