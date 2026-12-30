We trained two fully connected networks, each with 64 hidden neurons that read the whole image. One passes negative values to the next layer. The other replaces them with zero. Both start from the same weights and train separately. **On the same 10,000 MNIST test images, the first run gave 9,196 correct predictions when negatives passed through and 9,622 when they were set to zero.** Where did the difference of 426 come from?

## 1. Why compute 64 numbers first?

In the [ten-template classifier](mnist.html#mnist-factors), each template scores one digit. This time, give test image #0 to 64 templates first. Each scans the whole image, adds a learned constant to a weighted sum, then applies a rule to give one number. This unit is a **neuron**. Together the 64 neurons form a **hidden layer**. Training examples tell us the right digit but supply no target for each neuron.

For each digit the second layer has 64 weights. Multiply each of the 64 hidden outputs by its matching weight, add the products and add that digit’s constant. One neuron can support both 7 and 3 by different amounts. The highest of the ten scores determines the prediction.

## 2. From one pixel to neuron 9

Use the first image and `rank1` in the [recorded calculation](data/hidden_trace.json). Seed 0 sets the initial weights and image order for this run. Numbering starts at zero. We picked neuron 9 because its contribution to the winning score had the largest absolute value. Decimals below are rounded.

There are 28 rows and 28 columns, giving $28\times28=784$ pixels. Row 7, column 6 has brightness 84. Divide by the brightest possible value, 255, to get the input $84/255\approx0.329412$.

Neuron 9 uses two vectors of 28 numbers. Row $i$ selects $u_i$ and column $j$ selects $v_j$. Multiply them for the weight $W_{ij}$. Filling a table this way gives the **outer product**. Every row is a multiple of the same vector $v$, so this matrix has rank at most one.

$$
\begin{aligned}
u_7&\approx -0.42526141 \cr
v_6&\approx -0.88486022 \cr
W_{7,6}&=u_7v_6\approx0.376297.
\end{aligned}
$$

Two negatives give a positive product. Multiply by the input for a contribution of about $0.376297\times84/255\approx0.123957$. Only columns 6 through 11 are lit in row 7. All other pixels contribute zero regardless of weight. Compute the six products and add.

```python
u = -0.42526141
v = [-0.88486022, -0.84783083, -0.73307687,
     -0.85175216, -0.66395062, -0.54183310]
pixels = [84, 185, 159, 151, 60, 36]
total = 0
for j, (value, weight) in enumerate(zip(pixels, v), 6):
    term = u * weight * value / 255
    print(j, round(term, 6))
    total += term
print(round(total, 6))
```

Row 7 gives 0.893372. Repeating this for every row gives the 28 row totals below in order from 0 to 27. They sum to 2.900110. Add the **bias**, the template's own constant, once at the end.

```python
rows = [
    0, 0, 0, 0,
    0, 0, 0, 0.89337216,
    1.93787536, 0.27901057, -0.36789119, -0.26286879,
    -0.23953600, -0.05914365, 0.05389680, 0.04266458,
    0.00385784, -0.00117730, -0.00339184, 0.06786310,
    0.25367297, -0.04316232, -0.21299688, 0.46563300,
    0.22517784, 0.60894254, -0.74168889, 0,
]
z = sum(rows) + 0.25807160
print(round(sum(rows), 6), round(z, 6))
print(max(0, z), max(0, -0.607780))
```

## 3. Which numbers reach the next layer?

Call the sum including bias $z$ and the value sent onward $h$. Compare 0 and $z$ and take the larger one. This rule is the **rectified linear unit**, or ReLU.

$$
\begin{aligned}
h&=\max(0,z) \cr
h_9&\approx\max(0,3.158181) \cr
&=3.158181 \cr
h_0&\approx\max(0,-0.607780)=0.
\end{aligned}
$$

This image gives 41 positive values and $64-41=23$ zero outputs. Multiply neuron 9's output by its weight leading to digit 7. Then use the weight leading to digit 3.

$$
\begin{aligned}
3.158181\times0.507197&\approx1.60182 \cr
3.158181\times0.313936&\approx0.99147.
\end{aligned}
$$

Add all 64 contributions and then the digit's own bias for the final score. Here are all the contributions to 7 in neuron order. How much will its score fall if you set `parts[9]` to zero?

```python
parts = [
    0, 0, -0.22052529, 0,
    1.38221776, 0.08074116, 0, 0,
    -0.34300819, 1.60181880, 0, 0.22687335,
    -0.34223178, -0.15108594, 0.52877915, 0,
    0.36657709, 0, -0.03523726, -1.35441208,
    0, 1.00510693, 0.14558776, 0.83140749,
    0.24313486, -0.28394195, 0, 0,
    0, 0, 0, 0,
    0, -0.51634699, 0.12926054, 0.04073999,
    0, -0.06237641, 0.28024778, 0.53138709,
    0.04619012, 0.45519719, -0.35711551, -0.01686067,
    0.99734312, -0.16321951, 0.45586348, -0.32077312,
    0, 0.44103482, 0.94267839, 0,
    0, 0.33270073, 0.71364111, 1.46056306,
    1.32319951, 0, 0, 0.02067400,
    0.17844050, 0, -0.09729055, 0.13163680,
]
print(sum(x != 0 for x in parts))
print(round(sum(parts) - 0.04211258, 6))
```

The score for 7 is about $10.628617-0.042113\approx10.5865$. The same calculation gives $1.630111-0.073839\approx1.5563$ for 3. The highest of the other eight scores is 1.3121 for 5. So 7 wins and 3 comes second. Neuron 9 alone cannot establish that order.

Setting only entry 9 in the list for 7 to zero removes 1.60182 points. The score falls to about $10.58650-1.60182=8.98468$. It still wins. Turning off the neuron itself would affect every digit, since all ten get its output.

<!-- hidden -->

## 4. What changes if we remove the rule?

Shrink the image to one brightness $x$ and use one neuron. Multiply by 2 and subtract 1. The next layer multiplies by 3 and adds 4. If we pass negatives through, distribute the 3.

$$
\begin{aligned}
3(2x-1)+4 &= 6x-3+4 \cr
&=6x+1.
\end{aligned}
$$

Two layers reduce to one straight line. The same expansion works for 64 neurons. For one pixel, multiply the two weights along each path, then add the 64 products for a fixed overall weight. The constants combine too. Even when every hidden template has rank at most one, the weighted sum of 64 templates can have higher rank.

With ReLU, $2x-1$ reaches zero at $x=1/2$. To the left the output stays at $3\times0+4=4$. To the right it is still $6x+1$. Walk from zero to one in half steps and compare the increments.

```python
for x in [0, 0.5, 1]:
    z = 2*x - 1
    print(x, 3*z + 4, 3*max(0, z) + 4)
```

The first scores are 1, 4, 7, rising by 3 twice. The second are 4, 4, 7, rising first by 0 and then by 3. On one straight line equal horizontal steps always give equal vertical changes. This example shows that some scores with ReLU cannot reduce to a fixed template. Does this flexibility help recognition?

## 5. Account for 426 more correct answers

Start with one outer product per hidden template. Give the two networks identical initial weights and zero biases. One passes negatives through and one uses ReLU. Train each from scratch. This measures the combined effect of the rule during learning and prediction. Switching it off only after training would answer a different question.

Each template uses $28+28+1=57$ parameters including a bias. The first layer uses $64\times57=3648$. Each digit gets 64 weights and a bias, giving $10\times65=650$ more. The total is $3648+650=4298$. Four or eight outer products need four or eight pairs of vectors. Full templates learn all 784 weights directly.

Within each seed all five models see the same 60,000 training images in the same order. Each batch holds up to 256 images.

During training the network converts the ten scores to probabilities. Larger scores receive more probability, and the ten probabilities sum to one. Cross-entropy penalizes low probability for the correct label. The program works backward to calculate how each parameter affects that penalty. Adam uses current and past rates of change to adjust the parameters, with learning rate 0.003.

After 234 batches of 256, the last batch holds $60000-234\times256=96$ images. Five passes give $235\times5=1175$ updates.

Initial second-layer weights match. Across rank limits we match the initial variance of each first-layer weight, the average squared distance from its mean over random draws. Dependencies between weights, parameter counts and learning dynamics can still differ.

Inspect the [per-image predictions](data/hidden_predictions.csv) for seed 0. Image 610 is a 4. The network passing negatives through predicted 9 and the ReLU network predicted 4. Image 158 is a 3. The first network predicted 3 and the ReLU network predicted 2. Of 10,000 images, the networks disagreed on 630. Only the ReLU network was right on 496, and only the network passing negatives through was right on 70. Both were wrong on the other $630-496-70=64$, predicting different digits.

$$
\begin{aligned}
496-70&=426 \cr
9196+426&=9622.
\end{aligned}
$$

Accuracy went from 91.96% to 96.22%, a gain of 4.26 percentage points. Training counts below come from evaluating again after the last update. All test counts use the same 10,000 images.

<!-- runs -->

The ReLU network got 434 and 399 more right at seeds 1 and 2 on the same test set. Now compare two networks that both use ReLU. One generates each neuron’s weights from a single outer product. The other learns all 784 weights separately. With seed 0, image 8 is a 5. The first network predicted 6, the second 5. On image 610 the first was right with 4 and the second predicted 2.

[Network and training](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/hidden.py#L18-L57) · [Calculation trace](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/hidden.py#L60-L74) · [15 runs](data/hidden_runs.csv) · [Data setup](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/mnist.md)

```sh
python experiments/hidden.py test-results/mnist-raw/mnist.npz --output data
```

[MNIST](https://keras.io/api/datasets/mnist/) © Yann LeCun & Corinna Cortes · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Examples preserve the original pixel values.

**Next question.** If two images produce exactly the same 64 measurements, how complex would the next network have to be to tell them apart? [Which scores can you recover from measurements?](bounds.html)
