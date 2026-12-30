# MNIST 手写数字分类的 15 次训练

[English](mnist.md) · [程序](mnist.py) · [逐次记录](../data/mnist_runs.csv) · [逐图预测](../data/mnist_predictions.csv)

把模板的秩上限从 1 提高到 4，同样 10,000 张测试图上，三次训练的平均准确率从 85.19% 提高到 92.03%。完整模板为 92.48%，小型卷积网络为 98.48%。这些结果衡量在给定训练预算下识别手写数字的表现。矩阵秩限制了单张模板可以表示的形状。张量欧氏几何中的转换下界并不预测识别准确率。

## 目录

- [1. 两次方向相反的改判](#1-两次方向相反的改判)
- [2. 哪些条件相同](#2-哪些条件相同)
- [3. 模板中的秩限制了什么](#3-模板中的秩限制了什么)
- [4. 三个种子给出相同结论吗](#4-三个种子给出相同结论吗)
- [5. 复现实验](#5-复现实验)

## 1. 两次方向相反的改判

用标签 0 到 9 分别给一张图打分。分数最高的数字就是预测，完全同分时取编号最小的数字。固定训练种子 0，看两条记录中的真实标签、完整模板预测和卷积网络预测。测试图从 0 开始编号。

| 测试图编号 | 真实标签 | 完整模板 | 卷积网络 |
|---|---|---|---|
| [8](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/data/mnist_predictions.csv#L10) | 5 | 6 | 5 |
| [62](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/data/mnist_predictions.csv#L64) | 9 | 9 | 5 |

编号 8 是第九张图，在文件第 10 行，因为第一行是表头，下一行从编号 0 开始。`dense_0` 是 6，`cnn_0` 是 5。换成卷积网络，这里多答对一题。编号 62 恰好相反。

同样检查所有行。下方的两次加法都从 0 开始，条件为真就加 1。用仓库根目录作为工作目录。

```python
import csv

with open("data/mnist_predictions.csv") as file:
    rows = list(csv.DictReader(file))
gained = sum(r["dense_0"] != r["label"] == r["cnn_0"] for r in rows)
lost = sum(r["dense_0"] == r["label"] != r["cnn_0"] for r in rows)
print(gained, lost, gained - lost)
```

输出是 `634 49 585`。卷积网络纠正了 634 次错误，又把 49 道原本答对的题改错。因此答对数从 $9245$ 变成 $9245+634-49=9830$。这些比较能找出哪些图发生了变化，不能说明模型看中了哪一笔。

## 2. 哪些条件相同

输入为 [Keras 提供的 MNIST](https://keras.io/api/datasets/mnist/) 原始划分，60,000 张训练图、10,000 张测试图。每张灰度图有 $28\times28=784$ 个像素。把原始亮度除以 255，黑色为 0，最亮为 1。没有额外平移、旋转或其他数据增强。

[顺序与训练循环](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/mnist.py#L77-L95)使用种子 0、1、2。每次训练开始前初始化模型。独立的随机数生成器按同一随机种子生成次序，每一遍重新打乱。这样同一个种子下，即使初始化不同模型所需的随机数数量不同，五个模型仍按相同顺序看图。

每遍有 234 个完整的 256 张小批次和最后 96 张，$234\times256+96=60000$。每批算一次平均交叉熵损失，用 Adam 更新参数，学习率 0.003，权重衰减为 0。训练五遍，共 $(234+1)\times5=1175$ 次更新。只评估最后的参数，测试分数不用于选轮次。不同模型没有分别调学习率。

## 3. 模板中的秩限制了什么

每个数字有一张模板。完整模板的 784 个位置可以分别调整，另加一个偏置。十类合计 $10\times(784+1)=7850$ 个参数。若模板由 $r$ 对向量组成，一对向量给出 28 个行权重和 28 个列权重。第 $i$ 行、第 $j$ 列的数等于行权重与列权重相乘，再把 $r$ 对的贡献相加。

$$
W_{ij}=\sum_{s=1}^{r}u_{si}v_{sj}.
$$

以 $r=4$ 为例，每类用了 $4\times(28+28)+1=225$ 个参数，十类共 2,250 个。这个表达式允许某一对全为零，所以限制的是秩的上限。[训练程序](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/mnist.py#L38-L51)直接学习向量，在每批计算时重建完整模板。参数减少不保证运行更快。

线性模型的偏置从零开始。为防止增加项数时初始模板整体变大，向量元素在 $[-a,a]$ 上独立均匀取样，取 $a=(3/r)^{1/4}/\sqrt{28}$。一个元素的平均平方为 $a^2/3$，两个独立元素的乘积的平均平方为 $a^4/9$。不同项独立且均值为零，和的平均平方为 $ra^4/9=1/(3\times784)$，与完整模板的初始值一致。这没有消除两种参数化方式在训练过程中的差异。

[卷积网络](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/experiments/mnist.py#L54-L64)改变了计算方式。先用 8 个 $5\times5$ 小模板逐格扫描。每边能放 $28-5+1=24$ 次。把负分改为 0，每个不重叠的 $2\times2$ 小方块只留下最大值。边长减到 12。再用 16 个跨越这 8 个通道的 $3\times3$ 模板重复这个过程，边长从 $12-3+1=10$ 减到 5。把 $16\times5\times5=400$ 个数交给十个线性打分器。

两层卷积各用 $8\times(25+1)=208$ 和 $16\times(8\times9+1)=1168$ 个参数。最后一层有 $10\times(400+1)=4010$ 个。总数 $208+1168+4010=5386$。局部连接、不同位置共享权重和非线性运算同时改变，实验无法分离各自贡献。

## 4. 三个种子给出相同结论吗

每列都测相同的 10,000 张图。末列把三次答对数相加再除以 30,000。秩至多为 4 的模型共答对 $9205+9204+9200=27609$ 次，所以平均准确率为 $27609/30000=92.03\%$。三次重复使用同一测试集，独立图像仍只有 10,000 张。[全部记录按数字列出了答对数](../data/mnist_runs.csv)。

| 模型 | 参数个数 | 种子 0 答对数 | 种子 1 答对数 | 种子 2 答对数 | 平均准确率 |
|---|---:|---:|---:|---:|---:|
| 秩上限 1 | 570 | 8,449 | 8,632 | 8,475 | 85.19% |
| 秩上限 4 | 2,250 | 9,205 | 9,204 | 9,200 | 92.03% |
| 秩上限 8 | 4,490 | 9,214 | 9,229 | 9,227 | 92.23% |
| 完整模板 | 7,850 | 9,245 | 9,243 | 9,257 | 92.48% |
| 卷积网络 | 5,386 | 9,830 | 9,852 | 9,861 | 98.48% |

三次训练中，把秩上限从 1 提到 4 分别多答对了 756、572、725 题。从 4 提到 8 后分别多答对了 9、25、27 题。看种子 0，后一个差值由 97 次纠错和 88 次新增错误相抵而来。只看总数容易漏掉这些交换。

## 5. 复现实验

原始运行使用 macOS 15.6.1、arm64、Python 3.13.13、PyTorch 2.8.0、NumPy 2.3.2，单线程处理器计算，启用确定性算法。以下命令在已使用 Python 3.13 的虚拟环境中，从仓库根目录执行。

```sh
python -m pip install -r experiments/requirements.txt
mkdir -p test-results/mnist-raw
curl --fail --location https://storage.googleapis.com/tensorflow/tf-keras-datasets/mnist.npz --output test-results/mnist-raw/mnist.npz
python experiments/mnist.py --archive test-results/mnist-raw/mnist.npz --output test-results/mnist-replay
python -m unittest discover -s experiments -p 'test_mnist.py'
cmp data/mnist_runs.csv test-results/mnist-replay/mnist_runs.csv
cmp data/mnist_predictions.csv test-results/mnist-replay/mnist_predictions.csv
```

下载文件需通过 [Keras 发布的 SHA-256 校验值](https://github.com/keras-team/keras/blob/master/keras/src/datasets/mnist.py#L52-L60)。测试检查随仓库发布的记录，`cmp` 比较重跑结果。我们在同一台机器上重跑后四个文件逐字节相同。跨平台时浮点运算可能改变权重和结果。

[网页数据](../data/mnist.json)保存了种子 0 的全部参数、示例像素和分数。先取每类第一张测试图，再从剩余图中按编号顺序各取一张两种模型判断对错相反的图。这样选择是为了展示错误，不能用这 12 张图估算准确率。[研究用完整模板](../data/mnist_dense_seeds.json)按种子 0、1、2 排列。所有权重均按行展开。

MNIST 由 Yann LeCun 和 Corinna Cortes 基于 NIST 数据制作。仓库中的测试样例保留原始像素值，按行展开为 JSON 数组。[Keras 数据集说明](https://keras.io/api/datasets/mnist/)标注的许可为 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)，这些样例沿用同一许可。
