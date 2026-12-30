Can a small classifier imitate another classifier’s scores while being less sensitive to image changes? We halved the weight assigned to pairs of rows lighting up together, whether near or far apart. Average sensitivity of the score error fell, but two-way accuracy improved in only one of three runs.

## 1. Compare 0 and 7 on image 717

Image 717 in the MNIST test set is a 0. Indices start at zero. We trained two different models.

- **The reference is a linear classifier.** A 28 by 28 image contains 784 pixels. Each digit has 784 weights. Multiply matching pixels and weights, sum the products and add a constant. This gives one score for each of ten digits.
- **The other model is a dense neural network.** Each of its 64 first-layer neurons reads the entire image. Subtract each neuron’s constant and retain negative values. Freeze these features, add one feature per pair and fit a separate two-way classifier to estimate the reference score gap.

Take run 1. Subtract the score for 7 from that for 0. Choose 0 at zero or above and 7 otherwise. The reference gap is +0.138 points. We changed how much the fit values relationships between rows.

| Row weight | Gap | Choice |
|:--|--:|--:|
| 1 | −0.427 | 7 |
| ½ | +1.045 | 0 |

To measure distance from the reference, subtract and take the absolute value.

$$
\begin{aligned}
|-0.427-0.138|&=0.565,\cr
|1.045-0.138|&=0.907.
\end{aligned}
$$

Using the displayed rounded values, the first estimate is closer. The second is farther away but falls on the correct side of zero. Does this hold on other images?

## 2. What exactly gets halved?

In a two-row example, two pixels in one column often light up together. Call their errors in the fitted weights $p$ and $q$. The effects add when both light up. Expand the square.

$$
(p+q)^2=p^2+q^2+2pq.
$$

The last term links the two rows. Give it weight $w$ while preserving each row’s own square.

$$
p^2+q^2+2wpq.
$$

With $p=1,q=-1$, the errors cancel. The expression becomes $2-2w$. At weights 0, ½ and 1 the costs are 2, 1 and 0. Change the second error to 1 below and see what happens when the errors reinforce each other.

```python
p, q = 1, -1
for weight in [0, 0.5, 1]:
    cost = p*p + q*q + 2*weight*p*q
    print(weight, cost)
```

In real images, multiply intensities in matching columns of two rows, sum over columns and average over training images. Do this for every pair of rows. Preserve each row’s product with itself and halve only the products between different rows. Keep column relationships fixed. All three fits use the same old features, initialization rule and five alternating sweeps. The [derivation](probe-axes.html#step-4) gives the full weighting rule.

## 3. Compare the full test set

Each image pairs the true digit with its nine alternatives. The 10,000 images yield 90,000 decisions. For each, subtract the reference gap from the estimate and square the result. Their average is the **mean squared error**.

We required half weighting to preserve at least half the error reduction from full weighting, and to reduce the average length of the weight errors in pixel coordinates. Training seeds 0, 1 and 2 must each pass both tests.

<!-- compareRuns -->

- In run 1, full weighting reduces mean squared error from 0.5831 to 0.3997 points². Half weighting reaches 0.4576. The bars measure only the fit to the reference gaps.

Divide the reduction at half weight by the reduction at full weight. Use six decimal places here.

```python
base, half, full = 0.583096, 0.457641, 0.399699
print(round(100 * (base - half) / (base - full), 2))
```

The result is 68.41%. For the second condition, square all 784 weight errors of each pair, sum and take the square root. This Euclidean length measures the maximum change in gap error over unrestricted directions of unit length. The two length columns average over the 45 pairs.

| Run | Kept | Full | Half |
|:--|--:|--:|--:|
| 1 | 68.41% | 7.897 | 7.202 |
| 2 | 65.35% | 7.680 | 7.075 |
| 3 | 68.82% | 7.166 | 6.932 |

Both conditions held. Retraining on the first 55,000 training images and checking the last 5,000 retained 69.42%, 64.96% and 70.68%. Both splits have been used before. Mean lengths also fell in all three checks.

## 4. Did accuracy improve too?

Run 1 went from 88,561 correct decisions at full weight to 88,571 at half. Run 2 went from 88,545 to 88,539 and run 3 from 88,574 to 88,547. Each run contains 90,000 two-way decisions. The correction on image 717 did not translate into consistent gains.

In 34 of 135 comparisons the weight error length increased. Also, the worst direction might darken a black pixel beyond its valid range. We need to put the actual intensity limits back into the calculation.

[Environment and dataset](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.7.0/README.md#3-reproduce-the-measurements) · [Key calculation](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.7.0/experiments/probe_half.py#L15-L21)

Run from the repository root.

```sh
python experiments/probe_half.py test-results/mnist-raw/mnist.npz --output test-results/probe-half-replay
cmp data/probe_half.csv test-results/probe-half-replay/probe_half.csv
cmp data/probe_half_cases.csv test-results/probe-half-replay/probe_half_cases.csv
cmp data/probe_717.json test-results/probe-half-replay/probe_717.json
```

[probe_half.csv](data/probe_half.csv) · [probe_half_cases.csv](data/probe_half_cases.csv) · [probe_717.json](data/probe_717.json)

[MNIST](https://keras.io/api/datasets/mnist/) © Yann LeCun & Corinna Cortes · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) · [All findings](highlights.html)

Next, allow each pixel to move by at most one gray level within 0 to 255. Require a smaller average worst change in gap error under half weight in all three runs. If it fails, inspect the pairs that reverse the comparison.

See the result [Can a one-level change per pixel turn a 7 into a 0?](probe-pixel.html)
