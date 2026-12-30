A full linear classifier predicts 0 on one synthetic image and 7 on another. A separate fully connected network uses 64 neurons to read each image. **Every neuron returns the same number for both images** in exact arithmetic. A network that receives only those 64 readings cannot distinguish the images, regardless of depth. We construct the images from trained weights to test whether the network can reproduce the linear classifier’s scores.

## 1. Give the network one reading

Start with a four-pixel image $X$ whose intensities are $a,b,c,d$. The network can read one number. It chooses a table of matching weights $A$, called a template. Multiply each pixel by its weight and add the four products. This gives one reading $y$, written $\langle A,X\rangle$.

$$
A=\begin{pmatrix}1&0\cr0&0\end{pmatrix},\quad
X=\begin{pmatrix}a&b\cr c&d\end{pmatrix}.
$$

This reading gives $1a+0b+0c+0d=a$. Suppose we want $f(X)=3a+d$. Set the top left and the two off-diagonal pixels to 0.5 in both images. Put 0.4 at bottom right in one, 0.6 in the other.

$$
\begin{aligned}
f_-&=3×0.5+0.4=1.9,\cr
f_+&=3×0.5+0.6=2.1.
\end{aligned}
$$

The network receives 0.5 twice. A deterministic program must return the same $z$. If $z\le 2$, the second error is at least $2.1-2=0.1$. If $z>2$, the first exceeds $2-1.9=0.1$. Returning 2 makes both errors exactly 0.1.

This defeats just one reading strategy. Can we change the template? An unrestricted template reads $3a+d$ at once. The interesting restriction is that each reading must use a table made from a single pair of vectors.

## 2. Which networks does this cover?

Multiply all pairs from $u=(2,3)$ and $v=(5,7)$. The resulting outer product reads $10a+14b+15c+21d$. Every row is a multiple of $(5,7)$. One independent direction suffices, giving rank one.

$$
uv^\mathsf{T}=\begin{pmatrix}10&14\cr15&21\end{pmatrix}.
$$

Allow up to $r$ outer products to be added into a template, then read out one number. This is **one measurement of rank at most $r$**. The cap $r$ limits the structure of each template. The count $m$ limits the number of readings. A known constant bias can be subtracted.

In the [hidden layer experiment](network.html), 64 neurons with one rank-one template each give $m=64,r=1$. We can replace negatives with zero and add any number of layers. We may even choose each next template from the readings so far. All image information must flow through the counted readings. A shortcut from the pixels or extra local windows would be additional access.

## 3. How to find an invisible change

Write $G$ for the target template and $f(X)=\langle G,X\rangle+b$. Flatten any template row by row into a long vector. Its length $\lVert G\rVert_F$ is the square root of the sum of squares. For instance $(3,0,0,1)$ has length $\sqrt{9+1}=\sqrt{10}$. Distance between templates is the length of their difference.

Start at a center image $C$ and allow changes of length at most $\rho$. At $\rho=0.1$ a change of 0.1 to one pixel uses the whole budget. Changes of 0.06 and 0.08 to two pixels also use it because $\sqrt{0.06^2+0.08^2}=0.1$. The full ball must be available. It suffices that every pixel of $C$ lies in $[\rho,1-\rho]$.

Run the program on the center. Record its $m$ templates. All weighted sums of these templates form their **span** $S$. Let $P$ be the closest template in $S$ to $G$. The leftover $R=G-P$ is the residual.

At the start we had only the top-left template. Multiplying it by 3 gives the closest template. No choice of multiplier can reach the bottom right.

$$
\begin{aligned}
G&=\begin{pmatrix}3&0\cr0&1\end{pmatrix},\cr
P&=\begin{pmatrix}3&0\cr0&0\end{pmatrix},\cr
R&=\begin{pmatrix}0&0\cr0&1\end{pmatrix}.
\end{aligned}
$$

Why does each template $A$ read zero on $R$? If the reading were nonzero, moving along $A$ would get us closer. Here is the calculation.

<details><summary>Expand the square to verify the closest point property</summary>

Replace $P$ by $P+tA$. This leaves $R-tA$. Expand each entry by $(x-y)^2=x^2-2xy+y^2$ and sum. Write $p=\langle A,R\rangle$ and $q=\lVert A\rVert_F^2$.

$$
\begin{aligned}
\lVert R-tA\rVert_F^2
&=\lVert R\rVert_F^2-2tp+t^2q.
\end{aligned}
$$

If $p\ne0$, then $A$ is nonzero and $q>0$. Set $t=p/q$. The last two terms become $-2p^2/q+p^2/q=-p^2/q<0$. That contradicts the choice of $P$, so $p=0$.

</details>

When $R$ is nonzero, divide by its length to obtain a unit direction $D$. Walk a distance $\rho$ each way.

$$
D=R/\lVert R\rVert_F,\quad X_\pm=C\pm\rho D.
$$

The first reading does not change. The program therefore chooses the same second template as on the center. It reads no change either. Repeating this argument shows that even an adaptive strategy gets the same sequence. Meanwhile $P$ is a weighted sum of these templates, so $\langle P,D\rangle=0$.

$$
\begin{aligned}
\langle G,D\rangle
&=\langle P,D\rangle+\langle R,D\rangle\cr
&=0+\lVert R\rVert_F^2/\lVert R\rVert_F\cr
&=\lVert R\rVert_F,\cr
f(X_\pm)&=f(C)\pm\rho\lVert R\rVert_F.
\end{aligned}
$$

The correct answers differ by $2\rho\lVert R\rVert_F$. A common reply must miss one by at least half that gap. With these templates fixed we can attain the bound. Output $f(C)+\langle P,X-C\rangle$. The remaining error is the dot product of $R$ with $X-C$.

<details><summary>Why can a dot product never exceed the product of lengths in magnitude?</summary>

Use the expansion above for any change $A=X-C$. If $A=0$ the dot product is zero. Otherwise set $t=p/q$. A sum of squares cannot be negative, so $0\le\lVert R\rVert_F^2-p^2/q$. Rearranging and multiplying by positive $q$ gives $p^2\le\lVert R\rVert_F^2 q$. Taking the square root yields $|p|\le\lVert R\rVert_F\lVert A\rVert_F\le\rho\lVert R\rVert_F$. If $R=0$ we can read the target exactly.

</details>

## 4. How small can the worst error be if we design the templates too?

Each template contains at most $r$ outer products. To take a weighted sum of $m$ templates, multiply each weight into the corresponding left vectors and list the terms. There are at most $k=mr$. This includes $P$ above. Conversely, group any $k$ terms into blocks of $r$ and add the $m$ readings.

A singular value decomposition writes $G$ in perpendicular outer-product directions. Each direction has length 1, with nonnegative coefficients $\sigma_1,\sigma_2,\ldots$ in decreasing order. For a diagonal matrix with entries 3 and 1, the directions are the top left and bottom right cells, with coefficients 3 and 1.

Keeping the largest $k$ terms minimizes distance among rank-at-most-$k$ matrices. If $k\ge28$, keep all 28 terms and pad any remaining slots with zeros. Use Pythagoras to measure what remains. Multiply by the allowed radius. This gives the **smallest attainable worst-case absolute error over all the allowed strategies**.

$$
E_*(m,r)=\rho\sqrt{\sum_{j>mr}\sigma_j^2}.
$$

With $\rho=0.1$, one reading and $r=1$, we discard the coefficient 1. The error is $0.1\sqrt{1^2}=0.1$. Two readings leave an empty sum, hence zero. In section 1 the answer 2 was the center value. For other inputs we must also add the change in the top-left contribution.

```python
from math import sqrt

def best_worst_error(values, m, r, radius):
    lost = values[m*r:]
    squares = [s*s for s in lost]
    return radius * sqrt(sum(squares))

for m in (1, 2):
    print(m, best_worst_error([3, 1], m, 1, 0.1))
```

<details><summary>Proof · Could tilted directions do better?</summary>

We use the decomposition theorem $G=\sum_j\sigma_j u_jv_j^\mathsf{T}$. Distinct left vectors have zero dot product, as do distinct right vectors. All have length one. Use all 28 directions, including zero coefficients when needed.

The columns of any candidate of rank at most $k$ span at most $k$ independent directions. With that column space fixed, the closest fit projects every column of $G$ onto it. Projection means taking the nearest point. Call this operation $Q$. The surviving squared length $a_j=\lVert Qu_j\rVert^2$ lies between 0 and 1.

Choose $p\le k$ perpendicular unit vectors $q_i$ spanning the candidate space. Build them by subtracting the projections on previous directions from each new column and dividing each nonzero remainder by its length. The squared projection length adds the squared components.

$$
\begin{aligned}
a_j&=\sum_{i=1}^{p}\langle q_i,u_j\rangle^2,\cr
\sum_j a_j&=\sum_{i=1}^{p}\sum_j\langle q_i,u_j\rangle^2\cr
&=\sum_{i=1}^{p}\lVert q_i\rVert^2=p\le k.
\end{aligned}
$$

In the last line we expand $q_i$ in the full set of $u_j$ directions. The right vectors stay perpendicular, so all cross terms still sum to zero. The retained squared length is $\sum_j\sigma_j^2a_j$. Maximize it by spending up to one unit on each largest coefficient first. Moving any allocation from a later coefficient to an unfilled earlier one cannot reduce the sum.

Thus we retain at most the first $k$ squares. Subtract them from the total to get the minimum squared residual. The space of the first $k$ left vectors attains it. This is a projection proof of the best low-rank approximation theorem.

</details>

## 5. Put a trained digit model into the formula

Take seed 0 of the [original full templates](data/mnist_dense_seeds.json). The target is the score gap of 7 over 0. Subtract corresponding entries to get $G=W_7-W_0$ and set $b=b_7-b_0$. Treat the stored floating-point values as exact binary fractions. Convert before subtraction and count independent directions by row elimination. The [program](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/probes.py#L20-L40) obtains rank 28.

Exact reproduction of this one gap throughout a positive-radius ball requires and permits $mr\ge28$. Caps of 1, 4 and 8 need at least 28, 7 and 4 readings respectively. In the last case $3×8=24<28$ but $4×8=32\ge28$. We are free to design the templates specifically for this gap.

Fix $\rho=0.05$. Start with $m=2,r=4$. Keeping eight terms gives a worst error of about 0.083611 score units. Try $m=1,r=8$. Why does it stay the same?

<!-- minimax -->

Only $mr$ matters in this formula. It permits the raw readings. If the architecture discards negative values, the lower bound still holds, but attaining it requires a separate argument.

## 6. Why can 64 readings still miss the difference?

Return to the trained [rank-one hidden layer](network.html#hidden-trace). Its 64 templates are fixed. Even with enough readings, their weighted sums need not contain this particular $G$. The measured residual length is about 5.08451. Construct a center from test image 0, a 7, and image 3, a 0. The resulting pair consists of synthetic continuous grayscale inputs with no ground-truth digit labels.

Here is an exact check. Flatten the 64 templates row by row and stack them. Append the target $G$ as row 65. Keep just the first 65 entries of each row. If $G$ were a weighted sum of the first 64 rows, that relation would survive deleting columns. [Elimination with exact fractions](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/probes.py#L43-L50) finds 65 independent directions. This proves a nonzero residual without a floating-point threshold.

1. Divide each pixel by 255. Multiply by 0.9 and add 0.05, giving images $A,B$. Zero becomes 0.05 and one becomes 0.95. This leaves room in both directions.
2. The target gaps are $11.401894$ and $-8.488225$. Mix along the line $C=(1-t)A+tB$. The gap varies in the same proportion.
3. Set the gap to zero. Expanding gives $11.401894-t(11.401894+8.488225)=0$. Rearrange and divide by the sum to get $t\approx0.573244$. Both center scores are about 0.703235. The largest of the other eight is only $-1.114526$.

Move 0.05 each way along the direction from section 3. The target gaps become $\pm0.05×5.08451\approx\pm0.25423$. Slide to zero and back to see them separate.

<!-- pair -->

Could one of the eight other classes win? Compute the 16 leads of 0 and 7 over the other eight at the center. By the dot product bound from step 3, each lead over a rival can drop by at most $0.05\lVert W_i-W_j\rVert_F$. Subtract each such allowance from its lead. The smallest remaining lead is about 1.38633 points.

In the [record of all ten scores](data/probe_pair.json), 0 wins on the left by 0.84390 to 0.58967. On the right, 7 wins by 0.81680 to 0.56257. The trained hidden network chooses 0 twice. The readings coincide in the real-number proof. Maximum discrepancies are about $1.4×10^{-14}$ with double precision and $5.25×10^{-6}$ in the single-precision training program. Browser summation order affects the last digits. Calculations use the underlying intensities before display rounding.

The bound limits how accurately a program can reproduce a particular linear score over a continuous set of inputs when it sees only the prescribed readings. It gives no lower bound on the number of MNIST test errors. Next, [add one reading](repair.html) and measure how closely we can reproduce the full linear classifier’s score gap.

**Relation to tensor geometry.** This proof uses matrix rank and Euclidean distance between templates. With two indices at unit distance, the spectral price is the base-two logarithm of rank. The approximation result also needs the projection argument. See the [matching layer](crossing.html) for a direct use of multi-site pricing, and [information complexity](https://arxiv.org/abs/2406.07108) for broader context on adaptive measurements.

[MNIST](https://keras.io/api/datasets/mnist/) © Yann LeCun & Corinna Cortes · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The center blends two rescaled test images.
