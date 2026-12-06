// audit.mjs - structural checks for RL training-rollout logs (JSONL).
// It checks structure, not whether a rollout's actions or rewards are correct.

export function auditRollout(lines) {
  const errors = [];
  const seen = new Set();
  let lastStep = -1;
  let finalCount = 0;

  lines.forEach((line, i) => {
    const where = `record ${i + 1}`;
    let rec;
    try {
      rec = JSON.parse(line);
    } catch {
      errors.push(`${where}: not valid JSON`);
      return;
    }
    if (typeof rec.run_id !== "string" || rec.run_id.length === 0)
      errors.push(`${where}: missing run_id`);
    if (!Number.isInteger(rec.step))
      errors.push(`${where}: step must be an integer`);
    else {
      if (rec.step !== lastStep + 1)
        errors.push(`${where}: step ${rec.step} does not follow ${lastStep}`);
      lastStep = rec.step;
    }
    if (seen.has(rec.run_id + ":" + rec.step))
      errors.push(`${where}: duplicate (run_id, step)`);
    seen.add(rec.run_id + ":" + rec.step);
    if (typeof rec.seed !== "number")
      errors.push(`${where}: missing numeric seed (runs must be reproducible)`);
    if (typeof rec.reward !== "number" || Number.isNaN(rec.reward))
      errors.push(`${where}: reward must be a number`);
    if (rec.reward !== undefined && (rec.reward < -1 || rec.reward > 1))
      errors.push(`${where}: reward ${rec.reward} outside [-1, 1]`);
    if (rec.final === true) finalCount++;
  });

  if (lines.length > 0 && finalCount !== 1)
    errors.push(`expected exactly 1 final record, found ${finalCount}`);
  return errors;
}

// Two rollout logs are reproductions of each other when their
// (seed, action, reward) sequences match record for record.
export function checkReproducible(linesA, linesB) {
  const sig = (lines) =>
    lines.map((l) => {
      const r = JSON.parse(l);
      return `${r.seed}|${JSON.stringify(r.action)}|${r.reward}`;
    });
  const a = sig(linesA);
  const b = sig(linesB);
  if (a.length !== b.length) return false;
  return a.every((v, i) => v === b[i]);
}
