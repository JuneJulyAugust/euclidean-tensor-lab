# Can three products fill the gaps in a table?

[中文](completion.zh.md) · [All 60 fits](../data/completion_runs.csv) · [Slice and means](../data/completion.json)

Each of five synthetic tables can be written as a sum of exactly three products. With 75% of the entries revealed, a three-term model recovered the test entries to within $3\times10^{-9}$ in root mean squared error on every run. With 50% revealed, four runs stayed below $10^{-6}$ and one reached 6.0754. Knowing the rank alone did not guarantee a good fit.

## 1. Follow one missing entry

Fix the third index at $k=0$ to see an eight-by-eight slice. In [seed 0](../data/completion.json), row $i=0$, column $j=2$ always belongs to the test set. Its true value is $-0.5$. With a quarter of the table shown, the three-term model predicted $+0.3974$. Showing half changed its prediction to $-0.5000$. This is a prediction at a new position in the same table. Every run fits its own table from scratch.

## 2. Why three products?

The [generator](completion.py#L22-L44) fills three arrays $A,B,C$ with independent uniform integer draws from $-2$ to $2$. Each array has eight rows and three columns. For one entry it multiplies three numbers in each column and adds the three products. A fixed scale keeps values small.

$$
T_{ijk}=\frac14\sum_{r=0}^{2} A_{ir}B_{jr}C_{kr}.
$$

The **tensor rank** here is the smallest number of such products of three real factors needed to reproduce the entire table exactly. The scale can be absorbed into one factor. Construction gives an upper bound of three. To see why two cannot work for these seeds, take rows $i=0,1,2$ and columns $(j,k)=(0,0),(1,1),(2,2)$ from $4T$. For seed 0 this gives

$$
\begin{pmatrix}-2&14&3\cr-7&-2&0\cr1&2&0\end{pmatrix}.
$$

One product makes each column a multiple of one vector. Two products can span at most two independent directions. A nonzero determinant certifies three independent columns. The [exact integer check](test_completion.py#L29-L38) finds determinants $-36,-48,36,-72,24$ in seed order. This argument certifies the complete tables. It does not tell us how many observations would uniquely determine their missing entries.

## 3. Compare two model families

In a canonical polyadic (CP) decomposition each term has three vectors with eight numbers each. We fit at most 1, 3 or 8 terms, using 24, 72 or 192 parameters. A fourth model uses 192 parameters in three pair tables. The [two scoring functions](completion.py#L22-L30) are

```python
def products(factors):
    a, b, c = factors
    return (a[:, None, :] * b[None, :, :]) @ c.T

def pair_sums(tables):
    ij, ik, jk = tables
    return ij[:, :, None] + ik[:, None, :] + jk[None, :, :]
```

The pair sum cannot express a particular dependence on all three indices. Subtract adjacent entries first along $i$, then $j$, then $k$. Each pair term disappears when we subtract along its missing index. The same calculation on the first two positions along each axis of seed 0 gives $-2.5$. The [test](test_completion.py#L40-L49) finds a nonzero difference somewhere in every target. This rules out exact recovery of each full table by pair sums. The study tests a basic tensor decomposition, without assuming any of the new geometric bounds.

## 4. Separate fitting from prediction

The [split](completion.py#L33-L44) shuffles the 64 positions in each slice independently. Reveal the first 16, 32 or 48 for training. The last 16 always stay in the test set. Unused positions never enter the loss. Across eight slices each run therefore tests the same 128 entries for a given seed.

Each [fit](completion.py#L47-L63) starts afresh with the same initialization across budgets. The CP factors use normal draws with mean 0 and standard deviation 0.5 from seed $5+s$, where $s$ is the table seed. Pair tables start at zero. Adam minimizes mean squared training error for 500 full-batch updates at learning rate 0.03, using 64-bit floats and no regularization, early stopping or restarts.

Square every prediction error, average within a split, then take the square root. This gives **root mean squared error** (RMSE) in table units. Smaller is better. For example, [seed 0 with eight terms](../data/completion_runs.csv#L4) at 25% exposure gives 0.0030 on training and 0.9515 on test. The mean below averages five such errors after taking square roots. Fields ending in `_sd` report the sample standard deviation across runs.

| Model | Parameters | Train at 25% | Test at 25% | Test at 50% | Test at 75% |
| --- | ---: | ---: | ---: | ---: | ---: |
| CP 1 | 24 | 0.8425 | 6.7774 | 0.9717 | 0.9159 |
| CP 3 | 72 | 0.1016 | 1.0435 | 1.2151 | $4.64\times10^{-10}$ |
| CP 8 | 192 | 0.0027 | 1.2964 | 0.2292 | 0.0084 |
| Pair sums | 192 | 0.0369 | 2.8785 | 1.9770 | 1.5919 |

At 25%, eight terms fit the training entries more closely than three, yet made larger test errors on average. The one-term test mean includes errors of 11.89 and 14.17. Predictions have no range limit. At 50% the three-term mean rose because [seed 1](../data/completion_runs.csv#L19) missed even the training entries by 0.3595 RMSE. A perfect fit exists by construction. The measurements cannot separate the effects of initialization, optimization schedule and which entries were revealed.

## 5. Reproduce and change one variable

Use the [experiment environment](README.md#4-reproduce-the-measurements). The recording used Python 3.13.13 and PyTorch 2.8.0 on one CPU thread. A second run in this environment reproduced all 60 results and all 12 prediction slices exactly.

```sh
python -m unittest discover -s experiments -p test_completion.py -v
python experiments/completion.py --output test-results/completion
```

For one follow-up, keep seed 1's table, 50% mask, three terms and all optimizer settings fixed. Change only the initialization seed from 6 to 7. If train and test RMSE both fall below $10^{-5}$, the same observations permit recovery under this second initialization. Otherwise inspect the training loss over the 500 updates before changing the budget.
