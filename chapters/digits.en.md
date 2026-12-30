## Exercise · Can a row change sides without losing ink?

This [archived exercise](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/data/optdigits/README.md) uses a different handwritten digit dataset. Each image has $8\times8$ blocks. One block contains $4\times4=16$ pixels, so a count of 15 means 15 of those 16 pixels carry ink.

Take the third row of the first zero. The linear model trained with seed 0 assigns a weight to each block for each class. Subtract the weights for digit 2 from those for digit 0 and round to five decimals to get `gap`. Divide each count by 16, multiply by the matching weight difference and add. That sum is the dot product of the two lists. A positive result favors 0.

Both ends of the row are empty, so shifting one place in either direction preserves all the ink. Which shift changes the sign? Run the code, then add `print(terms)` inside the loop to follow the block with count 15.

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

The counts always sum to $3+15+2+11+8=39$. The contributions to the gap between 0 and 2 are $+2.092$, $-0.128$ and $+1.272$ points in order. Shifting left moves the count of 15 from the third position to the second. Its contribution changes from $15\times1.00619/16\approx0.943$ to $15\times(-0.11589)/16\approx-0.109$.

This one row now favors 2 over 0. The final prediction also depends on the other seven rows, the biases and all eight remaining classes.

</details>
