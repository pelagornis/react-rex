import { describe, expect, it } from 'vitest';
import {
  Effect,
  createReducer,
  createStore,
  graphNodeId,
  graphPush,
  graphPop,
  createStateGraph,
  type GraphStateContainer,
} from './index';

interface TestState {
  count: number;
  isLoading: boolean;
  errorMessage?: string;
  messages: string[];
}

type TestAction =
  | { type: 'increment' }
  | { type: 'decrement' }
  | { type: 'reset' }
  | { type: 'setLoading'; value: boolean }
  | { type: 'addMessage'; message: string }
  | { type: 'loadUser' }
  | { type: 'userLoaded'; name: string }
  | { type: 'asyncAction' }
  | { type: 'asyncActionCompleted'; value: number };

const testReducer = createReducer<TestState, TestAction>((state, action) => {
  switch (action.type) {
    case 'increment':
      state.count += 1;
      return [];
    case 'decrement':
      state.count -= 1;
      return [];
    case 'reset':
      state.count = 0;
      return [];
    case 'setLoading':
      state.isLoading = action.value;
      return [];
    case 'addMessage':
      state.messages.push(action.message);
      return [];
    case 'loadUser':
      state.isLoading = true;
      state.errorMessage = undefined;
      return [
        Effect.run(async (emitter) => {
          await sleep(10);
          emitter.send({ type: 'userLoaded', name: 'Test User' });
        }),
      ];
    case 'userLoaded':
      state.isLoading = false;
      state.messages.push(action.name);
      return [];
    case 'asyncAction':
      state.isLoading = true;
      return [
        Effect.run(async (emitter) => {
          await sleep(5);
          emitter.send({ type: 'asyncActionCompleted', value: 42 });
        }),
      ];
    case 'asyncActionCompleted':
      state.count = action.value;
      state.isLoading = false;
      return [];
    default:
      return [];
  }
});

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe('Effect', () => {
  it('creates none effect', () => {
    expect(Effect.none()).toBeDefined();
  });

  it('runs just effect', async () => {
    const actions: TestAction[] = [];
    await Effect.just<TestAction>({ type: 'increment' }).run((action) => actions.push(action));
    expect(actions).toEqual([{ type: 'increment' }]);
  });
});

describe('Store', () => {
  it('dispatches increment', async () => {
    const store = createStore({
      initialState: { count: 0, isLoading: false, messages: [] },
      reducer: testReducer,
    });

    store.dispatch({ type: 'increment' });
    await sleep(20);
    expect(store.getState().count).toBe(1);
  });

  it('handles async effects', async () => {
    const store = createStore({
      initialState: { count: 0, isLoading: false, messages: [] },
      reducer: testReducer,
    });

    store.dispatch({ type: 'asyncAction' });
    await sleep(100);
    expect(store.getState().count).toBe(42);
    expect(store.getState().isLoading).toBe(false);
  });

  it('processes actions in order', async () => {
    const store = createStore({
      initialState: { count: 0, isLoading: false, messages: [] },
      reducer: testReducer,
    });

    store.dispatch({ type: 'increment' });
    store.dispatch({ type: 'increment' });
    store.dispatch({ type: 'increment' });

    await sleep(50);
    expect(store.getState().count).toBe(3);
  });
});

describe('StateGraph', () => {
  it('pushes and pops nodes', () => {
    const graph = createStateGraph();
    const child = graphNodeId('child');

    expect(graphPush(graph, child)).toBe(true);
    expect(graph.activePath.map((id) => id.rawValue)).toEqual(['root', 'child']);

    graphPop(graph);
    expect(graph.activePath.map((id) => id.rawValue)).toEqual(['root']);
    expect(graph.nodes.child?.isMounted).toBe(false);
  });
});

describe('GraphStateContainer', () => {
  it('works with graph navigation reducer pattern', () => {
    interface AppState extends GraphStateContainer {
      graph: ReturnType<typeof createStateGraph>;
      count: number;
    }

    const state: AppState = {
      graph: createStateGraph(),
      count: 0,
    };

    graphPush(state.graph, graphNodeId('settings'));
    expect(state.graph.activePath).toHaveLength(2);
  });
});
