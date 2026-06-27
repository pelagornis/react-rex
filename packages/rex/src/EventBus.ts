import type { EventItem } from './EventItem';

type EventHandler = (event: EventItem) => void;

/**
 * Thread-safe event bus for decoupled pub/sub across the application.
 */
export class EventBus {
  private readonly subscribers: EventHandler[] = [];
  private readonly queue: EventItem[] = [];
  private draining = false;

  publish(event: EventItem): void {
    this.queue.push(event);
    if (!this.draining) {
      void this.drainQueue();
    }
  }

  subscribe(handler: EventHandler): () => void {
    this.subscribers.push(handler);
    return () => {
      const index = this.subscribers.indexOf(handler);
      if (index >= 0) {
        this.subscribers.splice(index, 1);
      }
    };
  }

  subscribeTo<T extends EventItem>(
    predicate: (event: EventItem) => event is T,
    handler: (event: T) => void,
  ): () => void {
    return this.subscribe((event) => {
      if (predicate(event)) {
        handler(event);
      }
    });
  }

  clear(): void {
    this.subscribers.length = 0;
    this.queue.length = 0;
  }

  private async drainQueue(): Promise<void> {
    this.draining = true;
    while (this.queue.length > 0) {
      const event = this.queue.shift()!;
      for (const subscriber of this.subscribers) {
        subscriber(event);
      }
    }
    this.draining = false;
  }
}
