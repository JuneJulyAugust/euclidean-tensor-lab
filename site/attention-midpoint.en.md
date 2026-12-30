A single-head vision Transformer misread a handwritten 4 as a 9. After reducing its attention score table to rank four, it recognized the 4. If we can review only 200 of 10,000 images, will this one make the list? **An estimate at the start missed it. An estimate halfway caught it.** Across three runs the second method found 100 more changes.

## 1. Why look for a changed answer?

Look at image 959 below. It comes from the MNIST handwritten digit test set, numbered from zero. The model scores digits 0 through 9 and selects the highest score. The correct answer is 4. In run 3 the original model gave 9 about 5.78 points and 4 about 5.45. The 9 led by about 0.33, so the model was wrong.

We simplify one calculation in a Transformer. It splits the image into 16 patches and scores how much information each should take from the others. Subtract the mean of each row of its 16 by 16 score table. Approximate the result by adding four simple tables. Each row of a simple table is a multiple of a single list of numbers. All other trained components stay fixed.

After the simplification, 4 led 9 by about 0.20 and won. We call any switch of the winning digit a **change**. A change can fix an error or introduce one. Both matter when reviewing the effects.

<!-- compareRuns -->

- In run 1 the bars show 146 and 183 hits out of 192 actual changes. Both lists had 200 slots. Select run 3 for the run containing the example above.
- The bars show what we found. To judge correctness we must also compare with the handwritten labels.

## 2. What does halfway mean?

Take the list of numbers after the original patches exchange information. Take the corresponding list after simplification. Average each pair of numbers. If an entry goes from 2 to 8, the halfway value is $(2+8)/2=5$. Feed that intermediate list into the rest of the model and recompute all ten scores. The image pixels stay fixed.

Call the whole distance from start to finish one unit. For now subtract the score of 9 from the score of 4. Negative means 4 trails. Positive means it leads. A **slope** says how much the gap would increase over one unit at the current rate.

Read the [start](data/attention_path.json) and [midpoint](data/attention_midpoint_case.json) records. Halfway through, 4 scores 5.9101 and 9 scores 6.3653. The score for 4 is rising and the score for 9 is falling. Subtract their slopes to get the rate at which 4 is catching up.

$$
\begin{aligned}
5.9101-6.3653&=-0.4552,\cr
0.6956-(-0.4820)&=1.1776.
\end{aligned}
$$

Only half a unit remains. Add half the projected change. This predicts a lead of about 0.13 points for 4.

$$
\begin{aligned}
-0.4552+1.1776/2\cr
=-0.4552+0.5888\cr
=0.1336.
\end{aligned}
$$

At the start, 4 was falling further behind. Run both estimates below. Change the last 0.5 to 1 to see how much an extra half step would add.

```python
def estimate(gap, slope, remaining):
    return round(gap + slope * remaining, 4)

print(estimate(5.4545 - 5.7827, 1.0170 - 2.8565, 1))
print(estimate(5.9101 - 6.3653, 0.6956 + 0.4820, 0.5))
```

The start gives about −2.17 points. The midpoint gives +0.13, closer to the actual +0.20. The program uses automatic differentiation to pass both the value and its rate of change through each calculation. [Trace the scores for this image](attention-audit.html#missed-case).

## 3. How do we make the list?

Estimate all ten final scores. Find the highest estimate among the nine challengers and subtract the estimate for the original winner. Larger differences go first. Break ties by lower image index. Only after ranking do we check the actual final winners.

The [advance test](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.5.0/site/attention-audit.en.md) required more hits in every run. Train on the same 60,000 images for five passes. The seed controls starting weights and image order. Runs use seeds 0, 1 and 2. The same 10,000 test images appear each time.

| Run | Changes | Start | Halfway |
|:--|--:|--:|--:|
| 1 | 192 | 146 | 183 |
| 2 | 220 | 151 | 183 |
| 3 | 199 | 155 | 186 |

The prediction held. The midpoint lists added 108 hits and lost 8 old ones, a net gain of $108-8=100$. In run 3, image 3749 changed from a correct 6 to a 0. It dropped from rank 182 to 201, one slot too low. Only 5 of 59 missed changes had a different strongest challenger at the midpoint and the end.

Among the 552 hits, 181 fixed mistakes, 277 introduced mistakes and 94 switched between wrong answers. Another 48 checks found no change. One image can appear in multiple runs. We did not time either method.

## 4. Check a result yourself

Select `seed=2` and `index=959` in the records below. The original and new choices are `full` and `approx`. The `start_rank` is 1,356 and `mid_rank` is 176. Only the latter fits the 200 slots. Read `label` at the same seed and index in the [original table](data/attention_audit.csv) to check correctness.

[Environment and dataset](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.6.0/README.md#3-reproduce-the-measurements) · [Key calculation](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.6.0/experiments/attention_midpoint.py#L16-L37)

Run from the repository root.

```sh
python experiments/attention_midpoint.py test-results/mnist-raw/mnist.npz --output test-results/attention-midpoint-replay
cmp data/attention_midpoint.csv test-results/attention-midpoint-replay/attention_midpoint.csv
cmp data/attention_midpoint_case.json test-results/attention-midpoint-replay/attention_midpoint_case.json
```

[attention_midpoint.csv](data/attention_midpoint.csv) · [attention_midpoint_case.json](data/attention_midpoint_case.json)

[MNIST](https://keras.io/api/datasets/mnist/) © Yann LeCun & Corinna Cortes · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) · [All findings](highlights.html)

Next, extrapolate from the initial and halfway scores. Require the 200 slots to cover more changes than the initial slope in each run. Otherwise inspect the misses.

See the result [Can two sets of scores tell us which predictions will change?](attention-secant.html)
