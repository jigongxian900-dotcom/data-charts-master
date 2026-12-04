'use strict';

function totals(rows) {
  const groups = new Map();
  let eligible = 0, successes = 0;
  for (const [name, n, x] of rows) {
    if (!name || groups.has(name) || !Number.isSafeInteger(n) || !Number.isSafeInteger(x) ||
        n <= 0 || x < 0 || x > n) throw new RangeError('Each comparable group needs unique identity and valid counts.');
    groups.set(name, {eligible:n, successes:x, rate:x/n});
    eligible += n;
    successes += x;
  }
  if (!eligible || !Number.isSafeInteger(eligible)) throw new RangeError('A comparable period needs eligible records.');
  return {groups, eligible, successes, rate:successes/eligible};
}

// The caller must first confirm identical eligibility, outcome and cohort windows.
// The bridge is descriptive and uses the earlier composition as its reference.
function rateBridge(previousRows, currentRows) {
  const previous = totals(previousRows);
  const current = totals(currentRows);
  if (previous.groups.size !== current.groups.size) throw new RangeError('Group coverage has changed.');
  const groups = [...current.groups].map(([name, now]) => {
    const then = previous.groups.get(name);
    if (!then) throw new RangeError('Group coverage has changed.');
    return {
      name, previous:then, current:now,
      beforeShare:then.eligible/previous.eligible,
      afterShare:now.eligible/current.eligible,
      recoverableAtPreviousRate:Math.max(0,(then.rate-now.rate)*now.eligible)
    };
  });
  const fixedComposition = groups.reduce((result,group)=>result+group.beforeShare*group.current.rate,0);
  return {previous, current, groups, fixedComposition,
    change:current.rate-previous.rate,
    withinChange:fixedComposition-previous.rate,
    compositionDifference:current.rate-fixedComposition};
}

module.exports = {rateBridge};
