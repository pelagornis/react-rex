import type { Effect } from '../effect/Effect';
import type { Reducer } from '../reducer/Reducer';
import type { PipelineContext } from './PipelineContext';
import type { AnyPipelineHook } from './PipelineHook';
import type { PipelinePhase } from './PipelinePhase';

export interface PipelineResult<State, Action> {
  preReducerEffects: Effect<Action>[];
  stateAfter: State;
  postReducerEffects: Effect<Action>[];
}

export class ActionPipeline<State, Action> {
  constructor(
    private readonly hooks: AnyPipelineHook<State, Action>[],
    private readonly reducer: Reducer<State, Action>,
  ) {}

  async process(
    incomingAction: Action,
    stateBefore: State,
    dispatchCallback: (action: Action) => void,
  ): Promise<PipelineResult<State, Action> | null> {
    let action = incomingAction;
    const context: PipelineContext<Action, State> = {
      action,
      stateBefore,
      effects: [],
      dispatch: dispatchCallback,
    };

    if (!(await this.runHooks({ phase: 'willReceive', action }, context, (next) => { action = next; }))) {
      return null;
    }

    const preReducerEffects = [...context.effects];
    context.effects = [];

    if (!(await this.runHooks({ phase: 'willReduce', action, state: stateBefore }, context, (next) => { action = next; }))) {
      return null;
    }

    const reducerResult = this.reducer.reduce(stateBefore, action);
    context.stateAfter = reducerResult.state;

    if (!(await this.runHooks(
      { phase: 'didReduce', action, before: stateBefore, after: reducerResult.state },
      context,
      (next) => { action = next; },
    ))) {
      return null;
    }

    let postReducerEffects = [...reducerResult.effects, ...context.effects];
    context.effects = [];

    if (!(await this.runHooks(
      { phase: 'willRunEffects', action, effectCount: postReducerEffects.length },
      context,
      (next) => { action = next; },
    ))) {
      return null;
    }

    postReducerEffects = [...postReducerEffects, ...context.effects];

    await this.runHooks({ phase: 'didRunEffects', action }, context, (next) => { action = next; });
    await this.runHooks({ phase: 'didComplete', action }, context, (next) => { action = next; });

    return {
      preReducerEffects,
      stateAfter: reducerResult.state,
      postReducerEffects,
    };
  }

  private async runHooks(
    phase: PipelinePhase<Action, State>,
    context: PipelineContext<Action, State>,
    setAction: (action: Action) => void,
  ): Promise<boolean> {
    for (const hook of this.hooks) {
      const result = await hook.handle(phase, context);

      switch (result.kind) {
        case 'continue':
          continue;
        case 'transform':
          setAction(result.action);
          context.action = result.action;
          break;
        case 'abort':
          return false;
        case 'appendEffects':
          context.effects.push(...result.effects);
          break;
      }
    }

    return true;
  }
}
