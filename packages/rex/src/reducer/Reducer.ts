import type { Effect } from '../effect/Effect';

export interface Reducer<State, Action> {
  reduce(state: State, action: Action): {
    state: State;
    effects: Effect<Action>[];
  };
}

export type ReduceFn<State, Action> = (
  draft: State,
  action: Action,
) => Effect<Action>[];

/**
 * Creates a reducer that mutates a draft copy of state (Swift-Rex style).
 */
export function createReducer<State, Action>(
  reduce: ReduceFn<State, Action>,
  cloneState: (state: State) => State = structuredClone,
): Reducer<State, Action> {
  return {
    reduce(state, action) {
      const draft = cloneState(state);
      const effects = reduce(draft, action);
      return { state: draft, effects };
    },
  };
}
