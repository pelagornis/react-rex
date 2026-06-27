import type { Effect } from '../effect/Effect';
import { HookResult } from '../pipeline/HookResult';
import { pipelineHook } from '../pipeline/PipelineHook';

export interface Middleware<State, Action> {
  process(
    state: State,
    action: Action,
    emit: (action: Action) => void,
  ): Promise<Effect<Action>[]> | Effect<Action>[];
}

export function middlewarePipelineHook<State, Action>(
  middleware: Middleware<State, Action>,
) {
  return pipelineHook<State, Action>(async (phase, context) => {
    if (phase.phase !== 'willReceive') {
      return HookResult.continue();
    }

    const effects = await middleware.process(
      context.stateBefore,
      context.action,
      (action) => context.dispatch?.(action),
    );

    if (effects.length === 0) {
      return HookResult.continue();
    }

    return HookResult.appendEffects(effects);
  });
}

