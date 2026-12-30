How many products does it take to express a program? Start with four inputs. Write a 0 or a 1 at each corner of a square. Return 1 if both diagonals have matching ends. Return 0 otherwise.

With all four inputs available, two equality checks suffice. Now restrict the inputs to each factor. For instance, let one number depend only on the top two corners and another only on the bottom two. How many such products must we add to get every pattern right? We measure cost by counting these terms.

## 1. Read clockwise

Call the corners $A,B,C,D$ clockwise from the top left. In the first diagram read 0, 1 across the top from left to right, then 0, 1 across the bottom from right to left. Its name is $0101$. Keep the initial zero.

<!-- example: corners -->

In the first pattern $A,C$ both hold 0 and $B,D$ both hold 1, so it passes. Change only $C$ in the second pattern. Now $A=0,C=1$ and it fails. We check two equalities. The two diagonals may carry the same label or different ones.

```python
from itertools import product

patterns = list(product([0, 1], repeat=4))
good = []
for a, b, c, d in patterns:
    if a == c and b == d:
        good.append(f"{a}{b}{c}{d}")
print(len(patterns), good)
```

Each corner doubles the possibilities, giving $2,4,8,16$ in turn. For a passing pattern choose $A,B$ and copy them to $C,D$. That gives $2\times2=4$. The program prints `0000, 0101, 1010, 1111`. The count agrees with enumeration.

We will turn the test into a table of numbers. First learn to retrieve an entry by its position, then list every product two inputs can give. In Chapter 2 the same four-corner table will exchange the rows and columns of a matrix.

## 2. Turn a short list into a formula

Try a lookup with two entries. A corner holding 0 returns 3, and a corner holding 1 returns 7. Write the return values in order as $x=(3,7)$. This list is a **vector**. As in Python, positions start at zero. We have $x_0=3$ and $x_1=7$. In $x_i$, the **index** $i$ tells you which position to read.

One index retrieves one entry. To add both possible return values, write the following sum.

$$
\begin{aligned}
\sum_{i=0}^1 x_i &= x_0+x_1 \cr
&=3+7=10.
\end{aligned}
$$

The Greek capital $\sum$ asks for repeated addition. Start at the 0 below and stop at the 1 above, including both. Python writes `sum(x[i] for i in range(2))`. When an expression gets long, substitute 0 and then 1 for the index.

## 3. What can multiplying two vectors mean?

Use numbers without zeros first, so that multiplying by zero cannot hide a step. Take two vectors $u=(2,3)$ and $v=(5,7)$. Put the first down the left as row labels and the second across the top as column labels. Visit every column of every row.

| Row and column | $v_0=5$ | $v_1=7$ |
|---|---|---|
| $u_0=2$ | $2\times5=10$ | $2\times7=14$ |
| $u_1=3$ | $3\times5=15$ | $3\times7=21$ |

Keep each of the four products in its own cell. The resulting table is the **outer product**, written $u\otimes v$. Call it $P$. Pick $u_i$ for row $i$ and $v_j$ for column $j$. Their intersection is $P_{ij}=u_i v_j$. Writing two quantities side by side means multiplication.

$$
P=u\otimes v=\begin{pmatrix}10&14\cr15&21\end{pmatrix}.
$$

Select 14, then 15. Row 0, column 1 uses $2\times7$. Row 1, column 0 uses $3\times5$.

<!-- example: outer -->

For the **dot product**, use only matching positions, the top-left and bottom-right cells, and add their entries.

$$
\begin{aligned}
u\cdot v &= u_0v_0+u_1v_1 \cr
&=2\times5+3\times7 \cr
&=10+21=31.
\end{aligned}
$$

```python
u = [2, 3]
v = [5, 7]
table = []
for a in u:
    row = []
    for b in v:
        row.append(a * b)
    table.append(row)
dot = sum(a * b for a, b in zip(u, v, strict=True))
print(table)
print(dot)
assert table == [[10, 14], [15, 21]]
assert dot == 31
```

The nested loops vary independently, so all $2\times2=4$ products survive. For the dot product, `zip` advances both lists together. It gives $(2,5)$ and then $(3,7)$. Summing the products returns one number.

<details><summary>Change the length · What if the second vector is (5, 7, 9)?</summary>

The first row gains $2\times9=18$ and the second gains $3\times9=27$. The outer product has two rows and three columns.

$$
\begin{pmatrix}10&14&18\cr15&21&27\end{pmatrix}.
$$

A dot product needs a partner at every position. The 9 has none, so the usual dot product is undefined here. The code uses `strict=True` so a length mismatch raises an error instead of silently skipping 9.

</details>

## 4. Put a 1 in just one cell

Return to two corner values. Give a point only when the first is 0 and the second is 1. Write this ordered pair as $01$. Use $(1,0)$ for the first lookup and $(0,1)$ for the second. The product is 1 only when both lookups return 1.

$$
\begin{pmatrix}
1\times0&1\times1\cr
0\times0&0\times1
\end{pmatrix}
=
\begin{pmatrix}0&1\cr0&0\end{pmatrix}.
$$

Replacing 2, 3, 5 and 7 by switches leaves the outer product procedure unchanged. Name the selectors $u,v$. Cell $(i,j)$ is $(u\otimes v)_{ij}=u_i v_j$. A dot product pairs corresponding entries and adds the products into a single number. An outer product keeps every pairing in its own cell.

Call the selector for position 0 $e_0=(1,0)$ and the selector for position 1 $e_1=(0,1)$. The subscript tells you **where the one goes**. They are standard basis vectors because you can assemble any pair of readings from them.

$$
3e_0+7e_1=(3,0)+(0,7)=(3,7).
$$

In $3e_0$ multiply each entry by 3 to obtain $(3\times1,3\times0)=(3,0)$. Likewise $7e_1=(0,7)$. Add vectors in matching positions, giving $3+0=3$ and $0+7=7$.

<details><summary>Predict the selectors for 10</summary>

Row 1 uses $e_1$ and column 0 uses $e_0$. The first row is zero and the second is $1\times(1,0)=(1,0)$. Substitute these lists in Python and check where the 1 lands.

</details>

Return to the square. One diagonal accepts $00,11$ and rejects $01,10$. Can a single outer product mark both passing pairs at once?
