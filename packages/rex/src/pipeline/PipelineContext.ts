import type { Effect } from '../effect/Effect';

export interface PipelineContext<Action, State> {
  action: Action;
  stateBefore: State;
  stateAfter?: State;
  effects: Effect<Action>[];
  dispatch?: (action: Action) => void;
}
