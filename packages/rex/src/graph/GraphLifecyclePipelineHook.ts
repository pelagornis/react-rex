import type { EffectRunner } from '../effect/EffectRunner';
import { GraphEffectID } from './GraphEffectID';
import { graphMounted } from './StateGraph';
import type { GraphStateContainer } from './StateGraph';
import { HookResult } from '../pipeline/HookResult';
import { pipelineHook } from '../pipeline/PipelineHook';
import type { GraphNodeID } from './GraphNodeID';

export class GraphLifecyclePipelineHook<State extends GraphStateContainer, Action> {
  private effectRunner?: EffectRunner<Action>;
  private mounted = new Set<string>();

  readonly hook = pipelineHook<State, Action>((phase, context) => {
    if (phase.phase !== 'didReduce') {
      return HookResult.continue();
    }

    const currentMounted = graphMounted(
      context.stateAfter?.graph ?? context.stateBefore.graph,
    );
    const unmounted = [...this.mounted].filter((id) => !currentMounted.has(id));

    if (this.effectRunner) {
      for (const nodeID of unmounted) {
        this.effectRunner.cancelMatchingPrefix(GraphEffectID.prefix({ rawValue: nodeID } as GraphNodeID));
      }
    }

    this.mounted = currentMounted;
    return HookResult.continue();
  });

  bind(effectRunner: EffectRunner<Action>): void {
    this.effectRunner = effectRunner;
  }
}
