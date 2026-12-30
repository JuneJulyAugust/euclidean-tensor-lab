## Exercise · What value do seven neighbors force?

Picture a stack of sheets of graph paper. Entry $(i,j,k)$ lies in row $i$, column $j$ of sheet $k$, with all indices starting at zero. Two rows, two columns and two sheets give $2\times2\times2=8$ entries.

In the [synthetic table experiment](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/completion.md), seed 0 fixes the random table and 75% of each sheet is visible. Take rows 0 and 3, columns 2 and 3, and sheets 0 and 7. Only $(0,2,0)$ is missing from these eight entries.

Try adding three smaller tables. $A(i,j)$ sees just the row and column, $B(i,k)$ the row and sheet, and $C(j,k)$ the column and sheet. Subtract right from left in each row to cancel $B$. Subtract the lower difference from the upper one to cancel $C$. Only $A$ remains, and it ignores the sheet number. Change `guess` until both sheets give the same result.

```python
def contrast(block):
    top, bottom = block
    return (top[0] - top[1]) - (bottom[0] - bottom[1])

guess = 0.0
slice_0 = [[guess, 2.0], [0.5, -1.5]]
slice_7 = [[-0.5, 1.0], [0.5, -1.0]]
print(contrast(slice_0), contrast(slice_7))
```

<details><summary>Compare the forced value with the target</summary>

Write $x$ for the missing entry. On sheet 0, the bottom difference is $0.5-(-1.5)=2$, giving $(x-2)-2=x-4$. On sheet 7, the top difference is $-1.5$ and the bottom difference is $1.5$, giving $-3$. Add 4 to both sides of $x-4=-3$ to get $x=1$.

The hidden value is $-0.5$. That puts sheet 0 at $-4.5$, a full $1.5$ below sheet 7. This one contradiction rules out an exact fit by a sum of three pair tables.

This calculation assumes the model matches the seven visible entries perfectly. Training minimizes error across many entries and can compromise on those seven. The trained model can therefore predict a different number here.

</details>
