import type { Reducer } from '../reducer/Reducer';
import type { GraphAction } from './GraphAction';
import {
  graphPop,
  graphPopTo,
  graphPopToRoot,
  graphPush,
  type GraphStateContainer,
} from './StateGraph';

export function graphNavigationReducer<State extends GraphStateContainer>(): Reducer<
  State,
  GraphAction
> {
  return {
    reduce(state, action) {
      const draft = { ...state, graph: { ...state.graph, nodes: { ...state.graph.nodes } } };

      switch (action.type) {
        case 'push':
          graphPush(draft.graph, action.id, action.parent, action.dependency);
          break;
        case 'pop':
          graphPop(draft.graph);
          break;
        case 'popTo':
          graphPopTo(draft.graph, action.id);
          break;
        case 'popToRoot':
          graphPopToRoot(draft.graph);
          break;
      }

      return { state: draft, effects: [] };
    },
  };
}
