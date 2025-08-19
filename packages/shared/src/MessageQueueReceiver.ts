import { Worker, Job } from 'bullmq';
import { dragonflyConfig } from './config';

export class MessageQueueReceiver<T> {
  private worker: Worker<T>;
  private handler?: (message: T) => Promise<void>;

  constructor(queueName: string, handler: (message: T) => Promise<void>) {
    this.handler = handler;
    this.worker = new Worker<T>(
        queueName,
      async (job: Job<T>) => {
        if (this.handler) {
          await this.handler(job.data);
        }
      },
      {
        connection: {
          host: dragonflyConfig.host,
          port: dragonflyConfig.port,
        },
      }
    );
  }

  async close(): Promise<void> {
    await this.worker.close();
  }
}