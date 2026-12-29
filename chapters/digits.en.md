## Exercise · Can a row change sides without losing ink?

Look at the third row of the first handwritten zero. The list `gap` contains the seed 0 full linear model's weights for class 0 minus those for class 2, rounded to five decimals. A positive dot product favors 0. The model divides each pixel count by 16. Predict which shift changes the sign. Run the code, then print `terms` inside the loop to track the pixel with count 15.

```python
row = [0, 3, 15, 2, 0, 11, 8, 0]
gap = [0.47440, -0.11589, 1.00619, 0.70437,
       -1.01261, 0.92437, 0.89403, -0.12964]

left = row[1:] + [0]
right = [0] + row[:-1]
for pixels in (row, left, right):
    terms = [p * w / 16 for p, w in zip(pixels, gap)]
    print(sum(pixels), round(sum(terms), 3))
```

<details><summary>Follow the largest pixel</summary>

All three rows contain 39 marked pixels. The row contributes $+2.092$ to the original score difference, $-0.128$ after a left shift and $+1.272$ after a right shift. Moving left puts the count 15 under weight $-0.11589$ instead of $1.00619$. Its contribution falls from about $+0.943$ to $-0.109$.

This one row now favors 2 over 0. The final prediction also depends on the other seven rows, the biases and all eight remaining classes.

</details>
