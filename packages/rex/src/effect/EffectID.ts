/** Stable identifier for tracking, deduplicating, and cancelling effects. */
export class EffectID {
  constructor(readonly rawValue: string) {}

  toString(): string {
    return this.rawValue;
  }

  equals(other: EffectID): boolean {
    return this.rawValue === other.rawValue;
  }
}

export function effectId(value: string): EffectID {
  return new EffectID(value);
}
