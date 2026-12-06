# iterative-rollout-audit

A small structural audit for RL training-rollout logs (one JSON record per
line), in the spirit of Iterative Labs' training-environments and evals work:
every run logged, every run reproducible.

## What it checks

- Each line is valid JSON with a `run_id`, an integer `step`, a numeric
  `seed`, and a numeric `reward` in [-1, 1].
- Steps are contiguous from 0 with no duplicates, and exactly one record is
  marked `final`.
- `checkReproducible` compares two logs record for record on
  (seed, action, reward): a rerun under the same seed must match.

## What it does not check

It checks structure, not whether a rollout's actions were correct, whether a
reward was earned, or whether the environment itself is right. The fixtures
are synthetic.

## Run the tests

```
node --test
```

10 tests, all passing on Node 20+.
