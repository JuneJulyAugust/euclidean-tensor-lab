We used a single-head vision Transformer to recognize MNIST digits. Reducing its attention score table to rank four changed 192 predictions in the first run. Out of 10,000 test images, we selected 200 for review. Our two methods captured 172 and 183 of those 192 changes. **The only difference was where we took the second set of scores.**

## 1. Did classification improve?

In run 1, the original model correctly recognized image 73 as a 9. Compression changed that prediction to 7. In run 3, image 959 went the other way. Compression corrected a mistaken 9 to a 4. Both kinds of changes matter in an audit.

Compare each prediction with the handwritten digit label in the [original records](data/attention_audit.csv). The model saw the same 60,000 training images for five passes. Seeds 0, 1 and 2 determine initial weights and image order. Every row uses the same 10,000 test images.

| Run | Correct before | Correct after | Changed |
|:--|--:|--:|--:|
| 1 | 9,524 | 9,488 | 192 |
| 2 | 9,451 | 9,419 | 220 |
| 3 | 9,460 | 9,416 | 199 |

In row 1 the net loss was $9524-9488=36$ correct predictions, yet 192 predictions changed. A correction and a new error cancel in the correct count. Two different wrong predictions both score zero. Across three runs, compression fixed 198 errors, introduced 310 and changed one wrong prediction to another 103 times.

## 2. What does measuring at 75% mean?

The model splits each digit into 16 patches. A 16 by 16 table of scores determines how much each patch receives from other patches. Subtract the mean of each row, then approximate the table with a sum of four rank-one tables. Each rank-one table has rows proportional to one list. The rest of the model stays fixed.

Let $A$ be the list of numbers produced by the attention head using the original table. Let $B$ be the corresponding output with the compressed table. Mix matching entries at this layer. The fraction contributed by the compressed output is $t$.

$$
A+t(B-A).
$$

Suppose one entry goes from 2 to 10. At $t=0.5$ it becomes $2+0.5\times8=6$. At $t=0.75$ it becomes $2+0.75\times8=8$. Pass the entire mixed list through the remaining layers to get ten class scores. The percentage refers to this mixture. Image area, training progress and compression ratio stay fixed.

## 3. Estimate a final score from two readings

For image 959 in run 3, subtract the score of 9 from the score of 4. The [recorded path](data/attention_path.json) starts near −0.3282 points. At 75%, 4 scores 6.0231 and 9 scores 6.1326. Subtracting before rounding leaves 4 about 0.1096 behind.

How much ground did the 4 make up over the first 75%?

$$
-0.1096-(-0.3282)=0.2186.
$$

The remaining 25% is one third of the preceding 75%. Assume the average rate continues. That would close another $0.2186/3$ points.

$$
-0.1096+0.2186/3\approx -0.0367.
$$

This predicts a narrow win for 9. In fact 4 won by about 0.1965 points. The full program estimates all ten scores and compares the original winner with its strongest challenger. The exercise below keeps just these two digits to make the arithmetic visible.

```python
def estimate(start, measured, t):
    change = measured - start
    return measured + change * (1 - t) / t

for t, gap in [(0.5, -0.455159), (0.75, -0.109568)]:
    print(t, round(estimate(-0.328208, gap, t), 4))
```

**Exercise.** Suppose 4 trails by just 0.06 points at 75%. Replace the second gap with −0.06. The projected increase of $0.268208/3$ points puts 4 ahead by about 0.0294.

## 4. How many changes can 200 slots cover?

Subtract the original winner’s estimated score from the strongest challenger’s estimate. Rank larger differences first, breaking ties by lower image index. Choose the first 200 each time. Use actual compressed predictions only for evaluation. We required 75% to capture more changes than 50% in every run. We also compared the [midpoint slope](attention-midpoint.html).

<!-- compareRuns -->

- In run 1 only 192 predictions changed. Even a perfect list could capture just 192. The methods caught 172, 183 and 183. The last two tied.
- Run 2 had 220 changes, so at least 20 must be missed. Run 3 had 199. The 75% method caught 187 in each, against 172 and 177 at 50%. The main prediction held.

Take the smaller of the change count and 200 in each run, then sum. That bounds every ranking method.

$$
192+200+199=591.
$$

The lists captured $183+187+187=557$ changes. Of the 54 missed out of 611, the quota alone makes 20 unavoidable. The other $591-557=34$ measure the gap from a perfect ranking. This bound comes from list capacity. It gives no lower bound on the cost of neural computation.

## 5. Does better ranking save computation?

Relative to 50%, the 75% lists gained 38 changes and lost 2. In run 3 compression misread image 3749, a 6, as a 0. Its rank dropped from 197 to 201. Image 959 rose from 424 to 213 and still missed the list. The 557 changes covered 497 distinct images and included 181 corrections, 281 new errors and 95 switches between wrong digits.

Both methods compute the compressed attention output for all 10,000 images and run the downstream classifier. Directly evaluating the compressed predictions also requires those steps. The results concern review priorities. We have no evidence of a saving in inference time.

Join [halfway ranks](data/attention_secant.csv) to the `late_rank` column below by `seed` and `index`. Use seed 2 for image 3749.

[Environment and dataset](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.10.0/README.md#3-reproduce-the-measurements) · [Key calculation](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.10.0/experiments/attention_late.py#L15-L25)

Run from the repository root.

```sh
python experiments/attention_late.py test-results/mnist-raw/mnist.npz --output test-results/attention-late-replay
cmp data/attention_late.csv test-results/attention-late-replay/attention_late.csv
```

[attention_late.csv](data/attention_late.csv)

[MNIST](https://keras.io/api/datasets/mnist/) © Yann LeCun & Corinna Cortes · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) · [All findings](highlights.html)

Next, use only stored original scores and last-layer weights to measure Euclidean distance from each image’s features to the nearest decision boundary. Keep the models and 200 slots fixed. Require more changed predictions than ranking by the top-two gap in each run. Otherwise inspect where the lists differ.
