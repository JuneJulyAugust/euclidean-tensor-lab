Give a network layer two images. At each position multiply the two intensities, then add the products. If both images have a single white pixel of intensity 1 at the top left, the score is 1. Move the second image’s white pixel to the bottom right and the score drops to 0. How many terms does the layer need to compute this matching score exactly for every input?

**Each term must group pixel indices in one of two prescribed ways.** Under this restriction, one pair of $28\times28$ images requires at least 38 terms. For the product of five matching scores, each term must use the same grouping across all five pairs. Euclidean tensor geometry then rules out even 17,210,368 terms per group. We count terms under these restrictions. The bound gives neither the number of machine instructions nor the accuracy of digit recognition.

## 1. Which two pixels should we multiply?

Start with two small grids. Intensities range from 0 to 1. Count rows and columns from 0. The dot product $S$ multiplies intensities at matching positions, then adds.

$$
X=\begin{pmatrix}1&0\cr 1/2&1\end{pmatrix},
\quad
Y=\begin{pmatrix}0&1\cr 1&1\end{pmatrix}.
$$

$$
\begin{aligned}
S(X,Y)&=\sum_{i,j}X_{ij}Y_{ij}\cr
&=1\cdot0+0\cdot1\cr
&\quad +(1/2)\cdot1+1\cdot1\cr
&=1.5.
\end{aligned}
$$

Replace $Y$ by $X$ and get $1+0+1/4+1=2.25$. Brightness affects the score. The score alone does not decide whether the two images show the same digit.

List every possible product across the two images. Let $d$ be the side length. Each index runs from 0 through $d-1$. Take pixel $(i,j)$ in the first image and $(k,l)$ in the second. Record their product in a table of $d^4$ entries.

$$
Z_{ijkl}=X_{ij}Y_{kl}.
$$

This **outer product** keeps all four indices. For instance, $Z_{1011}=(1/2)\cdot1=1/2$. The rows match and the columns differ, so skip this cell. The cell $Z_{1010}$ also contains $1/2$. Keep that one.

Write $\delta_{ik}$ for a switch equal to 1 if $i=k$ and 0 otherwise. The target coefficient table $T$ chooses the cells. Angle brackets mean multiply matching entries and add.

$$
\begin{aligned}
T_{ijkl}&=\delta_{ik}\delta_{jl},\cr
\langle T,Z\rangle&=\sum_{i,j,k,l}T_{ijkl}Z_{ijkl}\cr
&=\sum_{i,j}Z_{ijij}=S(X,Y).
\end{aligned}
$$

## 2. What counts as one reading?

The [probe model](bounds.html) takes a weighted sum of the input using a table of bounded rank. Here the input has four indices. Place them clockwise in the order $i,j,k,l$. Each reading may use either coefficient below. Each letter denotes a freely chosen real matrix.

$$
\begin{aligned}
U_{ijkl}&=A(i,j)B(k,l),\cr
V_{ijkl}&=C(i,l)D(j,k).
\end{aligned}
$$

The first separates the top and bottom edges. The second separates left and right. A reading returns one number, $\langle U,Z\rangle$ or $\langle V,Z\rangle$. On an image outer product the first gives $\langle A,X\rangle\langle B,Y\rangle$. The second pairs the row of one image with the column of the other. We count coefficient groupings. A single reading may cost many machine operations.

For a linear combination of fixed readings, absorb each scalar into its $A$ or $C$. Use $r$ terms of the first kind and $s$ of the second. Call their total $R=r+s$. How many terms does this identity require?

$$
T=\sum_{t=1}^r U_t+\sum_{t=1}^s V_t.
$$

Does exactness on every image outer product imply this identity? It does for a fixed linear layer. Set just pixel $(i,j)$ of $X$ and pixel $(k,l)$ of $Y$ to 1, leaving all others zero. The table $Z$ now has exactly one nonzero entry, a 1. The layer’s score reads out that entry’s coefficient. Repeating for all positions determines every coefficient.

The [single-pixel test](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/site/crossing.en.md#L68-L81) visits all 16 cells. The second counter checks what goes wrong if we pair $i=l$ and $j=k$ instead.

```python
from itertools import product

def pixel(row, col):
    return [int((i, j) == (row, col))
            for i, j in product(range(2), repeat=2)]

kept = wrong = 0
for i, j, k, l in product(range(2), repeat=4):
    x, y = pixel(i, j), pixel(k, l)
    score = sum(a*b for a, b in zip(x, y))
    assert score == int(i == k and j == l)
    kept += score
    wrong += score != int(i == l and j == k)
print(kept, wrong)
```

The output is `4 4`. Four positions pair with themselves. The swapped rule misses both off-diagonal self-pairs and accepts two swapped pairs, four errors in all. Agreement on the finite MNIST test set cannot supply all these probes.

## 3. What if each reading depends on the last?

Change the input assumption. The entries of $Z$ can now **vary independently** in an open region. The output must still equal $\langle T,Z\rangle$ exactly. For example, center the region at a table $Z_0$ filled with $1/2$. Allow each entry to move by less than $1/4$. Access is through readings alone. Each can depend on previous answers. Allow any deterministic final decoder.

Run once at the center and record the coefficient tables on that path. Their linear combinations form a space. Here $T$ plays the role of the score difference gradient $G$ [used earlier](bounds.html). Adding $E$ to the input changes the answer by precisely $\langle T,E\rangle$.

1. If $T$ lies outside that space, take its orthogonal projection $P$ onto the space. This is the closest table in sum of squared differences. The nonzero remainder $E=T-P$ has dot product zero with each recorded table.
2. Choose a positive $\eta$ small enough that both $Z_0+\eta E$ and $Z_0-\eta E$ are allowed. The first reading sees no change. Identical answers select the same next reading. It sees no change either. Continuing this way gives identical answers and stopping times.
3. The required answers differ by $2\eta\langle T,E\rangle$. Since $T=P+E$ and $\langle P,E\rangle=0$, that gap is $2\eta\sum E_{ijkl}^2>0$. A decoder seeing the same record cannot give two different answers.

Thus $T$ lies in the span of these tables. If one reading permits up to $q$ products in a single grouping, its matrix rank in that grouping is at most $q$. Then $N$ readings expand into at most $Nq$ terms. Any lower bound $R\ge B$ implies $N\ge\lceil B/q\rceil$. The ceiling rounds a fractional reading up. For example, if $B=38$ and $q=4$, nine readings supply just 36 terms. At least ten are necessary.

**Why change the domain?** Write an image outer product as a matrix in the first grouping. Every row is a multiple of $Y$. Changing one cell can break this property. Neither perturbed table is guaranteed to be an outer product. The arbitrary decoder proof needs the open region. For image pairs alone, Section 2 still covers fixed linear layers.

## 4. From one slice to three row labels

Fix $i=k=0$ and vary $j,l$. The target becomes $\delta_{jl}$, the $d\times d$ identity matrix with ones on the diagonal and zeros elsewhere. Its $d$ columns are independent. A top-bottom term becomes $A(0,j)B(0,l)$. A left-right term becomes $D(j,0)C(0,l)$. Each term has columns proportional to a single vector. It supplies at most one independent direction. Hence $R\ge d$.

When $d\ge3$, choose three different row indices and use one more condition. If $i\ne k$, the entire target slice is zero, so the two groups must cancel entry by entry. Combining this constraint with three identity slices yields the three-index bound $3R\ge4d$. For $d=28$ we have $4d=112$ while $3\times37=111$, so at least 38 terms are necessary.

<details><summary>Derive the three-index bound for side lengths of at least 3</summary>

**Collect the columns.** Fix a row label $i$. Write $A_t(i,j)$ down a column as $j$ varies, one column per term. This gives a matrix $A_i$ with $d$ rows and $r$ columns. Likewise $B_i$ collects $B_t(i,l)$. The matrices $C_i,D_i$ have $d$ rows and $s$ columns and collect $C_t(i,l),D_t(j,i)$ respectively. In $D$ it is the second index that stays fixed.

The superscript $\mathsf T$ exchanges rows and columns. Matrix multiplication sums over the term number $t$. With $I$ the identity matrix, all slice equations read

$$
A_i B_k^{\mathsf T}+D_k C_i^{\mathsf T}=\delta_{ik} I.
$$

Write $a_i,b_i,c_i,d_i$ for the respective ranks, the numbers of independent columns. Set $i=k$. Every column on the right belongs to the sum of the column spaces of $A_i,D_i$. Together these spaces cover all $d$ dimensions. Transpose the equation to get the same result for $B_i,C_i$.

$$
a_i+d_i\ge d,\quad b_i+c_i\ge d.
$$

**Count missing directions.** Let $[A\mid D]$ be the fewest extra directions needed alongside the columns of $D$ to express all columns of $A$. If $D$ spans the horizontal axis and $A$ spans the plane, the count is 1. In reverse it is 0. Starting with $D$, first cover an intermediate matrix $B$, then cover $A$. This proves

$$
[A\mid D]\le [A\mid B]+[B\mid D].
$$

**Use a zero slice for one step.** When $i\ne k$, project every column of the equation onto the space perpendicular to all columns of $D_k$. This removes the $D_k$ term. Let $P$ be the projected $A_i$. Its rank is $[A_i\mid D_k]$ since projection removes precisely the directions already available.

Now $P B_k^{\mathsf T}=0$. The input to $P$ has $r$ dimensions. The columns of $B_k^{\mathsf T}$ span $b_k$ of them, all sent to zero. Complete these directions to a basis. Only $r-b_k$ directions remain to contribute outputs. Project away $A_i$ instead for the second bound.

$$
\begin{aligned}
[A_i\mid D_k]&\le r-b_k,\cr
[D_k\mid A_i]&\le s-c_i.
\end{aligned}
$$

**Chain three steps.** Choose three distinct row labels $i,j,k$. Here $j$ labels the third row since the column indices are already inside the matrices. Going from $D_i$ to $A_i$ requires $d-d_i$ directions because together they cover the space. Take the route $D_i,A_j,D_k,A_i$. In reverse use $A_i,D_j,A_k,D_i$. Each step changes the row label so each uses a zero slice.

$$
\begin{aligned}
d-d_i&\le (r-b_i)+(s-c_j)\cr
&\quad +(r-b_k),\cr
d-a_i&\le (s-c_i)+(r-b_j)\cr
&\quad +(s-c_k).
\end{aligned}
$$

**Combine the counts.** Sum over just these three row labels. Write $P_0=\sum(a_i+d_i)$ and $Q_0=\sum(b_i+c_i)$. Each sum is at least $3d$. Add the two inequalities above. On the right each $b,c$ is subtracted once, giving

$$
2d-a_i-d_i\le 3R-Q_0.
$$

Sum the three choices of starting label. Then transpose the slice equation and exchange $i,k$ to obtain $B_i A_k^{\mathsf T}+C_k D_i^{\mathsf T}=\delta_{ik} I$. Repeating the argument swaps $P_0,Q_0$.

$$
\begin{aligned}
6d-P_0&\le 9R-3Q_0,\cr
6d-Q_0&\le 9R-3P_0.
\end{aligned}
$$

Add and move both sums to the left. Use their lower bounds and divide by 6.

$$
\begin{aligned}
18R&\ge 12d+2(P_0+Q_0)\cr
&\ge 12d+2(6d)=24d,\cr
3R&\ge4d.
\end{aligned}
$$

This excludes smaller budgets. We have no construction here attaining the bound.

</details>

## 5. Can Euclidean geometry give a higher lower bound?

Return to the [unit square in Chapter 5](chapter-05.html). Each diagonal connects a matching pair of indices, has length $\sqrt2$ and carries $n=\log_2 d$ bits. The target costs $2\sqrt2\,n$. At $d=28$, we have $2^4<28<2^5$, so $n$ lies between 4 and 5. This logarithm need not be an integer.

Wire the first $r$ terms together. Two internal points lie on the vertical centerline, separated by $h$ with $0<h\le1$. The middle wire synchronizes the term number. Connect each corner to the closer internal point. The horizontal distance is $1/2$ and the vertical distance is $(1-h)/2$. Each outer wire has length

$$
L=\tfrac12\sqrt{1+(1-h)^2}.
$$

The first group costs at most $4Ln+h\log_2 r$. A quarter turn gives the second bound with $s$ replacing $r$. We want to allow unequal group sizes. By the [Euclidean price theorem](https://mathcommunity.github.io/oai-math-revised/papers/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026/paper.pdf#page=2) and the square’s mean width of 2, a price $H$ corresponds to a spectral value $2^{H/2}$.

[Equation (2.3)](https://mathcommunity.github.io/oai-math-revised/papers/Euclidean-geometry-in-the-asymptotic-spectrum-of-tensors-November-24-2026/paper.pdf#page=10) lets us add the two spectral values for an upper bound. The first contributes at most $2^{2Ln}r^{h/2}$. An empty group contributes zero. Add and divide by the common factor $2^{2Ln}$.

$$
\begin{aligned}
2^{\sqrt2\,n}&\le 2^{2Ln}(r^{h/2}+s^{h/2}),\cr
2^{(\sqrt2-2L)n}&\le r^{h/2}+s^{h/2}.
\end{aligned}
$$

Stop here if you know the two budgets. Given only the total $R$, the right side is largest for an even split. At $h=1$ and $R=10$, splitting into 1 and 9 gives $1+3=4$. Splitting into 5 and 5 gives $2\sqrt5\approx4.47$.

<details><summary>Why does an even split give an upper bound?</summary>

Put $p=h/2$, so $0<p<1$. For positive $x$, the slope of $x^p$ is $p/x^{1-p}$, decreasing with $x$. Transfer a small amount from the larger number to the smaller one. The gain at the smaller number is at least the loss at the larger one. Continue until equal. Continuity at zero includes that endpoint. This is concavity. Allowing fractional halves can only relax the bound.

</details>

Replace the right side by $2(R/2)^{h/2}$. Take base-two logarithms, subtract 1 and multiply by $2/h$.

$$
\begin{aligned}
(\sqrt2-2L)n&\le 1+\tfrac h2\log_2(R/2),\cr
\log_2(R/2)&\ge\frac{(2\sqrt2-4L)n-2}{h}.
\end{aligned}
$$

Call the last right side $b$. Since $R/2\ge2^b$, we have $R\ge2\cdot2^b$. With $d=28,h=0.75$, we get $L\approx0.5154$, $b\approx2.249$ and a bound near $9.51$. Rounding up requires just 10 terms. **At this size the three-index bound of 38 is more useful.**

<details><summary>Can a different middle length beat 38 at size 28?</summary>

No. Here is a simple bound for all these lengths. Put $v=1-h$. Expand the left side to check

$$
\begin{aligned}
5(1+v^2)&-(2+v)^2\cr
&=(2v-1)^2\ge0.
\end{aligned}
$$

Take square roots to get $\sqrt{1+v^2}\ge (2+v)/\sqrt5$. Double and substitute $v=1-h$ to get $4L\ge2(3-h)/\sqrt5$. Insert this lower bound in the subtracted part of $b$.

$$
\begin{aligned}
b&\le 2n/\sqrt5+K/h,\cr
K&=(2\sqrt2-6/\sqrt5)n-2.
\end{aligned}
$$

Since $2.9^2>8$ and $2.25^2>5$, we have $2\sqrt2<2.9$ and $6/\sqrt5>6/2.25>2.6$. Also $0<n<5$, so $K<(2.9-2.6)5-2=-0.5$. Dividing a negative number by $0<h\le1$ can only keep or decrease it. Thus $K/h\le K$. Finally use $4/\sqrt5>4/2.25>1.7$.

$$
\begin{aligned}
b&\le 2n/\sqrt5+K\cr
&=(2\sqrt2-4/\sqrt5)n-2\cr
&<(2.9-1.7)5-2=4.
\end{aligned}
$$

Thus this formula always gives less than $2\cdot2^4=32$. We bounded the strength of the formula. We did not construct a solution with 32 terms.

</details>

## 6. Change the target to several pairs with two global groupings

Take $m$ independently variable image pairs. The target **multiplies** all pair scores. Two scores of 1.5 and 2.25 give a joint score of $1.5\times2.25=3.375$.

For two pairs, distribute the product. Use row labels $i,u$ and column labels $j,v$ for the two images on the first side.

$$
\begin{aligned}
S_1 S_2&=\sum_{i,j,u,v}
X^{(1)}_{ij}X^{(2)}_{uv}\cr
&\qquad \cdot Y^{(1)}_{ij}Y^{(2)}_{uv}.
\end{aligned}
$$

Treat $(i,u)$ as one large row label and $(j,v)$ as one large column label. Each has $28^2$ choices. In general each index becomes an ordered list of $m$ labels, giving side length $d=28^m$. Lighting two chosen pixels per pair still isolates any one coefficient. To be right on all inputs, a fixed linear layer needs the same diagonal conditions.

**Keep the grouping restriction.** Each term separates all $i,j$ from all $k,l$, or all $i,l$ from all $j,k$. Letting each image pair pick its own grouping and multiplying the resulting scores can produce mixed terms outside this model. Repeating one pair would also prevent independent pixel choices. The controls vary the number of pairs and the central length to display lower bounds under the two allowed groupings.

<!-- joint -->

Start at one pair and $h=0.75$ to check 10 against 38. Then hold $h=1/2$ and compare four pairs with five. Now $4L=\sqrt5$, giving

$$
\begin{aligned}
b&=(4\sqrt2-2\sqrt5)\log_2 d-4,\cr
R&\ge d^{4\sqrt2-2\sqrt5}/8.
\end{aligned}
$$

The [bound calculation](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/site/crossing.en.md#L285-L294) uses only the side length and wire length. It allocates no huge table and runs no neural network.

```python
from math import ceil, hypot, log2, sqrt

def bounds(pairs, h):
    d = 28**pairs
    length = hypot(1, 1-h) / 2
    b = ((2*sqrt(2)-4*length)*log2(d)-2)/h
    return d, (4*d+2)//3, ceil(2 * 2**b)

for pairs, h in [(1, 0.75), (4, 0.5), (5, 0.5)]:
    print(pairs, *bounds(pairs, h))
```

The first column counts pairs. The last three count required terms across both groups. Take the highest bound in each row.

| Pairs | Slice | 3 indices | Euclidean |
|---:|---:|---:|---:|
| 1 | 28 | 38 | 10 |
| 4 | 614656 | 819542 | 901174 |
| 5 | 17210368 | 22947158 | 46696356 |

With four pairs the Euclidean bound passes the three-index one. With five, even $d$ terms per group give only 34,420,736 in total, too few. The table rounds floating-point calculations. The exclusion for five pairs has a short exact check.

<details><summary>Verify with integers that d terms per group fail for five pairs</summary>

Since $1414^2<2000000$ and $2237^2>5000000$, we have $\sqrt2>1.414$ and $\sqrt5<2.237$. Hence the exponent exceeds $4(1.414)-2(2.237)=1.182$. Since $6(1.182)=7.092>7$, the exponent is greater than $7/6$.

With five pairs $d=17210368$. Now $16^6=16777216<d$, so $d^{1/6}>16$. Substitute step by step.

$$
R>d^{7/6}/8=d\cdot d^{1/6}/8>2d.
$$

</details>

**Try a budget you can falsify.** Keep four pairs and the two global groupings. Someone proposes 430,000 terms per group. Which bound rejects the proposal?

<details><summary>Check the budget and return to the digit network</summary>

The total of 860,000 clears both slice bounds and falls below the Euclidean bound of 901,174. Raising the total to 910,000 clears all three tests. They leave feasibility undecided. Back at the [digit network](network.html), first ask which inputs the model may see before applying any bound.

</details>
