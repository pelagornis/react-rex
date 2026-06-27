import type { Effect } from './Effect';
import type { EffectID } from './EffectID';

type RunningEffect = { abort: AbortController };

/**
 * Tracks long-lived effect streams and applies cancellation policies.
 */
export class EffectRunner<Action> {
  private readonly running = new Map<string, RunningEffect>();

  async run(
    effects: Effect<Action>[],
    dispatch: (action: Action) => void,
  ): Promise<void> {
    for (const effect of effects) {
      if (effect.id) {
        this.startTracked(effect, dispatch);
      } else {
        await effect.run(dispatch);
      }
    }
  }

  cancel(id: EffectID): void {
    const running = this.running.get(id.rawValue);
    running?.abort.abort();
    this.running.delete(id.rawValue);
  }

  cancelAll(): void {
    for (const running of this.running.values()) {
      running.abort.abort();
    }
    this.running.clear();
  }

  cancelMatchingPrefix(prefix: string): void {
    for (const [id, running] of this.running.entries()) {
      if (id.startsWith(prefix)) {
        running.abort.abort();
        this.running.delete(id);
      }
    }
  }

  private startTracked(
    effect: Effect<Action>,
    dispatch: (action: Action) => void,
  ): void {
    const id = effect.id;
    if (!id) {
      return;
    }

    if (effect.cancelInFlight) {
      this.cancel(id);
    }

    const abort = new AbortController();
    this.running.set(id.rawValue, { abort });

    void (async () => {
      try {
        for await (const action of effect.makeStream()) {
          if (abort.signal.aborted) {
            break;
          }
          dispatch(action);
        }
      } finally {
        this.running.delete(id.rawValue);
      }
    })();
  }
}
