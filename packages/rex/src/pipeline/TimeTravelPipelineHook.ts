import { HookResult } from './HookResult';
import { pipelineHook } from './PipelineHook';

export interface TimeTravelEntry<State, Action> {
  action: Action;
  stateBefore: State;
  stateAfter: State;
  timestamp: Date;
}

export class TimeTravelPipelineHook<State, Action> {
  private entries: TimeTravelEntry<State, Action>[] = [];
  private cursor = -1;

  readonly hook = pipelineHook<State, Action>((phase) => {
    if (phase.phase !== 'didReduce') {
      return HookResult.continue();
    }

    this.record(phase.action, phase.before, phase.after);
    return HookResult.continue();
  });

  record(action: Action, stateBefore: State, stateAfter: State): void {
    if (this.cursor < this.entries.length - 1) {
      this.entries = this.entries.slice(0, this.cursor + 1);
    }

    this.entries.push({
      action,
      stateBefore,
      stateAfter,
      timestamp: new Date(),
    });
    this.cursor = this.entries.length - 1;
  }

  history(): TimeTravelEntry<State, Action>[] {
    return [...this.entries];
  }

  jumpTo(index: number): State | undefined {
    if (index < 0 || index >= this.entries.length) {
      return undefined;
    }
    this.cursor = index;
    return this.entries[index].stateAfter;
  }

  undo(): State | undefined {
    if (this.cursor <= 0) {
      return undefined;
    }
    this.cursor -= 1;
    return this.entries[this.cursor].stateAfter;
  }

  redo(): State | undefined {
    if (this.cursor >= this.entries.length - 1) {
      return undefined;
    }
    this.cursor += 1;
    return this.entries[this.cursor].stateAfter;
  }

  currentIndex(): number {
    return this.cursor;
  }
}
