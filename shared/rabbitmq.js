import amqp from "amqplib";
import { EXCHANGES, QUEUES, ROUTING_KEYS } from "./events.js";

let connection = null;
let channel = null;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function configureBroker(nextChannel) {
  await nextChannel.assertExchange(EXCHANGES.EVENTS, "topic", {
    durable: true,
  });

  await nextChannel.assertQueue(QUEUES.IMAGE_PROCESS, {
    durable: true,
  });

  await nextChannel.assertQueue(QUEUES.IMAGE_PROCESSED, {
    durable: true,
  });

  await nextChannel.assertQueue(QUEUES.NOTIFICATIONS, {
    durable: true,
  });

  await nextChannel.assertQueue(QUEUES.IMAGE_STATUS_UPDATES, {
    durable: true,
  });

  await nextChannel.bindQueue(
    QUEUES.IMAGE_PROCESS,
    EXCHANGES.EVENTS,
    ROUTING_KEYS.IMAGE_UPLOADED,
  );

  await nextChannel.bindQueue(
    QUEUES.IMAGE_PROCESSED,
    EXCHANGES.EVENTS,
    ROUTING_KEYS.IMAGE_PROCESSED,
  );

  await nextChannel.bindQueue(
    QUEUES.NOTIFICATIONS,
    EXCHANGES.EVENTS,
    ROUTING_KEYS.IMAGE_PROCESSED,
  );

  await nextChannel.bindQueue(
    QUEUES.NOTIFICATIONS,
    EXCHANGES.EVENTS,
    ROUTING_KEYS.PROCESSING_ERROR,
  );

  await nextChannel.bindQueue(
    QUEUES.IMAGE_STATUS_UPDATES,
    EXCHANGES.EVENTS,
    ROUTING_KEYS.IMAGE_PROCESSING_STARTED,
  );

  await nextChannel.bindQueue(
    QUEUES.IMAGE_STATUS_UPDATES,
    EXCHANGES.EVENTS,
    ROUTING_KEYS.IMAGE_PROCESSED,
  );

  await nextChannel.bindQueue(
    QUEUES.IMAGE_STATUS_UPDATES,
    EXCHANGES.EVENTS,
    ROUTING_KEYS.PROCESSING_ERROR,
  );
}

export async function connectRabbitMQ(retries = 10, delay = 3000) {
  if (channel) {
    return channel;
  }

  const rabbitmqUrl = process.env.RABBITMQ_URL;

  if (!rabbitmqUrl) {
    throw new Error("RABBITMQ_URL não foi configurada.");
  }

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      connection = await amqp.connect(rabbitmqUrl);
      channel = await connection.createChannel();

      await configureBroker(channel);

      console.log("RabbitMQ conectado com exchange, filas e bindings");

      return channel;
    } catch (error) {
      console.log(
        `RabbitMQ ainda não está pronto. Tentativa ${attempt}/${retries}.`,
      );

      if (attempt === retries) {
        console.error("Não foi possível conectar ao RabbitMQ:", error);
        throw error;
      }

      await sleep(delay);
    }
  }
}

export function getChannel() {
  if (!channel) {
    throw new Error("RabbitMQ ainda não foi conectado.");
  }

  return channel;
}

export async function closeRabbitMQ() {
  if (channel) {
    await channel.close();
    channel = null;
  }

  if (connection) {
    await connection.close();
    connection = null;
  }
}
