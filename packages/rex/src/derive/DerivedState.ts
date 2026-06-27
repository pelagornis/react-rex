export class DerivedState<State, Value> {
  private cachedState?: State;
  private cachedValue?: Value;

  constructor(private readonly compute: (state: State) => Value) {}

  value(from: State): Value {
    if (this.cachedState !== undefined && this.cachedState === from && this.cachedValue !== undefined) {
      return this.cachedValue;
    }

    const value = this.compute(from);
    this.cachedState = from;
    this.cachedValue = value;
    return value;
  }

  invalidate(): void {
    this.cachedState = undefined;
    this.cachedValue = undefined;
  }
}

export function derive<State, Value>(from: State, compute: (state: State) => Value): Value {
  return compute(from);
}
