# Fifteen training runs on handwritten MNIST digits

[中文](mnist.zh.md) · [Training code](mnist.py) · [Runs](../data/mnist_runs.csv) · [Predictions by image](../data/mnist_predictions.csv)

On the same 10,000 test images, mean accuracy over three runs rose from 85.19% with a template rank limit of 1 to 92.03% with a limit of 4. Full templates reached 92.48% and a small convolutional network reached 98.48%. These numbers measure digit recognition under a fixed training budget. Matrix rank restricts the shapes a single template can represent. Conversion bounds in Euclidean tensor geometry do not predict classification accuracy.

## Contents

- [1. Two decisions that moved in opposite directions](#1-two-decisions-that-moved-in-opposite-directions)
- [2. What stayed fixed](#2-what-stayed-fixed)
- [3. What the rank limit does to a template](#3-what-the-rank-limit-does-to-a-template)
- [4. Do the three runs agree?](#4-do-the-three-runs-agree)
- [5. Reproduce the experiment](#5-reproduce-the-experiment)

## 1. Two decisions that moved in opposite directions

Assign one score per digit from 0 through 9. Predict the highest-scoring digit, breaking exact ties by taking the lowest digit. Fix training seed 0. Compare the true label, the full template prediction and the convolutional network prediction. Test indices start at zero.

| Test index | Label | Full | Convolutional |
|---|---|---|---|
| [8](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/data/mnist_predictions.csv#L10) | 5 | 6 | 5 |
| [62](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/data/mnist_predictions.csv#L64) | 9 | 9 | 5 |

Index 8 is on line 10 because line 1 contains column names and line 2 starts at index 0. The `dense_0` column reads 6 and `cnn_0` reads 5. Switching to the convolutional network gains one correct answer here. At index 62 it loses one.

Repeat the comparison for every row. The two counts below start at zero and add one for each true condition. Run the code from the repository root.

```python
import csv

with open("data/mnist_predictions.csv") as file:
    rows = list(csv.DictReader(file))
gained = sum(r["dense_0"] != r["label"] == r["cnn_0"] for r in rows)
lost = sum(r["dense_0"] == r["label"] != r["cnn_0"] for r in rows)
print(gained, lost, gained - lost)
```

The output is `634 49 585`. The convolutional network corrected 634 mistakes and missed 49 previously correct images. The count rose from $9245$ to $9245+634-49=9830$. These comparisons locate the images whose outcomes changed. They cannot identify which stroke drove a decision.

## 2. What stayed fixed

Use the original split from [MNIST via Keras](https://keras.io/api/datasets/mnist/), 60,000 training and 10,000 test images. Each grayscale image has $28\times28=784$ pixels. Divide raw brightness by 255, giving 0 for black and 1 for maximum brightness. The experiment uses no shifts, rotations or other augmentation.

The [batch and training loop](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/mnist.py#L77-L95) uses seeds 0, 1 and 2. Each run initializes a fresh model. A separate generator starts with the same seed and reshuffles training images on each pass. The five models see identical image orders for a given seed even when initialization consumes different numbers of random draws.

Each pass has 234 full batches of 256 images and a final 96, giving $234\times256+96=60000$. Each batch contributes one mean cross-entropy loss and one Adam update with learning rate 0.003 and zero weight decay. Five passes give $(234+1)\times5=1175$ updates. Only the final weights are evaluated. Test scores do not select a training epoch. The learning rate is shared across architectures.

## 3. What the rank limit does to a template

Each digit gets a template. A full template has 784 adjustable entries plus a bias. Ten digits require $10\times(784+1)=7850$ parameters. In a factored template, each of $r$ pairs supplies 28 row weights and 28 column weights. To fill a cell, multiply the weight of row $i$ by the weight of column $j$ and sum the contributions of all $r$ pairs.

$$
W_{ij}=\sum_{s=1}^{r}u_{si}v_{sj}.
$$

With $r=4$, each class uses $4\times(28+28)+1=225$ parameters, or 2,250 for ten classes. A pair can be zero, so this gives an upper bound on rank. The [training code](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/mnist.py#L38-L51) learns the vectors directly and rebuilds full templates for each batch. Fewer parameters need not mean faster execution.

Linear biases start at zero. To keep more terms from inflating the initial template scale, draw vector entries independently and uniformly on $[-a,a]$ with $a=(3/r)^{1/4}/\sqrt{28}$. Each entry has mean square $a^2/3$. The product of two independent entries has mean square $a^4/9$. The terms are independent and zero on average, so their sum has mean square $ra^4/9=1/(3\times784)$, matching the full template at initialization. The two parameterizations can still train differently.

The [convolutional network](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/mnist.py#L54-L64) changes the computation. Slide eight $5\times5$ filters over each image. Each axis permits $28-5+1=24$ positions. Replace negative scores by zero and keep only the maximum of each disjoint $2\times2$ block. The side length falls to 12. Repeat with 16 filters of size $3\times3$ spanning all eight channels. The side length falls from $12-3+1=10$ to 5. Ten linear scorers read the remaining $16\times5\times5=400$ numbers.

The two convolutions use $8\times(25+1)=208$ and $16\times(8\times9+1)=1168$ parameters. The last layer has $10\times(400+1)=4010$. This gives $208+1168+4010=5386$. Local connections, weight sharing across positions and nonlinear operations change together. The comparison cannot isolate their separate contributions.

## 4. Do the three runs agree?

Each run evaluates the same 10,000 images. The last column adds the three correct counts and divides by 30,000. For the rank-four model this gives $9205+9204+9200=27609$ correct decisions, so mean accuracy is $27609/30000=92.03\%$. There are still only 10,000 distinct images. [Raw records include correct counts per digit](../data/mnist_runs.csv).

| Model | Parameters | Correct, seed 0 | Correct, seed 1 | Correct, seed 2 | Mean accuracy |
|---|---:|---:|---:|---:|---:|
| Rank cap 1 | 570 | 8,449 | 8,632 | 8,475 | 85.19% |
| Rank cap 4 | 2,250 | 9,205 | 9,204 | 9,200 | 92.03% |
| Rank cap 8 | 4,490 | 9,214 | 9,229 | 9,227 | 92.23% |
| Full | 7,850 | 9,245 | 9,243 | 9,257 | 92.48% |
| Convolutional | 5,386 | 9,830 | 9,852 | 9,861 | 98.48% |

Raising the rank cap from 1 to 4 produced 756, 572 and 725 more correct answers. Raising it from 4 to 8 produced 9, 25 and 27 more. At seed 0 those nine extra answers reflect 97 corrections offset by 88 new mistakes. Aggregate counts hide these exchanges.

## 5. Reproduce the experiment

The original run used macOS 15.6.1, arm64, Python 3.13.13, PyTorch 2.8.0 and NumPy 2.3.2 with deterministic algorithms on one CPU thread. Start at the repository root in a Python 3.13 virtual environment.

```sh
python -m pip install -r experiments/requirements.txt
mkdir -p test-results/mnist-raw
curl --fail --location https://storage.googleapis.com/tensorflow/tf-keras-datasets/mnist.npz --output test-results/mnist-raw/mnist.npz
python experiments/mnist.py --archive test-results/mnist-raw/mnist.npz --output test-results/mnist-replay
python -m unittest discover -s experiments -p 'test_mnist.py'
cmp data/mnist_runs.csv test-results/mnist-replay/mnist_runs.csv
cmp data/mnist_predictions.csv test-results/mnist-replay/mnist_predictions.csv
```

The archive must match [the SHA-256 digest published by Keras](https://github.com/keras-team/keras/blob/master/keras/src/datasets/mnist.py#L52-L60). Unit tests check the published records. The `cmp` commands compare the replay. Repeating on the same machine reproduced all four files byte for byte. Floating-point arithmetic can vary across platforms.

The [browser data](../data/mnist.json) includes all seed 0 parameters, sample pixels and scores. It takes the first image of each class, then the earliest remaining full-versus-convolutional disagreement in each direction of correctness. These 12 examples illustrate decisions. They cannot estimate accuracy. The [full templates for the research experiment](../data/mnist_dense_seeds.json) follow seed order 0, 1, 2. All weights use row-major order.

MNIST © Yann LeCun and Corinna Cortes, derived from NIST data. The included test examples preserve the original pixel values flattened into JSON arrays. They retain the [CC BY-SA 3.0 license](https://creativecommons.org/licenses/by-sa/3.0/) specified by [Keras](https://keras.io/api/datasets/mnist/).
