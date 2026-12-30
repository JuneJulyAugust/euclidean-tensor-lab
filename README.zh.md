# 张量的欧氏几何 · Tensor Lab

[English](README.md) · [中文课程](https://junejulyaugust.github.io/euclidean-tensor-lab/) · [English course](https://junejulyaugust.github.io/euclidean-tensor-lab/en/) · [研究亮点汇总](https://junejulyaugust.github.io/euclidean-tensor-lab/highlights.html)

[在正方形的四个角填上 0 或 1](https://junejulyaugust.github.io/euclidean-tensor-lab/prelude.html)。从左上角顺时针读，0101 的两条对角线各自两端相等，答案是 1。把第三位改成 1，0111 就不满足条件，答案是 0。要是每张表只能查相邻两角，能用几个乘积的和，精确算出全部 16 种填法的答案？

每项把上边和下边的查表结果相乘，至少需要四项。允许有些项改用左边和右边，两项就够了。编号变长以后，怎样证明再巧妙的查表方法也会超出预算？**张量的欧氏几何**把下标放在空间里的点上，用长度和投影衡量共享信息的代价。只要目标的代价超过给定预算能达到的上限，就能一次排除一整类公式。

## 目录

[主线课程](#1-从高中数学开始) · [MNIST](#2-mnist-手写数字识别) · [复现实验](#3-复现实验) · [离线运行](#4-在本机运行打包好的网站) · [构建和发布](#5-构建和扩展网页)

## 1. 从高中数学开始

| 课程 | 可以自己核对的结果 |
| --- | --- |
| [01 · 一条线要几个乘积？](https://junejulyaugust.github.io/euclidean-tensor-lab/chapter-01.html) | 用两个向量做外积，看看为什么一个外积填不对四个格子。 |
| [02 · 两条交叉线怎样转置矩阵？](https://junejulyaugust.github.io/euclidean-tensor-lab/chapter-02.html) | 逐格检查两项公式。给每角第三种选择，找出反例。 |
| [03 · 给张量定价](https://junejulyaugust.github.io/euclidean-tensor-lab/chapter-03.html) | 把两个点放在相距 5 的位置，区分移动点和改变编号。 |
| [04 · 共享的几何形状](https://junejulyaugust.github.io/euclidean-tensor-lab/chapter-04.html) | 旋转投影方向，推导三边长为 3、4、5 的三角形为什么只需付出 6。 |
| [05 · 一张图排除整类算法](https://junejulyaugust.github.io/euclidean-tensor-lab/chapter-05.html) | 每个角给 32 比特，每种分组各用 $2^{32}$ 个乘积，证明仍然不够。 |
| [06 · 保住分数，还是第一名？](https://junejulyaugust.github.io/euclidean-tensor-lab/chapter-06.html) | 让所有类别的得分一起改变，检查为什么第一名可以保持不变。 |

在[几何实验](https://junejulyaugust.github.io/euclidean-tensor-lab/lab.html)里拖动辅助点，观察下界如何变化。各章的 Python 练习可在浏览器中修改和执行。首次运行加载约 12 MB 的文件，按压缩前大小计算。每次运行都启动新的解释器。只执行你信任的代码。

[八篇数学证明导读](https://junejulyaugust.github.io/euclidean-tensor-lab/frontier.html)从手算例子进入证明思路，标明引用的定理和形式化检查的范围。可以从[经典黎曼猜想](https://junejulyaugust.github.io/euclidean-tensor-lab/classical-riemann.html)开始，再看[戴德金 ζ 函数的扩展黎曼猜想](https://junejulyaugust.github.io/euclidean-tensor-lab/riemann.html)。本站的测试核对课程计算，完整论证见各篇所引原文。

## 2. MNIST 手写数字识别

[打开识别实验](https://junejulyaugust.github.io/euclidean-tensor-lab/mnist.html)，选择测试图 #33。原标签是 4。种子 0 的完整模板把它认成 6，卷积网络认成 4。换成 #62，完整模板答对了 9，卷积网络却选了 5。两张图能说明模型在哪里意见不同。比较准确率要看[所有测试图的预测](data/mnist_predictions.csv)。

**训练时限制秩。** 每个数字有一张 28 × 28 的权重表，称为模板。把每张模板限制为最多四个外积之和，共用 2,250 个参数。完整模板用 7,850 个。

各模型在相同的 60,000 张训练图上学习五轮。同一种子下，图片顺序一致。三个种子重复评估同一批 10,000 张测试图，秩上限为 4 的模型平均准确率为 92.03%，完整模板为 92.48%。[训练方法](experiments/mnist.zh.md)和 [15 次训练记录](data/mnist_runs.csv)也包含秩上限 1、8 和卷积网络。

**训练后压缩。** [研究笔记](https://junejulyaugust.github.io/euclidean-tensor-lab/research.html)固定已训练的完整模板。种子 0 原本答对 9,245 张。直接把每张模板压到秩至多 4，答对 8,934 张。先从每张模板减去十张模板的平均值，再做同样的压缩，答对 9,051 张。

相减本身不改变第一名，压缩却可能改变它。在秩上限为 8 时，与直接压缩相比，先减去平均模板让三个种子的答对数分别变化了 +5、−3、−19。这个方法的收益取决于压缩程度。[查看逐组计数](data/template_study.csv)和[分歧样本的分数](data/template_examples.json)。

第五章的下界要求逐格精确相等。识别数字只要求正确类别得分最高。测试准确率要用数据测量，不能从那个下界推出。旧版实验的代码和数据仅在仓库中留作离线复现。

[重新划分数据验证四项压缩](data/template_validation.csv)时，从原训练集留出最后 5,000 张。用前 55,000 张重新训练，先减均值分别多答对 45、40、42 张。这三次使用同一验证集。

### 2.1 从一张模板到一个网络

[拆开秩 1、4、8 的权重](https://junejulyaugust.github.io/euclidean-tensor-lab/mnist.html#mnist-factors)，再看[64 个神经元怎样认出 7](https://junejulyaugust.github.io/euclidean-tensor-lab/network.html)。每张模板仍然读全部 784 个像素。秩上限是一个神经元能用多少个外积。固定每个神经元的秩上限为 1，加入负值归零的激活函数后，三次训练分别多答对 426、434、399 张。[15 次训练](data/hidden_runs.csv) · [逐图预测](data/hidden_predictions.csv) · [三个样本的读数](data/hidden_trace.json)

[信息下界](https://junejulyaugust.github.io/euclidean-tensor-lab/bounds.html)用一对合成图证明受限测量可能遗漏信息。[补一次测量](https://junejulyaugust.github.io/euclidean-tensor-lab/repair.html)比较额外的秩 1 模板。按训练图的行列二阶矩加权，降低了全部 135 组数字对的测试分差误差，也增加了原像素空间的最坏方向误差。二分类判断与十分类分开报告。[测试](data/probe_runs.csv) · [重新划分验证](data/probe_validation.csv) · [十分类](data/probe_ten.csv)

[匹配层](https://junejulyaugust.github.io/euclidean-tensor-lab/crossing.html)回到多位置张量定价。单对 28 × 28 图像在规定的两类系数分组下，三指标论证给出至少 38 项。联合匹配五对时，欧氏下界排除总数少于 46,696,356 项的精确方案。普通点积和逐对独立计算没有这种分组约束。

### 2.2 同一张 7，Transformer 会看哪里？

[进入注意力实验](https://junejulyaugust.github.io/euclidean-tensor-lab/attention.html#attention-trace)，选图 0、宽度 8，试着倒排 16 个图块。种子 0 的模型从 7 改猜 4。在所有 10,000 张测试图上，有位置向量的模型改变了 8,175 个预测，无位置向量的模型一个也没改。换序后的图未必还是原来的数字。这个实验检查模型对顺序的依赖。

[一个注意力头至少要多宽？](https://junejulyaugust.github.io/euclidean-tensor-lab/attention-bound.html)从三块图的例子推导所需的查询与键宽度。[改写注意力表](https://junejulyaugust.github.io/euclidean-tensor-lab/attention-distance.html)在训练后固定模型，分别减掉末列或每行均值，再逐图取低秩近似。三个种子各比较 1、4、8 项。均值法在九组中都改变了更少的原预测，有七组答对更多，一组打平，一组答对更少。需要完整分数表才能运行该对照，未测量加速。

[训练统计](data/attention_runs.csv) · [逐图预测](data/attention_predictions.csv) · [四张图的注意力](data/attention_trace.json) · [可直接运行的权重](data/attention_k8.json) · [奇异值](data/attention_spectrum.json) · [替换汇总](data/attention_summary.csv) · [逐图距离和判断](data/attention_distances.csv)

### 2.3 怎样决定先复查哪些图片？

我们将单头 Transformer 的注意力分数表压缩到秩 4。三次训练都在同一万张图片上比较压缩前后的预测，累计 611 次预测发生变化，涉及 539 张不同图片。按压缩前得分最高的两个数字之间的分差从小到大排列，[每次优先检查 1,000 张](https://junejulyaugust.github.io/euclidean-tensor-lab/attention-audit.html#review-lab)。三份名单覆盖了 611 次变化中的 580 次。

[事先提出的预测](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.3.0/site/attention-distance.zh.md)没有通过。第一次测试按注意力距离排序，前 1,000 张中有 25 张压缩前后的预测不同，按加权输出距离排序则只有 19 张。后来另试起点斜率法，三份名单覆盖了 610 次变化，包括全部 310 次新增错误。[遗漏的 959 号图](https://junejulyaugust.github.io/euclidean-tensor-lab/attention-audit.html#missed-case)原本被识别为 9，压缩后正确识别为 4。这些筛选方法没有改变识别结果。

[复查代码](experiments/attention_audit.py#L19-L82) · [逐图记录](data/attention_audit.csv) · [101 个插值点](data/attention_path.json)

### 2.4 只恢复行关系，能改善分差吗？

[行列对照实验](https://junejulyaugust.github.io/euclidean-tensor-lab/probe-axes.html#axis-lab)使用全连接网络第一层的 64 个固定特征，每对数字再加一张秩 1 模板，估计完整模板线性分类器给这两个数字的分差。以保留各行、各列亮度平方和的对角权重为基准。三次训练中，单独恢复行关系或列关系，都降低了 90,000 次判断的总体分差误差。种子 0 恢复行关系，均方误差下降 0.35004 分²。若已有列关系，只再下降 0.18340 分²。

两侧合用在 135 组里有 122 组分差误差最小。与对角权重相比，有 37 组的误差下降，答对数也下降。每张图参与九次二选一。以手写的 0（测试图 717）为例，用 0 的分数减去 7 的分数。参照分类器的分差为 +0.138 分。只考虑对角权重时估计为 +2.501 分，选 0。把行间和列间关系都纳入拟合，估计为 −0.427 分，选 7。分差更接近参照值，但符号反了。[四种拟合](data/probe_axes.csv) · [三张分歧图的分差](data/probe_axis_cases.csv)

### 2.5 [压缩 Transformer 的注意力后，哪些图片的预测会变？](https://junejulyaugust.github.io/euclidean-tensor-lab/attention-midpoint.html)

我们把单头 Transformer 的注意力分数表压缩到秩 4，比较压缩前后识别出的数字。三次训练中共有 611 次预测变化。每次从同一万张手写数字里优先检查 200 张，用中点斜率排序的名单覆盖了 **552 次**，用起点斜率排序覆盖了 452 次。

以第三次训练的 959 号图为例。压缩前预测为 9，压缩后正确识别为 4。将两种注意力输出取平均，在这个中点估计各类别分数的变化速度，这张图就从第 1,356 位升到第 176 位，进入前 200 张。

筛查名单只决定先检查哪些图。名单内的 552 次预测变化中，181 次纠正错误，277 次引入错误，94 次前后都错。没有测量计算耗时。

[attention_midpoint.csv](data/attention_midpoint.csv) · [attention_midpoint_case.json](data/attention_midpoint_case.json)

### 2.6 [降低行间权重后，为什么有些数字反而识别对了？](https://junejulyaugust.github.io/euclidean-tensor-lab/probe-half.html)

我们用全连接网络的 64 个固定特征，再为每对数字增加一个特征，估计线性分类器根据 784 个像素算出的分差。拟合时，把不同行同时亮起的权重减半，仍保留了完整权重带来的 **65% 至 69%** 的均方误差降幅。

717 号图写的是 0。用 0 的分数减去 7 的分数，线性分类器给出 +0.138 分。完整权重的估计为 −0.427 分，选了 7。减半后的估计为 +1.045 分，离参考值更远，却正确选了 0。

每次训练后，用同一万张图做 90,000 次二选一。与完整权重相比，减半后第一次多识别对 10 次，第二次少 6 次，第三次少 27 次。没有一致的准确率提升。

[probe_half.csv](data/probe_half.csv) · [probe_half_cases.csv](data/probe_half_cases.csv) · [probe_717.json](data/probe_717.json)

### 2.7 [只用两组分类分数，能预判哪些图片会受压缩影响吗？](https://junejulyaugust.github.io/euclidean-tensor-lab/attention-secant.html)

把单头视觉 Transformer 的注意力分数表压缩到秩 4 后，我们想知道哪些手写数字的预测会改变。只用原模型的分类分数和两种注意力输出取平均后的分类分数，每次选 200 张复查。三次训练的名单合计覆盖了 **611 次预测变化中的 521 次**。

这比按原始分数的瞬时变化率筛选多覆盖 69 次，比按中点的瞬时变化率筛选少覆盖 31 次。第三次训练中，压缩纠正了 959 号图上的错误。只用两组分数时，它排第 424，没能进入前 200。

三种筛选方法使用完全相同的预测结果。筛选方法决定先检查哪些图，分类准确率保持不变。我们没有测量运行时间。

[attention_secant.csv](data/attention_secant.csv)

### 2.8 [每个像素最多变一个灰度级，手写的 7 还会被识别成 7 吗？](https://junejulyaugust.github.io/euclidean-tensor-lab/probe-pixel.html)

两种二分类器都用全连接网络的 64 个特征和一个额外特征来区分 0 和 7。它们拟合线性分类器的分差时，对不同行同时亮起的重视程度不同。在 3767 号图上，两者都认出了 7。每个像素最多变一个灰度级，**只有行间权重减半的分类器可能把它误识别成 0**。

用 0 的分数减 7 的分数。即使按最有利于 0 的方式调整像素，完整权重的分差最多达到 −0.322 分。减半后最高可达 +0.181 分，越过了两类分数相等的界线。

允许整张图的像素同时改变。这个计算判断是否存在能改变预测的图像，不代表日常噪声会让模型出错的概率。

[probe_pixel.csv](data/probe_pixel.csv) · [probe_pixel_cases.csv](data/probe_pixel_cases.csv) · [probe_3767.json](data/probe_3767.json)

### 2.9 [压缩注意力后，怎样筛出预测发生变化的图片？](https://junejulyaugust.github.io/euclidean-tensor-lab/attention-late.html)

我们把单头视觉 Transformer 的注意力分数表压缩到秩 4。第一次测试用的是 10,000 张 MNIST 手写数字图，其中 192 张在压缩前后的预测不同。怎样优先选出这些图？我们把压缩前后的注意力输出按不同比例混合，据此估计哪些图片在压缩后最可能被识别成另一个数字。每种方法都选 200 张复查。当压缩后的输出占一半时，192 张中有 172 张入选。占四分之三时，入选的有 **183 张**。

三次训练都使用同一万张测试图。压缩前后共有 611 次预测不同，涉及 539 张图片。把压缩后输出的占比设为四分之三，三份复查名单合计包含其中的 557 次，涉及 497 张图片。

复查顺序不影响分类准确率。第一次测试时，原模型认对 9,524 张，压缩后认对 9,488 张。计算中间分数也需要处理全部图片，尚未验证能节省时间。

[attention_late.csv](data/attention_late.csv)

## 3. 复现实验

在仓库根目录使用 Python 3.13。[数据加载器](experiments/mnist.py#L25-L35)先核对 [Keras 公布的 SHA-256 校验值](https://github.com/keras-team/keras/blob/master/keras/src/datasets/mnist.py#L52-L60)，再读取文件。

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r experiments/requirements.txt
python -m unittest discover -s experiments -v
mkdir -p test-results/mnist-raw
curl --fail --location https://storage.googleapis.com/tensorflow/tf-keras-datasets/mnist.npz --output test-results/mnist-raw/mnist.npz
```

只复查压缩结果时，可以直接用[三个种子的完整模板](data/mnist_dense_seeds.json)。下面的[研究脚本](experiments/template_study.py#L32-L64)会重新生成 `data/template_study.csv` 和 `data/template_examples.json`，覆盖这两个文件。

```sh
python experiments/template_study.py test-results/mnist-raw/mnist.npz --output data
```

要从头[训练五种模型](experiments/mnist.py#L77-L95)，可以单独用以下命令。训练、压缩和验证结果都写进 `test-results/mnist-replay/`，保留仓库中的记录。最后四条命令逐字节比较文件。跨平台浮点计算可能出现差异。

```sh
python experiments/mnist.py --archive test-results/mnist-raw/mnist.npz --output test-results/mnist-replay
python experiments/template_study.py test-results/mnist-raw/mnist.npz --data test-results/mnist-replay --output test-results/mnist-replay
python experiments/validate_templates.py test-results/mnist-raw/mnist.npz --output test-results/mnist-replay
cmp data/template_validation.csv test-results/mnist-replay/template_validation.csv
cmp data/mnist_runs.csv test-results/mnist-replay/mnist_runs.csv
cmp data/mnist_predictions.csv test-results/mnist-replay/mnist_predictions.csv
cmp data/template_study.csv test-results/mnist-replay/template_study.csv
```

在同一个环境里复现隐藏层和测量实验。第二条命令读取仓库里固定的完整模板，重新训练秩 1 隐藏层。第三条命令只用前 55,000 张重训两个模型。

```sh
python experiments/hidden.py test-results/mnist-raw/mnist.npz --output test-results/hidden-replay
python experiments/probes.py test-results/mnist-raw/mnist.npz --output test-results/hidden-replay
python experiments/probe_validation.py test-results/mnist-raw/mnist.npz --output test-results/hidden-replay
cmp data/hidden_runs.csv test-results/hidden-replay/hidden_runs.csv
cmp data/probe_pair.json test-results/hidden-replay/probe_pair.json
cmp data/probe_runs.csv test-results/hidden-replay/probe_runs.csv
cmp data/probe_validation.csv test-results/hidden-replay/probe_validation.csv
cmp data/probe_ten.csv test-results/hidden-replay/probe_ten.csv
```

不重新训练时，在仓库根目录直接运行 `python3 experiments/attention_forward.py`。程序只需 Python 标准库，读取已保存的权重和四张示例图。用 `index` 选择 0 至 3，把 `reverse` 改成 `True` 可以倒排图块。

要重新[训练单头 Transformer](experiments/attention.py#L22-L75)和[比较分数替换](experiments/attention_distance.py#L19-L66)，用上面的环境和已校验的压缩包。第二条训练命令单独重训宽度 32 的模型。两次生成的原预测应当一一对应。

```sh
python experiments/attention.py test-results/mnist-raw/mnist.npz --output test-results/attention-replay
python experiments/attention_distance.py test-results/mnist-raw/mnist.npz --output test-results/attention-replay
for name in attention_runs.csv attention_predictions.csv attention_trace.json attention_k8.json attention_spectrum.json attention_summary.csv attention_distances.csv
do
    cmp "data/$name" "test-results/attention-replay/$name" || break
done
```

下一条命令从相同种子重训三个宽头模型。测试逐行核对上一轮的标签、原判断、替换后判断和注意力距离。轨迹图只用于解释排序后发现的一次遗漏。

```sh
python experiments/attention_audit.py test-results/mnist-raw/mnist.npz --output test-results/audit-replay
cmp data/attention_audit.csv test-results/audit-replay/attention_audit.csv
cmp data/attention_path.json test-results/audit-replay/attention_path.json
```

用同一份归档从头训练两种划分的模型。[行列实验](experiments/probe_axes.py#L16-L73)复用[逐对计分](experiments/probes.py#L134-L155)。测试逐项核对旧的对角与完整加权结果，并检查 0 和 7 的三次分歧。

```sh
python experiments/probe_axes.py test-results/mnist-raw/mnist.npz --output test-results/axes-replay
cmp data/probe_axes.csv test-results/axes-replay/probe_axes.csv
cmp data/probe_axis_cases.csv test-results/axes-replay/probe_axis_cases.csv
```

[核心代码](experiments/attention_midpoint.py#L16-L37) · 压缩 Transformer 的注意力后，哪些图片的预测会变？

```sh
python experiments/attention_midpoint.py test-results/mnist-raw/mnist.npz --output test-results/attention-midpoint-replay
cmp data/attention_midpoint.csv test-results/attention-midpoint-replay/attention_midpoint.csv
cmp data/attention_midpoint_case.json test-results/attention-midpoint-replay/attention_midpoint_case.json
```

[核心代码](experiments/probe_half.py#L15-L21) · 降低行间权重后，为什么有些数字反而识别对了？

```sh
python experiments/probe_half.py test-results/mnist-raw/mnist.npz --output test-results/probe-half-replay
cmp data/probe_half.csv test-results/probe-half-replay/probe_half.csv
cmp data/probe_half_cases.csv test-results/probe-half-replay/probe_half_cases.csv
cmp data/probe_717.json test-results/probe-half-replay/probe_717.json
```

[核心代码](experiments/attention_secant.py#L15-L25) · 只用两组分类分数，能预判哪些图片会受压缩影响吗？

```sh
python experiments/attention_secant.py test-results/mnist-raw/mnist.npz --output test-results/attention-secant-replay
cmp data/attention_secant.csv test-results/attention-secant-replay/attention_secant.csv
```

[核心代码](experiments/probe_pixel.py#L18-L61) · 每个像素最多变一个灰度级，手写的 7 还会被识别成 7 吗？

```sh
python experiments/probe_pixel.py test-results/mnist-raw/mnist.npz --output test-results/probe-pixel-replay
cmp data/probe_pixel.csv test-results/probe-pixel-replay/probe_pixel.csv
cmp data/probe_pixel_cases.csv test-results/probe-pixel-replay/probe_pixel_cases.csv
cmp data/probe_3767.json test-results/probe-pixel-replay/probe_3767.json
```

[核心代码](experiments/attention_late.py#L15-L25) · 压缩注意力后，怎样筛出预测发生变化的图片？

```sh
python experiments/attention_late.py test-results/mnist-raw/mnist.npz --output test-results/attention-late-replay
cmp data/attention_late.csv test-results/attention-late-replay/attention_late.csv
```

## 4. 在本机运行打包好的网站

从 [GitHub Releases](https://github.com/JuneJulyAugust/euclidean-tensor-lab/releases/latest) 下载文件名以 `-site.zip` 结尾的压缩包。解压后进入含有 `index.html` 的目录，运行 `python3 -m http.server 8000 --bind 127.0.0.1`，打开[中文课程](http://127.0.0.1:8000/)。压缩包已包含浏览器端的 Python 运行环境。通过本机服务器加载网页，浏览器才能正常启动执行练习的后台线程。

## 5. 构建和扩展网页

使用 Node.js 22 或更新版本。构建前确保 `dist/` 为空或尚未创建，避免误发旧页面。构建时直接读取已提交的数据，不需要重新训练。页面、字体、Python 运行时和数据会输出到 `dist/`。

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run preview
```

打开[本机预览](http://127.0.0.1:8000/)。另开终端，首次使用时运行 `npx playwright install chromium webkit`。分别执行 `npm run check:browser` 和 `BROWSER=webkit npm run check:browser`。两种浏览器引擎都会执行全部练习，检查中英文页面的链接、交互和 320、375、1,366 像素宽度下的排版，并逐字节核对网页提供的下载数据与 `dist/` 中的文件。[MNIST 测试](tests/mnist.test.mjs)还会对照浏览器计算结果与导出的模型得分。

- 在 [chapters](chapters) 中成对编写中英文 Markdown。每个段落写在一行，用空行分隔。每段 Python 都应能单独运行。KaTeX 在构建时渲染公式。
- 在 [site/topics.mjs](site/topics.mjs) 中登记新专题。在 [site/layout.mjs](site/layout.mjs) 中维护课程标题，在 [site/diagrams.mjs](site/diagrams.mjs) 中维护插图。[构建脚本](site/build.mjs)调用[课程渲染器](site/lessons.mjs)生成静态页面。
- [math.js](site/assets/math.js) 负责几何计算，[mnist-model.js](site/assets/mnist-model.js) 负责模型推理。先检验公式，再接入控件。
- 比较新模型时保持训练和测试划分、样本顺序、评分规则不变。事先写下预测和能推翻预测的对照，保留原始记录。更新数据后重新核对报告中的数字和结论。

每次公开研究，在 [site/highlights.mjs](site/highlights.mjs) 开头追加一条中英文发现，保留原记录的日期和版本。说明一项研究意义、具体分母和对照、局限或反例，链接课程与原始数据。首页展示最新一条，研究亮点页展示历次记录。每天的本地研究在 `research-drafts/` 单独维护双语草稿和汇总，不进入构建或发布分支。

每次公开更新先执行 `git fetch --tags origin`，在 `site/layout.mjs` 更新 `release` 的版本号和发布日期（UTC）。教学或功能扩展增加次版本号，勘误增加补丁版本号。运行 `npm run build` 和 `npm run check:release`。该检查要求候选版本高于所有本地正式标签，且中英文首页版本和日期一致。通过测试后，将 `dist/` 内容打包成 `euclidean-tensor-lab-vX.Y.Z-site.zip`，为对应的源码提交创建同名版本的 GitHub Release 并附上压缩包。用 `gh release view --json tagName,publishedAt` 核对记录。未发布的研究草稿按日期和轮次单独编号。

中英文数学速查的算例分别保存在 `site/guide.zh.md` 和 `site/guide.en.md`。

网站由 `gh-pages` 分支的根目录发布，源码保存在 `main`。更新时先获取远端分支。如果还没有发布工作树，运行 `git worktree add test-results/pages gh-pages`。用 `cp -R dist/. test-results/pages/` 复制验证后的构建结果，检查差异并移除过期的网页产物。需要发布时只在该分支提交并推送网页产物。

[第三方组件说明](THIRD_PARTY.md)
