You can recheck only 1,000 of 10,000 handwritten digits. Where should you start? After reducing attention scores to four terms, sorting by the original gap between first and second found 580 of 611 prediction changes across three runs. This needs only the original scores. A more elaborate estimate found 610 but missed a revealing handwritten 4.

## 1. Follow a 9 that became a 7

In the [image records](data/attention_audit.csv), seed 0, image #73 is a 9. The original model guessed 9. After we replaced attention it guessed 7. Its original winner led the runner-up by only about 0.377 points. A list that puts this image at position 212 catches this error within the first thousand checks.

Rank the same image four ways. Positions in each list start at 1. Select the first 1,000 images from each list. Image indices start at 0 and a lower index wins a tie.

| Rank by | Value for #73 | Position |
|:--|--:|--:|
| Attention distance, largest first | 5.622 | 2,454 |
| Output distance, largest first | 2.015 | 2,656 |
| Original gap, smallest first | 0.377 | 212 |
| First-order estimate, largest first | 0.573 | 80 |

The scales differ. Compare images within a method, then count changes in each list. Set the order first and check it against the recorded predictions afterward. Any change in the winning digit counts, including one that fixes an error.

## 2. Test the previous prediction first

Keep the [criterion written in the previous release](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.3.0/site/attention-distance.en.md). Our small Transformer splits the image into 16 patches. Queries and keys each have 32 entries. Divide their dot products by $\sqrt{32}$ to get a $16×16$ table of scores. Subtract each row’s mean and keep the four largest singular values and their directions as in the [preceding lesson](attention-distance.html#step-3).

**Attention distance.** Write $S$ for original scores and $A$ for their approximation. Let $C$ subtract each row’s mean. Square every entry of $C(S)-C(A)$, add and take the square root. This is the first distance. Exponentiate each score and divide by its row’s sum of exponentials to get the weight tables $P$ and $P'$.

**Output distance.** Imagine two patches. The old weights are $(0.8,0.2)$ and the new weights $(0.2,0.8)$. If both patches supply the value 3, the weighted sum stays 3. What if they supply 3 and 8?

$$
\begin{aligned}
0.8×3+0.2×8&=4,\cr
0.2×3+0.8×8&=7,\cr
|7-4|&=3.
\end{aligned}
$$

Each real patch supplies 32 numbers. Stack them into a $16×32$ value table $V$. The weighted sums give the original output $H=PV$ and the replacement $H'=P'V$. Subtract entry by entry, square, sum and take the square root. This second distance is measured immediately after mixing the values, before the output projection.

$$
\begin{aligned}
d_1&=\lVert C(S)-C(A)\rVert_F,\cr
d_2&=\lVert H'-H\rVert_F.
\end{aligned}
$$

The prediction was that including the values would catch more changes. Keep the trained weights within each seed, images, replacement rule and review budget fixed. The second distance must win strictly on every seed.

| Seed | Changes | Attention hits | Output hits |
|--:|--:|--:|--:|
| 0 | 192 | 25 | 19 |
| 1 | 220 | 26 | 40 |
| 2 | 199 | 34 | 41 |

**The prediction failed.** In seed 0 both lists caught 12 of the same changes. The first alone found $25-12=13$, and the second alone found $19-12=7$. Switching criteria lost 13 and added just seven. Despite an increase from 85 to 100 across runs, the first run went backward.

## 3. Measure the distance to a different winner

The next two comparisons are exploratory. Neither distance above uses the original lead. Consider just two digits scoring 6 and 4. The gap is two. Subtract one from the winner and add one to the runner-up to reach $(5,5)$. The Euclidean distance traveled is $\sqrt{1^2+1^2}=\sqrt2$.

Moving the runner-up alone requires two points to tie and costs two units of distance. Why is moving both halfway shortest?

Let $g$ be the original lead. Change the winner’s score by $a$ and its rival’s by $b$. Either change can be negative. The rival catches up or passes the winner when $b-a\ge g$. Expand two squares.

$$
\begin{aligned}
2(a^2+b^2)&=(b-a)^2+(a+b)^2\cr
&\ge g^2,\cr
\sqrt{a^2+b^2}&\ge g/\sqrt2.
\end{aligned}
$$

Set $a=-g/2$ and $b=g/2$. The second square vanishes and the scores tie. With ten scores, moving any of the other eight only adds to the squared distance. The closest rival is the runner-up. The nearest tie is exactly **the top-two gap divided by $\sqrt2$** away. Crossing the boundary changes the winner. A tie itself depends on tie-breaking.

```python
from math import hypot, sqrt

for a, b in [(0, 2), (-1, 1), (-1.1, 1.1), (1.1, -1.1)]:
    print(6+a, 4+b, round(hypot(a,b), 3))
print("nearest tie", 2/sqrt(2))
```

Look at the final two moves. They have equal length. One changes the winner and the other widens the lead. This proof works in the space of ten final scores. We cannot compare an attention or head-output distance directly to $g/\sqrt2$, because further layers intervene. [Multi-site tensor geometry](crossing.html) imposes grouping constraints that we do not assume here.

Review the smallest gaps first. This finds 188 changes for seed 0, 204 for seed 1 and 188 for seed 2, totaling $188+204+188=580$. That gives a practical baseline. If the original top two scores are logged, we can order the review before computing new attention for any image.

## 4. What if we also know the direction?

Return to scores 6 and 4. Suppose that at the start of the replacement, the original winner is losing one point per unit step and the rival is gaining 1.5. Keeping those rates constant would yield 5 and 5.5. Subtract the original winner’s new score from the rival’s new score to get $5.5-5=0.5$. This estimate predicts an overtake.

Let $t$ be the replacement fraction, 0 for the original output and 1 for its replacement. Mix entries in proportion between those endpoints. If the original is 4 and the replacement 7, a quarter step gives $4+0.25×(7-4)=4.75$. Apply this to every entry.

$$
H(t)=H+t(H'-H).
$$

Write $z_i(t)$ for the downstream network’s score for digit $i$. Take a small positive step $h$. Divide the score change by that step. The limiting slope as $h$ shrinks to zero is the starting derivative $s_i$.

$$
\begin{aligned}
s_i&=\lim_{h\to0}\frac{z_i(h)-z_i(0)}{h},\cr
\widehat z_i(1)&=z_i(0)+1×s_i.
\end{aligned}
$$

The second line extends the starting slope all the way to the endpoint. This **first-order estimate** is marked with a hat. Compute all ten estimates. Among the nine rivals, find the highest estimate and subtract the original winner’s estimate. Review the largest results first.

The [implementation](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/attention_audit.py#L19-L53) obtains the initial slopes with [forward-mode automatic differentiation](https://docs.pytorch.org/docs/2.8/generated/torch.func.jvp.html). Each operation carries a value and its rate of change in the chosen direction. For instance, addition also adds the rates. `classify` applies the output projection, residual additions, feed-forward network and classifier.

```py
change = replacement - mixed
logits, derivative = torch.func.jvp(
    lambda h: model.classify(x, h), (mixed,), (change,))
winner = logits.argmax(dim=1)
risk = rival_lead(logits + derivative, winner)
```

Here `mixed` is $H$, `replacement` is $H'$ and `x` holds the unchanged input tokens. The ranking uses the replacement direction without reading the actual new classification. Computing that direction and derivative takes work. Directly running the classifier again may cost less. We did not measure runtime.

## 5. Set a review budget

Start with seed 0 and 1,000 checks. A full bar represents the 192 actual changes. The original gap finds 188 and misses four. Switch to “New errors” and the denominator becomes 93. All four rankings stay fixed.

<!-- reviewPanel -->

**Exercise.** Expand the image lookup and select #959 with 1,000 checks. Raise the budget to 1,400. Which list now includes this image for the first time?

<details><summary>Check the four ranks</summary>

Under seed 2 the ranks are 158 by attention distance, 13 by output distance, 195 by original gap and 1,356 by the first-order estimate. The first three include it within 1,000. We adjusted the budget to understand this example. The reported comparison stays at 1,000.

</details>

**Across three training runs.** Each run reuses the same 10,000 images. The $192+220+199=611$ changes involve 539 distinct images. There are 310 new errors, 198 corrections and 103 switches between wrong answers. Each method uses 3,000 review slots in total.

| Method | Found / 611 | New errors / 310 |
|:--|--:|--:|
| Attention | 85 | 45 |
| Output | 100 | 57 |
| Gap | 580 | 287 |
| First order | 610 | 310 |

The first-order ranking finds 192, 220 and 198 changes, beating the original gap by 4, 16 and 10 respectively. Its single miss happens to be a correction. A top-1,000 rank is no guarantee of change. Of 3,000 slots, $3000-610=2390$ had unchanged predictions.

Alternatively, predict a change only when the estimated rival lead is positive. This selects just 624 cases across the three runs. Of these, 460 actually change. It misses $611-460=151$. **An effective review order can still make many mistakes as a yes-or-no prediction.**

## 6. Why did the first-order ranking miss image 959?

This image shows a 4. In the [recorded path](data/attention_path.json), inspect `logits` and `derivative` for seed 2. Digit 4 starts near 5.454500 and digit 9 near 5.782708. Subtract the score of 9 from that of 4, then subtract their slopes.

$$
\begin{aligned}
5.454500-5.782708&\approx-0.328208,\cr
1.017009-2.856456&\approx-1.839446.
\end{aligned}
$$

The score of 4 is rising at first, but 9 is rising faster. Extending that initial trend leaves 4 about $0.328208+1.839446=2.167654$ points behind. Now compare that line with the network itself.

<!-- pathPanel -->

Both move in the same direction near the start. The measured gap is about $-0.6023$ at $t=0.25$, recovers to $-0.4552$ at $t=0.50$ and ends at $+0.1965$. Only 9 and 4 win at the 101 sampled positions. The starting slope cannot guarantee a constant direction through the full replacement. This curve alone cannot assign the curvature to individual downstream layers.

## 7. How can we check the finding?

[Set up the training environment](https://github.com/JuneJulyAugust/euclidean-tensor-lab#3-reproduce-the-measurements) and run these commands from the project root. Each of three seeds is retrained using the original 60,000 training images, five passes and the same test split. Ties in ranking use increasing image index.

```sh
python experiments/attention_audit.py test-results/mnist-raw/mnist.npz --output test-results/audit-replay
python -m unittest discover -s experiments -p 'test_attention_audit.py'
```

[Training and ranking](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/attention_audit.py#L56-L106) · [30,000 records](data/attention_audit.csv) · [Previous predictions](data/attention_distances.csv) · [Research highlights](highlights.html)

Prior work studied [attention weights and vector norms](https://aclanthology.org/2020.emnlp-main.574/) and [first-order estimates for pruning](https://arxiv.org/abs/1611.06440). Here we test review order in a specific single-head MNIST network. We reuse the test images. The gap and slope comparisons are exploratory and have not been validated on fresh data or across architectures.

[MNIST](https://keras.io/api/datasets/mnist/) © Yann LeCun & Corinna Cortes · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)

**Next Transformer study.** Freeze the three seeds, images and four-term replacements. Move the expansion point to $t=0.5$ and use the measured midpoint scores and slopes to estimate the remaining half step. Two runs already caught every change at 1,000, so compare both methods at a fixed budget of 200 per run. Support the midpoint method only if all three runs catch more changes. Otherwise inspect which competitors switch order between midpoint and endpoint.

See the result [Which digits will a Transformer classify differently after compression?](attention-midpoint.html)
