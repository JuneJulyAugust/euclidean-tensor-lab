## Exercise · Which symbols land on the same tick?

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

With step 2, both 3 and 7 land on tick 6. After four symbols the pattern repeats. Every target has a rival at the same tick, so none of the 16 held-out queries has a unique winner. Step 5 visits all eight ticks and wins all 16. Every odd step works because it takes eight moves to get back to zero.

The code uses ideal, equally spaced angles. In the fitted model the two symbols were close, so the scores differed slightly. The target got 4.69803 and the rival got 4.69993. Small angular errors can break an ideal tie either way.

</details>
