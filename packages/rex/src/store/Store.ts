import { EventBus } from '../EventBus';
import { EffectRunner } from '../effect/EffectRunner';
import { ActionPipeline } from '../pipeline/ActionPipeline';
import { middlewarePipelineHook } from '../middleware/Middleware';
import type { AnyPipelineHook } from '../pipeline/PipelineHook';
import type { TimeTravelPipelineHook } from '../pipeline/TimeTravelPipelineHook';
import type { Middleware } from '../middleware/Middleware';
import type { Reducer } from '../reducer/Reducer';
import { GraphLifecyclePipelineHook } from '../graph/GraphLifecyclePipelineHook';
import type { GraphStateContainer } from '../graph/StateGraph';

export interface StoreOptions<State, Action> {
  initialState: State;
  reducer: Reducer<State, Action>;
  middlewares?: Middleware<State, Action>[];
  pipelineHooks?: AnyPipelineHook<State, Action>[];
  timeTravel?: TimeTravelPipelineHook<State, Action>;
  eventBus?: EventBus;
}

type Subscriber<State> = (state: State) => void;

/**
 * Thread-safe store with Pipeline 2.0 hooks, ordered dispatch, and effect cancellation.
 */
export class Store<State, Action> {
  private state: State;
  private readonly initialState: State;
  private readonly pipeline: ActionPipeline<State, Action>;
  private readonly effectRunner = new EffectRunner<Action>();
  private readonly subscribers = new Set<Subscriber<State>>();
  private readonly eventBus: EventBus;
  private readonly timeTravel?: TimeTravelPipelineHook<State, Action>;
  private readonly queue: Action[] = [];
  private draining = false;

  constructor(options: StoreOptions<State, Action>) {
    this.initialState = options.initialState;
    this.state = options.initialState;
    this.eventBus = options.eventBus ?? new EventBus();
    this.timeTravel = options.timeTravel;

    const hooks: AnyPipelineHook<State, Action>[] = [
      ...(options.pipelineHooks ?? []),
      ...(options.middlewares ?? []).map(middlewarePipelineHook),
    ];

    if (options.timeTravel) {
      hooks.push(options.timeTravel.hook);
    }

    this.pipeline = new ActionPipeline(hooks, options.reducer);
  }

  getState(): State {
    return this.state;
  }

  getInitialState(): State {
    return this.initialState;
  }

  dispatch(action: Action): void {
    this.queue.push(action);
    if (!this.draining) {
      void this.drainQueue();
    }
  }

  subscribe(subscriber: Subscriber<State>): () => void {
    this.subscribers.add(subscriber);
    subscriber(this.state);
    return () => {
      this.subscribers.delete(subscriber);
    };
  }

  cancelEffect(id: import('../effect/EffectID').EffectID): void {
    this.effectRunner.cancel(id);
  }

  cancelAllEffects(): void {
    this.effectRunner.cancelAll();
  }

  undoTimeTravel(): State | undefined {
    const restored = this.timeTravel?.undo();
    if (restored === undefined) {
      return undefined;
    }
    this.state = restored;
    this.notifySubscribers(restored);
    return restored;
  }

  redoTimeTravel(): State | undefined {
    const restored = this.timeTravel?.redo();
    if (restored === undefined) {
      return undefined;
    }
    this.state = restored;
    this.notifySubscribers(restored);
    return restored;
  }

  getEventBus(): EventBus {
    return this.eventBus;
  }

  bindGraphLifecycle(hook: GraphLifecyclePipelineHook<GraphStateContainer, Action>): void {
    hook.bind(this.effectRunner);
  }

  private async drainQueue(): Promise<void> {
    this.draining = true;
    while (this.queue.length > 0) {
      const action = this.queue.shift()!;
      await this.process(action);
    }
    this.draining = false;
  }

  private async process(action: Action): Promise<void> {
    const stateBefore = this.state;
    const result = await this.pipeline.process(action, stateBefore, (next) => {
      this.dispatch(next);
    });

    if (!result) {
      return;
    }

    if (result.preReducerEffects.length > 0) {
      await this.effectRunner.run(result.preReducerEffects, (next) => this.dispatch(next));
    }

    this.state = result.stateAfter;
    this.notifySubscribers(result.stateAfter);

    if (result.postReducerEffects.length > 0) {
      await this.effectRunner.run(result.postReducerEffects, (next) => this.dispatch(next));
    }
  }

  private notifySubscribers(state: State): void {
    for (const subscriber of this.subscribers) {
      subscriber(state);
    }
  }
}

export function createStore<State, Action>(
  options: StoreOptions<State, Action>,
): Store<State, Action> {
  return new Store(options);
}

export type GraphStoreOptions<State extends GraphStateContainer, Action> =
  StoreOptions<State, Action> & {
    embedGraphAction: (action: import('../graph/GraphAction').GraphAction) => Action;
  };

/**
 * Store wrapper for apps using StateGraph with automatic graph lifecycle management.
 */
export class GraphStore<State extends GraphStateContainer, Action> {
  readonly store: Store<State, Action>;
  readonly lifecycleHook: GraphLifecyclePipelineHook<State, Action>;
  private readonly embedGraphAction: (action: import('../graph/GraphAction').GraphAction) => Action;

  constructor(options: GraphStoreOptions<State, Action>) {
    this.lifecycleHook = new GraphLifecyclePipelineHook<State, Action>();
    this.embedGraphAction = options.embedGraphAction;

    const pipelineHooks = [...(options.pipelineHooks ?? []), this.lifecycleHook.hook];

    this.store = new Store({
      ...options,
      pipelineHooks,
    });

    this.store.bindGraphLifecycle(this.lifecycleHook);
  }

  dispatch(action: Action): void {
    this.store.dispatch(action);
  }

  push(
    id: import('../graph/GraphNodeID').GraphNodeID,
    parent?: import('../graph/GraphNodeID').GraphNodeID,
    dependency?: string,
  ): void {
    this.dispatch(this.embedGraphAction({ type: 'push', id, parent, dependency }));
  }

  pop(): void {
    this.dispatch(this.embedGraphAction({ type: 'pop' }));
  }

  popTo(id: import('../graph/GraphNodeID').GraphNodeID): void {
    this.dispatch(this.embedGraphAction({ type: 'popTo', id }));
  }

  popToRoot(): void {
    this.dispatch(this.embedGraphAction({ type: 'popToRoot' }));
  }

  cancelEffect(id: import('../effect/EffectID').EffectID): void {
    this.store.cancelEffect(id);
  }

  subscribe(subscriber: (state: State) => void): () => void {
    return this.store.subscribe(subscriber);
  }

  getState(): State {
    return this.store.getState();
  }
}
