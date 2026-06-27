export type PipelinePhase<Action, State> =
  | { phase: 'willReceive'; action: Action }
  | { phase: 'willReduce'; action: Action; state: State }
  | { phase: 'didReduce'; action: Action; before: State; after: State }
  | { phase: 'willRunEffects'; action: Action; effectCount: number }
  | { phase: 'didRunEffects'; action: Action }
  | { phase: 'didComplete'; action: Action };
