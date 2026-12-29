Two addresses store 3 and 7. In Python, `x[1]` reads the 7. How would you read the same number using only multiplication and addition? Compute $3\times0+7\times1$. Turning that calculation into a loop gives you the first sum in the next chapter.

## 1. A subscript is an address

A **bit** has two possible values, 0 and 1. That is enough to choose one of two addresses. We count from zero, as Python does. An ordered list of numbers gives us a **vector** $x=(3,7)$. The small number at the lower right is a subscript. Read $x_0$ as `x[0]` and $x_1$ as `x[1]`. The 1 tells you where to look.

Take a second vector $w=(0,1)$ to give each position a weight. Multiply numbers in matching positions, then add the products. This operation is the **dot product** of the two vectors.

$$
x\cdot w=\sum_{i=0}^{1}x_iw_i=x_0w_0+x_1w_1=7.
$$

Read the sum symbol $\sum$ from the bottom up. Start with $i=0$ and stop after $i=1$. On each visit, add $x_iw_i$ to the running total. Python's `range(2)` gives exactly 0 and 1. Change $w$ to $(1,0)$ to read address 0.

## 2. Read both addresses in one loop

Place two sets of weights side by side, one per column. A rectangular table of numbers like this is called a **matrix**. In the matrix $D$, the entry $D_{ij}$ is in row $i$, column $j$. In Python we write `D[i][j]`.

$$
D=\begin{pmatrix}1&0\cr0&1\end{pmatrix},\qquad
y_j=\sum_{i=0}^{1}x_iD_{ij}.
$$

Hold $j$ at 1. Reading down that column gives $(0,1)$, the very weights that selected 7. Now let the outer loop visit both columns. Before running the code, predict the order in which the four products will appear.

```python
x = [3, 7]
D = [[1, 0],
     [0, 1]]
y = []
for j in range(2):
    total = 0
    for i in range(2):
        term = x[i] * D[i][j]
        print(f"j={j}, i={i}, term={term}")
        total += term
    y.append(total)
print(y)
```

At $j=0$ the loop adds 3 and 0. At $j=1$ it starts again from zero and adds 0 and 7. The output `[3, 7]` reproduces the input. The sum over $i$ leaves $j$ to name an output position. In the next chapter, summing over one of three indices will leave two. Expect a table as the result.

## Exercise · Catch a swapped index

Replace `D` with `[[1, 2], [0, 1]]` and calculate the result by hand. Now change `D[i][j]` to `D[j][i]` inside the loop. Why would the original example fail to catch that change?

<details><summary>Check the terms</summary>

Reading by column gives weights $(2,1)$ for the second output, so $3\times2+7\times1=13$. The result is `[3, 13]`. After the swap, the first row supplies weights $(1,2)$ and the result becomes `[17, 7]`. The original table is symmetric across its main diagonal, so $D_{ij}=D_{ji}$ for every pair. Use an asymmetric table to test the order of the indices.

</details>

## 3. Count the bits in an address

One bit selects between two addresses. Two independent bits can represent $00,01,10,11$. Each extra independent bit doubles the number of choices. Three bits can address eight positions.

The expression $\log_2 q$ asks the reverse question. What power of 2 gives $q$? Since $2^3=8$, we have $\log_2 8=3$. For six positions, $\log_2 6\approx2.585$. If every address must use a binary string of the same length, round up to 3 bits. The geometry formulas ahead keep the exact value of $\log_2 q$.

## 4. Place the addresses in a plane

Give two sites coordinates $A=(1,1)$ and $B=(4,5)$. They differ by 3 horizontally and 4 vertically. The Pythagorean theorem gives the straight-line distance.

$$
d(A,B)=\sqrt{(4-1)^2+(5-1)^2}=5.
$$

In the geometric model in Chapter 2, the cost of sharing one label with $q$ possible values between two sites is $d(A,B)\log_2 q$. Sharing the same eight-way address costs $5\times3=15$. We choose the coordinates for the analysis. The distance 5 carries no units of meters or milliseconds.

```python
from math import ceil, dist, log2

a, b = (1, 1), (4, 5)
for q in (2, 6, 8):
    bits = log2(q)
    print(q, ceil(bits), round(dist(a, b) * bits, 3))
```

The columns give the number of choices, the minimum number of bits in a fixed-length code and the geometric cost. Six and eight addresses both need 3 bits, yet their costs are about 12.925 and 15.

Why keep the fraction? Pick one of three rows and one of five columns independently. Rounding up separately gives $2+3=5$ bits, yet four bits can select any of the 15 cells. The geometric price should agree either way. Multiplying powers of 2 adds their exponents, so $\log_2 3+\log_2 5=\log_2 15$ before rounding.

## Exercise · Predict two changes

Start with $q=8$. If you change only $q$ to 16, does the cost double? Restore $q=8$ and move $B$ to $(7,9)$. What happens now?

<details><summary>Check the predictions</summary>

Since $\log_2 16=4$, the first change gives $5\times4=20$. The second change makes the horizontal and vertical differences 6 and 8. The distance becomes 10, giving $10\times3=30$. Each extra independent bit adds one copy of the distance, here 5. Doubling the distance doubles the whole cost.

</details>
