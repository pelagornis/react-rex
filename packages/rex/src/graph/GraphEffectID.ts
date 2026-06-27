import { EffectID } from '../effect/EffectID';
import type { GraphNodeID } from './GraphNodeID';

export const GraphEffectID = {
  scoped(node: GraphNodeID, name = 'default'): EffectID {
    return new EffectID(`graph:${node.rawValue}:${name}`);
  },

  prefix(node: GraphNodeID): string {
    return `graph:${node.rawValue}:`;
  },
};
