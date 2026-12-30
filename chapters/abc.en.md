The equations $1+80=81$ and $3+125=128$ use exactly the same prime numbers. In both equations you encounter only $2$, $3$ and $5$ when you factor all three numbers. If someone handed you just that list, could you put an upper bound on the sum?

## 1. Delete repeated factors

The **radical** of a positive integer is the product of its distinct prime factors. In code, imagine multiplying the keys in a dictionary of prime counts and ignoring the counts. The empty product is one, so $\mathrm{rad}(1)=1$.

| Equation | Prime factors | $\mathrm{rad}(abc)$ |
| --- | --- | ---: |
| $1+80=81$ | $1,\ 2^4\cdot5,\ 3^4$ | $30$ |
| $3+125=128$ | $3,\ 5^3,\ 2^7$ | $30$ |

In row one, divide by 2 repeatedly to get $80\to40\to20\to10\to5$. That took four divisions. The remaining 5 is prime. Next $81\to27\to9\to3\to1$ takes four divisions by 3. Keep each prime once to get $2\times5\times3=30$. In row two, $125=5\times5\times5$ and $128=2\times2\times2\times2\times2\times2\times2$. Again we get $3\times5\times2=30$.

One condition matters. We take positive integers $a+b=c$ with $\gcd(a,b)=1$, meaning that no prime divides both addends. A prime dividing $a$ and $c$ would also divide $b=c-a$. So all three pairs are coprime, and we can multiply the three separate radicals to get $R=\mathrm{rad}(abc)$.

## 2. Test a candidate bound exactly

Start with $c\le R^{1+1/5}$. Both examples break this rule, since $30^{1.2}$ is about $59.23$. To compare exactly, raise both sides to the fifth power and use integers. More generally, for a positive integer $q$,

$$
c>R^{1+1/q}\quad\Longleftrightarrow\quad c^q>R^{q+1}.
$$

Both sides are positive, so raising them to a positive integer power preserves order. The exponent on the right becomes $(1+1/q)q=q+1$. At $q=5$ the program compares these numbers.

$$
\begin{aligned}
30^6&=729{,}000{,}000,\cr
81^5&=3{,}486{,}784{,}401,\cr
128^5&=34{,}359{,}738{,}368.
\end{aligned}
$$

The code builds a lookup table of radicals. When it reaches an integer with no smaller prime factor, it has found a prime. It multiplies that prime into each multiple once. The inner search stops halfway because swapping $a$ and $b$ gives the same test.

```python
from math import gcd

limit = 300
q = 5  # epsilon = 1/q
rad = [1] * (limit + 1)
for prime in range(2, limit + 1):
    if rad[prime] == 1:
        for multiple in range(prime, limit + 1, prime):
            rad[multiple] *= prime

hits = []
for c in range(2, limit + 1):
    for a in range(1, c // 2 + 1):
        b = c - a
        if gcd(a, b) != 1:
            continue
        R = rad[a] * rad[b] * rad[c]
        if c**q > R**(q + 1):
            hits.append((a, b, c, R))

print("a b c R")
for row in hits[:10]:
    print(*row)
print("hits:", len(hits))
assert rad[80] == 10 and rad[81] == 3
```

With $c\le300$, six triples pass the strict test. The first is $1+8=9$. Here $9^5=59{,}049$ exceeds $6^6=46{,}656$. These six cases tell us that a multiplier of one is too small.

## 3. Read the quantifiers in the abc conjecture

First choose **any** positive real $\varepsilon$. Then choose **one** constant $K_\varepsilon$ that works for **every** admissible triple, however large.

$$
c\le K_\varepsilon\,R^{1+\varepsilon}.
$$

At $\varepsilon=1/5$, the second opening example alone forces $K_\varepsilon\ge128/30^{1.2}\approx2.161$. No finite sweep tells us that its largest ratio works beyond the search limit. If the prime list is fixed, $R$ is fixed, so the inequality answers the opening question.

[OpenAI's December 2026 manuscript](https://github.com/openai/math/blob/main/preprints/The-abc-conjecture-December-11-2026/build/main.tex#L113-L158) gives an explicit threshold beyond which the multiplier one suffices. The stated threshold involves six nested powers of two. [Family 383's Lean documentation](https://github.com/openai/math/blob/main/lean/docs/383.md#scope) reports the integer bound and, for rational $\varepsilon>0$, an algorithm computing the least multiplier to any precision. Computability gives no assurance that the full search will finish on an ordinary computer. The program here only searches up to the chosen limit.

### Why keep that tiny positive exponent?

For $j=1,2,3,\ldots$ take $m=2^j$ and the coprime sum $1+(3^m-1)=3^m$. We can prove in full that [setting the exponent to exactly 1 fails](https://github.com/openai/math/blob/main/preprints/The-abc-conjecture-December-11-2026/build/main.tex#L151-L157), even with a fixed multiplier.

1. Start with $j=1$, giving $m=2$ and $3^2-1=8=2^3$.
2. Each time $j$ increases by one, $m$ doubles. Factor the difference of squares as $3^{2m}-1=(3^m-1)(3^m+1)$. The last factor is even and supplies at least one more 2.
3. Thus $3^m-1$ contains at least $j+2$ factors of 2. Keeping only one discards at least $j+1$ of them. The other number $3^m$ has radical 3.

$$
\begin{aligned}
R&\le 3(3^m-1)/2^{j+1}\cr
&<3c/2^{j+1},\cr
c/R&>2^{j+1}/3.
\end{aligned}
$$

For the last line multiply the strict inequality by $2^{j+1}$ and divide by $3R$. The right side eventually exceeds any prescribed number. Hence no single $K$ works in $c\le KR$.

## 4. Where does tensor geometry enter?

The [direct proof](https://github.com/openai/math/blob/main/preprints/The-abc-conjecture-December-11-2026/build/main.tex#L552-L631) asks what would happen if violations persisted at many widely separated sizes. Here is one step, with the arithmetic details suppressed. Put one special block $C$ among copies of a background block $U$. With three positions the possibilities are $CUU$, $UCU$ and $UUC$. Each string denotes a tensor product. Only one site initially records which position is special.

There are two meanings of position here. One is a slot $k$ in the string. The other concerns the sites that possess its label. Initially only one site knows $k$. Two other sites share a guess $j$. The ideal test asks whether $j=k$.

| Block order | $j=1$ | $j=2$ | $j=3$ |
|---|---|---|---|
| $CUU$ | 1 | 0 | 0 |
| $UCU$ | 0 | 1 | 0 |
| $UUC$ | 0 | 0 | 1 |

In row two only $j=2$ passes. After that test all three sites carry 2. The difficult part is building this test from arithmetic relations using the allowed linear operations.

Two other sites share a trial position. A carefully constructed linear test ideally keeps only a matching position. Now three sites agree on the same label. After accounting for errors and the cost of supplying the trial label, geometry forces a gain growing like the logarithm of the number of positions. Estimates taken across primes bound the same gain by a constant. The conflict rules out the proposed list. Locating the last possible exception needs an additional [effective argument on the line](https://github.com/openai/math/blob/main/preprints/Vojtas-conjecture-and-strong-Bombieri-Lang-December-11-2026/build/main.tex#L329-L346).

## Exercise · What did the program establish?

Change `q` from 5 to 2. Predict how the hit count should change and explain why zero hits would leave a question open. Then drop the coprimality requirement on paper. Can the same three prime factors support arbitrarily large sums?

<details><summary>Check the reasoning</summary>

The exponent grows from $1.2$ to $1.5$, so fewer triples can exceed the bound. The count falls to zero through 300. A larger triple might still exceed it. For the second question, multiply $1+80=81$ by $2^m$. The radical of the combined product stays 30 and the sum grows without bound. In this case multiplying the three separate radicals would double-count shared primes, so deleting only the greatest-common-divisor check in the code would give the wrong experiment.

</details>

## 5. From finitely many exceptions to one constant

Suppose the deeper argument above has left only finitely many exceptions to $c\le R^{1+\varepsilon}$. Compute $c/R^{1+\varepsilon}$ for every exception and take the maximum of these numbers and 1. Call it $K_\varepsilon$. Ordinary triples have ratio at most 1. Exceptional ones have ratio at most that maximum. These two cases cover every triple with one constant.

<details><summary>Self-check · If the only exceptions were our first two sums, what multiplier would suffice?</summary>

At $\varepsilon=1/5$ both denominators equal $30^{6/5}$. Take the larger numerator 128 to obtain about 2.16105. The program actually finds further exceptions, so these two alone cannot guarantee that this value suffices.

</details>
