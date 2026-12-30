我们训练了一个单头视觉 Transformer 来识别手写数字。把注意力分数表压缩到秩 4 后，有些图片的预测变了。假如每次只能检查一万张测试图中的 200 张，该优先检查哪些图？三次实验中，根据压缩过程中点的分数变化率挑选图片，名单覆盖了 611 次预测变化中的 552 次。

## 1. 为什么压缩之前认成了 9，压缩之后却认出了 4？

看下面的 959 号图。这是 MNIST 手写数字测试集中的一张，编号从 0 开始。模型给 0 到 9 各打一个分，得分最高的数字就是预测结果。这张图的正确答案是 4。第三次训练后，原模型给 9 打了 5.78 分，给 4 打了 5.45 分。9 多了约 0.33 分，所以它选错了。

我们让 Transformer 简化一次计算。它把图片切成 16 块，算出每块要向其他块借多少信息。它用一张 16 行、16 列的注意力分数表表示图块之间的关系。这张表与最后输出的十个数字得分是两个不同的量。每行减去自己的平均数，再用四张简单的表相加去近似它。每张简单表的每一行都是同一串数的倍数。训练好的其他部分都保持不变。

简化后，这张图上 4 反而领先 9 约 0.20 分，选对了。同一张图在压缩前后预测的数字不同，就计一次**预测变化**。这次压缩纠正了错误，也有其他图从识别正确变成识别错误。我们用全部图片核对两份各有 200 张的名单，看哪份包含更多预测发生变化的图片。

<!-- compareRuns -->

- 第一组蓝条显示，有 192 张图在压缩前后的预测不同。按起点斜率排序，前 200 张中包含其中的 146 张。按中点斜率排序，前 200 张中包含 183 张。两份名单都只有 200 个位置。点击第三次训练，可看到 959 号图所在那次的结果。
- 横条显示名单中有多少张图的预测发生变化。要知道谁答对了，还得核对手写数字的真实标签。

## 2. 怎样计算中点和斜率？

取原模型在图块之间交换完信息后的一串数，再取简化后得到的同一串数。把对应位置的两个值相加除以 2，得到中点。例如某个位置从 2 变为 8，中点就是 $(2+8)/2=5$。把这串中间值送入模型剩下的部分，重新算十个数字的分数。图像的像素一直没变。

把起点到终点的全程记作 1。只看 4 和 9，用 4 的分数减去 9 的分数。差是负数，4 落后。差是正数，4 领先。**斜率**告诉我们，如果保持此刻的变化速度，走完整个单位，分差会增加多少。

读[起点记录](data/attention_path.json)和[中点记录](data/attention_midpoint_case.json)。在中点，4 现在得 5.9101 分，9 得 6.3653 分。此刻 4 的分数在涨，9 的分数在降。两者相减，得到追赶的速度。

$$
\begin{aligned}
5.9101-6.3653&=-0.4552,\cr
0.6956-(-0.4820)&=1.1776.
\end{aligned}
$$

还剩半程，所以只能再加半个单位的变化量。估计的结果是 4 反超约 0.13 分。

$$
\begin{aligned}
-0.4552+1.1776/2\cr
=-0.4552+0.5888\cr
=0.1336.
\end{aligned}
$$

在起点，4 还在越落越远。运行下面的程序，比较两次估计。把最后一个 0.5 改成 1，看看多走半步会多算多少。

```python
def estimate(gap, slope, remaining):
    return round(gap + slope * remaining, 4)

print(estimate(5.4545 - 5.7827, 1.0170 - 2.8565, 1))
print(estimate(5.9101 - 6.3653, 0.6956 + 0.4820, 0.5))
```

起点估计约为 −2.17 分。中点估计约为 +0.13 分，更接近实际的 +0.20 分。实际程序用自动微分计算斜率，也就是把每一步算出的值和变化速度一起传给下一步。可以[查看这张图沿途的分数](attention-audit.html#missed-case)。

## 3. 名单是怎样排出来的？

对每张图估计十个最终分数。从九个对手中找出估计分数最高的那个，减去原赢家的估计分数。差越大，排得越靠前。平分时先选图号小的。两份名单都排好后，才用真正的最终答案评分。

[原定检验](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.5.0/site/attention-audit.zh.md)要求三次训练中，中点斜率法选出的 200 张图都要比起点斜率法包含更多预测变化。每次训练用同样的 60,000 张图学五遍。把控制初始权重和图片顺序的数字叫种子。三次依次用 0、1、2。每次用同样的 10,000 张测试图。

| 训练 | 预测变化 | 起点法 | 中点法 |
|:--|--:|--:|--:|
| 1 | 192 | 146 | 183 |
| 2 | 220 | 151 | 183 |
| 3 | 199 | 155 | 186 |

预测通过。两份名单对比，中点法独有的预测变化有 108 次，起点法独有的有 8 次，净增加 $108-8=100$ 次。第三次的 3749 号图从正确的 6 变成 0。它从第 182 位掉到第 201 位，差一个位置。漏掉的 59 次里，只有 5 次在中点和终点换了最强对手。

中点法三份名单共 600 个位置。552 次预测发生变化，其中 181 次纠正了错误，277 次引入了错误，94 次前后都错。其余 48 次预测不变。这里统计的是三次训练的结果，同一张图可能重复出现。我们没有测量运行时间。

## 4. 自己核对一次

在下方逐图记录里选 `seed=2`、`index=959`。`full` 和 `approx` 是原答案和新答案。`start_rank` 是 1,356，`mid_rank` 是 176。两列名次只有后者不超过 200。要查对错，用相同种子和图号去[原表](data/attention_audit.csv)读 `label`。

[训练环境和原始数据](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.6.0/README.zh.md#3-复现实验) · [核心代码](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.6.0/experiments/attention_midpoint.py#L16-L37)

从仓库根目录复跑。

```sh
python experiments/attention_midpoint.py test-results/mnist-raw/mnist.npz --output test-results/attention-midpoint-replay
cmp data/attention_midpoint.csv test-results/attention-midpoint-replay/attention_midpoint.csv
cmp data/attention_midpoint_case.json test-results/attention-midpoint-replay/attention_midpoint_case.json
```

[attention_midpoint.csv](data/attention_midpoint.csv) · [attention_midpoint_case.json](data/attention_midpoint_case.json)

[MNIST](https://keras.io/api/datasets/mnist/) © Yann LeCun & Corinna Cortes · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) · [历次研究亮点](highlights.html)

下一次 Transformer 实验用起点和中点的两次读数估计最终得分。只有三次训练的前 200 张名单都比起点斜率法覆盖更多预测变化，才支持新方法。否则检查遗漏的图片。

继续看实验结果 [只用两组分类分数，能预判哪些图片会受压缩影响吗？](attention-secant.html)
