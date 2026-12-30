## Exercise · When does a tie help?

Each of two labels can range from 0 through 7, giving $8\times8=64$ candidate keys. For query $(i,j)$ keep the second label and take the remainder of $i+j$ divided by 8 for the first. Renaming reassigns symbols. Decode them before checking the target.

For query $(1,2)$ in the original numbering, the [model trained with seed 1 and renaming 2026](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/data/renaming.json#L527-L550) gives the target $(3,2)$ a higher score than 62 rivals. Only $(7,2)$ beats it. Draw seven distinct rivals at random. What fraction of draws does the target win?

Now lower the strongest rival’s score until it ties the target. Predict the result if ties count as losses, then if the smaller of two randomly assigned values wins. Run the cell and change `draws` to 3. The function `comb(n, k)` counts ways to pick $k$ different items from $n$.

```python
from fractions import Fraction
from math import comb

draws = 7
total = comb(63, draws)
absent = comb(62, draws)
present = comb(62, draws - 1)
assert absent + present == total

strict = Fraction(absent, total)
with_tie = strict + Fraction(present, 2 * total)
print("stronger rival", strict)
print("tied rival, strict", strict)
print("tied rival, random values", with_tie)
```

<details><summary>Why the two tie rules differ</summary>

Split the draws into two cases. Without the strongest rival, choose seven of the other 62. With that rival, choose six more from the other 62. These counts give `absent` and `present`.

The special rival appears in $7/63=1/9$ of draws. The target wins the other $8/9$. Turning the rival into a tie leaves the strict rate at $8/9$. With distinct random values, the target wins half of the ties, raising its rate to $8/9+1/18=17/18$.

With three draws the special rival appears with probability $3/63=1/21$. The strict win rate is $20/21$. A fair tie break raises it to $20/21+1/42=41/42$.

The tied score is a thought experiment. The fitted scores were 4.69803 and 4.69993. If all seven rivals must match the second field, $(7,2)$ always appears. With the fitted scores, the target then loses every time.

</details>
