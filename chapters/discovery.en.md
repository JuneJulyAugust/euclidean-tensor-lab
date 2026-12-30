## Exercise · Which symbols land on the same tick?

Start with a lookup rule. Given two labels $i,j$, add them and take the remainder on division by 8. Thus $(1,2)$ asks for 3 and $(7,2)$ asks for 1. Python writes this remainder operation as `% 8`.

On [renamed seed 1](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/data/discovery_keys.csv#L885), query $(1,2)$ in original coordinates needs first field 3. The model favored 7. To see how those symbols can become hard to separate, divide a circle into eight ticks of $45^\circ$. Starting at zero, move two ticks per symbol. Where do 3 and 7 land? Predict what changes with a five-tick step. Then try all steps from 1 to 7.

```python
def winners(step, i, j):
    ticks = [(step * x) % 8 for x in range(8)]
    goal = (ticks[i] + ticks[j]) % 8
    return [k for k, tick in enumerate(ticks) if tick == goal]

held_out = [(i, j) for i in range(8) for j in range(8)
            if (j - i) % 8 in (0, 1)]
for step in (2, 5):
    unique = sum(winners(step, i, j) == [(i + j) % 8]
                 for i, j in held_out)
    print(step, winners(step, 1, 2), unique, "/", len(held_out))
```

<details><summary>Check the two steps</summary>

At step 2, labels 3 and 7 travel $2\times3=6$ and $2\times7=14$ ticks. Since $14=8+6$, they coincide. Adding 4 to any label adds 8 ticks, one full turn. None of the 16 held-out queries has a unique winner.

At step 5 the labels visit $0,5,2,7,4,1,6,3$, all distinct. All 16 queries work. Any odd step works. To return to zero, step size times move count must contain three factors of 2. An odd step supplies none, so the first return takes eight moves.

The code uses ideal, equally spaced angles. In the fitted model the two symbols were close, so the scores differed slightly. The target got 4.69803 and the rival got 4.69993. Small angular errors can break an ideal tie either way.

</details>
