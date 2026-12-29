# Can the model learn where each symbol belongs on a circle?

[中文](discovery.zh.md) · [Code](discovery.py) · [Runs](../data/discovery_runs.csv) · [Scores by query](../data/discovery_keys.csv) · [Angles and summary](../data/discovery.json)

After we renamed all eight address symbols, a model that learned one angle per symbol answered 8,792 of 10,240 held-out queries correctly (85.86%). When every competing key matched the second field, it won only 33 of 80 comparisons (41.25%). One of the five runs solved all 16 held-out comparisons. We supplied the idea of adding angles. The model had to learn their assignment to symbols.

## 1. Change the names without changing the problem

A query $(i,j)$ asks for the value at key $((i+j)\bmod 8,j)$. For instance, $(5,5)$ asks for $(2,5)$. [A fixed permutation](discovery.py#L23-L34) from seed 2026 renames digits 0 through 7 to 1, 7, 4, 2, 5, 0, 3 and 6 respectively. The same example now presents query $(0,0)$ and key $(4,0)$. Adding the visible digits gives the wrong first coordinate. The slots, stored values and answers are unchanged. Each encoding gets a fresh training run.

[The generator](transfer.py#L30-L68) withholds the 16 original query pairs with $(j-i)\bmod 8$ equal to zero or one. Every individual symbol occurs in training. Within a seed, all models and both encodings get the same underlying training and test records. Held-out keys may appear as distractors during training.

## 2. Specify what a learner knows

The fixed-angle model uses the visible digit times $45^\circ$ and learns two weights. If renaming breaks the arithmetic of visible digits, it should struggle to identify the sum. The [learned-angle model](discovery.py#L37-L49) starts eight angles independently and uniformly between $-\pi$ and $\pi$. Both weights start at one. The same table of angles serves queries and keys.

~~~python
def forward(self, query, keys):
    i, j = self.angles[query].unbind(1)
    k, l = self.angles[keys].unbind(2)
    a, b = self.weights
    return a * torch.cos((i + j)[:, None] - k) + b * torch.cos(j[:, None] - l)
~~~

The first cosine rewards agreement between the sum of two angles and the first key angle. The second rewards a match on the second field. A rotation by a full turn changes neither term. The code assumes both the operation and the field pairing, with no supplied angle for any symbol.

Could a learner without trigonometric features represent the same scores? [Four products](discovery.py#L52-L67) suffice. Write $C_i=\cos\theta_i$ and $S_i=\sin\theta_i$ for the angle assigned to symbol $i$. Then

$$
\cos(\theta_i+\theta_j-\theta_k)
=C_i C_j C_k-S_i S_j C_k+S_i C_j S_k+C_i S_j S_k.
$$

The four-product model learns each factor as a free table of eight entries, and a separate eight-by-eight table for the second field. It uses 160 trainable numbers. Its first term is a three-index tensor expressed as a sum of four outer products. [A test](test_discovery.py#L45-L60) fills the factors from an angle model and compares all 4,096 query and key combinations. This construction proves representability. Training starts from random factors. The fourth model is the [one-layer Transformer](retrieval.py#L63-L82) from the original experiment.

## 3. Remove an easy way to win

**Ordinary test.** Each of 2,048 trials per split and seed presents the target and seven distinct random distractors. The highest-scoring value wins. Ties favor the smallest value. Even [matching just the second field](test_discovery.py#L75-L82) gets 6,840 held-out answers right across five seeds, or 66.80%.

**Strict test.** [For each query](discovery.py#L70-L85), try all eight keys with the correct second field. The target must beat every other key strictly. Each held-out pair contributes one test per seed. This changes both the distractors and the treatment of ties, so the gap cannot be attributed to a single change.

On [renamed seed 1](../data/discovery_runs.csv#L29), the angle model scored 1,850/2,048 in the ordinary test and 6/16 in the strict test. Look at [query (1, 2)](../data/discovery_keys.csv#L885), in original coordinates. Its two angles add to about $269.09^\circ$. Symbol 3, the target, sits at $271.45^\circ$. Symbol 7 sits closer at $268.86^\circ$. The model assigns the target 4.69803 and the rival 4.69993.

| Scorer | Parameters | Original ordinary / 10,240 | Original strict / 80 | Renamed ordinary / 10,240 | Renamed strict / 80 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fixed angles | 2 | 10,240 | 80 | 6,989 | 2 |
| Learned angles | 10 | 8,235 | 42 | 8,792 | 33 |
| Four products | 160 | 6,376 | 22 | 3,740 | 5 |
| Transformer | 2,768 | 2,633 | 0 | 2,625 | 1 |

All counts above use held-out pairs. The fixed-angle prediction held. The four products could represent the angle solution but seldom learned a transferable one. The Transformer won [10,214 of 10,240 familiar trials after renaming](../data/discovery.json) and only 2,625 on withheld pairs. This compares small models under one budget and one permutation.

## 4. Inspect two different solutions

Read the [angles for seed 1](../data/discovery.json#L315-L330) in original symbol order by looking up each renamed index. The first four angles in degrees are approximately 355, 89, 180 and 271. The next four are 10, 90, 174 and 269. A step of about $90^\circ$ nearly merges each symbol with the one four places later.

[Seed 4](../data/discovery.json#L423-L438) instead approximates a $225^\circ$ step. Advancing five eighths of a circle visits all eight points before returning to the start. This run won all 16 strict held-out cases. Across seeds the renamed counts were 5, 6, 3, 3 and 16. The mean alone hides that spread.

The main experiment fixes initial parameters in **visible** symbol order. Renaming therefore assigns different random starting angles to the original symbols. [A separate seed-0 control](test_discovery.py#L32-L43) renames the initial angles along with the inputs. After 200 updates the learned angles agree when mapped back. The main comparison cannot establish a general benefit from renaming.

## 5. Reproduce the study

Run from the repository root. The reference used Python 3.13.13, PyTorch 2.8.0 and one CPU thread on an Apple M4. Two runs on that host reproduced all three output files byte for byte.

~~~sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r experiments/requirements.txt
python -m unittest discover -s experiments -p 'test_discovery.py' -v
python experiments/discovery.py --output test-results/discovery
~~~

Seeds 0–4 each use 12,800 training records, 1,024 validation records and two independently drawn ordinary test sets. [Training](run.py#L61-L83) uses 200 Adam updates of 64 examples at learning rate 0.01. Evaluation uses the final weights. [The summary](../data/discovery.json) reports means and sample standard deviations across seeds. Loss is the average negative natural log probability of the correct value in the ordinary test. Angles are stored in radians in visible order. Query-level scores use original coordinates.

For a follow-up, repeat the renamed experiment with a second permutation and the same seeds, training budget and query split. Check whether learned angles again exceed fixed angles in strict held-out wins. If they do not, compare how many distinct angular positions each fit retained before changing the model.
