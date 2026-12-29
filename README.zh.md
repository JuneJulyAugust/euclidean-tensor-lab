# 张量的欧氏几何 · Tensor Lab

[English](README.md) · [打开中文课程](https://junejulyaugust.github.io/euclidean-tensor-lab/) · [英文课程](https://junejulyaugust.github.io/euclidean-tensor-lab/en/) · [交互研究笔记](https://junejulyaugust.github.io/euclidean-tensor-lab/research.html)

模型见过每一个数字，能推算出新的组合吗？在一组检索实验中，单层 Transformer 对熟悉查询的准确率为 99.46%，对预留查询的准确率为 25.71%。给另一个模型提供四种候选特征，其中包括正确的周期加法特征，它只训练四个系数就能全部答对。[研究笔记](experiments/transfer.zh.md)解释哪些知识来自训练，哪些在设计特征时就已经给定。

## 从高中数学开始

第一课只做一件事，用循环读出列表中的一个数。再用同一个循环读懂向量、点积和矩阵。网页中的 Python 代码可以直接改写、运行、停止和恢复。首次运行按需加载约 12 MB 未压缩的解释器文件，每次运行使用独立环境。只运行自己信任的代码。

| 想理解的问题 | 阅读 | 动手试 |
| --- | --- | --- |
| 公式怎样写成循环？ | [预备课](chapters/prelude.zh.md) · [共享下标](chapters/01.zh.md) | [计算一个点积](https://junejulyaugust.github.io/euclidean-tensor-lab/prelude.html) |
| 什么样的共享能降低代价？ | [几何代价](chapters/02.zh.md) · [张量秩](chapters/03.zh.md) | [拖动顶点，转动投影方向](https://junejulyaugust.github.io/euclidean-tensor-lab/lab.html) |
| 排名正确意味着什么？ | [交叉路径](chapters/04.zh.md) · [检索和舍入](chapters/05.zh.md) · [训练与注意力](chapters/06.zh.md) | [比较模型](https://junejulyaugust.github.io/euclidean-tensor-lab/compare.html) |
| 这些结果与数论有什么联系？ | [七个专题](https://junejulyaugust.github.io/euclidean-tensor-lab/frontier.html) | [查阅原始证明和形式化范围](https://github.com/openai/math/blob/main/history.md) |

本项目独立编写。数学专题区分了精确的张量变换、允许误差的检索任务和实际训练结果。2026 年 12 月的手稿各有自己的形式化核验范围，具体说明见各篇原始链接。项目测试只核对本站的计算与示例。

## 复现实验

[第一组实验](experiments/README.zh.md)用两种查表模型和单层 Transformer 比较同序、交叉与模八加法检索。[第二组实验](experiments/transfer.zh.md)让五种模型训练时只看 48 种查询，保留 16 种查询用于测试。每个随机种子下，各模型接收同一批样本并共用读出规则。模型参数量不同，实验只覆盖合成检索任务。

使用 Python 3.13。以下命令把新结果写进独立目录，保留已发布的原始数据。

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r experiments/requirements.txt
python -m unittest discover -s experiments -v
python experiments/run.py --output test-results/replay
python experiments/transfer.py --output test-results/replay
```

[数据字典](data/README.md) · [每次训练的结果](data/runs.csv) · [验证曲线](data/curves.csv) · [预留组合实验](data/transfer_runs.csv) · [排名诊断](data/transfer_ranks.csv)

## 构建和扩展网页

使用 Node.js 22 或更新版本。构建时直接读取已提交的数据，不需要重新训练。页面、字体、Python 运行时和数据会输出到 `dist/`。

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run preview
```

打开[本机预览](http://127.0.0.1:8000/)。在另一个终端首次使用时运行 `npx playwright install chromium`，再运行 `npm run check:browser`，检查所有中英文页面、交互、代码与手机宽度下的排版。JavaScript 测试还会检查每次训练所得的系数是否满足分差下界。

- 在 [chapters](chapters) 中成对编写中英文 Markdown。每个段落写在一行，用空行分隔。每段 Python 都应能单独运行。KaTeX 在构建时渲染公式。
- 在 [site/topics.mjs](site/topics.mjs) 中登记新专题。[site/layout.mjs](site/layout.mjs) 管理主线课程标题和插图。[构建脚本](site/build.mjs)调用[课程渲染器](site/lessons.mjs)生成静态页面。
- 在 [math.js](site/assets/math.js) 和 [cyclic.js](site/assets/cyclic.js) 中维护交互数学计算。先检验公式，再接入控件。
- 比较新模型时保持样本和读出方式不变。事先写下预测和能推翻预测的对照，保留原始记录。更新数据后重新核对报告中的数字和结论。

网站由 `gh-pages` 分支的根目录发布，源码保存在 `main`。更新时先获取远端分支。如果还没有发布工作树，运行 `git worktree add test-results/pages gh-pages`。用 `cp -R dist/. test-results/pages/` 复制验证后的构建结果，检查差异和过期文件。需要发布时只在该分支提交并推送网页产物。

[第三方组件说明](THIRD_PARTY.md)
