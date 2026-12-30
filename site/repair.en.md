Can 64 readings from a dense network plus one extra reading reproduce the score gap between 0 and 7 from a full linear classifier? We compared two ways to fit the extra template. One treats all pixel directions equally. The other weights errors using rows and columns that light up together in training images. **Over 45 digit pairs and three runs, weighting reduced gap error in all 135 groups, but 28 groups had more incorrect predictions.**

## 1. Which part is missing?

In the [previous lesson](bounds.html), 64 neurons could not distinguish two synthetic images. Keep their 64 learned templates. Read each neuron before it clips negative values to zero and subtract its fixed bias. Each of these 64 readings sums products of matching template entries and pixels. The new template uses two lists of 28 numbers. Entry $i,j$ multiplies number $i$ of one by number $j$ of the other, so its rank is at most one. A weighted sum of the readings gives a new linear classifier. See the [hidden layer experiment](network.html) for the original nonlinear network.

The reference classifier learns a separate full template of 784 weights for each digit. For 0 versus 7, subtract the score for 7 from the score for 0. The target gap is $f(X)=\langle G,X\rangle+b$, where $G=W_0-W_7$ and the angle brackets sum products of matching entries. This reverses the previous sign and preserves lengths. Keep the bias difference $b$ unchanged.

Approximate $G$ as closely as possible with the first 64 templates. Call the residual $R$. Part of a new template $A$ may already be obtainable. Remove that part to get the new direction $N$. If the old reading knows only the top left and the new template has first row $(1,1)$ and zeros below, it reads the sum of the two top entries. Subtract the old reading and all we gain is the top right.

Which coefficient $c$ makes the new error $R-cN$ shortest? Write $p=\langle R,N\rangle$ and $q=\lVert N\rVert_F^2$. If $q=0$ the reading duplicates existing information. Otherwise expand and complete the square.

$$
\begin{aligned}
\lVert R-cN\rVert_F^2
&=\lVert R\rVert_F^2-2cp+c^2q\cr
&=\lVert R\rVert_F^2-p^2/q\cr
&\quad+q(c-p/q)^2.
\end{aligned}
$$

The final term vanishes at $c=p/q$. The saved squared error is $p^2/q$. For a residual row $(3,4)$ and a new direction $(0,2)$ we get $p=8,q=4,c=2$.

```python
R, N = [3, 4], [0, 2]
dot = lambda x, y: sum(a*b for a, b in zip(x, y))
p, q = dot(R, N), dot(N, N)
c = p/q
after = [a-c*b for a, b in zip(R, N)]
print(c, after, dot(R, R), dot(after, after))
assert dot(R, R)-dot(after, after) == p*p/q
```

Squared error falls from $3^2+4^2=25$ to $3^2+0^2=9$, saving $8^2/4=16$.

## 2. Design the new direction

**Leading** starts with the vector pair for the largest singular value of the residual. Refit the coefficient as above, accounting for overlap with the old templates. **Alternating** starts with that same pair and adjusts the directions themselves after removing overlap.

<details><summary>Unpack one update. Why can the fitting objective only decrease or stay fixed?</summary>

Write the new template as $uv^\mathsf{T}$. Fix $v=(2,1)$ first. For $u=(a,b)$ the template is a weighted sum of two fixed tables.

$$
a\begin{pmatrix}2&1\cr0&0\end{pmatrix}
+b\begin{pmatrix}0&0\cr2&1\end{pmatrix}.
$$

Subtract the part already represented by the old templates from each table, leaving $F,H$. Find the point $aF+bH$ closest to $R$ in their span. The previous lesson showed that the error must have zero dot product with each direction. This gives two equations.

$$
\begin{aligned}
a\langle F,F\rangle+b\langle H,F\rangle&=\langle R,F\rangle,\cr
a\langle F,H\rangle+b\langle H,H\rangle&=\langle R,H\rangle.
\end{aligned}
$$

If the old reading knows only the top left, $F$ has just a 1 at top right and $H$ still has $(2,1)$ on the second row. Give $R$ rows $(0,3),(4,2)$. The tables have no overlapping nonzeros, so the cross terms vanish. The equations reduce to $1a=3$ and $(4+1)b=8+2$. Hence $a=3,b=2$.

The real problem has 28 coefficients. Least squares chooses coefficients minimizing the sum of squared residuals. Fix the new $u$ and then solve for $v$. The previous solution remains available at each half-step, so the minimum cannot increase. We do five left-right sweeps. Five is a compute budget with no guarantee of global optimality.

In [lines 58–80 of the experiment](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/probes.py#L58-L80), `invisible` removes the old directions and `lstsq` solves one least-squares problem.

</details>

If template distance predicts agreement, reducing that distance by alternating the updates should increase agreement with the reference classifier. Consider the 2,008 zeros and sevens at seed 0. Residual length fell from 4.1992 with the leading term to 4.1170 with alternating updates, yet the number of matching predictions fell from 1,985 to 1,984.

Ten digits give $10×9/2=45$ unordered pairs. We choose a separate extra template for each pair. Match each linear reference classifier to the hidden network with the same seed. This gives $45×3=135$ comparisons. In the [first round](data/probe_runs.csv), residual lengths fell in all 135. Agreement rose in 68, held in 16 and fell in 51.

## 3. Which changes matter?

Suppose a residual consists of the row $(1,-1)$. Its length is $\sqrt2$. If the two pixels always have the same intensity, the score error is always $1x-1x=0$. A long geometric direction may never occur in a particular dataset.

Change the distance. Using only training images, take the dot product of each pair of rows, then average across images. Do the same for columns. These are uncentered second moments, measuring brightness that occurs together. We do not subtract a mean image.

<details><summary>Compute the moments and distance. Why does rank one survive?</summary>

In a toy image put 1 at top left, 2 at bottom right and zeros elsewhere. Its rows $(1,0),(0,2)$ have self-products 1 and 4, and cross-product zero. The columns happen to be identical to the rows. The mean diagonal is $(1+4)/2=2.5$. Divide by it to obtain the same row and column matrix.

$$
A=B=\begin{pmatrix}0.4&0\cr0&1.6\end{pmatrix}.
$$

Choose $L,K$ with $A=LL^\mathsf{T}, B=KK^\mathsf{T}$. Here take the two diagonal square roots. For any template $H$, measure the length of $L^\mathsf{T}HK$. Top-left errors are multiplied by $\sqrt{0.4}$ twice, giving 0.4 times the original. Bottom-right errors are multiplied by 1.6.

On training images, average $XX^\mathsf{T}$ for $A$ and $X^\mathsf{T}X$ for $B$, dividing each by its own mean diagonal. Cholesky factorization computes lower triangular tables $L,K$ that reproduce the matrices as above. Both factors were invertible in both splits.

$$
L^\mathsf{T}(uv^\mathsf{T})K
=(L^\mathsf{T}u)(K^\mathsf{T}v)^\mathsf{T}.
$$

The transform changes each vector separately. Its inverse does the same. Transform the reference gap template and old templates, recompute the closest point and extra template, then return to the original coordinates. The new reading still takes only two vectors. The original 64 measurements remain usable because linear combinations of old templates retain their coefficients under the transform.

</details>

Two $28×28$ tables summarize pixel relationships. Recording every pair of pixels would take a $784×784$ matrix. The smaller representation is an approximation. It cannot guarantee better test behavior.

## 4. Do real decisions improve with the new distance?

After round one we fixed two criteria. Compare five alternating sweeps in both cases, changing only the row and column weighting. Every seed must reduce pooled score-gap error and increase agreement. Each seed uses models trained for five epochs on 60,000 images. Test images do not enter the moments. We had seen the first round of test results when choosing this comparison.

Suppose the reference classifier gives 0 and 7 scores of 5 and 2, and the new classifier gives 4 and 2. The gaps are $5-2=3$ and $4-2=2$, so the gap error is $3-2=1$. If another image has error $-2$, square both errors, average them, then take the square root to obtain $\sqrt{(1+4)/2}\approx1.581$. This is root mean squared error in score units.

For seed 0 on 0 versus 7, alternating gives a squared error sum of 46,650.36. Divide by 2,008 and take the square root to get about 4.820. Weighting gives a squared error sum of 689.84. Again divide by 2,008 before taking the square root to obtain about 0.586.

<!-- comparison -->

Each 7 enters nine comparisons, including 7 versus 0 and 7 versus 1. Each seed therefore has 90,000 decisions on the same 10,000 images. Sum squared errors over all decisions, divide by 90,000 and take the square root. Arrows go from unweighted to weighted alternating.

| Seed | Gap error | Agree / 90,000 |
|--:|--:|--:|
| 0 | 2.039 → 0.632 | 88629 → 89634 |
| 1 | 1.912 → 0.608 | 88969 → 89644 |
| 2 | 2.067 → 0.587 | 88901 → 89671 |

Both criteria held. Gap error fell in all 135 comparisons. Agreement rose in 129, held in five and fell in one. Try seed 1 on 1 versus 3. Agreement fell from 2,144 to 2,143. Against actual labels, 28 comparisons lost correct answers.

Residual length in the original pixel coordinates rose in all 135 comparisons. Seed 0 on 0 versus 7 went from 4.1170 to 9.0716. This increases the largest change in score-gap error per unit step in an arbitrary direction. Average behavior on test images and worst-case sensitivity can move in opposite directions.

**What if we keep only the intensity information for each row and column?** After the above comparisons we zeroed the off-diagonal entries of both second-moment matrices. This retains just the mean squared energy of each row or column. We kept the templates, splits and five sweeps fixed. If intensity alone explains part of the gain, all three seeds should give smaller pooled gap errors than the unweighted method.

For seed 0, test gap error fell from 2.039 unweighted to 0.993 with only the diagonals, then to 0.632 with full row and column relationships. Diagonal-only errors for seeds 1 and 2 were 1.017 and 0.959. The prediction held in all three runs. The holdout ordering also matched. See the Diagonal row in the interactive table for individual pairs.

## 5. Two more checks

**Change the split.** Retrain both models on the first 55,000 training images, recompute the moments, then evaluate the same 45 pairs on the last 5,000. Each seed has $5000×9=45000$ decisions. The [holdout records](data/probe_validation.csv) give the following results.

| Seed | Gap error | Agree / 45,000 |
|--:|--:|--:|
| 0 | 2.103 → 0.603 | 44452 → 44847 |
| 1 | 1.816 → 0.622 | 44511 → 44850 |
| 2 | 1.840 → 0.567 | 44542 → 44870 |

All three seeds met both criteria again. Four pairs lost agreement and 22 lost correct answers. The holdout images were excluded from this round of training but were used in the original models. They do not constitute new external data.

**Recognize all ten digits at once.** Pairwise agreement cannot measure ten-way accuracy. Build a separate classifier. Subtract the [mean template](research.html) and keep the reference classifier biases. Share the 64 old readings and give each class one private rank-one reading, making $64+10=74$ total. Each class uses its 65 scores and we take one overall winner.

For seed 0 the [ten-way records](data/probe_ten.csv) show 9,245 correct predictions out of 10,000 for the reference classifier. The weighted alternating fit corrected 70 errors but also introduced 107, giving $9245+70-107=9208$ correct.

| Of 10,000 | 0 | 1 | 2 |
|:--|--:|--:|--:|
| Reference | 9245 | 9243 | 9257 |
| Alternating | 8706 | 8954 | 8985 |
| Weighted 64 | 9139 | 9145 | 9170 |
| Weighted lead | 9180 | 9176 | 9189 |
| Weighted fit | 9208 | 9223 | 9205 |

Weighted alternating beat weighted leading each time and fell short of the reference classifier each time. The original nonlinear 64-neuron network did better, with 9,622, 9,654 and 9,605 correct. This study concerns preserving an existing scoring function. The evaluation reconstructs full weights for inspection. It does not measure hardware speedups.

## 6. What can you reproduce?

Follow the [training instructions](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/mnist.md) to prepare the dataset. Run these commands from the repository root to write a separate copy.

```sh
python experiments/probes.py test-results/mnist-raw/mnist.npz --output test-results/replay
python experiments/probe_validation.py test-results/mnist-raw/mnist.npz --output test-results/replay
```

The [pair and ten-way implementation](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/probes.py#L115-L175) records seven pairwise and six ten-way settings. The `sse` field sums squared gap errors, and `norm` measures residual length in the original pixel coordinates. Weighting changes both the coefficients on the old readings and the extra direction. Gains cannot all be credited to the extra reading.

Prior work studies [rank-one neurons](https://arxiv.org/abs/1802.05981) and [adding rank-one matrices](https://arxiv.org/abs/1404.1377). We apply related ideas to recovering a trained model’s score gaps. The comparison is reproducible. Priority has not been established. This page uses matrix approximation. The later [matching layer bound](crossing.html) directly uses multi-site tensor geometry.

These pooled results support a benefit from intensity and a further gain from retaining relationships. They cannot distinguish row effects from column effects. Next, restore only the row relationships under the same split and budget. If all seeds beat the diagonal control, rows contribute independently. Otherwise test whether they need the column relationships as well.

[Test each axis separately](probe-axes.html). Keep the same readings, restore the relationships on each side, and see whether the gains add up.
