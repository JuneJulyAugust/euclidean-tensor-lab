We reduced the attention score table of a single-head vision Transformer to rank four. That can change the predicted digit. Can we prioritize 200 images for review using just two sets of class scores? Over three training runs this method covered 521 of 611 prediction changes. The midpoint slope covered 552.

## 1. A handwritten 4 that slipped through

Image 959 from the MNIST test set is a 4. The original model in run 3 read it as a 9. The model splits an image into 16 patches. We kept the learned weights and changed how the patches share information. For each image, subtract the mean of each row of the 16 by 16 attention score table and approximate it with four rank-one tables. Each row of a rank-one table is a multiple of one list. The compressed model correctly recognized the 4.

Once all compressed predictions are available, direct comparison identifies every change. We reserve those results for evaluation and ask how well we can anticipate them. We limit the number of images selected for review. The experiment establishes no computational saving.

## 2. Where do the two sets of scores come from?

After the patches exchange information, each patch has a list of numbers. Compute the first class scores from the original lists. For the second, average corresponding entries of the original and compressed lists before passing them through the rest of the classifier. This is the midpoint. The later computations are nonlinear, so midpoint scores can differ from the average of the two endpoint scores.

For the moment subtract the score of 9 from that of 4. The [original scores](data/attention_path.json) and [midpoint scores](data/attention_midpoint_case.json) give these rounded gaps.

$$
\begin{aligned}
5.4545-5.7827&=-0.3282,\cr
5.9101-6.3653&=-0.4552.
\end{aligned}
$$

The 4 fell a further 0.127 points behind in the first half. Repeating that change in the second half gives

$$
\begin{aligned}
-0.4552-(-0.3282)&=-0.1270,\cr
-0.4552+(-0.1270)&=-0.5822.
\end{aligned}
$$

The actual result was a lead of about 0.1965 for 4. The average change concealed a reversal. By the midpoint the 4 was already catching up. The [midpoint slope](attention-midpoint.html#step-2) uses that local rate and predicts a lead of about 0.1336.

```python
start = 5.4545 - 5.7827
middle = 5.9101 - 6.3653
slope = 0.6956 - (-0.4820)
print(round(middle + (middle - start), 4))
print(round(middle + slope / 2, 4))
```

**Exercise.** Set `middle` to zero and leave the start unchanged. The two-reading method predicts a lead of 0.3282 for 4. Closing the original gap in the first half and repeating that change creates a lead.

## 3. How do we compare the three lists?

Train for five passes over the same 60,000 images. Seeds 0, 1 and 2 control initialization and training order. Compare three methods on the same 10,000 test images. The initial slope projects the original rate over the full interval. The midpoint slope projects the local rate over half the interval. The two-reading method uses the addition and subtraction above.

Estimate ten scores per method. Subtract the estimated score of the original winner from the highest estimate among its nine rivals. Rank larger differences first and break ties by lower image index. Take 200 per method. We required the two-reading method to beat the initial slope in every run. Separately, we checked whether it at least matched the midpoint slope in each run.

<!-- compareRuns -->

- In run 1, 192 predictions changed. The three lists captured 146, 172 and 183 of them. Run 2 gave 151, 172 and 183. Run 3 gave 155, 177 and 186. The primary prediction held and the secondary prediction failed three times.
- Among cases selected by the two-reading rule, compression corrected 169 errors, introduced 261 and changed one wrong digit to another 91 times. Ranking determines only the review order.

## 4. What does each rule miss?

In run 3 the midpoint slope placed image 959 at rank 176. Two readings put it at 424. Image 3749 went the other way. Compression turned a correct 6 into a 0. Its rank improved from 201 to 197. Across runs, two readings missed 35 changes covered by the midpoint slope and added 4 that the midpoint slope missed, for a net loss of 31.

Match `secant_rank` below with the [two previous rankings](data/attention_midpoint.csv) by `seed` and `index`. Image indices start at zero and ranks start at one.

[Environment and dataset](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.8.0/README.md#3-reproduce-the-measurements) · [Key calculation](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.8.0/experiments/attention_secant.py#L15-L25)

Run from the repository root.

```sh
python experiments/attention_secant.py test-results/mnist-raw/mnist.npz --output test-results/attention-secant-replay
cmp data/attention_secant.csv test-results/attention-secant-replay/attention_secant.csv
```

[attention_secant.csv](data/attention_secant.csv)

[MNIST](https://keras.io/api/datasets/mnist/) © Yann LeCun & Corinna Cortes · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) · [All findings](highlights.html)

Next, move the second reading from 50% to 75% along the same segment. Hold training and images fixed. Require more changes within 200 slots in all three runs. Otherwise inspect the displaced images.

See the result [Which images change predictions when attention is compressed?](attention-late.html)
