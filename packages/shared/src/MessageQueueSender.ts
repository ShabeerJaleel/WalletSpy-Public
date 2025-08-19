import { Queue } from 'bullmq';
import { dragonflyConfig } from './config';

export class MessageQueueSender<T> {
  private queue: Queue;

  constructor(queueName: string) {
    this.queue = new Queue(queueName, {
      connection: {
        host: dragonflyConfig.host,
        port: dragonflyConfig.port,
      },
    });
  }

  async send(message: T): Promise<void> {
    await this.queue.add('message', message);
  }
}