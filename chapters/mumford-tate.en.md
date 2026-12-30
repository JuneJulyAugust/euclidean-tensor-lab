Label the corners of a square $0,1,2,3$ counterclockwise. Rotate it, then look at it in a mirror. Both operations preserve side lengths. Which makes the labels run clockwise?

This is a small example of comparing two sets of transformations. If distances look the same, what else can reveal a difference? The Mumford–Tate conjecture compares two groups of transformations obtained from two descriptions of a single geometric object.

## 1. Test the two conditions separately

Place the labels at $(1,1),(-1,1),(-1,-1),(1,-1)$ in order. Reassigning them gives $4\times3\times2\times1=24$ arrangements. Squared distance is the sum of the squared horizontal and vertical differences. An edge gives $2^2+0^2=4$ and a diagonal gives $2^2+2^2=8$.

Next consider the turn when walking from $P$ through $Q$ to $R$. Write $u=Q-P$, $v=R-P$. Their parallelogram has signed area

$$
D(u,v)=u_xv_y-u_yv_x.
$$

Try the first three points. Take $P=(1,1)$, $Q=(-1,1)$ and $R=(-1,-1)$. Subtract the horizontal and vertical coordinates separately.

$$
\begin{aligned}
u&=(-1-1,1-1)=(-2,0),\cr
v&=(-1-1,-1-1)=(-2,-2),\cr
D&=(-2)(-2)-0(-2)=4.
\end{aligned}
$$

Reflect the points. Now $u=(2,0)$ and $v=(2,-2)$, giving $D=2(-2)-0(2)=-4$. The squared lengths are still $2^2+0^2=4$ and $2^2+(-2)^2=8$. The squares in the distances erase the signs.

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

The dot product $u_xv_x+u_yv_y$ and signed area $D$ share a useful property. Hold one input fixed and double the other. The result doubles. Replace the other input by a sum of vectors and the results add. Both rules are linear in each input separately. Both groups preserve the dot product, while only the rotations preserve signed area.

Write the two computations as coefficient tables. The rows represent $u_x,u_y$, the columns $v_x,v_y$. Each cell supplies a weight for the product of that pair of coordinates. This two-index coefficient table is the tensor we need here.

$$
M=\begin{pmatrix}1&0\cr0&1\end{pmatrix},
\qquad
D=\begin{pmatrix}0&1\cr-1&0\end{pmatrix}.
$$

The left table keeps $u_xv_x$ and $u_yv_y$, which sum to the dot product. The right keeps $u_xv_y$ and $-u_yv_x$, which sum to the signed area. To compare groups, we can therefore ask whether a particular table gives a value preserved by both.

## 3. Two descriptions of a much richer object

An **abelian variety** is a smooth, connected geometric space defined by polynomial equations in projective space, with algebraic rules for adding and subtracting its points. Addition commutes. Its complex points look topologically like a product of circles. A **number field** $F$ is obtained from the rationals by adjoining finitely many algebraic numbers, for example $\mathbb Q(\sqrt 2)$.

Unroll one circle into a segment from 0 to 1 and identify its endpoints. Measure positions in turns. A full turn returns to zero. There are two ways to record information.

- **Record winding.** A full turn from zero and standing still have the same endpoint. The winding counts are 1 and 0. A product of two circles has two winding directions we can record separately.
- **Record division points.** Which positions doubled return to zero? They are 0 and $1/2$. Which positions multiplied by four do so? They are $0,1/4,2/4,3/4$. Choose one from each level, say $1/2,1/4,1/8,\ldots$. Doubling each point from the next level returns the previous one. This is compatibility.

A point on a circle records a fraction of a turn. For instance $1/4+1/4=1/2$ and $1/2+1/2=1$, back at zero. One circle illustrates winding and division. An abelian variety of complex dimension one already uses two circles topologically. Each has two points that double to zero, giving $2\times2=4$ pairs. The arithmetic side also tracks algebraic relations among their coordinates.

For an abelian variety $A$ defined over such a field, the [Mumford–Tate manuscript](https://github.com/openai/math/blob/main/preprints/The-Mumford-Tate-conjecture-for-abelian-varieties-December-11-2026/build/main.tex#L82-L125) compares two groups of matrices acting on the same space after a change of coefficients.

- **Geometry.** Record the independent ways a loop can wind around the circles and allow rational combinations. This gives the first homology space. Its complex structure and scaling define the Hodge action. The smallest algebraic matrix group over the rationals containing this action after extending to real coefficients is the Mumford–Tate group $\mathrm{MT}(A)$.
- **Arithmetic.** Fix a prime $\ell$. Look at points that become zero when added to themselves $\ell^n$ times, for every $n$. Compatible lists of such points give the Tate module. Symmetries of algebraic numbers that fix $F$ act on it. Taking all polynomial constraints on these matrices gives their algebraic closure in the sense of Zariski. Keep its connected component containing the identity, called $G_\ell$ here.

Try $\ell=2$. On the ordinary number line 9 is farther from 1 than 3 is. In $\mathbb Q_2$, we can divide $9-1=8$ by 2 three times, but $3-1=2$ only once. Here 9 lies closer to 1. In $\mathbb Q_\ell$, integers get closer when higher powers of $\ell$ divide their difference. Put both groups over this field and identify the two spaces by a comparison theorem. Only then can we state the proposed equality.

$$
G_\ell=\mathrm{MT}(A)_{\mathbb Q_\ell}.
$$

This is an equality of algebraic groups for every prime $\ell$. The arithmetic side has already undergone closure and passage to the identity component. The square illustrates the challenge of comparing groups. It proves nothing about this equality.

## 4. Where the proof claim stands

The [December 2026 preprint](https://github.com/openai/math/blob/main/preprints/The-Mumford-Tate-conjecture-for-abelian-varieties-December-11-2026/build/main.tex#L161-L208) presents a proposed proof. One step studies many matrices $u$ transformed simultaneously by $u\mapsto gug^{-1}$. An estimate about periods, derived using arithmetic tensor geometry, lets the authors describe a span of these transformations using rational coefficients. A separate argument selects a tensor whose preserving transformations identify a particular subgroup.

Read $gug^{-1}$ as three steps. Let $g$ swap coordinates and $u$ double the horizontal coordinate. Swapping again undoes a swap, giving $g^{-1}=g$. Apply the maps from right to left to $(2,3)$.

$$
(2,3)\xrightarrow{g^{-1}}(3,2)
\xrightarrow{u}(6,2)\xrightarrow{g}(2,6).
$$

Thus $gug^{-1}$ doubles the vertical coordinate. Let $u$ range over a group $H$. If changing coordinates this way returns exactly the same group $H$, we say $g$ **normalizes** $H$.

[Section 1 of the manuscript](https://github.com/openai/math/blob/main/preprints/The-Mumford-Tate-conjecture-for-abelian-varieties-December-11-2026/build/main.tex#L162-L209) uses three further ingredients.

1. Start with $\ell=2$. Use the rational description to construct a group over the rationals that becomes the arithmetic group over $\mathbb Q_2$. This gives the subgroups on both sides a common description.
2. For selected subgroups $H$, transfer normalization of $H$ by the arithmetic side to normalization by the geometric side. A tensor singles out $H$, and the argument studies its variation with the geometry. The square’s area table illustrates what it means to single out a subgroup.
3. If the geometric side had additional independent directions, the manuscript shows that these would commute with the arithmetic action. It invokes a theorem of Faltings to rule them out. A result of Larsen and Pink then passes from 2 to every prime.

**Verification scope.** [OpenAI’s family 382 notes](https://github.com/openai/math/blob/main/lean/docs/382.md#scope) explicitly exclude Mumford–Tate from that family’s comparison targets. The three steps above describe the proposed argument in the preprint. Our program exhausts the 24 permutations of the square and verifies only that finite example.

## Exercise · Preservation versus normalization

Let $H$ contain the four rotations of a square. Does a reflection $g$ preserve signed area? Does it normalize $H$?

<details><summary>Put a quarter turn between two reflections</summary>

Reflect across the vertical axis to send $(x,y)$ to $(-x,y)$. A counterclockwise quarter turn gives $(-y,-x)$. Reflect again to get $(y,-x)$, a clockwise quarter turn of the original vector. Reversing all rotations returns the same four rotations, so reflection normalizes their group. Section 1 showed that it reverses the sign of area.

</details>
