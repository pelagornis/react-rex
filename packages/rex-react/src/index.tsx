import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { GraphStateContainer, Store, GraphStore } from '@pelagornis/rex';

const RexStoreContext = createContext<Store<unknown, unknown> | null>(null);

export interface RexProviderProps<State, Action> {
  store: Store<State, Action>;
  children: ReactNode;
}

export function RexProvider<State, Action>({
  store,
  children,
}: RexProviderProps<State, Action>) {
  return (
    <RexStoreContext.Provider value={store as Store<unknown, unknown>}>
      {children}
    </RexStoreContext.Provider>
  );
}

export function useRexStore<State, Action>(): Store<State, Action> {
  const store = useContext(RexStoreContext);
  if (!store) {
    throw new Error('useRexStore must be used within a RexProvider');
  }
  return store as Store<State, Action>;
}

export function useRexSelector<State, Action, Selected>(
  selector: (state: State) => Selected,
  isEqual: (a: Selected, b: Selected) => boolean = Object.is,
): Selected {
  const store = useRexStore<State, Action>();
  const selectionRef = useRef<Selected | undefined>(undefined);

  const subscribe = useCallback(
    (onStoreChange: () => void) => store.subscribe(() => onStoreChange()),
    [store],
  );

  const getSnapshot = useCallback(() => {
    const next = selector(store.getState());
    if (
      selectionRef.current !== undefined &&
      isEqual(selectionRef.current, next)
    ) {
      return selectionRef.current;
    }
    selectionRef.current = next;
    return next;
  }, [store, selector, isEqual]);

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function useRexDispatch<State, Action>(): (action: Action) => void {
  const store = useRexStore<State, Action>();
  return useCallback((action: Action) => store.dispatch(action), [store]);
}

export function useRexBinding<State, Action, Value>(
  selector: (state: State) => Value,
  actionForValue: (value: Value) => Action,
): [Value, (value: Value) => void] {
  const value = useRexSelector(selector);
  const dispatch = useRexDispatch<State, Action>();
  const setValue = useCallback(
    (next: Value) => dispatch(actionForValue(next)),
    [dispatch, actionForValue],
  );
  return [value, setValue];
}

export interface GraphRexProviderProps<
  State extends GraphStateContainer,
  Action,
> {
  graphStore: GraphStore<State, Action>;
  children: ReactNode;
}

export function GraphRexProvider<State extends GraphStateContainer, Action>({
  graphStore,
  children,
}: GraphRexProviderProps<State, Action>) {
  return <RexProvider store={graphStore.store}>{children}</RexProvider>;
}
