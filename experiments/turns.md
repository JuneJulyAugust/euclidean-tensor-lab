# Which way does the path turn?

[中文](turns.zh.md) · [Training code](turns.py) · [Raw runs](../data/turns_runs.csv) · [Predictions and summary](../data/turns.json)

A one-layer Transformer trained at 0° got every held-out turn right at 0° and only **1 in 10,240** right at 180°. Randomly rotating each training pair raised the 180° count to **9,756** at the same training budget. Only three of five runs cleared the predicted 95% threshold. The new training data cover all four test angles, so the second result measures transfer to new shapes at familiar angles.

## 1. Follow one path

Walk from $P=(0,0)$ to $Q=(10,-2)$ and then to $R=(-9,14)$. With the vertical axis pointing up, the sign of the following determinant gives the turn. A positive value means left. Its magnitude is twice the triangle's area.

$$
D=(Q_x-P_x)(R_y-P_y)-(Q_y-P_y)(R_x-P_x).
$$

The first [recorded path](../data/turns.json) gives $10\cdot14-(-2)(-9)=122$. A half turn sends $Q$ to $(-10,2)$ and $R$ to $(9,-14)$. Both products keep their signs, so $D$ stays 122. Reflecting across the horizontal axis instead gives $-122$.

| Seed 0, first pair | True turn | Transformer, left probability | With rotation training, left probability | Distances, left probability |
| --- | --- | ---: | ---: | ---: |
| Original | Left | 0.999718 | 0.996585 | 0.500268 |
| Reflected | Right | 0.000312 | 0.013173 | 0.500268 |
| Original rotated by 180° | Left | 0.000311 | 0.990730 | 0.500268 |

A mirror preserves all three distances while reversing the label. This is the distinction between two kinds of symmetry in [the square exercise](../chapters/mumford-tate.en.md). No claim about the Mumford–Tate conjecture depends on this experiment.

## 2. What the inputs allow

[The generator](turns.py#L37-L68) fixes $P$ at the origin and enumerates $Q=(a,b)$ and $R=(c,d)$ on the integer grid. It uses $8\le a\le16$, $-3\le b\le3$, $-12\le c\le12$ and $6\le d\le14$. Every starting path turns left because $ad-bc\ge8\cdot6-3\cdot12=12$. Its reflection turns right.

This creates a shortcut. Predict left whenever the last point is above the horizontal axis. That rule is perfect at 0° and always wrong at 180°. If a coordinate model relies on this rule, expect its accuracy to reverse. Distances alone force exactly 50% because each mirror pair gets identical scores. A positive multiple of $D$ should classify every rotation correctly.

| [Model](turns.py#L80-L115) | Information supplied | Trainable parameters |
| --- | --- | ---: |
| Multilayer perceptron | Six ordered coordinates, two hidden layers of width 32 with rectified linear activations | 1,313 |
| Transformer | Three coordinate tokens with learned positions, two attention heads, width 16, feedforward width 32, no dropout, read the first token | 2,337 |
| Distances | Three squared side lengths in path order, same hidden layers as the perceptron | 1,217 |
| Area | Signed double area and a learned multiplier without an intercept | 1 |

All features use coordinates divided by 16. The area feature supplies the exact decision statistic by hand. Its one weight learns the sign convention and confidence. Its performance says nothing about learning the determinant from coordinates.

## 3. Keep the test shapes separate

We keep the first representative of each sorted triple of squared side lengths. This leaves 9,585 distinct shapes, excluding duplicates even under a change of vertex order. A fixed shuffle with seed 0 reserves 1,024 shapes for testing before adding their mirrors. Every run uses those same 2,048 paths at 0°, 90°, 180° and 270°. Rotation is counterclockwise, applied after reflection, using the exact map $(x,y)\mapsto(-y,x)$.

For each seed from 0 to 4 we draw 6,400 other shapes without replacement and add their mirrors. All five runs per seed use the same 12,800 paths in the same order. [Training](turns.py#L118-L141) uses 200 Adam updates, batch size 64, learning rate 0.01 and binary cross-entropy. We evaluate the final weights. A predicted probability above 0.5 gives left, otherwise right.

The [paired control](turns.py#L161-L174) starts a second Transformer, `transformer_aug`, from identical weights. Only the training angles change. [Each pair](turns.py#L71-L77) gets one independent uniform draw from 0°, 90°, 180° and 270°. Both members rotate together. A separate generator uses seeds 5 through 9 respectively. This breaks the shortcut without adding examples. We predicted over 95% correct at 180° **for every seed**, requiring at least 1,946 of 2,048 correct each time.

In the [first run](../data/turns_runs.csv#L2-L21) the original Transformer scored 2,048 at 0° and zero at 180°. The paired control scored 1,904 and 1,944 respectively. Each cell below counts 10,240 predictions across five seeds on 2,048 distinct paths.

| Model | Correct at 0° | Correct at 90° | Correct at 180° | Correct at 270° |
| --- | ---: | ---: | ---: | ---: |
| Perceptron | 10,240 | 5,236 | 0 | 5,137 |
| Transformer | 10,240 | 4,978 | 1 | 5,126 |
| Transformer with rotation training | 9,707 | 9,910 | 9,756 | 9,938 |
| Distances | 5,120 | 5,120 | 5,120 | 5,120 |
| Area | 10,240 | 10,240 | 10,240 | 10,240 |

The distance and area predictions held. The unaugmented coordinate models show the reversal expected from the shortcut. Other learned rules can behave similarly on these samples, so the test cannot identify the models' internal rule. Rotation training cost 533 correct predictions at 0°.

Accuracy hides confidence. At 0° the area and Transformer losses averaged 0.3800 and 0.00033 natural log units per path. At 180° the area loss stayed at 0.3800 and Transformer loss rose to 8.0244. Loss averages the negative natural log of the true label's probability. Suffix `_sd` records the sample standard deviation across seeds. The examples are the first three test pairs from seed 0, chosen by index.

## 4. Why the average misses the failure

At 180°, rotation training reduced mean loss to 0.1360. Its 95.27% overall accuracy hides two misses against the per-seed prediction. The last column counts only [training paths actually presented at 180°](../data/turns.json#L962), scored again with the final weights.

| Seed and test rows | Original correct / 2,048 | Rotation training correct / 2,048 | Test accuracy with rotation training | Correct / seen in training at 180° |
| --- | ---: | ---: | ---: | ---: |
| [0](../data/turns_runs.csv#L13-L14) | 0 | 1,944 | 94.92% | 2,985 / 3,156 |
| [1](../data/turns_runs.csv#L33-L34) | 1 | 1,986 | 96.97% | 3,085 / 3,222 |
| [2](../data/turns_runs.csv#L53-L54) | 0 | 2,047 | 99.95% | 3,206 / 3,208 |
| [3](../data/turns_runs.csv#L73-L74) | 0 | 2,023 | 98.78% | 3,190 / 3,232 |
| [4](../data/turns_runs.csv#L93-L94) | 0 | 1,756 | 85.74% | 2,745 / 3,194 |

Seeds 0 and 4 also fell below 95% on the training paths at 180°, scoring 94.58% and 85.94%. Errors already occur on familiar shapes. The comparison cannot tell whether more updates would remove them.

## 5. Reproduce and extend

From the repository root, follow [environment setup](README.md#4-reproduce-the-measurements) and run

```sh
python -m unittest discover -s experiments -p 'test_turns.py' -v
python experiments/turns.py --output test-results/turns
```

Python 3.13.13 and PyTorch 2.8.0 ran on one CPU thread with deterministic operations. A repeat on this machine reproduced all 100 test rows, 20 training rows and 120 example probabilities exactly. Other builds may differ.

Next, replay the same 200 augmented batches once more without resetting Adam. Keep every angle, seed and test path fixed. If any run still misses 95% on the 180° test, compare its training loss after each pass before attributing the errors to unseen shapes.
