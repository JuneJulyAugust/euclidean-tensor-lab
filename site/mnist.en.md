<h2 id="pixels">1. Why did this seven score 9.166?</h2>

Select the handwritten 7 in the strip and choose “Full”. This is image 0 in the MNIST test set. Its label is 7, the digit the writer drew. The full linear classifier receives only the $28\times28=784$ pixels. Each ranges from black at 0 to white at 255. Dividing by 255 puts each intensity between 0 and 1.

The linear classifier has a **template** the same size as the image for each digit from 0 to 9. Each entry is a weight. Multiply a pixel’s intensity by its weight to find its contribution to the score. Positive weights add points and negative weights subtract them. Add all 784 contributions and a fixed starting score to get the score for one digit. Start with the template for 7.

Count rows and columns from zero. The first seven rows are black. The first ink appears at row 7, column 6. An orange square marks the selected pixel. Its trained weight is about 0.233001.

$$
\begin{aligned}
84/255&\approx0.329412,\cr
0.329412\times0.233001&\approx0.076753.
\end{aligned}
$$

The row has five more nonzero pixels. Compute all six contributions. The other 22 pixels are black and give zero under every weight. The code uses weights rounded to six decimals. It prints the column, contribution and running total.

```python
pixels = [84, 185, 159, 151, 60, 36]
weights = [0.233001, 0.250724, 0.168809,
           0.257257, 0.232221, 0.255869]
total = 0
for j, (p, w) in enumerate(zip(pixels, weights), start=6):
    term = (p / 255) * w
    total += term
    print(j, round(term, 6), round(total, 6))
```

Using the saved weights gives about 0.607008 from this row and 8.110300 from the rest. A template also has a starting score independent of the pixels, called a **bias**. Here it is about 0.448557. Add the three parts to score digit 7.

$$
\begin{aligned}
0.607008+8.110300&=8.717308,\cr
8.717308+0.448557&=9.165865.
\end{aligned}
$$

To three decimals we get 9.166. Repeat with each of the other nine templates. The runner-up is 3 at about 3.985. The highest score wins, so the prediction is 7. Change 84 to 0 in the code. Only one cell changes, so both the row and the entire score for 7 drop by about 0.076753.

<details><summary>Check the other rows and write the full formula</summary>

Each entry below sums all 28 products for one row. Read them in order from row 8. Row 27 is black and gives the final zero.

```python
rows = [
    2.4305050, 2.1362606, 0.9538054, 0.3818384,
    0.2675577, 0.1821806, 0.5080100, 0.6177555,
    0.3364311, 0.0595198, -0.1645487, -0.1878238,
    -0.1644478, -0.2383109, -0.2889703, -0.2494975,
    0.3183374, 0.8591468, 0.3525506, 0.0,
]
print(round(sum(rows), 6))
```

Let $d$ be a candidate digit and $b_d$ its bias. Write $p_{ij}$ for the raw pixel at row $i$, column $j$ and $W_{dij}$ for the matching weight of digit $d$. The inner sum moves left to right within a row. The outer sum adds the rows top to bottom to give score $s_d$.

$$
s_d=b_d+\sum_{i=0}^{27}\sum_{j=0}^{27}
\frac{p_{ij}}{255}W_{dij}.
$$

[Download the pixels and weights](data/mnist.json). Find test image `index=0` and model `id=dense`. In row order, pixel position is `28*i+j` and template weight position is `784*d+28*i+j`.

</details>

<h2 id="rank">2. What do the rank limits 1, 4 and 8 restrict?</h2>

A full template assigns a separate weight to each pixel. It has $28\times28=784$ weights plus one starting score. For ten digits that gives $10\times(784+1)=7850$ numbers to learn. These adjustable numbers are the **parameters**.

**The image stays $28\times28$.** With Rank ≤4 the model still scores all 784 locations for digit 7. Four pairs of vectors generate the weights for that digit. Each of the ten candidates gets its own four pairs. Flattening each template into one row and stacking the rows makes a $10\times784$ matrix. Its rank is a separate question.

### 2.1 Start with just four cells

Try a two-by-two example. Give the rows weights $u=(2,3)$ and the columns weights $v=(1,-1)$. In each cell multiply its row weight by its column weight. This is the **outer product** of two vectors.

$$
\begin{pmatrix}
2\times1&2\times(-1)\cr
3\times1&3\times(-1)
\end{pmatrix}
=
\begin{pmatrix}2&-2\cr3&-3\end{pmatrix}.
$$

The second row is a multiple of $v$. So is the first. Both can point along only one direction. The number of independent row directions is the matrix **rank**. One outer product has rank at most 1. If every entry of $u$ is zero, the whole table is zero and its rank is 0.

Suppose the two diagonal cells should score one and the other two zero. Can one outer product do it? No multiple of the first row $(1,0)$ gives the second row $(0,1)$. Two terms suffice.

$$
\begin{pmatrix}1&0\cr0&0\end{pmatrix}
+
\begin{pmatrix}0&0\cr0&1\end{pmatrix}
=
\begin{pmatrix}1&0\cr0&1\end{pmatrix}.
$$

Which vectors give each term? Use $(1,0)$ for both rows and columns in the first term and $(0,1)$ for both in the second. Run this code, then keep only the first pair.

```python
pairs = [([1, 0], [1, 0]), ([0, 1], [0, 1])]
for i in range(2):
    row = []
    for j in range(2):
        weight = sum(u[i] * v[j] for u, v in pairs)
        row.append(weight)
    print(row)
```

**Do two terms force rank 2?** Replace the second term with a copy of the first. Their sum has a 2 in the top left and zeros everywhere else. Just one outer product with row weights $(2,0)$ and column weights $(1,0)$ makes this table. Its rank is 1. The limit counts how many terms we allow. Rank counts the minimum needed.

### 2.2 From four cells to a real template

Back at $28\times28$, let $r$ count the pairs of vectors, $i$ select a row, $j$ a column and $u_k,v_k$ the pair numbered $k$. Each weight adds up $r$ products.

$$
W_{ij}=\sum_{k=1}^{r}u_k[i]v_k[j].
$$

Each pair uses $28+28=56$ numbers. Include a starting score for each of ten digits and the total is $10(56r+1)$. For $r=1$ we get 570 parameters, for $r=4$ we get $10(224+1)=2250$, and for $r=8$ we get $10(448+1)=4490$. We train each model from scratch.

Return to row 7, column 6 of test image 0. Switch from Full to Rank ≤1. For digit 7 the model learned a row weight near 0.352947 and a column weight near 0.351982. Multiply them, then multiply by the same brightness as before.

$$
\begin{aligned}
0.352947\times0.351982&\approx0.124231,\cr
(84/255)\times0.124231&\approx0.040923.
\end{aligned}
$$

Expand the row calculation beneath the image. This pixel's contribution drops from about 0.076753 to 0.040923. Many other weights and the bias change too. Both models still predict 7. To tell which method gets more answers right we need to check the entire test set.

Why is the rank at most $r$? Fix row $i$. Term 1 supplies the entire row $u_1[i]v_1$. Term 2 supplies $u_2[i]v_2$. Continue adding through term $r$. Changing rows only changes the multipliers. The same $r$ vectors can build every row, so at most $r$ row directions are independent.

### 2.3 How many points does term 2 give this seven?

Select the original [seven](#try). The controls below let you choose the model and candidate digit separately. Choose Rank ≤4, digit 7, term 2, row 7 and column 6. Each strip contains 28 numbers. Pick entry 7 from the first and entry 6 from the second. Both are negative, so the product is positive.

$$
\begin{aligned}
(-0.140511)(-0.389330)&\approx0.054705, \cr
(84/255)\times0.054705&\approx0.01802.
\end{aligned}
$$

That covers one pixel. Using unrounded weights, term 2 contributes about 2.358582 points across the image. Term 1 already took the score from a bias of 0.432114 to about 3.601353. Adding term 2 gives about 5.959935. Select term 4 and the running sum should match the map for all terms.

<!-- factors -->

**Find a negative contribution.** Keep the original seven and candidate digit 7. Switch to Rank ≤8. Compare the last two running scores. Term 8 adds about $-0.171061$, bringing 10.404116 down to 10.233055. We show the terms in storage order. Training adjusts them together. Keeping the first four can give a different score from training a four-term model separately.

### 2.4 Does storing fewer numbers save multiplications?

Count multiplications for one candidate digit on one image, with brightness already divided by 255. A full template takes one multiplication per cell, or 784. Four pairs of vectors store only $4\times56=224$ weights. Both models also store one bias.

Rebuilding all the weights for each image as this page does takes four multiplications per cell, plus one to multiply the combined weight by brightness. That makes $784\times(4+1)=3920$ multiplications. Once training ends, we could expand the template once and reuse it. That brings the count back to 784 per image while storing 784 expanded weights. The parameter count alone cannot tell us the running time.

**Make a prediction.** Adding a pair of zero vectors preserves a template, so increasing the term limit can only expand the set of possible templates or leave it unchanged. All classifiers train for five passes and use the same held-out test images. Must greater capacity improve test accuracy? Predict the ordering before reading section 5.

<h2 id="convolution">3. Slide a small window across the image</h2>

A template gives ink at a particular location one fixed weight. To find the same short vertical stroke in different places, slide a small table across the image and reuse its weights at each location. That table is a **convolution kernel**.

Shrink the input $X$ to two rows and three columns. Use a two-by-two kernel $K$ with zero starting score.

$$
X=\begin{pmatrix}0&1&0\cr0&1&0\end{pmatrix},
\quad K=\begin{pmatrix}1&-1\cr1&-1\end{pmatrix}.
$$

1. Cover the left two columns. The first row contributes $0\times1+1\times(-1)=-1$ and the second contributes $-1$, giving $-2$.
2. Move one column right. Each row gives $1\times1+0\times(-1)=1$, totaling $1+1=2$. This kernel responds positively to an edge with light on the left and dark on the right.
3. Replace negatives by zero and keep positives. This rectified linear unit is written $\mathrm{ReLU}(x)=\max(0,x)$. The two outputs become $0,2$. Keep the larger one, 2. Taking a local maximum is called **max pooling**.

Negate the input. The two scores become $2,-2$, rectification gives $2,0$ and pooling still gives 2. A linear function must negate its output when its input changes sign. This counterexample shows where nonlinearity enters.

<details><summary>How does the trained convolutional network turn 784 numbers into ten scores?</summary>

Both convolutional layers learn their kernel weights and starting scores from data. Windows advance one cell at a time with no padding.

1. The first layer uses eight $5\times5$ kernels. The top left can start at 0 through $28-5=23$, giving 24 positions in each direction. This produces eight $24\times24$ tables. There are $8(5\times5+1)=208$ parameters.
2. Rectify each entry, then keep the maximum in each disjoint $2\times2$ block. Halving each side gives eight $12\times12$ tables.
3. Each kernel in the second layer sees all eight tables, taking $3\times3$ entries from each. The output side is $12-3+1=10$. Sixteen kernels use $16(8\times3\times3+1)=1168$ parameters.
4. Rectify and pool again to get sixteen $5\times5$ tables. Reading them in order gives $16\times5\times5=400$ numbers. Ten outputs each use 400 weights and a starting score, giving $10(400+1)=4010$ parameters.

The total is $208+1168+4010=5386$. Reusing weights across windows means a model with fewer parameters can still need more multiplications.

</details>

<h2 id="training">4. How does the answer change the weights?</h2>

Compare just 7 and 1. The label is 7. Both start at score 0. For each score $s$, compute $e^s$ and divide by the sum of both terms. Here $e$ is about 2.71828. This transformation is called softmax. Both terms are $e^0=1$, so the correct answer receives $1/(1+1)=1/2$.

Training uses the share $p$ assigned to the label to compute a loss $-\ln p$. The logarithm $\ln p$ asks what power of $e$ gives $p$. A larger share for the label means a smaller loss. This is **cross-entropy loss** for one correct class.

Imagine a single pixel of brightness 1 with weight $w$ for digit 7. Hold every other term at 0, so digit 7 scores $1\times w=w$. Should we increase or decrease $w$ to reduce the loss?

```python
from math import exp, log

def loss(w):
    p = exp(w) / (exp(w) + 1)
    return -log(p)

h = 0.001
slope = (loss(h) - loss(-h)) / (2 * h)
w = 0 - 0.1 * slope
print(round(slope, 4), round(w, 4))
print(round(loss(0), 4), round(loss(w), 4))
```

The trial points are $0.001-(-0.001)=0.002$ apart. Divide the loss difference by this distance to estimate a slope of $-0.5$. A downhill step with coefficient 0.1 gives weight $0-0.1(-0.5)=0.05$. Loss falls from about 0.6931 to 0.6685.

Actual training compares ten scores and averages the loss over a batch of images. The software follows operations backward to compute loss slopes for all parameters. These slopes form the **gradient**. The Adam update uses weighted averages of recent gradients and their squares to adjust step sizes separately. The single step above illustrates the direction of change.

<h2 id="results">5. Which predictions survive the test?</h2>

MNIST provides 60,000 labeled training images and 10,000 separate test images. Each of the five models sees five shuffled passes through the training set. With batches of up to 256, the first 234 batches use $234\times256=59904$ images. The remaining $60000-59904=96$ form the last batch. That gives 235 updates per pass and $235\times5=1175$ in total.

Each model trains from scratch three times. Seeds 0, 1 and 2 set initialization and data order. A given seed gives every model the same batches. Weight structure and initial values vary by model. The learning rate is 0.003. There are no rotations or shifts of training images. We evaluate the final weights of each run.

In [run 0 of the full template](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/data/mnist_runs.csv#L11), 9,245 answers were right and $10000-9245=755$ were wrong. Accuracy is $9245/10000=92.45\%$. Over three runs the correct counts sum to $9245+9243+9257=27745$. Each run uses the same images. The denominator is $3\times10000=30000$ decisions, giving mean accuracy about 92.48%.

| Model | Learned values | Correct per 10,000, seeds 0, 1, 2 | Mean accuracy |
|---|---|---|---|
| Rank ≤ 1 | 570 | 8,449 / 8,632 / 8,475 | 85.19% |
| Rank ≤ 4 | 2,250 | 9,205 / 9,204 / 9,200 | 92.03% |
| Rank ≤ 8 | 4,490 | 9,214 / 9,229 / 9,227 | 92.23% |
| Full | 7,850 | 9,245 / 9,243 / 9,257 | 92.48% |
| Conv | 5,386 | 9,830 / 9,852 / 9,861 | 98.48% |

**What did the rank constraint cost?** Correct counts rose in each run as the rank limit increased from 1 to 4 to 8. Rank at most 4 saved $7850-2250=5600$ parameters compared with full templates and gave up about $92.48-92.03=0.45$ percentage points of mean accuracy. Three runs cannot guarantee this ordering under other training settings.

**Does the convolutional model always do better?** Try the [two disagreements](#try). On test image 33, counting from zero, the label is 4. Full templates say 6, convolution says 4. On image 62 the label is 9. Full templates say 9, convolution says 5. These two examples were selected for disagreement. Use the full test set to estimate accuracy. The convolutional model changes windows, weight sharing, nonlinearities and parameter count together. The comparison cannot isolate their individual effects.

For seed 0, compare [both predictions for each image](data/mnist_predictions.csv) against its label. Of 10,000 test images, only the convolutional network was right on 634, and only the full linear classifier was right on 49. The difference is $634-49=585$. The linear classifier recognized 9,245 images and the convolutional network $9245+585=9830$. Overall accuracy alone hides the 49 new errors.

**Where does the mathematics stop?** Constraining the matrix rank of each template gives a parameter count directly. Euclidean tensor geometry studies feasibility under local linear maps. This experiment sets up no such tensor conversion. The accuracies come from training and cannot be read off a geometric cost formula.

[Research question · Which decisions change when we compress trained weights?](research.html)

[Training code](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/mnist.py#L38-L126) · [Reproduction instructions](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/mnist.md) · [All 15 runs](data/mnist_runs.csv) · [Per-image predictions](data/mnist_predictions.csv)

[How do 64 neurons recognize a 7?](network.html) · [Two images a network cannot distinguish](bounds.html) · [How does a Transformer read the same 7?](attention.html)

[MNIST](https://keras.io/api/datasets/mnist/) © Yann LeCun & Corinna Cortes · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The images derive from NIST datasets. Original samples retain their pixel values. Edits affect only the browser copy.
