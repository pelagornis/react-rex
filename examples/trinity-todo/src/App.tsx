import { useRexDispatch, useRexSelector } from '@pelagornis/rex-react';
import { useState } from 'react';
import type { TodoFilter, TodoStoreAction, TodoStoreState } from './store';
import {
  activeCount,
  completedCount,
  filteredItems,
} from './types';

const filterLabels: Record<TodoFilter, string> = {
  all: 'All',
  active: 'Active',
  completed: 'Done',
};

export function App() {
  const state = useRexSelector<TodoStoreState, TodoStoreAction, TodoStoreState>(
    (current) => current,
  );
  const dispatch = useRexDispatch<TodoStoreState, TodoStoreAction>();
  const [newItemText, setNewItemText] = useState('');
  const items = filteredItems(state);

  return (
    <main className="app">
      <header>
        <h1>Trinity Todo</h1>
        <p className="meta">
          {activeCount(state)} active · {completedCount(state)} done
        </p>
      </header>

      <section className="toolbar">
        <div className="filters" role="tablist" aria-label="Todo filters">
          {(Object.keys(filterLabels) as TodoFilter[]).map((filter) => (
            <button
              key={filter}
              type="button"
              className={state.filter === filter ? 'active' : ''}
              onClick={() => dispatch({ type: 'setFilter', filter })}
            >
              {filterLabels[filter]}
            </button>
          ))}
        </div>
        <div className="actions">
          <button type="button" onClick={() => dispatch({ type: 'loadTodos' })}>
            Load Sample
          </button>
          <button
            type="button"
            disabled={completedCount(state) === 0}
            onClick={() => dispatch({ type: 'clearCompleted' })}
          >
            Clear Completed
          </button>
        </div>
      </section>

      {state.errorMessage ? (
        <div className="banner error">
          <span>{state.errorMessage}</span>
          <button type="button" onClick={() => dispatch({ type: 'clearError' })}>
            Dismiss
          </button>
        </div>
      ) : null}

      {state.loading ? <p className="loading">Loading todos…</p> : null}

      <ul className="todo-list">
        {items.length === 0 && !state.loading ? (
          <li className="empty">{emptyMessage(state.filter)}</li>
        ) : (
          items.map((item) => (
            <li key={item.id} className={item.isCompleted ? 'completed' : ''}>
              <button
                type="button"
                className="toggle"
                onClick={() => dispatch({ type: 'toggleItem', id: item.id })}
                aria-label="Toggle todo"
              >
                {item.isCompleted ? '✓' : '○'}
              </button>
              <div>
                <strong>{item.text}</strong>
                <small>{new Date(item.createdAt).toLocaleTimeString()}</small>
              </div>
              <button
                type="button"
                className="remove"
                onClick={() => dispatch({ type: 'removeItem', id: item.id })}
              >
                Remove
              </button>
            </li>
          ))
        )}
      </ul>

      <form
        className="composer"
        onSubmit={(event) => {
          event.preventDefault();
          const text = newItemText.trim();
          if (!text) return;
          dispatch({ type: 'addItem', text });
          setNewItemText('');
        }}
      >
        <input
          value={newItemText}
          onChange={(event) => setNewItemText(event.target.value)}
          placeholder="New todo"
          aria-label="New todo"
        />
        <button type="submit">Add</button>
      </form>
    </main>
  );
}

function emptyMessage(filter: TodoFilter): string {
  switch (filter) {
    case 'all':
      return 'Add a todo or load the sample list.';
    case 'active':
      return 'No active todos in this filter.';
    case 'completed':
      return 'No completed todos yet.';
    default:
      return 'No todos.';
  }
}
