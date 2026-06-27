export class GraphNodeID {
  constructor(readonly rawValue: string) {}

  toString(): string {
    return this.rawValue;
  }

  equals(other: GraphNodeID): boolean {
    return this.rawValue === other.rawValue;
  }
}

export function graphNodeId(value: string): GraphNodeID {
  return new GraphNodeID(value);
}
