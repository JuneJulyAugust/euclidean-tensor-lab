# What makes a retrieval question hard?

[中文](renaming.zh.md) · [Program](renaming.py) · [All 135 runs](../data/renaming_runs.csv) · [Results and permutations](../data/renaming.json)

With the [original experiment’s 2026 renaming](discovery.md), the learned angles won **85.37%** of ordinary questions in expectation. Requiring a unique winner left that rate unchanged. Replacing the seven random rivals with seven that all match the second field reduced it to **41.25%**. All three calculations give equal weight to the same 16 withheld queries and use the same five trained models.

## 1. One rival changes the answer

The query $(1,2)$ asks for key $(3,2)$, since $1+2=3$. In [training seed 1](../data/renaming.json#L527-L550), the model scores it 4.69803. Key $(7,2)$ scores 4.69993. Each of the other 62 keys scores lower than the target. The numbers here refer to the symbols before renaming.

Seven of the 63 possible rivals are sampled without replacement. The stronger key appears with probability $7/63$. The target therefore wins $8/9$ of the time. Now insist that every rival have second field 2. The stronger key must appear, and the target always loses. No tie was involved.

Across all 16 queries, [the same model](../data/renaming_runs.csv#L33) won 1,850 of 2,048 sampled questions (90.33%). Averaging over every possible ordinary draw gives 89.29%. The difference reflects which questions and rivals appeared in the sample. With the second field fixed, the model won 6 of 16.

## 2. Count the possible draws

[The generator](transfer.py#L30-L68) uses eight symbols. A query $(i,j)$ asks for $((i+j)\bmod 8,j)$. The 16 withheld pairs satisfy $(j-i)\bmod 8\in\lbrace 0,1\rbrace$. For each query the [probe](renaming.py#L41-L68) scores all 64 keys once. It compares the raw 32-bit scores before rounding. Only exact equality counts as a tie.

Let $B$ be the number of weaker rivals and $T$ the number tying the target. The symbol $\binom{n}{r}$ counts the ways to choose $r$ distinct objects from $n$, ignoring order. The target wins outright if all seven drawn keys are weaker.

$$
p_{\mathrm{strict}}=\frac{\binom{B}{7}}{\binom{63}{7}}.
$$

Each slot carries a different, randomly assigned value. The [decoder](retrieval.py#L40-L43) picks the smallest value among tied winners. When $t$ rivals tie the target and the rest are weaker, the target has probability $1/(t+1)$ of carrying that value. [The code](renaming.py#L30-L38) adds these cases.

~~~python
from math import comb

FIELD_SIZE = SLOTS = 8

def ordinary_win_rates(lower, ties, rivals=FIELD_SIZE**2 - 1, draws=SLOTS - 1):
    """Uniformly draw distinct rivals. Random value labels break top-score ties."""
    total = comb(rivals, draws)
    strict = comb(lower, draws) / total
    tied_wins = sum(
        comb(ties, t) * comb(lower, draws - t) / (t + 1)
        for t in range(1, min(ties, draws) + 1)
    )
    return strict + tied_wins / total, strict
~~~

This counts all draws because each angle model scores a key independently of the other slots. In the [Transformer](retrieval.py#L63-L82), changing the other slots can change the target score. The counting argument does not apply to that model.

## 3. Change one condition at a time

If ties explain the gap, requiring outright wins should lower the ordinary rate. If the rival set matters, keeping that requirement and fixing the second field should change the rate. For a separate control, move each random starting angle with its symbol. We expect exactly the original scores because every lookup should return the same angle.

[Training](renaming.py#L71-L114) reuses the original queries, keys, values and batch order for seeds 0 through 4. Each fit uses 200 Adam updates, batch size 64 and learning rate 0.01. The fixed model assigns $45^\circ$ times the visible symbol and fits two coefficients. The learned model also fits eight angles. Both are given the angle addition rule. In `phases`, initial angles stay in visible index order. In `matched`, assigning `model.angles[labels] = model.angles.clone()` preserves each original symbol’s starting point.

The table uses permutation 2026. Each sampled count covers five sets of 2,048 draws. Both probability columns average the exact calculation over 16 queries per fit. The last column counts unique winners when the seven rivals all match the second field.

| Model | Sampled wins / 10,240 | Ordinary probability | Ordinary, unique win | Same second field, unique wins / 80 |
| --- | ---: | ---: | ---: | ---: |
| Fixed angles | 6,989 | 69.05% | 65.06% | 2 |
| Learned angles | 8,792 | 85.37% | 85.37% | 33 |
| Matched starting angles | 8,235 | 80.50% | 80.50% | 42 |

Ties mattered for fixed angles. For learned angles the 44.12 percentage point drop came entirely from the rival set under the uniform query distribution. The original 85.86% is a sample result, so subtracting 41.25% from it would also include sampling variation.

Across permutations 2026 through 2033 the learned model averaged 79.85% on ordinary draws under either tie rule. It won 270 of 640 hard comparisons (42.19%). Five of the 40 fits won all 16. The five-seed mean on hard comparisons ranged from 22.50% for 2029 to 57.50% for 2028. Even within 2028, [seed 1](../data/renaming_runs.csv#L39) won all 16 and [seed 4](../data/renaming_runs.csv#L120) won one.

All 40 matched fits reproduced the original final angles in original order, both weights, all 16 × 64 probe scores and all 2,048 × 8 sampled value scores exactly. The [check](renaming.py#L98-L103) stops the run on any mismatch. This control uses the known permutation. It isolates initial assignment and cannot serve as a way to discover that permutation.

The same five data streams and starting vectors recur across permutations. The 40 fits are dependent. Fields ending in `_sd` give the sample standard deviation across five training seeds for one mapping. These comparisons say little about other tasks, larger alphabets or different training budgets.

## 4. Reproduce and test a prediction

From the repository root, run the following commands. Two complete runs with Python 3.13.13 and PyTorch 2.8.0 on one Apple M4 CPU thread produced byte-identical files. Other builds can differ in floating-point arithmetic.

~~~sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r experiments/requirements.txt
python -m unittest discover -s experiments -p 'test_renaming.py' -v
python experiments/renaming.py --output test-results/renaming
cmp data/renaming.json test-results/renaming/renaming.json
cmp data/renaming_runs.csv test-results/renaming/renaming_runs.csv
~~~

Keep the query, weights and value rule from section 1. Draw three distinct rivals instead of seven. Predict the win probability before calling `ordinary_win_rates(62, 0, draws=3)`. It should be $1-3/63=20/21$. If it differs, first check whether the target was counted among the 63 rivals.
