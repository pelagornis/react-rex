import type { PipelineContext } from './PipelineContext';
import type { HookResult } from './HookResult';
import type { PipelinePhase } from './PipelinePhase';

export interface PipelineHook<State, Action> {
  handle(
    phase: PipelinePhase<Action, State>,
    context: PipelineContext<Action, State>,
  ): Promise<HookResult<Action>> | HookResult<Action>;
}

export type AnyPipelineHook<State, Action> = PipelineHook<State, Action>;

export function pipelineHook<State, Action>(
  handle: PipelineHook<State, Action>['handle'],
): PipelineHook<State, Action> {
  return { handle };
}
