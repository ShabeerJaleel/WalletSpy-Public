import { EventEmitter } from 'events';

export interface EventQueue<T> {
  enqueue(event: T): void;
  onEvent(handler: (event: T) => void): void;
}

export class InMemoryEventQueue<T> implements EventQueue<T> {
  private queue: T[] = [];
  private emitter = new EventEmitter();

  enqueue(event: T): void {
    this.queue.push(event);
    setImmediate(() => this.emitter.emit('newEvent'));
  }

  onEvent(handler: (event: T) => void): void {
    this.emitter.on('newEvent', () => {
      const event = this.queue.shift();
      if (event) {
        setImmediate(() => handler(event));
      }
    });
  }
}