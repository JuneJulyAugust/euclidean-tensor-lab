# 张量的欧氏几何 · Tensor Lab

[English](README.md) · [中文课程](https://junejulyaugust.github.io/euclidean-tensor-lab/) · [English course](https://junejulyaugust.github.io/euclidean-tensor-lab/en/)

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

每页的“最新发布”链接指向最近一次正式发布的 GitHub 版本。在线课程可能包含 `main` 的后续更新。发布新版本后，用 `gh release view --json tagName,publishedAt` 核对标签和发布日期，更新 `site/layout.mjs` 中的 `release`。中英文数学速查的算例分别保存在 `site/guide.zh.md` 和 `site/guide.en.md`。

网站由 `gh-pages` 分支的根目录发布，源码保存在 `main`。更新时先获取远端分支。如果还没有发布工作树，运行 `git worktree add test-results/pages gh-pages`。用 `cp -R dist/. test-results/pages/` 复制验证后的构建结果，检查差异并移除过期的网页产物。需要发布时只在该分支提交并推送网页产物。

[第三方组件说明](THIRD_PARTY.md)
