import { graphNodeId, type GraphNodeID } from './GraphNodeID';

export interface GraphNodeMetadata {
  parentID?: GraphNodeID;
  children: import('./GraphEdge').GraphEdge[];
  isMounted: boolean;
}

export interface StateGraph {
  rootID: GraphNodeID;
  activePath: GraphNodeID[];
  nodes: Record<string, GraphNodeMetadata>;
}

export interface GraphStateContainer {
  graph: StateGraph;
}

export function createStateGraph(rootID: GraphNodeID = graphNodeId('root')): StateGraph {
  return {
    rootID,
    activePath: [rootID],
    nodes: {
      [rootID.rawValue]: { parentID: undefined, children: [], isMounted: true },
    },
  };
}

export function graphMounted(graph: StateGraph): Set<string> {
  return new Set(
    Object.entries(graph.nodes)
      .filter(([, metadata]) => metadata.isMounted)
      .map(([id]) => id),
  );
}

export function graphActiveNodeID(graph: StateGraph): GraphNodeID | undefined {
  return graph.activePath[graph.activePath.length - 1];
}

export function graphPush(
  graph: StateGraph,
  id: GraphNodeID,
  parent?: GraphNodeID,
  dependency?: string,
): boolean {
  const parentID = parent ?? graphActiveNodeID(graph) ?? graph.rootID;
  if (!graph.nodes[parentID.rawValue]) {
    return false;
  }

  const edgeKind = dependency
    ? { kind: 'dependency' as const, key: dependency }
    : { kind: 'navigation' as const };

  if (!graph.nodes[id.rawValue]) {
    graph.nodes[id.rawValue] = { parentID, children: [], isMounted: true };
  } else {
    graph.nodes[id.rawValue].parentID = parentID;
    graph.nodes[id.rawValue].isMounted = true;
  }

  const edge = { to: id, kind: edgeKind };
  const parentChildren = graph.nodes[parentID.rawValue].children;
  const exists = parentChildren.some(
    (child) =>
      child.to.rawValue === id.rawValue &&
      JSON.stringify(child.kind) === JSON.stringify(edgeKind),
  );

  if (!exists) {
    parentChildren.push(edge);
  }

  if (graph.activePath[graph.activePath.length - 1]?.rawValue !== id.rawValue) {
    graph.activePath.push(id);
  }

  return true;
}

export function graphPop(graph: StateGraph): GraphNodeID | undefined {
  if (graph.activePath.length <= 1) {
    return undefined;
  }

  const removed = graph.activePath.pop()!;
  graphUnmount(graph, removed);
  return removed;
}

export function graphPopTo(graph: StateGraph, id: GraphNodeID): GraphNodeID[] {
  const removed: GraphNodeID[] = [];
  while (
    graph.activePath.length > 1 &&
    graph.activePath[graph.activePath.length - 1]?.rawValue !== id.rawValue
  ) {
    const popped = graphPop(graph);
    if (popped) {
      removed.push(popped);
    }
  }
  return removed;
}

export function graphPopToRoot(graph: StateGraph): GraphNodeID[] {
  return graphPopTo(graph, graph.rootID);
}

export function graphUnmount(graph: StateGraph, id: GraphNodeID): void {
  if (id.rawValue === graph.rootID.rawValue) {
    return;
  }
  if (graph.nodes[id.rawValue]) {
    graph.nodes[id.rawValue].isMounted = false;
  }
}

export function graphChildren(graph: StateGraph, parent: GraphNodeID): GraphNodeID[] {
  return graph.nodes[parent.rawValue]?.children.map((edge) => edge.to) ?? [];
}

export function graphDependencies(
  graph: StateGraph,
  parent: GraphNodeID,
): Array<{ key: string; node: GraphNodeID }> {
  return (
    graph.nodes[parent.rawValue]?.children.flatMap((edge) => {
      if (edge.kind.kind === 'dependency') {
        return [{ key: edge.kind.key, node: edge.to }];
      }
      return [];
    }) ?? []
  );
}
