import dotenv from "dotenv";

import { connectRabbitMQ } from "../../shared/rabbitmq.js";
import { EVENTS, QUEUES } from "../../shared/events.js";

dotenv.config();

async function startNotificationConsumer() {
  const channel = await connectRabbitMQ();

  console.log(
    `Notification Service aguardando eventos em ${QUEUES.NOTIFICATIONS}`,
  );

  channel.consume(
    QUEUES.NOTIFICATIONS,
    async (message) => {
      if (!message) {
        return;
      }

      const event = JSON.parse(message.content.toString());

      if (event.eventType === EVENTS.IMAGE_PROCESSED) {
        console.log("Notificação de sucesso:");
        console.log(`Usuário: ${event.data.userId}`);
        console.log(`Imagem: ${event.data.imageId}`);
        console.log("Resultado:", event.data.result);
      }

      if (event.eventType === EVENTS.PROCESSING_ERROR) {
        console.log("Notificação de erro:");
        console.log(`Usuário: ${event.data.userId}`);
        console.log(`Imagem: ${event.data.imageId}`);
        console.log("Erro:", event.data.error);
      }

      channel.ack(message);
    },
    {
      noAck: false,
    },
  );
}

startNotificationConsumer();
