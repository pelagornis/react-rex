export class EffectEmitter<Action> {
  constructor(private readonly dispatch: (action: Action) => void) {}

  send(action: Action): void {
    this.dispatch(action);
  }

  async withValue(
    operation: (emitter: EffectEmitter<Action>) => Promise<void>,
  ): Promise<void> {
    await operation(this);
  }
}
