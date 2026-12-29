In one minute, two traffic cameras count 3 cars and 7 cars. The operator wants the reading from camera 1. You would write `x[1]`. The display has a curious limitation. It can multiply each input by a number and add the results. What two multipliers will make the display read 7?

## 1. Which number is the address?

Number the cameras from zero, just as you would in Python. The readings in camera order form a list of numbers called a **vector**. Give this particular record the name $x$ and write $x=(3,7)$.

| Camera | Python lookup | In math | Cars |
|---|---|---|---|
| 0 | `x[0]` | $x_0$ | 3 |
| 1 | `x[1]` | $x_1$ | 7 |

Put your finger on the 1 at the start of the second row and read across. The small 1 in $x_1$ is a **subscript**. It tells you where to look. The value there is 7. In another minute the same camera might count 9 cars. The value of $x_1$ would change while the address stayed 1.

Let $i$ stand for the address you are visiting. When $i=0$, read $x_i$ as $x_0=3$. When $i=1$, the same expression reads $x_1=7$.

## 2. Select a reading by multiplication

Multiplying by zero discards an input. Multiplying by one keeps it. To discard 3 and keep 7, give input 0 a multiplier of 0 and input 1 a multiplier of 1. These multipliers are **weights**. In camera order they form $w=(0,1)$.

| $i$ | Reading $x_i$ | Weight $w_i$ | Term $x_i w_i$ | Total |
|---|---|---|---|---|
| 0 | 3 | 0 | $3\times0=0$ | $0+0=0$ |
| 1 | 7 | 1 | $7\times1=7$ | $0+7=7$ |

Writing two numbers side by side in algebra means multiplication. So $x_iw_i$ means `x[i] * w[i]`. Multiply matching entries and add the products. This whole operation is the **dot product**, written with a centered dot.

$$
\begin{aligned}
x\cdot w &= x_0w_0+x_1w_1 \cr
&= 3\times0+7\times1 \cr
&=0+7=7.
\end{aligned}
$$

Replace 3 and 7 by any two readings. You still get $x_0\times0+x_1\times1=0+x_1=x_1$. These weights will work tomorrow as well.

## 3. Read a sum as a loop

Run the code. Each line prints the current address, the product and the new total. Check columns one, four and five of the table.

```python
x = [3, 7]
w = [0, 1]
total = 0
for i in range(2):
    term = x[i] * w[i]
    total += term
    print(i, term, total)
assert total == x[1]
```

Writing out every multiplication gets tedious with more inputs. A capital Greek sigma, $\sum$, abbreviates the loop.

$$
\sum_{i=0}^{1}x_iw_i=x_0w_0+x_1w_1.
$$

1. Set the running total to zero. The sigma asks you to add terms.
2. Read $i=0$ underneath. Start at position 0.
3. Read $x_iw_i$ on the right. Multiply and add this term to the total.
4. Increase $i$ by one. The 1 on top is the last index to include, so do the work for $i=1$ too. Python's `range(2)` stops just before 2.

<details><summary>Predict before editing. What would weights (1, 1) display?</summary>

The terms are $3\times1=3$ and $7\times1=7$. Their sum is $3+7=10$. The screen now adds camera readings. If cars can pass both cameras, ten need not count distinct vehicles. Change the last line to `assert total == 10` before running.

</details>

## 4. Run two displays at once

The operator adds a second screen. Screen 0 needs weights $(1,0)$ to read camera 0. Screen 1 needs $(0,1)$ to read camera 1. Write each pair as a column. The resulting rectangular table of numbers is a **matrix**.

| Input row $i$ | Screen column $j=0$ | Screen column $j=1$ |
|---|---|---|
| 0 | 1 | 0 |
| 1 | 0 | 1 |

Call this table $D$. For $D_{ij}$, find row $i$, then column $j$. This is `D[i][j]`. For example, $D_{01}$ is the zero at the top right. Use $y_j$ for the reading on screen $j$.

Holding the screen number fixed selects a column of weights. Replace the previous $w_i$ by the entry $D_{ij}$ in that column.

$$
y_j=\sum_{i=0}^{1}x_iD_{ij}.
$$

$$
\begin{aligned}
y_0 &= x_0D_{00}+x_1D_{10} \cr
&=3\times1+7\times0=3+0=3, \cr
y_1 &= x_0D_{01}+x_1D_{11} \cr
&=3\times0+7\times1=0+7=7.
\end{aligned}
$$

```python
x = [3, 7]
D = [[1, 0],
     [0, 1]]
y = []
for j in range(2):
    total = 0
    for i in range(2):
        total += x[i] * D[i][j]
    y.append(total)
print(y)
```

The outer loop picks a screen. The inner loop visits both cameras. Reset the total for each screen or the second will inherit 3 from the first. Once the inner loop finishes, $i$ has done its job. You still need $j$ to say where the result goes. The final list is `[3, 7]`.

## 5. Catch a swapped index

Both screens look right. Would you notice if a programmer reversed the indices in `D[i][j]`? Replace the table with `[[1, 2], [0, 1]]`. Compute the columns by hand, then swap the indices in the code.

<details><summary>Check all four outputs</summary>

Reading columns gives $(1,0)$, then $(2,1)$.

$$
\begin{aligned}
y_0&=3\times1+7\times0=3, \cr
y_1&=3\times2+7\times1=6+7=13.
\end{aligned}
$$

Swapping the indices fixes a row each time. Row 0 is $(1,2)$ and row 1 is $(0,1)$.

$$
\begin{aligned}
y_0&=3\times1+7\times2=3+14=17, \cr
y_1&=3\times0+7\times1=0+7=7.
\end{aligned}
$$

The original table is symmetric about its diagonal from top left to bottom right. Swapping rows and columns leaves every entry unchanged, hiding the bug.

</details>

You can now explain why the display reads 7. The next shift needs to display and archive a reading together. How could a program reject a pair if the screen and the archive chose different cameras? Take that question into Chapter 1.
