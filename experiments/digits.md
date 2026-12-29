# Can a smaller template recognize a shifted digit?

[中文](digits.zh.md) · [All trial scores](../data/digits_runs.csv) · [Examples and weights](../data/digits.json)

On 1,797 handwritten digits from writers held out of training, limiting each class template to rank at most two used 330 trainable numbers and reached 92.38% mean accuracy across five seeds. A full linear classifier used 650 and reached 93.46%. Moving the image left by one column dropped both below 45%. Training with shifts recovered much of the loss for the three architectures tested with augmentation.

## 1. Move a zero

Take the [first test digit](../data/optdigits/optdigits.tes#L1), a zero. Its leftmost column is blank. Moving it left one column preserves every stroke in this example. With the [saved seed 0 weights](../data/digits.json), the full linear model scores class 0 at 6.00 on the original. After the shift that score falls to $-1.99$ and class 2 wins with 2.54. The same architecture trained with shifts predicts 0 in both cases.

E. Alpaydin and C. Kaynak's [Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49) (1998, UCI Machine Learning Repository, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) supplies the original split. Thirty writers contributed 3,823 training images. Thirteen other writers contributed 1,797 test images. Each $32\times32$ bitmap was divided into nonoverlapping $4\times4$ blocks. Counting marked pixels in each block gives an $8\times8$ grid. We [divide counts by 16](digits.py#L23-L35) and shift the grid with zero padding. One grid column spans four original pixels. Other images may lose ink at the boundary.

## 2. Count the weights

A linear classifier multiplies each image entry $X_{ij}$ by the matching template weight for class $c$, adds the products and adds a bias. The highest score wins. The [factorized model](digits.py#L38-L51) builds each template from $r$ outer products.

$$
s_c=b_c+\sum_{i,j}X_{ij}W_{cij},\qquad W_{cij}=\sum_{t=1}^{r}U_{cit}V_{ctj}.
$$

Each term uses eight row weights and eight column weights. Ten classes need $10(16r+1)$ parameters, compared with $10(64+1)$ for full templates. Rank here describes each weight matrix. It says nothing about how far a stroke can move. This code reconstructs full templates before scoring, so fewer stored parameters do not establish faster inference.

The [Transformer](digits.py#L54-L68) embeds eight rows as eight vectors of width 16, adds learned positions, applies one two-head encoder layer with a 32-unit feedforward block, averages rows and scores ten classes. Dropout is zero. Its size and nonlinearities also differ from the linear models.

## 3. What changed in training?

[Each run](digits.py#L71-L92) uses Adam at 0.005 for 20 passes through the training set with batches of up to 128 images. Seeds 0 through 4 pair the batch order across models. Augmented runs keep the corresponding initial weights and randomly move each training image left one column, leave it intact or move it right one column with equal probability. The three augmented models receive the same offsets. We evaluate the final weights at all three offsets.

For [seed 0](../data/digits_runs.csv#L8-L13), the full linear model recognized 779 left-shifted digits. Training with shifts raised that count to 1,574, while correct original images fell from 1,678 to 1,606. If the same training shifts help a rank-two template, we expect its mean accuracy to rise in both directions. Each cell below averages accuracy on the same 1,797 test images across five runs.

| Classifier | Parameters | Original | Left one column | Right one column |
| --- | ---: | ---: | ---: | ---: |
| Rank at most 1 | 170 | 86.66% | 43.22% | 42.48% |
| Rank at most 2 | 330 | 92.38% | 44.70% | 46.90% |
| Rank at most 2 with shifts | 330 | 89.28% | 86.49% | 86.25% |
| Full linear | 650 | 93.46% | 43.51% | 45.19% |
| Full linear with shifts | 650 | 89.77% | 87.91% | 85.93% |
| Transformer | 2,666 | 94.54% | 50.11% | 53.54% |
| Transformer with shifts | 2,666 | 93.60% | 90.95% | 92.40% |

Both directions met the prediction. For [seed 0](../data/digits_runs.csv#L20-L22), rank two went from 786 to 1,551 correct on left shifts and from 853 to 1,545 on right shifts. All three augmented models lost some accuracy on the originals. On right shifts, the gap of about 0.32 percentage points between the augmented rank-two and full templates is smaller than either sample standard deviation across seeds. This comparison cannot establish a winner.

The [summary](../data/digits.json) also reports mean cross-entropy, the average negative natural logarithm of the probability assigned to the true digit. Fields ending in `_sd` give the sample standard deviation across training seeds. They measure variation on a fixed set of writers.

## 4. Reproduce and test one change

Use the [experiment environment](README.md#4-reproduce-the-measurements). The recorded runs used Python 3.13.13, PyTorch 2.8.0 and one CPU thread.

```sh
python experiments/digits.py --output test-results/digits
```

Next shift test inputs by two columns while keeping training, weights and test images fixed. We expect the augmented rank-two template to retain an advantage over its original counterpart in both directions. If either comparison fails, count the ink lost at the edges and compare clipped and unclipped digits separately.
