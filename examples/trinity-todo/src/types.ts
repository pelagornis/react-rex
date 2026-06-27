export type TodoFilter = 'all' | 'active' | 'completed';

export interface TodoItem {
  id: string;
  text: string;
  isCompleted: boolean;
  createdAt: number;
}

export interface TodoStoreState {
  items: TodoItem[];
  filter: TodoFilter;
  loading: boolean;
  errorMessage?: string;
}

export type TodoStoreAction =
  | { type: 'addItem'; text: string }
  | { type: 'toggleItem'; id: string }
  | { type: 'removeItem'; id: string }
  | { type: 'setFilter'; filter: TodoFilter }
  | { type: 'setLoading'; value: boolean }
  | { type: 'clearCompleted' }
  | { type: 'loadTodos' }
  | { type: 'todosLoaded'; items: TodoItem[] }
  | { type: 'setError'; message?: string }
  | { type: 'clearError' };

export function createTodoItem(text: string, isCompleted = false): TodoItem {
  return {
    id: crypto.randomUUID(),
    text,
    isCompleted,
    createdAt: Date.now(),
  };
}

export function filteredItems(state: TodoStoreState): TodoItem[] {
  switch (state.filter) {
    case 'all':
      return state.items;
    case 'active':
      return state.items.filter((item) => !item.isCompleted);
    case 'completed':
      return state.items.filter((item) => item.isCompleted);
    default:
      return state.items;
  }
}

export function activeCount(state: TodoStoreState): number {
  return state.items.filter((item) => !item.isCompleted).length;
}

export function completedCount(state: TodoStoreState): number {
  return state.items.filter((item) => item.isCompleted).length;
}

export const initialTodoStoreState = (): TodoStoreState => ({
  items: [],
  filter: 'all',
  loading: false,
});
