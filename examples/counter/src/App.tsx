import { useRexDispatch, useRexSelector } from '@pelagornis/rex-react';
import type { AppAction, AppState } from './store';

export function App() {
  const count = useRexSelector<AppState, AppAction, number>((state) => state.count);
  const isLoading = useRexSelector<AppState, AppAction, boolean>((state) => state.isLoading);
  const lastUpdated = useRexSelector<AppState, AppAction, number>((state) => state.lastUpdated);
  const dispatch = useRexDispatch<AppState, AppAction>();

  return (
    <main className="app">
      <h1>React-Rex Counter</h1>
      <p className="count">{count}</p>
      <p className="meta">
        {isLoading ? 'Loading…' : `Updated ${new Date(lastUpdated).toLocaleTimeString()}`}
      </p>
      <div className="actions">
        <button type="button" onClick={() => dispatch({ type: 'decrement' })}>
          −
        </button>
        <button type="button" onClick={() => dispatch({ type: 'increment' })}>
          +
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'loadFromServer' })}
          disabled={isLoading}
        >
          Load from server
        </button>
      </div>
    </main>
  );
}
