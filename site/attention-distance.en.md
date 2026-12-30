MNIST test image 340 is a 5. The single-head Transformer trained with seed 1 predicts 3. We reduce its attention score table to rank 4 in two ways, keeping all other computations fixed. **Subtracting the last entry of each row before compression gives 5. Subtracting the row mean preserves the original attention more closely but keeps the incorrect prediction of 3.**

## 1. Freeze the network

The [single-head Transformer](attention.html) divides each image into 16 patches. Each patch supplies two lists of 32 numbers, a query and a key. Multiply matching entries of one query and one key, add the products, and divide by $\sqrt{32}$ to obtain an attention score. Comparing 16 queries with 16 keys yields a $16×16$ table. Exponentiate each score and divide by the sum of exponentials in its row. This operation, called softmax, makes the weights in each row sum to one.

Hold all trained parameters and the input fixed. Replace only the scores before softmax. Rank 4 means that every row can be built by weighting the same four rows. We compute the complete table before choosing those directions separately for each image. A trained width-4 head would use one set of projections across images. This experiment cannot establish an inference speedup.

Why are there two possible approximations? Start with scores $(3,2,1)$ in one row. Subtract either the last entry, 1, or the mean, 2.

$$
(3,2,1)\to(2,1,0)\quad\text{or}\quad(1,0,-1).
$$

Softmax gives identical weights in all three cases. For instance, the first weight is always $e^2/(e^2+e+1)$. This example just moves the zero point. Once many rows have to share a few directions, that choice can affect which directions survive.

## 2. Can every patch serve as the reference?

Measure the discrepancies in a single row. Suppose the scores are $(3,2,1)$ and the approximation is $(2,2,1)$. Subtracting entry by entry gives $d=(1,0,0)$.

- With the final patch as reference, subtract 0 from every entry. Squared error is $1^2+0^2+0^2=1$.
- With the first patch as reference, subtract 1 from every entry. The result is $(0,-1,-1)$ with squared error 2.
- Give all three equal standing. Subtract the mean $1/3$ to get $(2/3,-1/3,-1/3)$. Squared error is $4/9+1/9+1/9=2/3$.

Subtracting each row’s own mean is called **row centering**. Check that adding a constant to a row does not affect the centered distance.

```python
from math import sqrt

def distance(a, b):
    errors = [x - y for x, y in zip(a, b)]
    mean = sum(errors) / len(errors)
    return sqrt(sum((d - mean)**2 for d in errors))

for shift in [0, 10, -7]:
    print(distance([3, 2, 1], [2+shift, 2+shift, 1+shift]))
```

Each result is about 0.8165, or $\sqrt{2/3}$. Alternatively, compare all pairs of slots. The three errors in score differences are $1-0,1-0,0-0$. Sum their squares and divide by the number of slots, three, to recover $2/3$.

<details><summary>Why does the equality still hold for 16 patches?</summary>

There are $n$ entries. Write $d_j$ for score $j$ minus its approximation and $m$ for the mean of those errors. Then $\sum_j d_j=nm$. Count ordered pairs first. Each distinct pair appears twice and self-pairs add zero, so divide by two.

$$
\begin{aligned}
&\sum_{i<j}(d_i-d_j)^2\cr
&=\tfrac12\sum_{i,j}(d_i-d_j)^2\cr
&=n\sum_jd_j^2-(\sum_jd_j)^2\cr
&=n\sum_jd_j^2-n^2m^2.
\end{aligned}
$$

In the second line each square occurs $n$ times in each of the two square terms. The cross term before division by two is $-2(\sum_i d_i)(\sum_j d_j)$. Expand the other side.

$$
\begin{aligned}
&\sum_j(d_j-m)^2\cr
&=\sum_jd_j^2-2m\sum_jd_j+nm^2\cr
&=\sum_jd_j^2-nm^2.
\end{aligned}
$$

Dividing the first expression by $n$ yields the second. Since each score difference equals a log ratio of two attention weights, this accounts for the errors in every pairwise log ratio.

</details>

Add the centered squared errors over every row and take the square root. This combines the [Aitchison distances](https://www.ajs.or.at/index.php/ajs/article/download/vol47-1-1/555#page=4) of the rows by the Pythagorean rule. Each row is a set of positive shares summing to one. The distance measures relative proportions, so even a small weight can matter.

## 3. What does each approximation guarantee?

**Last column** subtracts the final entry of each row and keeps the largest $k$ singular values and their directions. It attains the minimum for the [previous lesson’s fixed reference](attention-bound.html). **Row mean** subtracts the row mean and keeps $k$ terms. It is optimal for the centered distance in step 2.

Write $C$ for row centering and $S$ for the scores. For any table $A$ of rank at most $k$, the distance is the length of $C(S)-C(A)$. In an outer product $uv^\mathsf{T}$, row $i$ is just $u_i$ times $v$. Subtract the mean from each entry of $v$ and the centered table is still an outer product. Thus $C(A)$ still has at most $k$ terms.

By the [best low-rank approximation proof](bounds.html#step-4), retaining the first $k$ terms of $C(S)$ gives a nearest table $B$. Its rows are weighted sums of the centered rows, so their entries still sum to zero and $C(B)=B$. The bound is attainable. The row mean method must therefore match or beat the last column method in centered distance.

**Does that guarantee better classification?** The distance counts relative proportions for every pair. The network also uses the value vectors and the competition between the top two classes. Before replacing scores we set two empirical tests. Across three seeds and $k=1,4,8$, will the row mean method always change fewer predictions? Will it always get more answers right? A single tie or reversal rejects the corresponding strict prediction.

## 4. Put the new table into the network

Here is the central operation in the [experiment](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/attention_distance.py#L19-L47). `scores` contains a batch of score tables, `x` the original tokens and `v` the original values. `left` and `right` hold paired directions, `values` the coefficients in descending order. The `@` symbol multiplies matrices.

```py
scores = scores.double()
shifted = scores - scores.mean(dim=-1, keepdim=True)
left, values, right = torch.linalg.svd(shifted, full_matrices=False)
approx = (left[..., :rank] * values[..., None, :rank]) @ right[..., :rank, :]
probabilities = approx.to(x.dtype).softmax(-1)
logits = model.readout(x, probabilities, v)
```

The full script converts the original scores to double precision before subtracting the mean or final column. It switches back to single precision before softmax and reuses the original downstream layers. Keeping 15 terms should recover the weights. Across all three runs of 10,000 images, neither method changed a prediction at 15 terms. The maximum centered distance was below $5×10^{-13}$.

Start with seed 0 and one term. The row mean method keeps the first singular value of 17.725 for image 0. The discarded terms have a root sum of squares of 15.217. That is one image. The 15.059 in the table averages the individual distances of 10,000 images.

<!-- distancePanel -->

With seed 0 the single-head Transformer initially recognized 9,524 of 10,000 test digits. After row centering and compression to one term, 1,221 images had different predictions. Of these, 101 became correct, 1,011 became incorrect, and $1221-101-1011=109$ were wrong both ways. The number correct fell to $9524+101-1011=8614$.

## 5. Does preserving more predictions improve accuracy?

With seed 1 and four terms, 238 of 10,000 predictions differed from the original under the last column method, compared with 220 under the row mean method. Against the labels, the two methods got 9,421 and 9,419 right respectively. Return to the opening image.

| Seed 1, image 340 | Distance | Prediction |
|:--|--:|--:|
| Original | 0 | 3 |
| Last column | 6.385 | 5 |
| Row mean | 6.007 | 3 |

Its label is 5. This is the first index for this seed and budget where the last column method is right and the row mean method is wrong. It illustrates a reversal. The overall difference requires counting all images.

- **Geometry.** Each of three runs used 10,000 images at three widths. In 90,000 paired comparisons the row mean distance never exceeded the last column distance by more than $10^{-8}$. Images are reused.
- **Preserving the original prediction.** The row mean method changed fewer predictions in all nine groups. The first empirical prediction held here.
- **True labels.** Seven groups improved, one tied and one lost two correct answers. The second prediction failed. The tie occurred with seed 0 at eight terms, where both got 9,513 right.

In the [image records](data/attention_distances.csv), find `seed=1` and `index=340`. The three guesses are `full`, `last_4` and `mean_4`. Fields ending in `_distance` hold the centered errors. The [summary](data/attention_summary.csv) includes corrections, new errors and maximum distance. The [spectra](data/attention_spectrum.json) use test image 0 for each seed.

Prepare the environment and data using the [reproduction instructions](https://github.com/JuneJulyAugust/euclidean-tensor-lab#3-reproduce-the-measurements). The following command retrains the three width 32 models from the project root.

```sh
python experiments/attention_distance.py test-results/mnist-raw/mnist.npz --output test-results/attention-replay
```

**Next experiment.** Keep the three trained single-head Transformers, test images and rank-4 row mean approximation. Hold all original and compressed predictions fixed. One list takes the 1,000 largest attention distances, the other the 1,000 largest distances between weighted outputs. Smaller image indices break ties. Support the output ranking only if its list includes more images with different predictions in all three runs. Otherwise inspect the original top-two gaps on the missed images.

[See how the test turned out and inspect the counterexample](attention-audit.html)
