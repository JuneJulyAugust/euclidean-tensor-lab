Cut the handwritten 7 in MNIST test image 0 into 16 patches. Reverse their order, leaving every patch intact. We trained two single-head Transformers with eight numbers per query and the same random seed, 0. **The Transformer with position information predicted 7 on the original and 4 after reversal. The Transformer without positions predicted 7 both times.**

## 1. How does one image become 16 rows of numbers?

A neuron in the [fully connected network](network.html) applies a fixed set of weights to 784 pixels. Here each patch decides how much to read from every patch, including itself. Its weights depend on the current image. This operation is **self-attention**. We use one unit that performs it, called an attention head.

Divide 28 rows into groups of seven. There are four groups. Repeat for columns. This gives $4×4=16$ patches with $7×7=49$ pixels each. Count from zero, left to right, then top to bottom. Slots 0 through 3 form the first row and 4 through 7 the second.

Patch 5 sits in patch row 1 and column 1 because $5=1×4+1$. It starts at pixel row 7 and column 7. Its first seven intensities are 185, 159, 151, 60, 36, 0 and 0. Divide all 49 intensities by 255 and put them in one row.

Compute 32 weighted sums of the 49 intensities and add a learned constant to each sum. Every patch shares these weights and constants. The resulting row of 32 numbers is a token. The Transformer with position information also learns a row of 32 numbers for each position, a **position vector**. It adds that row to the patch token entry by entry. The other Transformer omits this addition.

<details><summary>Follow the trained weights to the first query entry</summary>

Use [the seed 0, width eight weights](data/attention_k8.json). Pixel 0 contributes $(185/255)×(-0.037757)\approx-0.027392$ to output entry 0. Include the other 48 products to reach 0.953254. Add the bias and entry 0 of position vector 5 for token entry $x_0$. All subsequent calculations use unrounded numbers.

$$
\begin{aligned}
x_0&\approx 0.953254-0.080366\cr
&\quad+0.174326\cr
&\approx 1.047213.
\end{aligned}
$$

Apply layer normalization to each token separately. Add the 32 numbers and divide by 32 for the mean $m\approx-0.050913$. Subtract $m$ from each entry, square and average for the variance $v\approx0.202874$. Add 0.00001 before taking its square root so that a constant row still has a positive divisor. Finally apply a learned scale and offset per entry.

$$
\begin{aligned}
z&=\frac{1.047213-m}{\sqrt{v+0.00001}},\cr
h_0&=1.010830z+0.053805\cr
&\approx2.518175.
\end{aligned}
$$

To get query entry 0, multiply the first row of query weights by the 32 normalized entries, sum and add the bias. The first product is $0.101500×2.518175$. All 32 products sum to about 1.271761. Subtracting 0.079372 gives 1.192389. You can change these operations in the complete code in step 4.

</details>

## 2. How does one patch read another?

Apply three different sets of weighted sums to each 32-entry token. The **query** $q$ and **key** $K$ measure compatibility. The **value** $V$ supplies the content to retrieve. Queries and keys each have $k$ entries. Values keep 32. There are three distinct counts here, 16 patches, 32 numbers per token and $k$ per query.

Start with two patches and just one number per query, key and value. The query is 2. Its products with keys 1 and 0 are 2 and 0. The model divides by $\sqrt{k}$, here $\sqrt{1}=1$. Exponentiate each score and divide by the sum of the exponentials. This step, **softmax**, gives positive weights that sum to one. The base $e$ is about 2.71828.

$$
\begin{aligned}
e^2&\approx7.389,\quad e^0=1,\cr
p_0&=7.389/(7.389+1)\approx0.881,\cr
p_1&=1-p_0\approx0.119.
\end{aligned}
$$

Suppose the values are 7 and 3. Take 88.1% of the first and 11.9% of the second for $0.881×7+0.119×3\approx6.524$. Changing the query to zero makes the two scores equal. Predict the result before running this cell.

```python
from math import exp

for query in [2, 0, -2]:
    scores = [query * key for key in [1, 0]]
    parts = [exp(s) for s in scores]
    weights = [p / sum(parts) for p in parts]
    result = sum(w*v for w, v in zip(weights, [7, 3]))
    print(query, weights, result)
```

At zero both weights are $1/(1+1)=1/2$, giving $(7+3)/2=5$. A negative query puts more weight on the second patch. Both values stayed fixed.

## 3. Trace patches 5 and 6 on the real digit

Select image 0 with $k=8$ and keep the original order. Choose query slot 5 and target slot 6. The first product is $1.192389×(-0.734528)\approx-0.87584$. Expand the calculations to check the other seven.

<!-- attention -->

**From products to weights.** The eight products add to about $-0.24789$. Dividing by $\sqrt8\approx2.82843$ yields $-0.08764$. Of the 16 scores from query 5, the largest is 1.62582 at slot 9. Subtract that maximum before exponentiating to keep numbers small. The same factor multiplies every exponential and cancels between numerator and denominator.

$$
\begin{aligned}
e^{-0.08764-1.62582}&\approx0.18024,\cr
P_{5,6}&\approx0.18024/4.75080\cr
&\approx0.03794.
\end{aligned}
$$

**From weights to content.** Entry 0 of the value at slot 6 is 0.46041. It contributes $0.03794×0.46041\approx0.01747$. The other 15 patches contribute about 0.21164 in total, giving 0.22911. Repeat for entries 1 through 31 using the same weights. Change the query slot and repeat. Each image produces a $16×16$ weight table.

The 3.79% is a coefficient in one weighted sum. Its effect on the final decision also depends on the signs and sizes of the values and on later operations.

## 4. How does 0.22911 lead to a 7?

Patch 5 now has 32 new numbers and still has its original 32. The [trained network](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/attention.py#L40-L63) performs these operations in order.

1. `project` mixes the new entries with 32 weighted sums and adds them to the original token entry by entry. This addition is a **residual connection**. For example, an original entry of 1.05 and an update of −0.20 give 0.85.
2. Normalize each token separately. Apply the same feed-forward network to each one. It maps 32 entries to 64, adjusts each entry separately and maps 64 back to 32. Add the result to the output of step 1.
3. Normalize each token again. Sum entry 0 over the 16 rows and divide by 16. Repeat for the remaining columns to get 32 means. The last layer computes a weighted sum plus a bias for each digit. The highest score wins.

<details><summary>What is the nonlinear adjustment in step 2?</summary>

We use a Gaussian error linear unit (GELU). It multiplies $x$ by a number between zero and one. This factor is the area to the left of $x$ under a standard normal bell curve with total area one. Python’s error function `erf` gives us a way to evaluate it.

$$
g(x)=x\frac{1+\mathrm{erf}(x/\sqrt2)}{2}.
$$

At $x=1$ the factor is about 0.8413 and the result is 0.8413. At $x=-1$ the factor is about 0.1587 and the result is about $-0.1587$. At zero the result is zero.

</details>

**Run the whole network.** The [plain Python program](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/attention_forward.py) loads [the trained weights](data/attention_k8.json). This cell always uses seed 0 with width eight and learned positions, independently of the controls above. On image 0, digit 7 scores 11.6217, ahead of 9 at 2.6064. Change `reverse = False` to `True` and run again. Digit 4 wins with about 4.9919, followed by 6 at about 4.5827.

<!-- forward -->

**Exercise.** Set `index` to 2 and try both orders. Both predictions are 1. Are all ten scores identical? Many score vectors can have the same winner.

## 5. Why does removing position make order invisible?

Start with three patches. The first gives weights 0.2, 0.3 and 0.5 to values 2, 4 and 8. Swap the last two patches. Without position vectors the keys and values move together.

$$
\begin{aligned}
0.2×2+0.3×4+0.5×8&=5.6,\cr
0.2×2+0.5×8+0.3×4&=5.6.
\end{aligned}
$$

Why do the weights follow the patches?

1. Each patch goes through the same local operations. Its query, key and value travel with it.
2. Follow the original query. It meets every original key, just in a different order. The sum of exponentials is unchanged. The weights change order in exactly the same way.
3. Every weight stays paired with its value, preserving the sum. If the query itself moves, the output row moves with it.
4. Subsequent shared row operations preserve the reordering. Averaging over 16 rows removes the order entirely, leaving all ten scores unchanged.

This proof covers any permutation. It uses shared patch operations, attention over all patches and final averaging. Adding vectors tied to fixed slots breaks the first step of the proof. A particular prediction can still stay the same.

**Check it.** Select the separately trained model without positions. Across the 10,000 test images for each of three seeds, reversal changed zero predictions. The largest absolute change in any score was about $4.77×10^{-6}$ in single precision. Reordering additions can change the last digits through rounding. Reassembled patches may no longer depict the original digit, so this check only asks whether the prediction changed.

## 6. How many of the same 10,000 digits does each network get right?

Each model trains on all 60,000 MNIST training images for five passes, with intensities divided by 255. Batches contain up to 256 images in matching order for each seed. Adam adjusts the weights using the negative log probability of the correct digit and a learning rate of 0.003. Seeds 0, 1 and 2 control initialization and training order. Architecture, parameter counts and work per step differ.

Read the width-eight row first. It correctly classified 9,439, 9,419 and 9,385 original images. The mean is $28243/30000\approx94.14\%$. All three runs reuse the same images. Parameter counts include biases.

| Model | Parameters | Mean accuracy |
|:--|--:|--:|
| Dense, rank 1 | 4,298 | 96.27% |
| Dense, rank 8 | 29,386 | 97.19% |
| Dense, full | 50,890 | 96.85% |
| Transformer $k=1$ | 9,004 | 93.67% |
| Transformer $k=4$ | 9,202 | 94.77% |
| Transformer $k=8$ | 9,466 | 94.14% |
| Transformer $k=32$ | 11,050 | 94.78% |
| $k=8$, no position | 8,954 | 85.29% |

Rank one in the fully connected model constrains a $28×28$ pixel template. Here $k=1$ limits the number of coordinates each patch supplies to a pairwise score. These constraints apply to different matrices. Going from width four to eight lowered mean accuracy. In these five-pass runs, accuracy did not grow consistently with width.

**How many digits separate 94.77% from 94.78%?** Compare the Transformers with query widths 4 and 32. Across 30,000 predictions from three training runs, width 32 got 610 right that width 4 missed, and missed 607 that width 4 got right. The net difference was three. Width 32 got 83 more right in run 0, 25 fewer in run 1 and 55 fewer in run 2. These results do not establish a consistent advantage for width 32.

[Per-image predictions](data/attention_predictions.csv) · [15 Transformer runs](data/attention_runs.csv) · [Fully connected controls](data/hidden_runs.csv) · [Four recorded examples](data/attention_trace.json) · [Training code](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/attention.py#L66-L132)

We use [scaled dot-product attention](https://arxiv.org/abs/1706.03762) and the [Vision Transformer patch approach](https://arxiv.org/abs/2010.11929) in a small model with one encoder block, one head and mean pooling, trained directly on digits. The measurements apply to this configuration.

[MNIST](https://keras.io/api/datasets/mnist/) © Yann LeCun & Corinna Cortes · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)

Now narrow the question. Given one specific attention table, how many numbers must each query and key contain? Try [working backward from weights to width](attention-bound.html).
