import { stateLabel, stateTone } from "../format.js";

// Every state is a word plus a shape, never colour alone:
// square = clean, triangle = waiting on someone, octagon = blocked or failed, ring = off.
function StatePill({ state, label, tone }) {
  const resolved = tone || stateTone(state);
  return (
    <span className={`state state-${resolved}`}>
      <i aria-hidden="true" />
      {label || stateLabel(state)}
    </span>
  );
}

export default StatePill;
