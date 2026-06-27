# React-Rex

![Official](https://badge.pelagornis.com/official.svg)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7+-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18+-61dafb.svg)](https://react.dev/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

React-Rex is a modern state management library for React. Inspired by [swift-rex](https://github.com/pelagornis/swift-rex), TCA, and Redux, it provides unidirectional data flow with **async effects**, **Pipeline Hooks 2.0**, and **State Graph** navigation.

## Key Features

- **Store · Reducer · Action** — Simple, predictable state management
- **Async Effects** — One-shot and long-lived side effects with cancellation
- **Pipeline Hooks 2.0** — Phase-based observability (logging, analytics, time travel)
- **State Graph** — Tree-shaped navigation with mount/unmount lifecycle
- **Composable Reducers** — `combineReducers`, `scopeReducer`
- **Derived State** — Memoized computed values
- **React Integration** — `RexProvider`, `useRexSelector`, `useRexDispatch`
- **RexTesting** — `TestStore` harness for reducer and effect testing

## Architecture

**UI → Action → Pipeline Hooks → Reducer → (State + Effects) → UI**

| Phase | Description |
|-------|-------------|
| `willReceive` | Action entered the store |
| `willReduce` | About to run the reducer |
| `didReduce` | State before/after snapshot |
| `willRunEffects` | Effects about to start |
| `didRunEffects` | Effects finished |
| `didComplete` | Full cycle complete |

## Installation

```bash
npm install @pelagornis/rex @pelagornis/rex-react
```

For testing:

```bash
npm install -D @pelagornis/rex-testing
```

## Basic Usage

### 1. Define State & Actions

```typescript
interface AppState {
  count: number;
  isLoading: boolean;
}

type AppAction =
  | { type: 'increment' }
  | { type: 'loadFromServer' }
  | { type: 'loadedFromServer'; value: number };
```

### 2. Define Reducer

```typescript
import { createReducer, Effect } from '@pelagornis/rex';

const appReducer = createReducer<AppState, AppAction>((state, action) => {
  switch (action.type) {
    case 'increment':
      state.count += 1;
      return [];
    case 'loadFromServer':
      state.isLoading = true;
      return [
        Effect.run(async (emitter) => {
          const value = await fetchCount();
          emitter.send({ type: 'loadedFromServer', value });
        }),
      ];
    case 'loadedFromServer':
      state.count = action.value;
      state.isLoading = false;
      return [];
    default:
      return [];
  }
});
```

### 3. Create Store

```typescript
import { createStore, loggingPipelineHook } from '@pelagornis/rex';

const store = createStore({
  initialState: { count: 0, isLoading: false },
  reducer: appReducer,
  pipelineHooks: [loggingPipelineHook({ label: 'App' })],
});
```

### 4. React Integration

```tsx
import { RexProvider, useRexSelector, useRexDispatch } from '@pelagornis/rex-react';

function Counter() {
  const count = useRexSelector<AppState, AppAction, number>((s) => s.count);
  const dispatch = useRexDispatch<AppState, AppAction>();

  return <button onClick={() => dispatch({ type: 'increment' })}>{count}</button>;
}

function App() {
  return (
    <RexProvider store={store}>
      <Counter />
    </RexProvider>
  );
}
```

## Pipeline Hooks & Time Travel

```typescript
import { TimeTravelPipelineHook } from '@pelagornis/rex';

const timeTravel = new TimeTravelPipelineHook<AppState, AppAction>();

const store = createStore({
  initialState,
  reducer: appReducer,
  pipelineHooks: [timeTravel.hook],
  timeTravel,
});

store.undoTimeTravel();
store.redoTimeTravel();
```

## State Graph

```typescript
import {
  GraphStore,
  createStateGraph,
  graphNavigationReducer,
  type GraphStateContainer,
} from '@pelagornis/rex';

interface AppState extends GraphStateContainer {
  graph: ReturnType<typeof createStateGraph>;
  messages: string[];
}

const graphStore = new GraphStore({
  initialState: { graph: createStateGraph(), messages: [] },
  reducer: appReducer,
  embedGraphAction: (action) => ({ type: 'graph', action }),
});

graphStore.push(graphNodeId('settings'));
graphStore.pop();
```

## Testing

```typescript
import { TestStore } from '@pelagornis/rex-testing';

const testStore = new TestStore({
  initialState: { count: 0, isLoading: false },
  reducer: appReducer,
});

await testStore.send({ type: 'increment' });
testStore.assertState({ count: 1, isLoading: false });
```

## Monorepo Packages

| Package | Description |
|---------|-------------|
| `@pelagornis/rex` | Core store, reducer, effects, pipeline, graph |
| `@pelagornis/rex-react` | React hooks and provider |
| `@pelagornis/rex-testing` | Test harness |

## Example

```bash
cd react-rex
npm install
npm run build
cd examples/counter
npm run dev
```

## License

MIT — see [LICENSE](LICENSE).
