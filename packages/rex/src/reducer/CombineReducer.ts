import { Effect } from '../effect/Effect';
import { EffectID } from '../effect/EffectID';
import type { Reducer } from './Reducer';

export function combineReducers<State, Action>(
  ...reducers: Reducer<State, Action>[]
): Reducer<State, Action> {
  return {
    reduce(state, action) {
      let current = state;
      const effects: Effect<Action>[] = [];

      for (const reducer of reducers) {
        const result = reducer.reduce(current, action);
        current = result.state;
        effects.push(...result.effects);
      }

      return { state: current, effects };
    },
  };
}

export function scopeReducer<ParentState, ParentAction, ChildState, ChildAction>(options: {
  child: Reducer<ChildState, ChildAction>;
  getChildState: (parent: ParentState) => ChildState;
  setChildState: (parent: ParentState, child: ChildState) => ParentState;
  embedAction: (child: ChildAction) => ParentAction;
  extractAction: (parent: ParentAction) => ChildAction | undefined;
}): Reducer<ParentState, ParentAction> {
  const { child, getChildState, setChildState, embedAction, extractAction } = options;

  return {
    reduce(parentState, parentAction) {
      const childAction = extractAction(parentAction);
      if (childAction === undefined) {
        return { state: parentState, effects: [] };
      }

      const result = child.reduce(getChildState(parentState), childAction);

      return {
        state: setChildState(parentState, result.state),
        effects: result.effects.map((effect) => mapEffect(effect, embedAction)),
      };
    },
  };
}

function mapEffect<ParentAction, ChildAction>(
  effect: Effect<ChildAction>,
  embed: (child: ChildAction) => ParentAction,
): Effect<ParentAction> {
  const mappedId = effect.id
    ? new EffectID(`scoped:${effect.id.rawValue}`)
    : undefined;

  return Effect.stream(
    async function* () {
      for await (const action of effect.makeStream()) {
        yield embed(action);
      }
    },
    { id: mappedId, cancelInFlight: effect.cancelInFlight },
  );
}
