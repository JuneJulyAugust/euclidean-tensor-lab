MNIST test image 3767 is a 7. Two classifiers correctly choose 7 over 0. Now each of the 784 pixels may brighten by one level, darken by one or stay unchanged. **We can calculate exactly that one classifier must still pick 7, while the other can pick 0.** This guarantee applies to the specified weights and intensity limits.

## 1. How do the classifiers differ?

A reference linear classifier scores the ten digits directly from 784 pixels. We want to estimate the gap between two of those scores. We reuse 64 features from a separate dense network before clipping negative values, subtract their constants and add one feature per pair of digits. Each feature sums weighted pixels, so the resulting two-way classifier remains linear.

The fits use training images to measure which rows or columns light up together at matching positions. One fit halves the weight on relationships between different rows. Both keep the brightness weights of individual rows and all column relationships. Each refits its own coefficients and extra feature. The [previous study](probe-half.html) gives a two-row example.

<!-- compareRuns -->

- Of 90,000 two-way decisions in run 1, 749 could change at full weight and 723 at half weight. The bars include possible corrections.
- Among initially correct decisions in run 1, 423 could become errors at full weight and 436 at half. A lower total does not guarantee better protection for correct answers.

## 2. How can we rule out every allowed error?

Call the score for 0 minus that for 7 the gap $g$. Choose 7 when $g<0$, otherwise choose 0. To guarantee that a 7 stays a 7, it is enough to show that the largest possible gap remains negative.

Start with three pixels. Intensities are integers from 0 to 255. Suppose they are 0, 100 and 255, with weights −2, 3 and 4. Each input is divided by 255. How should we edit them to raise the gap as much as possible?

1. The first weight is negative, so darker is better. Zero is already black. Leave it alone for a gain of 0.
2. The second weight is positive. Moving from 100 to 101 raises the gap by $3/255$.
3. The third weight is positive but 255 is already white. Keep it unchanged for a gain of 0.

These are individual upper bounds and we can realize all three at once. Thus $3/255$ is attainable and cannot be exceeded. For the smallest gap, brighten the first pixel and darken the other two. The total change is $(-2-3-4)/255=-9/255$.

```python
pixels = [0, 100, 255]
weights = [-2, 3, 4]
low = high = 0
for x, w in zip(pixels, weights):
    possible = [w*d for d in (-1, 0, 1) if 0 <= x+d <= 255]
    low += min(possible)
    high += max(possible)
print(low, high)
print(low / 255, high / 255)
```

**Exercise.** Change the last pixel to 254. It can now brighten by one. The maximum increase rises from $3/255$ to $7/255$. The constant term cancels when we subtract the original gap.

For 784 pixels let $x_i$ be the intensity, $w_i$ the weight and $D_i$ the set of allowed changes at pixel $i$. Remove choices from −1, 0 and 1 that would move $x_i$ out of bounds. Maximize each contribution separately and add the sum to the original gap.

$$
g_{\max}=g+\frac{1}{255}\sum_i\max_{d\in D_i}(w_i d).
$$

This formula assumes a linear score plus a constant and independent choices for each pixel. A limit on the total number of edited pixels would couple those choices. Nonlinear networks can also introduce interactions.

## 3. Return to the handwritten 7

The second [case record](data/probe_pixel_cases.csv) is image 3767 in run 1. Compute both extremes separately for each fit.

| Fit | Gap | Min | Max |
|:--|--:|--:|--:|
| Full | −0.897 | −1.508 | −0.322 |
| Half | −0.384 | −0.936 | +0.181 |

At full weight the maximum remains negative. No allowed edit can make 0 win. At half weight the rule above produces a lead of about 0.181 points for 0. Many pixels may change together. This calculation cannot tell us whether a single pixel suffices.

## 4. Why can a steadier fit still change its prediction?

The reference gap also changes with the pixels. Define **gap error** as the reference gap minus the fitted gap. Subtract the two sets of weights first, then calculate the largest increase and decrease and take the greater magnitude. Both classifiers must see the same edited image.

On image 3767 the largest possible change in gap error fell from 0.400 to 0.373 points. But the half-weight classifier started just 0.384 points ahead. Allowed edits could reverse that lead. To check the stability of the prediction, inspect the classifier’s own gap.

The [advance test](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.7.0/site/probe-half.en.md) compares the maximum change in gap error. Each of 10,000 images faces nine opponents. Average the maximum over those 90,000 decisions. The mean must fall in every run.

| Run | Full (points) | Half (points) |
|:--|--:|--:|
| 1 | 0.3406 | 0.3112 |
| 2 | 0.3317 | 0.3037 |
| 3 | 0.3115 | 0.3007 |

The prediction held. All three means also fell after retraining on the first 55,000 training images and checking the last 5,000. Across 135 test groups, 107 had a lower mean change. Of those, 33 had more decisions that could switch. These worst cases do not estimate the probability of error under random noise.

[Environment and dataset](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.9.0/README.md#3-reproduce-the-measurements) · [Key calculation](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.9.0/experiments/probe_pixel.py#L18-L61)

Run from the repository root.

```sh
python experiments/probe_pixel.py test-results/mnist-raw/mnist.npz --output test-results/probe-pixel-replay
cmp data/probe_pixel.csv test-results/probe-pixel-replay/probe_pixel.csv
cmp data/probe_pixel_cases.csv test-results/probe-pixel-replay/probe_pixel_cases.csv
cmp data/probe_3767.json test-results/probe-pixel-replay/probe_3767.json
```

[probe_pixel.csv](data/probe_pixel.csv) · [probe_pixel_cases.csv](data/probe_pixel_cases.csv) · [probe_3767.json](data/probe_3767.json)

[MNIST](https://keras.io/api/datasets/mnist/) © Yann LeCun & Corinna Cortes · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) · [All findings](highlights.html)

Next, allow at most 28 pixels to move by one level and include only decisions both fits initially got right. Require fewer possible errors at half weight in every run. Otherwise compare their original winning margins.
