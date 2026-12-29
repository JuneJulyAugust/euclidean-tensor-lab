## Exercise · What value do seven neighbors force?

At 75% exposure, take rows 0 and 3, columns 2 and 3, and slices 0 and 7 of the seed 0 table. Seven entries are visible. The missing one is $(0,2,0)$. Suppose the score is $A(i,j)+B(i,k)+C(j,k)$. Subtract columns to cancel $B$, then subtract rows to cancel $C$. Only $A$ remains, so both slices must give the same result. Change `guess` until the two printed numbers agree. Then compare your guess with the hidden value.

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

The first number is `guess` minus 4. The second is $-3$, so the missing entry would have to be 1. Its actual value is $-0.5$. No sum of these three pair tables can fit all eight entries exactly.

This calculation assumes the model matches the seven visible entries perfectly. Training minimizes error across many entries and can compromise on those seven. The trained model can therefore predict a different number here.

</details>
