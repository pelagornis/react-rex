import type { GraphNodeID } from './GraphNodeID';

export type GraphAction =
  | { type: 'push'; id: GraphNodeID; parent?: GraphNodeID; dependency?: string }
  | { type: 'pop' }
  | { type: 'popTo'; id: GraphNodeID }
  | { type: 'popToRoot' };
