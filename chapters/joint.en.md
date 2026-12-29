## Exercise · Which number gets an update?

Keep only keys $(0,5)$ and $(2,5)$. The first scores zero. Give the second a shared weight $D(5,2)$ and, only for query $(5,5)$, a private weight $T(5,5,2)$. If training sees only $(3,5)$, which weight can change the loss? Predict what happens when you add $(5,5)$.

```python
from math import exp, log

queries = [(3, 5)]

def loss(private, shared):
    total = 0.0
    for i, j in queries:
        score2 = shared + (private if (i, j) == (5, 5) else 0)
        target = (i + j) % 8
        total += log(1 + exp(score2))
        if target == 2:
            total -= score2
    return total

def slopes():
    h = 0.0001
    a = (loss(h, 0) - loss(-h, 0)) / (2 * h)
    b = (loss(0, h) - loss(0, -h)) / (2 * h)
    print(round(a, 3), round(b, 3))

slopes()
queries.append((5, 5))
slopes()
```

<details><summary>Read the two slopes</summary>

The columns estimate how much the total loss changes per unit increase in the private and shared weights, starting at zero. Query $(3,5)$ wants $k=0$. Its loss ignores the private weight and rises if we favor $k=2$. The slopes are $0$ and $0.5$.

Query $(5,5)$ wants $k=2$. Adding it gives slopes $-0.5$ and $0$. The two examples now pull the shared weight equally in opposite directions. That cancellation depends on the starting scores. The unused private weight had zero slope for a different reason. Its value never entered the first calculation.

</details>
