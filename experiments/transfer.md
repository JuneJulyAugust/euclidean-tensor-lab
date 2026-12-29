# Can a learned score transfer to new query pairs?

[中文](transfer.zh.md) · [Code](transfer.py) · [Test runs](../data/transfer_runs.csv) · [Rank diagnostics](../data/transfer_ranks.csv)

The one-layer Transformer got 99.46% of fresh examples right on familiar query pairs and 25.71% on 16 withheld pairs. A model choosing among four supplied periodic features got all 10,240 withheld examples right. We put the correct addition rule in its feature set. The experiment tests whether training can put weight on that rule and whether the result transfers. It cannot show that the model discovered addition.

## 1. Follow a query that training never saw

In [seed 0, withheld example 0](../data/transfer.json), the query is $(5,5)$. Add its fields and take the remainder after division by eight. The correct key $(2,5)$ is in the fourth slot. Its value is 0. The keys $(2,0)$ and $(5,6)$ are distractors. The first matches only the required sum.

For query $(i,j)$ and key $(k,l)$, the target has $k=(i+j)\bmod 8$ and $l=j$. The [split](transfer.py#L30-L36) reserves queries where $(j-i)\bmod 8$ is 0 or 1. The 48 training pairs contain each possible value of $i$, $j$ and $k$ six times each. The 16 withheld pairs contain each value twice. This balance describes the set of possible pairs. Random draws from each set fluctuate.

[Sampling](transfer.py#L39-L68) picks a query uniformly, inserts the correct key at a random slot, draws seven distinct distractors from the other 63 keys and randomly permutes values 0 through 7. Withheld keys can appear as distractors during training. No withheld query can appear in training or validation. The [tests](test_transfer.py#L22-L47) check the actual draws for all seeds.

## 2. How much of the answer is in the features?

Write $c(r)=\cos(2\pi r/8)$. The [two-coefficient model](transfer.py#L71-L90) scores a key by

$$
s(i,j,k,l)=a\,c(i+j-k)+b\,c(j-l).
$$

For $(5,5)$ and $(2,5)$ both terms reach their maxima. Any other key loses at least one maximum. If $a,b>0$, the target is the unique winner for every query, including those held out. [Setting both coefficients to one without training](test_transfer.py#L49-L61) gives 64 correct winners against all 64 keys. Reversing the sign of $j$ in the first term leaves 16 correct, since only $j=0$ and $j=4$ give identical sums and differences modulo eight.

Why study this example through tensors? Let $\zeta=\exp(2\pi\sqrt{-1}/8)$. The score uses an interaction among three fields, yet the corresponding tensor is a sum of two products over the complex numbers.

$$
c(i+j-k)=\frac{\zeta^i\zeta^j\zeta^{-k}+\zeta^{-i}\zeta^{-j}\zeta^k}{2}.
$$

Each product separates the three indices. A small number of factors can encode a useful dependence across fields. This follows from the Fourier identity above. The [geometric crossing problem](https://mathcommunity.github.io/oai-math-revised/papers/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026/paper.pdf#page=30) motivated the question of which fields should interact. Its exact rank bounds do not predict retrieval accuracy here.

The candidate model learns one coefficient for each possible offset in the following [scoring step](transfer.py#L83-L90). The other two periodic models use subsets. All coefficients start at zero.

~~~python
def forward(self, query, keys):
    i, j = query[:, 0, None], query[:, 1, None]
    k, l = keys.unbind(-1)
    offsets = {"plus": i + j - k, "minus": i - j - k, "first": i - k, "second": j - l}
    return sum(
        weight * self.cosine[offsets[name] % FIELD_SIZE]
        for name, weight in zip(self.features, self.coefficients)
    )
~~~

## 3. Compare models on the same records

The [original four-table scorer and Transformer](README.md#2-change-the-allowed-interactions) use the same decoder as the periodic models. Each model trains once per seed with 200 Adam updates, batch size 64, learning rate 0.01. We keep the final update. For each seed from 0 to 4, four times the seed plus 0, 1, 2 or 3 initializes the training, validation, seen test and withheld test streams. Validation uses 1,024 draws. Each test uses 2,048 draws. Both tests use the same fitted weights.

[Seed 0](../data/transfer_runs.csv#L2-L11) illustrates the gap. The Transformer answered 2,040 familiar queries and 576 withheld queries correctly. The four-feature model answered all 2,048 in each set. The table sums the five equal-size runs. The spread is the sample standard deviation of the five withheld accuracy percentages. Loss is the mean negative natural log probability of the correct value.

| Scorer | Trainable scalars | Seen correct / 10,240 | Withheld correct / 10,240 | Withheld spread in percentage points | Withheld loss in nats/query |
| --- | ---: | ---: | ---: | ---: | ---: |
| Four tables | 256 | 8,629 | 0 | 0.00 | 3.406 |
| Transformer | 2,768 | 10,185 | 2,633 | 4.30 | 5.515 |
| Addition and second field | 2 | 10,240 | 10,240 | 0.00 | 0.612 |
| Subtraction and second field | 2 | 6,907 | 6,955 | 1.44 | 1.206 |
| Four candidates | 4 | 10,240 | 10,240 | 0.00 | 0.612 |

The sign control held. Changing one sign cost 3,285 correct withheld answers. In the [four-feature fit](../data/transfer.json), mean weights in code order were 1.444, 0.011, −0.010 and 1.446. The supplied addition and second-field terms dominated. On familiar queries the Transformer had lower loss than the four-feature model, 0.023 versus 0.612, despite making 55 ranking errors. On withheld queries its loss exceeded even that of the zero-accuracy four-table model. Cross-entropy penalizes confident mistakes strongly. These results cover one split and unequal model capacities.

## 4. Why did the four tables score zero?

For $(5,5)$ and $(2,5)$, each of the pairs $(i,k)$, $(i,l)$ and $(j,k)$ would identify a unique query if the key were correct. In training, those table cells can only contribute to distractors. Increasing such a cell raises the cross-entropy whenever it contributes. The cell for $(j,l)$ also receives positive examples.

In [seed 0](../data/transfer_ranks.csv#L12), the four contributions in the order $(i,k),(j,l),(i,l),(j,k)$ were −1.144, 1.340, −0.915 and −1.288. The total was −2.007. Among all 64 keys, 51 scored higher. Across all 80 query and seed combinations, the correct ranks ran from 43 to 55. We can compare every key at once because [this scorer](transfer.py#L105-L126) evaluates a key independently of its neighbors.

Let $r$ be one plus the number of keys scoring higher. To win, all seven distractors must come from at most $64-r$ alternatives. Uniform sampling without replacement gives

$$
\Pr(\text{win}\mid r)\leq\frac{\binom{64-r}{7}}{\binom{63}{7}}.
$$

Averaging this bound over the 80 recorded ranks gives [fewer than 0.184 expected successes](test_transfer.py#L82-L96) per fresh set of 10,240 draws with these same weights. A finite test with zero successes is plausible. Zero is not an architectural law.

## 5. Reproduce and challenge the result

Use the [existing environment](README.md#4-reproduce-the-measurements). The reference run used one CPU thread on an Apple M4. Two complete runs produced byte-identical copies of all three transfer files.

~~~sh
python -m unittest discover -s experiments -v
python experiments/transfer.py --output test-results/replay
~~~

For a new control, change only the target from modular addition to modular subtraction. Keep the split, features, seeds and update budget fixed. Test whether the four-feature model gives the subtraction term more weight than the addition term on every seed and retains perfect withheld ranking. If either check fails, inspect the smallest score gap between the correct key and its closest rival on all 64 queries.
