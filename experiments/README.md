# Which fields have to meet?

[中文](README.zh.md) · [Training code](run.py) · [Raw test runs](../data/runs.csv) · [Validation curves](../data/curves.csv)

A two-table scorer and a one-layer Transformer both got all 10,240 aligned queries right. When we reversed the two query fields and trained fresh models, the scorer got 1,792 right. Allowing both cross-field interactions recovered all 10,240. A third task, addition modulo eight, exposed a limit of both table models. These are small synthetic retrieval tests. The design borrows the idea of controlling which fields interact from [tensor geometry, §6.1](https://mathcommunity.github.io/oai-math-revised/papers/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026/paper.pdf#page=30). The paper studies exact decomposition. Our experiment measures learned ranking.

## 1. Read one example

In [seed 0, test record 0](../data/examples.json), the fifth record has key (1, 2) and value 6. The three datasets keep all eight records and the answer fixed. Only the query changes.

| Dataset | Query | Key to retrieve |
| --- | --- | --- |
| Aligned | (1, 2) | Copy both fields to get (1, 2). |
| Crossed | (2, 1) | Swap the fields to get (1, 2). |
| Mixed | (7, 2) | Add the fields and take the remainder after division by eight. Keep the second field. The key is (1, 2). |

[The generator](retrieval.py#L20-L37) draws eight distinct keys without replacement from 64 possible pairs. It assigns a fresh random permutation of the values 0 through 7 and chooses the target slot uniformly. Every model scores the same eight keys. The [shared decoder](retrieval.py#L40-L43) puts each score in its value's column. Highest score wins, with ties going to the smallest value. A uniform guess succeeds one time in eight.

## 2. Change the allowed interactions

Each trainable table holds 64 scores. For each record the [field scorer](retrieval.py#L46-L60) looks up one score per allowed pair of fields and adds them.

```python
def forward(self, query: Tensor, keys: Tensor) -> Tensor:
    return sum(
        table[query[:, i, None], keys[:, :, j]]
        for table, (i, j) in zip(self.tables, self.pairs)
    )
```

The two-table model (`factorized`) compares first with first and second with second. Taking the exponential of the sum in softmax turns these two contributions into a product. The four-table model (`all_pairs`) also compares first with second and second with first. All tables start at zero. No equality checks are built in.

The [Transformer](retrieval.py#L63-L82) marks the query token and encodes each field as an eight-entry vector with a single 1. One encoder layer uses two self-attention heads, width 16, a 32-unit feedforward layer, residual connections and layer normalization. Dropout is zero. There are no position features. The final score is the dot product of a projected query and the encoded key divided by four. All three models see values only through the shared decoder.

**Crossed prediction.** Compare keys (1, 2) and (3, 2). Queries (2, 1) and (2, 3) must choose opposite winners. The second table contributes the same amount to each key, so its contribution cancels. The first table sees the same query field, 2, both times. No two-table weights can give the two required strict orderings. The extra tables can compare the needed fields directly.

**Mixed prediction.** Choose both query fields from 0 and 4. Compare two keys whose first fields are 0 and 4 and whose second fields both match the query. In the four-table model, the score difference is a function of the first query field plus a function of the second. On the two-by-two grid, the sum of the two diagonal differences must equal the sum of the two off-diagonal differences. The target requires positive diagonal differences and negative off-diagonal differences. This rules out perfect ranking on every possible input. It gives no specific accuracy for a finite test set. See [both checks](test_retrieval.py#L47-L72).

## 3. Interpret the recording

For each task and seed 0 through 4, each model starts fresh. A pilot run on separate samples informed the [common training budget](run.py#L16-L26) of 200 Adam updates, learning rate 0.01, batch size 64. All models receive the same 12,800 training draws in the same order. Each seed has 1,024 fixed validation draws and 2,048 separate test draws. The [three random streams](run.py#L29-L37) use three times the seed plus 0, 1 and 2 respectively. All splits use the same set of possible keys. We evaluate the final step, with no checkpoint selection.

In [mixed trial 0](../data/runs.csv#L32-L34), correct counts are 1,366, 1,359 and 1,849 out of 2,048. The table adds the five equal-size test sets per cell. Trainable bytes count only the 32-bit parameters, excluding activations and optimizer state.

| Model | Parameters | Bytes | Aligned correct / 10,240 | Crossed correct / 10,240 | Mixed correct / 10,240 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Two tables | 128 | 512 | 10,240 | 1,792 | 6,918 |
| Four tables | 256 | 1,024 | 10,240 | 10,240 | 6,877 |
| Transformer | 2,768 | 11,072 | 10,240 | 10,240 | 9,084 |

The two structural predictions held on these draws. Extra pairings solved the crossed task and left errors on the mixed task. On mixed trials the Transformer's accuracy ranged from 81.54% to 95.65%. Its larger parameter count and different nonlinearities prevent attributing the advantage to attention alone.

**How far does the second field take us?** Pick the smallest value among the keys that match the second field. [The counts](test_retrieval.py#L74-L81) are 1,387, 1,396, 1,354, 1,384 and 1,420. That is 6,941 correct, or 67.78%. Each distinct second field gives this rule exactly one correct target among the eight records. The table models' similar scores provide little evidence for learned addition.

**What does a perfect ranking hide?** [The summary](../data/summary.json) reports mean test cross-entropy in natural log units per query. It is the average negative log probability of the correct answer. On aligned queries the two-table model reached 0.190412 and the Transformer reached 0.000598. They ranked every answer first but assigned different probabilities. Suffix `_sd` gives the sample standard deviation across the five runs. Each curve point averages the five validation runs at the stated update count.

## 4. Reproduce the measurements

From the repository root with Python 3.13, create a separate environment. The command writes new measurements to `test-results/replay` and preserves the published data.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r experiments/requirements.txt
python -m unittest discover -s experiments -v
python experiments/run.py --output test-results/replay
```

The reference used an Apple M4 on macOS 15.6.1, Python 3.13.13 and PyTorch 2.8.0 with one CPU thread and deterministic operations. Use `--cpu` to record the processor name. Different PyTorch builds can produce different draws or floating-point results. A second full run on this machine reproduced all recorded validation and test scores exactly.

[Training time](run.py#L61-L83) sums wall-clock seconds from gradient reset through the optimizer step, including the forward pass, loss and backward pass. Data generation and validation are excluded. [Inference time](run.py#L49-L58) averages 100 calls on the first 64 test queries after 10 warm-up calls, in milliseconds per batch, including the decoder. Both clocks use `perf_counter_ns`. The summary averages five runs. Code paths and model sizes differ, and repeated batches can remain cached. These timings describe this implementation on this processor.

## 5. Next experiment

Replace the two table pairings with only the two crossed pairings. Keep the 128 parameters, samples, seeds and training schedule fixed. The crossed and aligned results should exchange places, up to rounding, because swapping the query fields maps one computation to the other. If they differ, compare the first batch's logits and gradients under that permutation before changing the optimizer.
