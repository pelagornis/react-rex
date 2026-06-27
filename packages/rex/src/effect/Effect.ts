import { EffectEmitter } from './EffectEmitter';
import { EffectID } from './EffectID';

export type EffectOperation<Action> = (
  emitter: EffectEmitter<Action>,
) => Promise<void>;

export type EffectStreamFactory<Action> = () => AsyncIterable<Action>;

/**
 * Reactive side effect modeled as an async stream of actions.
 */
export class Effect<Action> {
  readonly id?: EffectID;
  readonly cancelInFlight: boolean;

  private constructor(
    id: EffectID | undefined,
    cancelInFlight: boolean,
    private readonly streamFactory: EffectStreamFactory<Action>,
  ) {
    this.id = id;
    this.cancelInFlight = cancelInFlight;
  }

  static none<Action>(): Effect<Action> {
    return Effect.run(async () => {});
  }

  static run<Action>(
    operation: EffectOperation<Action>,
    options?: { id?: EffectID; cancelInFlight?: boolean },
  ): Effect<Action> {
    return new Effect(
      options?.id,
      options?.cancelInFlight ?? false,
      () => Effect.closureStream(operation),
    );
  }

  static cancellable<Action>(
    id: EffectID,
    operation: EffectOperation<Action>,
    cancelInFlight = true,
  ): Effect<Action> {
    return Effect.run(operation, { id, cancelInFlight });
  }

  static stream<Action>(
    factory: EffectStreamFactory<Action>,
    options?: { id?: EffectID; cancelInFlight?: boolean },
  ): Effect<Action> {
    return new Effect(options?.id, options?.cancelInFlight ?? false, factory);
  }

  static just<Action>(action: Action): Effect<Action> {
    return Effect.run(async (emitter) => {
      emitter.send(action);
    });
  }

  static many<Action>(...actions: Action[]): Effect<Action> {
    return Effect.run(async (emitter) => {
      for (const action of actions) {
        emitter.send(action);
      }
    });
  }

  static delayed<Action>(action: Action, delayMs: number): Effect<Action> {
    return Effect.run(async (emitter) => {
      await sleep(delayMs);
      emitter.send(action);
    });
  }

  static sequence<Action>(...actions: Action[]): Effect<Action> {
    return Effect.many(...actions);
  }

  static combine<Action>(...effects: Effect<Action>[]): Effect<Action> {
    return Effect.stream(async function* () {
      const iterators = effects.map((effect) => effect.makeStream()[Symbol.asyncIterator]());
      const pending = new Set(iterators.map((_, index) => index));

      while (pending.size > 0) {
        await Promise.all(
          [...pending].map(async (index) => {
            const result = await iterators[index].next();
            if (result.done) {
              pending.delete(index);
            } else {
              return result.value;
            }
          }),
        ).then((values) => {
          for (const value of values) {
            if (value !== undefined) {
              return value;
            }
          }
        });
      }
    });
  }

  static fromAsyncIterable<Action>(
    iterable: AsyncIterable<Action>,
  ): Effect<Action> {
    return Effect.stream(() => iterable);
  }

  cancellable(id: EffectID, cancelInFlight = true): Effect<Action> {
    return new Effect(id, cancelInFlight, this.streamFactory);
  }

  makeStream(): AsyncIterable<Action> {
    return this.streamFactory();
  }

  async run(dispatch: (action: Action) => void): Promise<void> {
    for await (const action of this.makeStream()) {
      dispatch(action);
    }
  }

  private static async *closureStream<Action>(
    operation: EffectOperation<Action>,
  ): AsyncGenerator<Action> {
    const queue: Action[] = [];
    let resolveNext: ((value: IteratorResult<Action>) => void) | null = null;
    let finished = false;

    const emitter = new EffectEmitter<Action>((action) => {
      if (resolveNext) {
        resolveNext({ value: action, done: false });
        resolveNext = null;
      } else {
        queue.push(action);
      }
    });

    const task = operation(emitter).finally(() => {
      finished = true;
      if (resolveNext) {
        resolveNext({ value: undefined as never, done: true });
        resolveNext = null;
      }
    });

    while (!finished || queue.length > 0) {
      if (queue.length > 0) {
        yield queue.shift()!;
        continue;
      }

      const result = await new Promise<IteratorResult<Action>>((resolve) => {
        resolveNext = resolve;
      });

      if (result.done) {
        break;
      }
      yield result.value;
    }

    await task;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
