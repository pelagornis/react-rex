import type { Middleware } from '@pelagornis/rex';
import {
  Store,
  type AnyPipelineHook,
  type Reducer,
  type TimeTravelPipelineHook,
} from '@pelagornis/rex';

export interface TestStoreOptions<State, Action> {
  initialState: State;
  reducer: Reducer<State, Action>;
  middlewares?: Middleware<State, Action>[];
  pipelineHooks?: AnyPipelineHook<State, Action>[];
  timeoutMs?: number;
}

/**
 * Test harness that drives a Store and asserts state changes.
 */
export class TestStore<State, Action> {
  private readonly store: Store<State, Action>;
  private readonly timeoutMs: number;
  state: State;

  constructor(options: TestStoreOptions<State, Action>) {
    this.state = options.initialState;
    this.timeoutMs = options.timeoutMs ?? 1000;
    this.store = new Store({
      initialState: options.initialState,
      reducer: options.reducer,
      middlewares: options.middlewares,
      pipelineHooks: options.pipelineHooks,
    });
    this.store.subscribe((next: State) => {
      this.state = next;
    });
  }

  dispatch(action: Action): void {
    this.store.dispatch(action);
  }

  async send(action: Action): Promise<void> {
    const before = this.state;
    this.dispatch(action);
    const updated = await this.waitForChange(before);
    if (!updated) {
      throw new Error(`Timed out waiting for state change after action: ${String(action)}`);
    }
  }

  assertState(expected: State, isEqual: (a: State, b: State) => boolean = Object.is): void {
    if (!isEqual(this.state, expected)) {
      throw new Error(
        `State assertion failed.\nExpected: ${JSON.stringify(expected)}\nActual: ${JSON.stringify(this.state)}`,
      );
    }
  }

  get underlyingStore(): Store<State, Action> {
    return this.store;
  }

  private async waitForChange(before: State): Promise<boolean> {
    const steps = Math.max(1, Math.floor(this.timeoutMs / 1));
    for (let i = 0; i < steps; i += 1) {
      if (this.state !== before) {
        return true;
      }
      const current = this.store.getState();
      if (current !== before) {
        this.state = current;
        return true;
      }
      await sleep(1);
    }
    return this.state !== before;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export type { TimeTravelPipelineHook };
