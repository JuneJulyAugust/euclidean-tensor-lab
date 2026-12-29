# Did the model learn to add or learn a table?

[中文](joint.zh.md) · [Experiment](joint.py) · [All 45 test records](../data/joint_runs.csv) · [Training counts and raw scores](../data/joint.json)

The joint table passed all four [Chapter 6](../chapters/06.en.md) sign checks for every seed when training covered all 64 queries. With 16 queries withheld, it won **0 of 80** strict contests on those pairs across five seeds. Perfect recall on familiar pairs gives little evidence for learning addition.

## 1. Follow query (5, 5)

The target key for $(i,j)$ is $((i+j)\bmod 8,j)$. Thus $(5,5)$ wants $(2,5)$ because $10$ leaves remainder $2$ on division by $8$. Compare all eight keys ending in 5. In seed 0 the joint table saw this query 200 times. The score for $k=2$ was 2.15845, ahead of the runner-up at 0.53325. With this pair withheld, $k=2$ scored −0.65798 and $k=7$ won at 0.61646.

To inspect these numbers in [the raw data](../data/joint.json), select seed 0 and regimes `all` and `split`. For `model=joint`, read row $8i+j=45$ of `fits[].scores` in order $k=0$ through $7$. The same index in `coverage[].counts` gives the number of training queries. The [test rows](../data/joint_runs.csv#L2-L10) aggregate many queries.

## 2. Change one table and check the signs

The [pair model](retrieval.py#L46-L60) starts with four tables. The [joint model](joint.py#L19-L32) replaces only $A(i,k)$ with $T(i,j,k)$, adding $8^3-8^2=448$ parameters. Both start at zero. For a candidate key $(k,l)$ the joint score is

$$
s(i,j,k,l)=T(i,j,k)+B(j,l)+C(i,l)+D(j,k).
$$

In each [fixed eight-key contest](joint.py#L35-L54) the keys are $(0,j)$ through $(7,j)$. Subtract the score for $k=4$ from that for $k=0$. For queries $(0,0),(0,4),(4,0),(4,4)$ the required signs are $+,-,-,+$. The pair model gives gaps $g_{ij}=a_i+b_j$ in exact arithmetic. Thus $g_{00}+g_{44}=g_{04}+g_{40}$, ruling out those signs. The joint term breaks this restriction.

Chapter 6 predicted four correct signs per seed on the original stream. Seed 0 gave joint gaps $1.827,-1.894,-1.644,1.892$. In seed order 0 through 4, the joint model passed 4, 4, 4, 4, 4 checks, the pair model 3, 3, 2, 2, 1 and the [Transformer](retrieval.py#L63-L82) 4, 4, 3, 2, 3. The Transformer attends to all keys, so its gaps apply to these complete sets. Removing six keys can change them.

## 3. Separate the two tests

The [original stream](retrieval.py#L20-L37) samples eight distinct keys, picks a target slot and computes its query. The [transfer stream](transfer.py#L30-L68) draws a query first. Training excludes pairs where $(j-i)\bmod 8$ is 0 or 1. The target joins seven distinct distractors sampled from the other 63 keys. The target key of a held-out query can still appear as a training distractor. Both streams randomly permute the eight values.

Within each seed and stream, all models share batches and tests. [Training](run.py#L61-L83) uses 200 Adam updates of 64 examples, learning rate 0.01 and cross-entropy. We score the final weights. **Ordinary** counts correct values on 2,048 fresh examples per seed using the highest score, with ties going to the smallest value. **Strict** counts each query once per seed and requires the target to beat all seven fixed rivals. Ties fail. The sign checks compare only two of those scores.

| Model | Parameters | Ordinary correct / 10,240, original | Strict wins / 320, original | Ordinary correct / 10,240, held out | Strict wins / 80, held out |
| --- | ---: | ---: | ---: | ---: | ---: |
| Pairs | 256 | 6,877 | 51 | 0 | 0 |
| Joint | 704 | 10,240 | 320 | 423 | 0 |
| Transformer | 2,768 | 9,084 | 141 | 2,633 | 0 |

On the 48 familiar pairs in the transfer stream, the joint model still won all 240 strict contests. The four sign checks span both splits. Two diagonal queries are held out. The same `signs` count appears on both rows for each fit. All split fits passed two checks.

## 4. Why two unseen queries get the same ranking

When training never queries $(i,j)$, changing `T[i,j,:]` cannot change any training loss. Its gradient stays zero. Adam starts with zero history and uses no weight decay here, so the row stays at its initial zero. With $l=j$, only $D(j,k)$ varies across candidates.

For each $j$, both $i=j$ and $i=(j-1)\bmod 8$ are missing. Their rankings coincide in exact arithmetic, yet their targets differ. For $j=5$, both chose 7 in seed 0 while the targets were 2 and 1. At most one of each pair can win strictly, giving an upper bound of 8 out of 16 per fit. The observed zero is stronger. Floating-point rounding can create ties. This argument covers the joint model on these fixed contests only.

## 5. Reproduce

Use the [experiment environment](README.md#4-reproduce-the-measurements) and run from the repository root. The recorded runs used Python 3.13.13 and PyTorch 2.8.0 on one CPU thread.

```sh
python experiments/joint.py --output test-results/replay
```

Compare the 45 rows and the 30 score grids. If a strict count differs, locate the first changed winning margin before interpreting the aggregate.
