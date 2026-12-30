A full linear classifier assigns separate scores to 0 and 7. Can we reproduce their difference with 64 templates from a dense network and one extra template? We tested what happens when the fit accounts for rows and columns that light up together. **Across 45 digit pairs and three training runs, using both rows and columns minimized gap error in 122 of 135 comparisons.** Adding the separate reductions in mean squared error overestimated their combined effect in all three runs.

## 1. Why did one classifier read this 0 as a 7?

Open the first of [three images where the two fits disagree](data/probe_axis_cases.csv). MNIST test indices start at zero. Image 717 is a handwritten 0. Let the classifiers choose only between 0 and 7. Subtract the score for 7 from the score for 0 to obtain the **gap**. A gap of zero or more selects 0 and a negative gap selects 7. Our reference classifier, the full linear model, gives $+0.138361$ points. It is correct here but can make mistakes on other images.

Compare two fits. D keeps the sum of squared intensities for each row and each column. F also accounts for which rows light up together in the same columns and which columns light up together in the same rows. Compare each gap with the reference classifier’s gap. Vertical bars take the absolute value. Values are rounded to six decimals.

$$
\begin{aligned}
d_D&=|2.501222-0.138361|\cr
&=2.362861,\cr
d_F&=|-0.427457-0.138361|\cr
&=0.565818.
\end{aligned}
$$

D gives a larger error but the gap is positive, so it chooses 0. F comes closer to the reference gap but its negative sign selects 7. Replace $-0.427457$ below with $+0.704179$. The two values are equally far from the rounded reference gap. Do they produce the same prediction?

```python
teacher = 0.138361
for gap in [2.501222, -0.427457]:
    digit = 0 if gap >= 0 else 7
    print(digit, round(abs(gap - teacher), 6))
```

**When must the predictions agree?** Let $g$ be the reference gap and $h$ the fitted gap. If $g>0$, choosing 7 instead requires $h<0$, so $g-h>g$. If $g<0$, choosing 0 instead requires $h\ge 0$, so $h-g\ge -g$. The gaps must differ by at least $|g|$ for the classifiers to choose different digits.

$$
|h-g|<|g|\ \Longrightarrow\ gh>0.
$$

The product $gh>0$ means the gaps have matching signs, hence matching predictions. For a tie in the reference classifier, $g=0$ and even a slightly negative $h$ switches the choice from 0 to 7. Both errors on image 717 exceed $0.138361$ points. Their sizes alone cannot tell us which classifier is right.

## 2. What does the extra measurement read?

Write an MNIST image as $X$. Divide each pixel by 255 to put black through white between 0 and 1. A template is another $28\times28$ table. Multiply matching entries of the template and the image, then sum the 784 products to get one reading. For a four-cell example, take

$$
X=\begin{pmatrix}1&0\cr1&1\end{pmatrix},
\quad T=\begin{pmatrix}2&4\cr3&6\end{pmatrix}.
$$

$$
\begin{aligned}
\langle T,X\rangle
&=2\cdot1+4\cdot0\cr
&\quad+3\cdot1+6\cdot1\cr
&=2+0+3+6=11.
\end{aligned}
$$

The first column is $(2,3)$ and the second is twice it. Store two lists $u=(2,3)$ and $v=(1,2)$. Put $u_i v_j$ at row $i$, column $j$. This is the outer product $uv^\mathsf{T}$. All columns point along one line, so this nonzero table has rank one. For a real image we use two lists of 28 numbers each.

The reference classifier scores 0 and 7 with two full templates. Subtract their weights to get $G=W_0-W_7$ and their constants to get $b=b_0-b_7$. Subtraction before scoring gives the same result because $ax-cx=(a-c)x$ in every cell.

A separate [dense network](network.html) has learned 64 rank-one templates. Read them before negative values are clipped to zero and remove their constants. Multiply each old template by a coefficient, add them up and include one new rank-one template to obtain $H$. Fit each pair separately and retain the reference classifier’s constant.

$$
\begin{aligned}
g&=\langle G,X\rangle+b,\cr
h&=\langle H,X\rangle+b,\cr
g-h&=\langle G-H,X\rangle.\cr
E&=G-H.
\end{aligned}
$$

The constants cancel. The remaining question is concrete. How can the error table $E$ give a small gap error when it meets actual strokes?

## 3. Why check whether two rows light up together?

Return to our four-cell image $X$. Its rows are $(1,0)$ and $(1,1)$. Multiply two rows at matching columns and sum the products. Pair each row with itself and with the other row to form the row table $A$.

$$
\begin{aligned}
A_{11}&=1^2+0^2=1,\cr
A_{22}&=1^2+1^2=2,\cr
A_{12}&=1\cdot1+0\cdot1=1,\cr
A_{21}&=A_{12}=1.
\end{aligned}
$$

The columns are $(1,1)$ and $(0,1)$. Their sums of squares are 2 and 1. Their shared sum is $1\cdot0+1\cdot1=1$. Swapping rows and columns is called transposition, written with a superscript $\mathsf{T}$. This gives

$$
\begin{aligned}
A&=XX^\mathsf{T}=\begin{pmatrix}1&1\cr1&2\end{pmatrix},\cr
B&=X^\mathsf{T}X=\begin{pmatrix}2&1\cr1&1\end{pmatrix}.
\end{aligned}
$$

**Watch two errors cancel.** For now look only at rows. Give the two rows errors $p,q$. Their combined effect on column one is $p+q$ and on column two it is $q$. Square each result and add.

$$
\begin{aligned}
(p+q)^2+q^2
&=p^2+2pq+2q^2\cr
&=A_{11}p^2+2A_{12}pq\cr
&\quad+A_{22}q^2.
\end{aligned}
$$

Keeping only the diagonal removes $2pq$. Both $(1,1)$ and $(1,-1)$ then cost $1+2=3$. Restoring the row relationship gives $3+2=5$ and $3-2=1$ respectively. Errors of equal size can reinforce or cancel on a shared stroke.

```python
rows = [[1, 0], [1, 1]]
def products(a, b):
    return sum(x*y for x, y in zip(a, b))

for p, q in [(1, 1), (1, -1)]:
    first, second = rows
    diagonal = p*p*products(first, first) + q*q*products(second, second)
    together = diagonal + 2*p*q*products(first, second)
    print((p, q), diagonal, together)
```

**Exercise.** Change the second row to $[0,1]$. No column lights up in both rows. Their product sum vanishes. Both outputs should now read 2 and 2.

## 4. What changes between the four fits?

Repeat the calculation for every training image. Average the $A$ tables entry by entry and do the same for $B$. These are uncentered second moments. We average products of intensities without first subtracting mean intensities. Divide each table by its mean diagonal entry, $(1+2)/2=1.5$ in the small example. Both diagonals now average one.

How much weight should we give the product of two errors $E_{ij}$ and $E_{kl}$? Multiply the row weight $A_{ik}$ by the column weight $B_{jl}$. Add the results over all ordered pairs of cells to obtain $Q$. The indices $i,k$ pick rows and $j,l$ pick columns.

$$
Q=\sum_{i,j,k,l} E_{ij}E_{kl}A_{ik}B_{jl}.
$$

This is a surrogate. For the actual mean squared gap error we would square $\langle E,X\rangle$ and average it. Expanding the square pairs every cell with every other cell. Its exact weight is the mean of $X_{ij}X_{kl}$. Multiplying two smaller tables generally gives a different weight. We use $Q$ to fit the template and real images to evaluate it.

| Fit | Row table $A$ | Column table $B$ |
|:--|:--|:--|
| D | Diagonal | Diagonal |
| R | Full | Diagonal |
| C | Diagonal | Full |
| F | Full | Full |

D keeps squared errors of single cells. R also pairs different rows within a column. C also pairs different columns within a row. F includes pairs crossing both rows and columns. All four keep the same intensity weights on the diagonals.

**Where is the Euclidean distance?** Find tables $L,K$ such that $A=LL^\mathsf{T}$ and $B=KK^\mathsf{T}$. The code uses Cholesky factorization. Try the small example before rescaling.

$$
L=\begin{pmatrix}1&0\cr1&1\end{pmatrix},
\quad LL^\mathsf{T}=\begin{pmatrix}1&1\cr1&2\end{pmatrix}.
$$

To keep the diagonal of $A$, the second row must retain $1^2+1^2=2$. Use a diagonal factor with entries $1,\sqrt{2}$. Copying the diagonal of $L$ would lose half of the second row’s weight.

Change coordinates to $Y=L^\mathsf{T}EK$. Entry $s,t$ and its square are

$$
\begin{aligned}
Y_{st}&=\sum_{i,j}L_{is}E_{ij}K_{jt},\cr
Y_{st}^2&=\sum_{i,j,k,l}E_{ij}E_{kl}\cr
&\quad\cdot L_{is}L_{ks}K_{jt}K_{lt}.
\end{aligned}
$$

The square multiplies two copies of the first sum. Summing the two $L$ factors over $s$ gives $A_{ik}$. Summing the two $K$ factors over $t$ gives $B_{jl}$. Hence

$$
Q=\sum_{s,t}Y_{st}^2=\lVert Y\rVert_F^2.
$$

List the entries of $Y$ in a row. The square root of their sum of squares is the Euclidean length. An outer product still needs just two lists after the change because $L^\mathsf{T}(uv^\mathsf{T})K$ equals $(L^\mathsf{T}u)(K^\mathsf{T}v)^\mathsf{T}$. The four fits can therefore share [one solver](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.5.0/experiments/probes.py#L58-L106).

In the new coordinates remove the part the 64 old readings can reproduce. Start with the single rank-one term that captures the most squared length of the remainder. Fix the right list and solve for the left list that minimizes the remaining sum of squares, then reverse sides. Remove what the old readings can explain at each step. Repeat five times and return to the original coordinates. Both the old coefficients and the extra direction can change. Five sweeps give no global optimum guarantee. The [preceding calculation](repair.html#step-1) works through the subtraction.

## 5. Separate the two effects

**Test specified in advance.** Pool all 45 pairs separately for each of three training runs on the original test set. Support the row prediction only if R has strictly smaller gap error than D in every run. Separately test whether C always beats D and whether F always beats both R and C. A tie or reversal fails the corresponding test. Additivity and individual failures are exploratory.

Seeds 0, 1 and 2 set the initial values and the order of images. Within a seed and split, the reference classifier, the 64 templates and the evaluation images stay fixed. Each pair gets one extra reading. Select Test, seed 0 and pair 0 / 7.

For these 2,008 images the squared differences in gaps sum to 1,323.0741 points² for D and 689.8437 points² for F. Divide by the count to get mean squared error. Take the square root to return to points.

$$
\begin{aligned}
\sqrt{1323.0741/2008}&\approx0.8117,\cr
\sqrt{689.8437/2008}&\approx0.5861.
\end{aligned}
$$

<!-- axisPanel -->

- **Four bars.** Each gives the root mean squared gap error for the current selection. On 0 / 7, F gives 0.5861 points and 1,998 correct. D gets 2,001 right. The only changes are images 717, 1494 and 4065. The scale resets with each selection.
- **Two reductions.** Return to all 45 pairs and restore rows. At seed 0 the reduction is 0.35004 points² without column relationships and 0.18340 points² with them. The panel cannot identify which strokes account for the difference.

Why 90,000 decisions? Each of ten digits has nine opponents. Counting each pairing once gives $10\times9/2=45$ pairs. A 0 enters 0 / 1 through 0 / 9, and every other image also enters nine pairs. That gives $10{,}000\times9=90{,}000$ decisions. Images recur across pairs.

Pair sizes differ. Add the squared errors across pairs before dividing by the total count. Here are the sums for seed 0 in D, R, C, F order.

```python
from math import sqrt
sums = [88772.904941, 57269.088447, 52478.598939, 35972.879443]
d, r, c, f = [total / 90000 for total in sums]
print([round(sqrt(m), 4) for m in (d, r, c, f)])
print(round(d - r, 5), round(c - f, 5))
print(round((d - r) - (c - f), 5))
```

## 6. Do the improvements add up?

Let $D,R,C,F$ denote mean squared errors **before the square root**. If reductions add up, restoring rows first should save as much as restoring them last. Call the difference between these reductions $I$.

$$
\begin{aligned}
I&=(D-R)-(C-F)\cr
&=D-R-C+F\cr
&=(D-R)+(D-C)\cr
&\quad-(D-F).
\end{aligned}
$$

The last two lines show why a positive value measures the excess from adding separate gains. Seed 0 gives about $0.16665$ points². The code subtracts before rounding. Switching to columns exchanges R and C and leaves the result unchanged.

**Original test set.** Each row pools 90,000 two-way decisions on 10,000 images after training on 60,000. The four columns give root mean squared gap error in points. Smaller is better.

| Seed | D | R | C | F |
|:--|--:|--:|--:|--:|
| 0 | 0.9932 | 0.7977 | 0.7636 | 0.6322 |
| 1 | 1.0172 | 0.7623 | 0.7680 | 0.6078 |
| 2 | 0.9591 | 0.7414 | 0.7811 | 0.5868 |

All three predictions held. Either side beat D and using both lowered pooled error further. Columns alone did better for seed 0 and rows alone for the other two. The three values of $I$ were 0.16665, 0.23298 and 0.10435 points². **To value one more axis, compare against the fit that already has the other axis.** These differences do not establish that the two sides learned the same strokes.

**Split check.** Retrain both models and estimate both tables from the first 55,000 training images. Each row covers 45,000 decisions on the remaining 5,000 images, again in points.

| Seed | D | R | C | F |
|:--|--:|--:|--:|--:|
| 0 | 1.0028 | 0.7334 | 0.7806 | 0.6029 |
| 1 | 0.9759 | 0.7542 | 0.7804 | 0.6217 |
| 2 | 1.0186 | 0.7290 | 0.7543 | 0.5668 |

The three predictions held again. The values of $I$ were 0.22178, 0.16116 and 0.25855 points². These 5,000 images entered training in the original experiment. Both splits have been used before. Generalization to fresh data remains open.

**Back to individual pairs.** The test set gives $45\times3=135$ groups. F minimized error in 122. Relative to D, F lowered error in 134 groups, including 37 with fewer correct answers. The value of $I$ was negative in 42 groups. Individual results can run counter to the aggregate.

**Exercise.** Find the only group where F lost to D. Then ask whether a smaller gap error also reduces error along the worst direction.

<details>
<summary>Check the exception and the worst direction</summary>

Select Test, seed 1 and 3 / 5. On 1,902 images D gives 0.6429 points of error and F gives 0.7045. R needs only 0.6286.

Now take seed 0 and 0 / 7. Gap error falls from 0.8117 to 0.5861 points while the Euclidean length of the original error table rises from 6.1027 to 9.0716. For any unit pixel change $Z$, the change in the signed gap error $g-h$ on one image is $\langle E,Z\rangle$.

Set $a=\langle E,Z\rangle$. Square every entry of $E-aZ$ and add. A sum of squares cannot be negative.

$$
\begin{aligned}
0&\le\lVert E-aZ\rVert_F^2\cr
&=\lVert E\rVert_F^2-2a^2+a^2\cr
&=\lVert E\rVert_F^2-a^2.
\end{aligned}
$$

Thus $|a|\le\lVert E\rVert_F$. For nonzero $E$, choose $Z=E/\lVert E\rVert_F$ to reach equality. Real directions are unrestricted and may push pixels outside the allowed intensity range. This worst case applies to the fitted readings. It gives no universal computational lower bound for neural networks.

</details>

## 7. How can we check and extend this?

Prepare MNIST using the [training instructions](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.5.0/experiments/mnist.md). Each model makes five passes with batches of up to 256 images and Adam at a learning rate of 0.003. Keep only the final weights at each seed. The five alternating sweeps occur after training.

```sh
python experiments/probe_axes.py test-results/mnist-raw/mnist.npz --output test-results/axes-replay
cmp data/probe_axes.csv test-results/axes-replay/probe_axes.csv
cmp data/probe_axis_cases.csv test-results/axes-replay/probe_axis_cases.csv
```

[Four fits](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.5.0/experiments/probe_axes.py#L16-L44) · [Pair scoring](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.5.0/experiments/probes.py#L134-L155) · [Case selection](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.5.0/experiments/probe_axes.py#L54-L65) · [270 paired records](data/probe_axes.csv) · [Three sets of gaps](data/probe_axis_cases.csv)

In the records, `sse` sums squared errors, `norm` measures residual length in original coordinates, and `agree` and `correct` count matches to the reference classifier and the label. D and F reproduce the corresponding methods in all 270 rows of the earlier [test](data/probe_runs.csv) and [validation](data/probe_validation.csv) records. The earlier headline comparison started from an unweighted fit. D already includes intensity weights, so the improvement counts can differ.

This is matrix approximation for two-way choices. Ten-way recognition compares ten scores at once, and the original network also clips negative values. [Multi-site tensor geometry](crossing.html) bounds a specified matching layer. [Transformer head width](attention-bound.html) constrains which attention tables one head can express. Each question has its own assumptions.

[Prior work on rank-one neurons](https://arxiv.org/abs/1802.05981) · [MNIST](https://keras.io/api/datasets/mnist/) © Yann LeCun & Corinna Cortes · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) · [Research highlights](highlights.html)

**Next dense-network test.** Keep columns intact and halve only the off-diagonal row entries. Hold splits, seeds, templates, initialization rule and five sweeps fixed. Require each test seed to retain at least half the mean squared reduction from C to F and lower the mean original residual length across 45 pairs relative to F. If either test fails, inspect the directions with the largest residual growth for that seed.

See the result [Why does reducing the weight on row relationships fix some errors?](probe-half.html)
