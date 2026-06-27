import { describe, expect, it } from 'vitest';
import { TestStore } from '@pelagornis/rex-testing';
import { todoReducer } from './store';
import { createTodoItem, initialTodoStoreState } from './types';

describe('Trinity Todo store', () => {
  it('addItem inserts trimmed text at front', async () => {
    const testStore = new TestStore({
      initialState: initialTodoStoreState(),
      reducer: todoReducer,
    });

    await testStore.send({ type: 'addItem', text: '  Learn Rex  ' });

    expect(testStore.state.items).toHaveLength(1);
    expect(testStore.state.items[0]?.text).toBe('Learn Rex');
  });

  it('addItem ignores blank text', async () => {
    const testStore = new TestStore({
      initialState: initialTodoStoreState(),
      reducer: todoReducer,
    });

    await testStore.send({ type: 'addItem', text: '   ' });

    expect(testStore.state.items).toHaveLength(0);
  });

  it('toggleItem flips completion', async () => {
    const item = createTodoItem('Task');
    const testStore = new TestStore({
      initialState: { ...initialTodoStoreState(), items: [item] },
      reducer: todoReducer,
    });

    await testStore.send({ type: 'toggleItem', id: item.id });

    expect(testStore.state.items[0]?.isCompleted).toBe(true);
  });

  it('loadTodos loads sample items', async () => {
    const testStore = new TestStore({
      initialState: initialTodoStoreState(),
      reducer: todoReducer,
      timeoutMs: 3_000,
    });

    testStore.dispatch({ type: 'loadTodos' });
    await new Promise((resolve) => setTimeout(resolve, 900));

    expect(testStore.state.items).toHaveLength(3);
    expect(testStore.state.loading).toBe(false);
    expect(testStore.state.items[0]?.text).toBe('Learn React-Rex');
  });

  it('clearCompleted removes done items', async () => {
    const testStore = new TestStore({
      initialState: {
        ...initialTodoStoreState(),
        items: [createTodoItem('Open'), createTodoItem('Done', true)],
      },
      reducer: todoReducer,
    });

    await testStore.send({ type: 'clearCompleted' });

    expect(testStore.state.items).toHaveLength(1);
    expect(testStore.state.items[0]?.text).toBe('Open');
  });
});
