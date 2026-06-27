import { Effect } from '../effect/Effect';

export function loggingMiddleware<State, Action>(): import('./Middleware').Middleware<State, Action> {
  return {
    process(state, action) {
      console.log('[LoggingMiddleware] Action:', action);
      console.log('[LoggingMiddleware] State:', state);
      return [Effect.none()];
    },
  };
}
