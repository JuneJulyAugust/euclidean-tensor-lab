We compressed the same trained MNIST linear classifier two ways. One method compressed its ten digit templates directly. The other averaged the ten templates pixel by pixel and subtracted the average from each before compression. Neither retrained the classifier. **With four terms per digit, subtracting the mean gave 117, 127 and 114 more correct predictions on 10,000 test images across three training runs.** With eight terms it gave five more correct predictions in one run and three and nineteen fewer in the other two.

## 1. Which images benefit and which ones become errors?

Take the first classifier, trained with seed 0. It has one $28×28$ table of weights per digit. We retain four terms per table. Each term uses two lists of 28 numbers. At row $i$, column $j$, multiply entry $i$ from the first list by entry $j$ from the second. This gives an outer product. Add the four terms entry by entry to recover the compressed table.

Test image 44 is a 3, counting from zero. All three versions rank 3 and 5 above the other digits. The table gives their scores rounded to three decimals.

| Templates | Digit 3 | Digit 5 | Guess |
|:--|--:|--:|--:|
| Original | 3.962 | 1.569 | 3 |
| Direct | 3.320 | 1.526 | 3 |
| Centered | 4.578 | 5.311 | 5 |

In the last row, the score for 3 went up and the prediction went wrong. Digit 5 led by about $5.311-4.578=0.733$. Image 15 is a 5. Direct compression picked 8 by 2.841 to 2.619. After centering, 5 beat 8 by 6.747 to 5.648.

These are the first cases in index order for the two directions of disagreement. They cannot estimate frequency. The [six example records](data/template_examples.json) store all ten scores in order from 0 to 9.

## 2. What can we safely discard?

Each digit $c$ has a template $W_c$ and a constant $b_c$. Multiply matching entries of image $X$ and template, then add. Write that sum as $\langle W_c,X\rangle$. Average the ten templates at each pixel to get $M$. At a pixel with eight zeros, a 3 and a 7, the mean is $(3+7)/10=1$.

$$
\begin{aligned}
s_c&=\langle W_c,X\rangle+b_c, \cr
m&=\langle M,X\rangle, \cr
s'_c&=\langle W_c-M,X\rangle+b_c \cr
&=\langle W_c,X\rangle-m+b_c \cr
&=s_c-m.
\end{aligned}
$$

Distributing the product over subtraction removes the same $m$ from every class. A different image can give a different $m$. On a fixed image, the gap between any classes $a,b$ stays fixed, including ties.

$$
(s_a-m)-(s_b-m)=s_a-s_b.
$$

Any common template works. Why try the mean? At one pixel write the ten weights as $w_c$ and their mean as $\mu$. Subtract $z$ from every weight. What sum of squares remains?

$$
\begin{aligned}
a_c&=w_c-\mu,\quad d=\mu-z,\cr
\sum_c a_c&=\sum_c w_c-10\mu=0,\cr
\sum_c(w_c-z)^2&=\sum_c(a_c+d)^2\cr
&=\sum_c a_c^2+2d\sum_c a_c+10d^2\cr
&=\sum_c a_c^2+10d^2.
\end{aligned}
$$

The last term is smallest when $d=0$, so $z=\mu$. Add over pixels. Centering minimizes the total squared size of the remaining templates. This says nothing yet about which parts separate the classes.

## 3. How compression breaks equivalence

Take two templates that differ only in the bottom right. The sign $\pm$ gives the two cases.

$$
W_{\pm}=
\begin{pmatrix}3&0\cr0&0\end{pmatrix}
+\begin{pmatrix}0&0\cr0&\pm1\end{pmatrix}.
$$

Each piece is an outer product. Keep only the top left and the squared error is $1^2=1$. Keep only the bottom right and it is $3^2=9$. Choosing the first piece by squared error makes the classes identical. Center first and the shared 3 disappears, leaving the two signs intact.

For a general matrix, a singular value decomposition writes it as outer products. In each term the vectors $u_j,v_j$ have length one. Different left vectors are perpendicular, as are different right vectors. Perpendicular means their dot product is zero. A nonnegative multiplier $\sigma_j$, called a singular value, scales each term. Sort them largest first. Above they are 3 and 1, with the minus sign absorbed by a vector.

$$
W^{(r)}=\sum_{j=1}^{r}\sigma_j\,u_j\otimes v_j.
$$

The integer $r$ counts retained terms. We use the standard decomposition theorem and NumPy computes the factors. For these perpendicular terms the squared error is the sum of the discarded $\sigma_j^2$, because cross terms sum to zero when we expand the square. Keeping the largest terms minimizes this error among subsets. Classification depends on gaps between classes.

## 4. When is the winner guaranteed to stay ahead?

Call the old winner $a$. Let $g$ be its lead over second place. Let $\delta_c$ be the new score of class $c$ minus its old score. Let $D$ be the largest change minus the smallest. Any rival $b$ can gain at most $D$ on the winner.

$$
\begin{aligned}
D&=\max_c\delta_c-\min_c\delta_c,\cr
s_a-s_b&\ge g,\cr
\delta_a-\delta_b&\ge -D,\cr
(s_a+\delta_a)-(s_b+\delta_b)&\ge g-D.
\end{aligned}
$$

If $g>D$, the right side is positive and the old winner stays ahead. Image 15 had an original lead of about $5.1004-2.2948=2.8056$. After centering and compression, changes ranged from about 1.2378 to 3.4848, a spread of 2.2470. At least about 0.5586 points of the lead remain.

The converse fails. Direct compression of image 44 gives $D$ about 3.2121, exceeding its original lead of 2.3934. It still predicts 3. Try changing the order of two scores below. The three-class example includes a distant rival.

```python
def check(before, after):
    ordered = sorted(before)
    gap = ordered[-1] - ordered[-2]
    change = [y - x for x, y in zip(before, after)]
    spread = max(change) - min(change)
    same = before.index(max(before)) == after.index(max(after))
    return gap, spread, gap > spread, same

print(check([5, 3, 0], [6, 4, 1]))
print(check([5, 3, 0], [5, 3, 4]))
print(check([5, 3, 0], [5, 6, 0]))
```

In the second line the third output is False and the fourth is True. A prediction can survive without the guarantee. This check needs both sets of scores, so it is retrospective. Preserving an incorrect prediction also preserves the error.

## 5. Check all 10,000 images

If large shared components take up scarce terms, we expect centering to certify more images and give more correct answers. This is exploratory work on a test set we have already examined.

Use the three full linear models trained for five epochs in the [MNIST experiment](mnist.html#results). Seeds 0, 1 and 2 identify training runs. Freeze weights and biases, read the same test images in order and divide pixels by 255. Both methods decompose each class separately, with no retraining or bias change. Computation uses double precision. Keeping all 28 terms checks the procedure.

<!-- study -->

For seed 0 and four terms, direct compression introduced 440 errors and corrected 129, giving $9245-440+129=8934$ correct. Another $660-440-129=91$ predictions changed between wrong digits. Subtracting the mean before compression gave $9245-312+118=9051$ correct. Compared with direct compression, it introduced 128 fewer errors but also corrected 11 fewer mistakes. The net gain was 117 correct predictions.

With four terms per digit, all three runs met both expectations. At eight terms and seed 1, centering raised the number of provably unchanged predictions from 9,316 to 9,357 but reduced the number correct from 9,223 to 9,220. Seed 2 shows the same pattern. All runs reuse the same 10,000 test images.

This calculation uses matrix decomposition and a score-gap inequality. The crossing bound in Chapter 5 concerns exact representation on all inputs. It cannot predict the counts here. Training four terms from scratch and truncating a trained model are different procedures.

[Download all runs](data/template_study.csv) · [Frozen weights](data/mnist_dense_seeds.json) · [Data and training](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/mnist.md). Recompute from the project root.

```sh
python experiments/template_study.py test-results/mnist-raw/mnist.npz --output data
```

## 6. Does the result hold on images left out of a fresh training run?

Before rerunning, we fixed the criterion. Test only four terms. Set aside the last 5,000 original training images and train again on the first 55,000 for five epochs. For each seed, take the same full model through both compression methods. Require more correct answers in all three pairs. If any pair fails, check losses by true digit.

The full model for seed 0 got 4,705 right. Direct compression gave $4705-168+55=4592$. Centering first gave $4705-117+49=4637$. The difference was $4637-4592=45$ images.

| Seed | Direct | Centered | Gain |
|--:|--:|--:|--:|
| 0 | 4592 | 4637 | +45 |
| 1 | 4599 | 4639 | +40 |
| 2 | 4602 | 4644 | +42 |

Each row counts the same 5,000 images. All three pairs passed. These images were excluded from the fresh training runs but were used to train the original models. This checks another split from the same source. It does not test new writers, different devices or other datasets.

Retrain with the [validation script](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/validate_templates.py#L15-L26) and compare the [six raw records](data/template_validation.csv).

```sh
python experiments/validate_templates.py test-results/mnist-raw/mnist.npz --output data
```

**Next, test the disagreement at eight terms.** Keep this split, seeds and training settings fixed. Change only four terms to eight. If all three improve, the earlier counterexamples did not repeat on this split. Otherwise inspect the images where the methods disagree for the first run without a gain.
