import type { GraphNodeID } from './GraphNodeID';

export type GraphEdgeKind =
  | { kind: 'navigation' }
  | { kind: 'dependency'; key: string };

export interface GraphEdge {
  to: GraphNodeID;
  kind: GraphEdgeKind;
}

export function navigationEdge(to: GraphNodeID): GraphEdge {
  return { to, kind: { kind: 'navigation' } };
}

export function dependencyEdge(key: string, to: GraphNodeID): GraphEdge {
  return { to, kind: { kind: 'dependency', key } };
}
