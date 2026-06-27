import type { Effect } from '../effect/Effect';

export type HookResult<Action> =
  | { kind: 'continue' }
  | { kind: 'transform'; action: Action }
  | { kind: 'abort' }
  | { kind: 'appendEffects'; effects: Effect<Action>[] };

export const HookResult = {
  continue(): HookResult<never> {
    return { kind: 'continue' };
  },
  transform<Action>(action: Action): HookResult<Action> {
    return { kind: 'transform', action };
  },
  abort<Action>(): HookResult<Action> {
    return { kind: 'abort' };
  },
  appendEffects<Action>(effects: Effect<Action>[]): HookResult<Action> {
    return { kind: 'appendEffects', effects };
  },
};
