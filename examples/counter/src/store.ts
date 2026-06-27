import {
  Effect,
  createReducer,
  createStore,
  loggingPipelineHook,
} from '@pelagornis/rex';

export interface AppState {
  count: number;
  isLoading: boolean;
  errorMessage?: string;
  lastUpdated: number;
}

export type AppAction =
  | { type: 'increment' }
  | { type: 'decrement' }
  | { type: 'loadFromServer' }
  | { type: 'loadedFromServer'; value: number }
  | { type: 'setError'; message?: string };

export const appReducer = createReducer<AppState, AppAction>((state, action) => {
  switch (action.type) {
    case 'increment':
      state.count += 1;
      state.lastUpdated = Date.now();
      return [];
    case 'decrement':
      state.count -= 1;
      state.lastUpdated = Date.now();
      return [];
    case 'loadFromServer':
      state.isLoading = true;
      state.errorMessage = undefined;
      return [
        Effect.run(async (emitter) => {
          await new Promise((resolve) => setTimeout(resolve, 800));
          emitter.send({ type: 'loadedFromServer', value: 500 });
        }),
      ];
    case 'loadedFromServer':
      state.count = action.value;
      state.isLoading = false;
      state.lastUpdated = Date.now();
      return [];
    case 'setError':
      state.errorMessage = action.message;
      state.isLoading = false;
      state.lastUpdated = Date.now();
      return [];
    default:
      return [];
  }
});

export const appStore = createStore({
  initialState: {
    count: 0,
    isLoading: false,
    lastUpdated: Date.now(),
  },
  reducer: appReducer,
  pipelineHooks: [loggingPipelineHook({ label: 'CounterApp' })],
});
