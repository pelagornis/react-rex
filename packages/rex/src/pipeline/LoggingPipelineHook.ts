import { HookResult } from './HookResult';
import { pipelineHook } from './PipelineHook';
import type { PipelinePhase } from './PipelinePhase';

export function loggingPipelineHook<State, Action>(options?: {
  label?: string;
  log?: (message: string) => void;
}) {
  const label = options?.label ?? 'Rex';
  const log = options?.log ?? console.log;

  return pipelineHook<State, Action>((phase: PipelinePhase<Action, State>) => {
    switch (phase.phase) {
      case 'willReceive':
        log(`[${label}] willReceive: ${String(phase.action)}`);
        break;
      case 'willReduce':
        log(`[${label}] willReduce: ${String(phase.action)}`);
        break;
      case 'didReduce':
        log(`[${label}] didReduce: ${String(phase.action)}`);
        log(`[${label}]   before:`, phase.before);
        log(`[${label}]   after:`, phase.after);
        break;
      case 'willRunEffects':
        log(`[${label}] willRunEffects: ${String(phase.action)} (${phase.effectCount} effects)`);
        break;
      case 'didRunEffects':
        log(`[${label}] didRunEffects: ${String(phase.action)}`);
        break;
      case 'didComplete':
        log(`[${label}] didComplete: ${String(phase.action)}`);
        break;
    }

    return HookResult.continue();
  });
}
