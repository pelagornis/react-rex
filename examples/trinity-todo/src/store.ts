import {
  Effect,
  createReducer,
  createStore,
  loggingPipelineHook,
} from '@pelagornis/rex';
import type { TodoItem, TodoStoreAction, TodoStoreState } from './types';
import { createTodoItem } from './types';

export const todoReducer = createReducer<TodoStoreState, TodoStoreAction>((state, action) => {
  switch (action.type) {
    case 'addItem': {
      const trimmed = action.text.trim();
      if (!trimmed) return [];
      state.items.unshift(createTodoItem(trimmed));
      state.errorMessage = undefined;
      return [];
    }
    case 'toggleItem': {
      const item = state.items.find((entry) => entry.id === action.id);
      if (item) item.isCompleted = !item.isCompleted;
      return [];
    }
    case 'removeItem':
      state.items = state.items.filter((item) => item.id !== action.id);
      return [];
    case 'setFilter':
      state.filter = action.filter;
      return [];
    case 'setLoading':
      state.loading = action.value;
      return [];
    case 'clearCompleted':
      state.items = state.items.filter((item) => !item.isCompleted);
      return [];
    case 'loadTodos':
      state.loading = true;
      state.errorMessage = undefined;
      return [
        Effect.run<TodoStoreAction>(async (emitter) => {
          await new Promise((resolve) => setTimeout(resolve, 700));
          const sample: TodoItem[] = [
            createTodoItem('Learn React-Rex'),
            createTodoItem('Model Trinity Graph', true),
            createTodoItem('Generate Web app from graph'),
          ];
          emitter.send({ type: 'todosLoaded', items: sample });
        }),
      ];
    case 'todosLoaded':
      state.items = action.items;
      state.loading = false;
      return [];
    case 'setError':
      state.errorMessage = action.message;
      state.loading = false;
      return [];
    case 'clearError':
      state.errorMessage = undefined;
      return [];
    default:
      return [];
  }
});

export const todoStore = createStore<TodoStoreState, TodoStoreAction>({
  initialState: {
    items: [],
    filter: 'all',
    loading: false,
  },
  reducer: todoReducer,
  pipelineHooks: [loggingPipelineHook({ label: 'TrinityTodo' })],
});

export type { TodoStoreAction, TodoStoreState, TodoItem };
