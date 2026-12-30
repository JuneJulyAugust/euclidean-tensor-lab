How many numbers does each patch need to supply for one Transformer attention head to reproduce a specified table of weights? Both three-by-three tables below have rank 3. One number per query suffices for the first, but the second needs at least two. **Look at the logarithm of the ratio of two weights in the same row.** The result concerns one image’s attention weights. Digit recognition also depends on how the network uses those weights.

## 1. Can one number generate three independent directions?

The [digit experiment](attention.html) splits each image into 16 patches. To work by hand, start with three patches numbered 0, 1 and 2. We choose the numbers below for this example.

Each patch has two roles. Patch $i$ issues a list of numbers, its query $q_i$. Patch $j$ offers a list of numbers, its key $b_j$. Both lists have length $k$, the query and key width. Multiply matching entries and sum them to get their dot product. Divide by $\sqrt{k}$ to get the score in row $i$, column $j$.

$$
S_{ij}=\frac{q_i\cdot b_j}{\sqrt{k}}.
$$

Start at $k=1$. Choose queries $0,1,2$ and keys $0,a,2a$ in order. Here $a=\ln 2\approx0.6931$. The natural logarithm $\ln 2$ is the exponent that gives $e^a=2$, where $e\approx2.71828$. Thus $e^{2a}=2×2=4$ and $e^{4a}=4×4=16$.

The denominator $\sqrt{1}=1$. Multiply each query by all three keys to form $S$. Use each score as an exponent to form $E$.

$$
\begin{aligned}
S&=\begin{pmatrix}0&0&0\cr0&a&2a\cr0&2a&4a\end{pmatrix},\cr
E&=\begin{pmatrix}1&1&1\cr1&2&4\cr1&4&16\end{pmatrix}.
\end{aligned}
$$

The row sums are $3,7,21$. Divide each row by its sum to get the attention weights $P$. Exponentiation followed by this division is called softmax. Each row sums to 1 like a probability distribution. For example, patch 1 assigns weight $4/7$ to patch 2.

$$
P=\begin{pmatrix}
1/3&1/3&1/3\cr
1/7&2/7&4/7\cr
1/21&4/21&16/21
\end{pmatrix}.
$$

The rank of a matrix counts the fewest independent directions needed to build all its rows. We can multiply rows by any numbers and add them. In $S$, the third row is twice the second, and the first is zero. One direction suffices.

Multiply the rows of $P$ by $3,7,21$ to recover $E$. These operations are reversible, so the required number of directions stays the same. Subtract the first row of $E$ from each of the other two. Then subtract three times the new second row from the last.

$$
\begin{pmatrix}1&1&1\cr0&1&3\cr0&3&15\end{pmatrix}
\to
\begin{pmatrix}1&1&1\cr0&1&3\cr0&0&6\end{pmatrix}.
$$

Try adding multiples of the three rows to make a zero row. The first column forces the first multiplier to be zero. Then the second column forces the next multiplier to be zero, and the 6 forces the last one to be zero. All three rows are independent. Undo the subtractions and we see that $P$ has rank 3, its full rank.

## 2. How do the weights reveal score differences?

Focus on the second row. The last patch receives four times the weight of the first. Compare the first patch to the last and the row sum 7 cancels.

$$
\begin{aligned}
\frac{1/7}{4/7}&=\frac14=e^{-2a},\cr
\ln\frac14&=-2a=0-2a.
\end{aligned}
$$

The right side is precisely the difference between those two scores in $S$. The same calculation works in any row. Let $r$ be the last column index. Write the row sum as $Z_i=\sum_j e^{S_{ij}}$. Dividing powers of the same base subtracts the exponents.

$$
\begin{aligned}
\frac{P_{ij}}{P_{ir}}
&=\frac{e^{S_{ij}}/Z_i}{e^{S_{ir}}/Z_i}\cr
&=e^{S_{ij}-S_{ir}},\cr
D_{ij}&=\ln\frac{P_{ij}}{P_{ir}}\cr
&=S_{ij}-S_{ir}.
\end{aligned}
$$

Use the last column as the reference in every row. Comparing it to itself gives $\ln1=0$, so omit that column. Call the remaining table the log-ratio matrix $D$. Subtract within each row of the scores from section 1.

$$
D=\begin{pmatrix}0&0\cr-2a&-a\cr-4a&-2a\end{pmatrix}.
$$

The third row is again twice the second. The rank of $D$ is 1. The restriction imposed by a single query coordinate is now visible in the weights.

## 3. Which table requires two numbers?

Choose a second target table $T$. Patch 0 gives itself four times the weight of the last patch. Patch 1 gives itself twice the weight of the last. Patch 2 divides its weight evenly.

$$
T=\begin{pmatrix}
4/6&1/6&1/6\cr
1/4&2/4&1/4\cr
1/3&1/3&1/3
\end{pmatrix}.
$$

Multiply the rows by $6,4,3$, then subtract the last row $(1,1,1)$ from the first two. This leaves $(3,0,0)$ and $(0,1,0)$. Only the last row has a nonzero third entry, and the first two point in different directions. Thus $T$ also has full rank.

Divide by the last column and take logarithms.

$$
\begin{aligned}
D(T)&=\begin{pmatrix}
\ln4&\ln1\cr
\ln1&\ln2\cr
\ln1&\ln1
\end{pmatrix}\cr
&=\begin{pmatrix}2a&0\cr0&a\cr0&0\end{pmatrix}.
\end{aligned}
$$

If $k=1$, the two entries of row $i$ must be

$$
q_i(b_0-b_2,\ b_1-b_2).
$$

Every row would be a multiple of one fixed row. Multiply $(2a,0)$ by any number and the second entry is still zero. We cannot obtain $(0,a)$. No training procedure can realize this target with width 1.

How can width 2 achieve the target? Stack queries and keys as rows of matrices $Q,K$. Choose

$$
\begin{aligned}
Q&=\begin{pmatrix}1&0\cr0&1\cr0&0\end{pmatrix},\cr
K&=\sqrt{2}\begin{pmatrix}2a&0\cr0&a\cr0&0\end{pmatrix}.
\end{aligned}
$$

The first query picks the first entry of each key. Dividing by $\sqrt{2}$ gives scores $(2a,0,0)$. The second picks the second entry, giving $(0,a,0)$. The last row is zero. Exponentiation yields $(4,1,1)$, $(1,2,1)$ and $(1,1,1)$. Divide each by its sum to recover $T$.

**Try it.** Run the example, then change `ratio` from 2 to 1. Predict which row becomes uniform and how the minimum width changes.

```python
from math import exp, log, sqrt

ratio = 2
queries = [(1, 0), (0, 1), (0, 0)]
keys = [(sqrt(2)*log(4), 0),
        (0, sqrt(2)*log(ratio)), (0, 0)]

for x, y in queries:
    scores = [(x*u + y*v)/sqrt(2) for u, v in keys]
    weights = [exp(s) for s in scores]
    row = [w/sum(weights) for w in weights]
    print([round(p, 4) for p in row])
    print([round(log(p/row[-1]), 4) for p in row[:-1]])
```

<details><summary>Check the two runs</summary>

Each pair of lines shows weights followed by log ratios. In the first run, patch 1 gives $[0.25,0.5,0.25]$ and $[0,0.6931]$. In the second it gives each patch $1/3$, so both log ratios vanish. Only the first entry for patch 0 remains nonzero in the log-ratio matrix. Width 1 now suffices with queries $1,0,0$ and keys $2a,0,0$.

</details>

## 4. What is the minimum width in general?

Fix one image and one target weight table $P$. Each entry is strictly positive and each row sums to 1. Use a single dot-product attention head. All patches can see each other. Scores have no additional per-entry bias. Write $d$ for the rank of $D(P)$.

**Lower bound.** Subtract the two dot products. Use $t$ to index query and key coordinates from 1 to $k$.

$$
\begin{aligned}
D_{ij}&=S_{ij}-S_{ir}\cr
&=\frac{q_i\cdot(b_j-b_r)}{\sqrt{k}}\cr
&=\sum_{t=1}^k q_{it}\frac{b_{jt}-b_{rt}}{\sqrt{k}}.
\end{aligned}
$$

Fix one coordinate $t$. As $j$ runs over all columns except the last, the fraction to the right of $q_{it}$ traces out one row. Each $t$ gives one such row, for a total of $k$. Query $i$ uses its $k$ numbers to weight and add those rows. There can be at most $k$ independent directions, so $k\ge d$.

**Construction.** If the queries and keys for this one image are free to choose, $k\ge d$ and $k\ge1$ suffice.

1. Pick $d$ independent rows of $D$ from which all rows can be built. Stack them into $B$. If $k>d$, pad $B$ to $k$ rows with zeros.
2. Use the coefficients for row $i$ as its query $q_i$, with zero for each unused coefficient. Thus $D_{ij}=\sum_t q_{it}B_{tj}$.
3. Set coordinate $t$ of key $b_j$ to $\sqrt{k}B_{tj}$. Fill the reference key $b_r$ with zeros. The $\sqrt{k}$ cancels in the score. We get $D_{ij}$ in the earlier columns and zero in the last.

Check the normalization. Exponentiation recovers the ratio of each entry to the last. For the last column we get $e^0=1$, also equal to $P_{ir}/P_{ir}$. The sum over the entire row is therefore

$$
\sum_j\frac{P_{ij}}{P_{ir}}
=\frac{\sum_jP_{ij}}{P_{ir}}
=\frac1{P_{ir}}.
$$

Dividing each entry by this sum recovers $P_{ij}$. For $d=0$, every row is uniform and zero queries of width 1 suffice. Together the two cases give

$$
k_{\min}=\max(1,\mathrm{rank}\,D).
$$

[Yang and colleagues](https://arxiv.org/pdf/1711.03953#page=3) studied the freedom to shift each row of scores by a constant in language models. [Bhojanapalli and colleagues](https://proceedings.mlr.press/v119/bhojanapalli20a.html) studied the restrictions imposed by inputs and attention projections. Here we set the last score in every row to zero and calculate the width needed for one target table.

## 5. How narrow can the head be if we allow error?

The target in section 3 has two directions. To keep just one, drop the smaller $a$. This changes the table by length $a$. Could a tilted line approximate both directions with error below $a$?

First fix a distance. Subtract a candidate log-ratio matrix $\widehat D$ from the target $D$ entry by entry. Read the differences as a long vector, square them, add and take a square root. This is the Frobenius distance.

$$
\lVert D-\widehat D\rVert_F
=\sqrt{\sum_{i,j}(D_{ij}-\widehat D_{ij})^2}.
$$

At width 1, all candidate rows must lie on the same line through the origin. Divide the direction by its length to get a unit vector $v=(x,y)$ with $x^2+y^2=1$. Which point on the line lies closest to a given row $w$? Write any point as $cv$ for a real number $c$. Expand and complete the square.

$$
\begin{aligned}
p&=w\cdot v,\cr
\lVert w-cv\rVert^2
&=\lVert w\rVert^2-2cp+c^2\cr
&=\lVert w\rVert^2-p^2+(c-p)^2.
\end{aligned}
$$

Taking $c=p$ zeros the last term. For $w=(2a,0)$ we get $p=2ax$, so the squared error is $4a^2(1-x^2)=4a^2y^2$. For $(0,a)$ it is $a^2(1-y^2)=a^2x^2$. We can keep the zero row exactly. Adding gives

$$
\begin{aligned}
4a^2y^2+a^2x^2
&=a^2(1+3y^2)\cr
&\ge a^2.
\end{aligned}
$$

Choosing the horizontal direction $(x,y)=(1,0)$ attains the bound. The square root gives minimum error $a=\ln2$. This rules out one coordinate for an error budget of 0.6 and permits one for 0.7.

For larger tables, the singular value decomposition finds the corresponding perpendicular directions. It expresses $D$ as a sum of unit-length outer products with nonnegative coefficients $\sigma_1,\sigma_2,\ldots$ listed from largest to smallest. These coefficients are its singular values. Our table already lines up with the axes, giving singular values $2a,a$.

Section 4 shows that free queries and keys of width $k$ produce exactly the log-ratio matrices of rank at most $k$. Keeping the largest $k$ terms minimizes the distance. The omitted terms are perpendicular, so Pythagoras gives the minimum error

$$
E_k=\sqrt{\sum_{t>k}\sigma_t^2}.
$$

<details><summary>Why can no other directions reduce the error?</summary>

Apply the singular value decomposition theorem to write $D=\sum_t\sigma_t u_tv_t^\mathsf{T}$. Entry $i,j$ of the outer product $u_tv_t^\mathsf{T}$ is entry $i$ of $u_t$ times entry $j$ of $v_t$. The left vectors $u_t$ are mutually perpendicular, as are the right vectors $v_t$. All are unit vectors. Include zero-coefficient terms so the right vectors span the space of possible rows.

Represent the directions spanned by the candidate rows with $p\le k$ perpendicular unit vectors $h_1,\ldots,h_p$. For each new row, subtract its components along previous directions and divide any nonzero remainder by its length. Applying the completed square above along each perpendicular direction gives the closest row. This operation is called projection.

Write $c_t$ for the squared length of the projection of $v_t$. It lies between zero and one. Expanding any $h_s$ along all the $v_t$ directions preserves its squared length of 1. Thus

$$
\begin{aligned}
c_t&=\sum_{s=1}^p(h_s\cdot v_t)^2,\cr
\sum_t c_t&=\sum_{s=1}^p\sum_t(h_s\cdot v_t)^2\cr
&=\sum_{s=1}^p\lVert h_s\rVert^2=p.
\end{aligned}
$$

The left vectors remain perpendicular after projection. Summing the cellwise products of two outer products gives the dot product of their left vectors times the dot product of their right vectors. To see this, sum over row indices first and over column indices second. The first factor is zero, so the cross terms vanish. The squared length retained is $\sum_t\sigma_t^2 c_t$.

Each share $c_t$ is at most 1, and their sum is at most $k$. Moving some share from a smaller coefficient to a larger one with room left can only increase or preserve the retained sum. At most the first $k$ squares can be kept. Choosing the first $k$ right vectors attains that sum. Subtract it from the total squared length to get the sum under the square root above.

</details>

**The distance depends on the reference.** To change the reference, restore the old zero column, subtract the new reference entry within each row, then drop the new zero column. This reversible linear change preserves rank but can change lengths. For weights $(4/6,1/6,1/6)$ the last reference gives $(2a,0)$ and the first gives $(-2a,-2a)$. Keep the last column fixed for comparisons.

## 6. How do widths 8 and 32 compare on 16 patches?

The experiment represents each $7×7$ patch with 32 numbers. It derives $k$ numbers from them for the query and another $k$ for the key. The 16 patches have indices 0 through 15. With column 15 as reference, $D$ has 16 rows and 15 columns. Even the most diverse rows fit in 15 coordinate directions.

Construct an extreme but valid target. Each of the first 15 patches assigns itself weight $2/17$ and gives each other patch $1/17$. The row sum is $(2+15)/17=1$. Patch 15 gives all patches $1/16$ each.

Against the last column, the first 15 rows have ratio 2 on the diagonal and ratio 1 elsewhere. All ratios in the last row are 1. Taking logarithms leaves one $a=\ln2$ in a different position in each of the first 15 rows and zeros in the last. Combining the first 15 rows to make zero requires every coefficient to vanish. The rank is exactly 15 and all 15 singular values equal $a$.

Width 8 loses at least $15-8=7$ terms, giving minimum log-ratio error $\sqrt7\ln2\approx1.834$. Width 32 can realize the table exactly. Width 15 already suffices. Test several widths against this same target.

```python
from math import log, sqrt

singular_values = [log(2)] * 15
for k in (1, 4, 8, 15, 32):
    dropped = singular_values[k:]
    error = sqrt(sum(s*s for s in dropped))
    print(k, len(dropped), round(error, 4))
```

The second column counts omitted terms and the third gives the minimum distance. Change just the first singular value to $\ln4$, keeping the list in decreasing order. Will the error at width 8 change?

<details><summary>Check the prediction</summary>

Insert `singular_values[0] = log(4)` before the loop. Every tested width keeps the first term, so all discarded values and all outputs stay the same.

</details>

**Does this determine the width needed to recognize digits?** The bound applies to the weight table of a single head on one image. A trained model must produce queries and keys for many images using shared parameters. It cannot choose them freely per image. Even if two weight tables differ, when every patch supplies the same value vector each weighted sum equals that vector because the row sums to 1. The predictions can agree as well.

We used matrix rank and Euclidean distance. The [multi-site tensor geometry lesson](crossing.html) studies a different restriction on how indices can be grouped. We can now ask a more specific question. For one real image and a trained wide head, how much log-ratio accuracy must we lose if we narrow its queries and keys?

## 7. Does this particular 7 need 15 directions?

Select the [first test image](attention.html#attention-trace) and the width 32 model trained with seed 0. The target is its entire attention table. We need the weight from patch 5 to patch 6, all the other weights from patch 5 and every entry in the other 15 rows.

Use column 15 as the reference. Write $S_{ij}$ for the score in row $i$, column $j$ before normalization. The common denominator cancels when we divide two weights in one row. Taking a natural logarithm leaves a subtraction.

$$
D_{ij}=\ln(P_{ij}/P_{i,15})=S_{ij}-S_{i,15}.
$$

The queries and keys in the [trace](data/attention_trace.json) recover the scores. The [decomposition](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/attention_distance.py#L19-L26) subtracts the last column and keeps the resulting column of zeros. This adds one zero singular value compared with deleting that column. Here are the first 15 entries from `last` in the [first record](data/attention_spectrum.json), rounded to six places.

```python
from math import sqrt

values = [
    32.419103, 16.222528, 6.951901, 5.260050, 3.735979,
    2.547444, 1.938736, 1.409383, 1.048296, 0.657393,
    0.520663, 0.192890, 0.125612, 0.059782, 0.020759,
]
for k in (1, 4, 8, 14, 15):
    tail = values[k:]
    print(k, round(sqrt(sum(s*s for s in tail)), 5))
```

Keeping 14 terms drops just the last number, so $E_{14}\approx\sqrt{0.020759^2}=0.020759$. Keeping eight drops seven terms starting at 1.048296. The minimum error is about 1.364. All 15 directions contribute at this numerical precision. This experiment does not certify the exact rank of the trained weights.

**Exercise.** Does width seven suffice for an error budget of 1.4? Add 7 to the loop. Width seven also discards 1.409383. That term alone exceeds the budget. Width eight just fits. This calculation allows separate queries and keys for each image.

Changing the reference column can change the approximation error while leaving rank unchanged. Next, [test two approximations in the same single-head Transformer](attention-distance.html). Which one preserves more original predictions? Which gets more digits right?
