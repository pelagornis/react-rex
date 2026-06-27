/** Marker type for application state. */
export type StateType = Record<string, unknown>;

/** Marker type for actions. */
export type ActionType = { type: string } | string | number | symbol;

export type Statable = StateType;
export type Actionable = ActionType;
