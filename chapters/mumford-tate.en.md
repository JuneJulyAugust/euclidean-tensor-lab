Number the corners of a square $0,1,2,3$ in counterclockwise order. There are $4\times3\times2\times1=24$ ways to relabel them. How many preserve every distance? How many also keep $0,1,2$ in counterclockwise order?

## 1. Test the two conditions separately

Use coordinates $(1,1),(-1,1),(-1,-1),(1,-1)$. Squared distances avoid square roots. A side has squared length 4 and a diagonal has squared length 8. To check the direction of a turn from $P$ through $Q$ to $R$, set $u=Q-P$ and $v=R-P$. Compute the signed area of their parallelogram.

$$
D(u,v)=u_xv_y-u_yv_x.
$$

A positive value means a left turn. Reflection across a vertical line negates both horizontal coordinates and flips the sign of $D$.

```python
from itertools import combinations, permutations

points = ((1, 1), (-1, 1), (-1, -1), (1, -1))

def distance2(p, q):
    return sum((x - y)**2 for x, y in zip(p, q))

def turn(p, q, r):
    x, y = p
    return (q[0]-x)*(r[1]-y) - (q[1]-y)*(r[0]-x)

kept = []
for image in permutations(points):
    if all(distance2(points[i], points[j]) == distance2(image[i], image[j])
           for i, j in combinations(range(4), 2)):
        kept.append(turn(*image[:3]))
print(len(kept), kept.count(4), kept.count(-4))
```

Eight relabelings preserve all distances. Choose the image of corner 0 in four ways, then choose either neighbor as the image of 1. The opposite corners are forced. Only four choices preserve the turn. The other four reflect the square.

## 2. How a tensor detects a symmetry

A **symmetry group** is a collection of reversible transformations that contains the identity and is closed under composition and inverses. An **invariant** is something unchanged by every transformation in that group.

The dot product $u_xv_x+u_yv_y$ and the signed area $D$ are each linear in one input when the other stays fixed. Their coefficients fit into two-index tensors. Both groups preserve the dot product. The area tensor distinguishes them. Matching one invariant can miss a genuine difference in symmetry.

## 3. Two descriptions of a much richer object

An **abelian variety** is a smooth, connected geometric space defined by polynomial equations in projective space, with algebraic rules for adding and subtracting its points. Addition commutes. Its complex points look topologically like a product of circles. A **number field** $F$ is obtained from the rationals by adjoining finitely many algebraic numbers, for example $\mathbb Q(\sqrt 2)$.

For an abelian variety $A$ defined over such a field, the [Mumford–Tate manuscript](https://github.com/openai/math/blob/main/preprints/The-Mumford-Tate-conjecture-for-abelian-varieties-December-11-2026/build/main.tex#L82-L125) compares two groups of matrices acting on the same space after a change of coefficients.

- **Geometry.** Record the independent ways a loop can wind around the circles and allow rational combinations. This gives the first homology space. Its complex structure and scaling define the Hodge action. The smallest algebraic matrix group over the rationals containing this action after extending to real coefficients is the Mumford–Tate group $\mathrm{MT}(A)$.
- **Arithmetic.** Fix a prime $\ell$. Look at points that become zero when added to themselves $\ell^n$ times, for every $n$. Compatible lists of such points give the Tate module. Symmetries of algebraic numbers that fix $F$ act on it. Taking all polynomial constraints on these matrices gives their algebraic closure in the sense of Zariski. Keep its connected component containing the identity, called $G_\ell$ here.

The field $\mathbb Q_\ell$ measures closeness through divisibility by powers of $\ell$. Two integers are close when their difference is divisible by a high power. Expressing both groups over this field lets the proposed equality make sense.

$$
G_\ell=\mathrm{MT}(A)_{\mathbb Q_\ell}.
$$

This is an equality of algebraic groups for every prime $\ell$. The arithmetic side has already undergone closure and passage to the identity component. The square illustrates the challenge of comparing groups. It proves nothing about this equality.

## 4. Where the proof claim stands

The [December 2026 preprint](https://github.com/openai/math/blob/main/preprints/The-Mumford-Tate-conjecture-for-abelian-varieties-December-11-2026/build/main.tex#L161-L208) presents a proof. One step studies many matrices $u$ transformed simultaneously by $u\mapsto gug^{-1}$. An estimate about periods, derived using arithmetic tensor geometry, lets the authors describe a span of these transformations using rational coefficients. A separate argument selects a tensor whose preserving transformations identify a particular subgroup.

**Verification boundary, 29 December 2026.** The [family 382 catalogue](https://github.com/openai/math/blob/main/lean/docs/382.md#scope) explicitly excludes the Mumford–Tate conjecture from its Lean comparison targets. The manuscript's claim and the catalogue's formalized results have different scopes.

## Exercise · Can a model tell left from right?

A classifier receives only the three pairwise distances of an ordered triangle. The label is the sign of its turn. The dataset contains a triangle and its mirror image equally often, with the order of vertices retained. Can a deeper model exceed 50% accuracy on this pair?

<details><summary>Compare the two inputs</summary>

The distance vectors are identical and the labels are opposite. A deterministic model must return the same prediction twice. Adding a signed area feature separates the pair. If the task should ignore reflections, that extra information may be undesirable. Which symmetry to preserve depends on the label.

</details>
