# 张量的欧氏几何 · Tensor Lab

[English](README.md) · [打开中文课程](https://junejulyaugust.github.io/euclidean-tensor-lab/) · [英文课程](https://junejulyaugust.github.io/euclidean-tensor-lab/en/) · [八组交互实验](https://junejulyaugust.github.io/euclidean-tensor-lab/experiments.html)

两台摄像头数到 3 辆车和 7 辆车。屏幕显示了 7，为什么存档会记到另一台名下？先[切换摄像头](https://junejulyaugust.github.io/euclidean-tensor-lab/chapter-01.html#step-2)，再[逐格排查错存的读数](https://junejulyaugust.github.io/euclidean-tensor-lab/chapter-01.html#step-4)。同一组数据会出现在后面的矩阵乘法、检索和加权平均里。每章最后换一组数字自测，选完就能看到解释。

## 从高中数学开始

第一课只做一件事，用循环读出列表中的一个数。再用同一个循环读懂向量、点积和矩阵。网页中的 Python 代码可以直接改写、运行、停止和恢复。首次运行按需加载约 12 MB 未压缩的解释器文件，每次运行使用独立环境。只运行自己信任的代码。

| 想理解的问题 | 阅读 | 动手试 |
| --- | --- | --- |
| 公式怎样写成循环？ | [预备课](chapters/prelude.zh.md) · [共享下标](chapters/01.zh.md) | [计算一个点积](https://junejulyaugust.github.io/euclidean-tensor-lab/prelude.html) |
| 什么样的共享能降低代价？ | [几何代价](chapters/02.zh.md) · [张量秩](chapters/03.zh.md) | [拖动顶点，转动投影方向](https://junejulyaugust.github.io/euclidean-tensor-lab/lab.html) |
| 排名正确意味着什么？ | [交叉路径](chapters/04.zh.md) · [检索和舍入](chapters/05.zh.md) · [训练与注意力](chapters/06.zh.md) | [比较模型](https://junejulyaugust.github.io/euclidean-tensor-lab/compare.html) |
| 这些结果与数论有什么联系？ | [七个专题](https://junejulyaugust.github.io/euclidean-tensor-lab/frontier.html) | [查阅原始证明和形式化范围](https://github.com/openai/math/blob/main/history.md) |

本项目独立编写。数学专题区分了精确的张量变换、允许误差的检索任务和实际训练结果。2026 年 12 月的手稿各有自己的形式化核验范围，具体说明见各篇原始链接。项目测试只核对本站的计算与示例。

在实验 07 和 08 中调整控件后，复制地址就能分享当前设置。试着打开[留出的查询 (5, 5)](https://junejulyaugust.github.io/euclidean-tensor-lab/joint.html#model=joint&regime=split&seed=0&i=5&j=5)，切换语言后仍能看到同一次实验。链接只保存实验设置。编辑过的 Python 代码仅留在当前页面。

## 复现实验

如果允许一张表同时读取查询的两个字段和候选键的一个字段，会有多大帮助？[第六章](chapters/06.zh.md)先证明原模型有四道题无法同时答对。[实验 07](experiments/joint.zh.md)把其中一张表换成三维表。训练覆盖全部查询时，新模型在 10,240 次普通测试中全部答对。另用 48 种组合训练时，在其余组合的 10,240 次普通测试中只答对了 423 次。你可以查看[每个查询的八个得分](https://junejulyaugust.github.io/euclidean-tensor-lab/joint.html)。

每组实验都使用五个随机种子。手写数字实验采用 [UCI 的真实手写数据](data/optdigits/README.md)，训练集和测试集来自不同的书写者。其余七组实验用程序生成样本。各组的任务、输入特征、参数量和指标有所不同，适合在同一组内比较模型。

| 交互实验 | 改变什么条件？ | 方法与原始结果 |
| --- | --- | --- |
| [手写数字](https://junejulyaugust.github.io/euclidean-tensor-lab/digits.html) | 把数字水平移动一列，比较低秩模板、完整模板和 Transformer。 | [方法](experiments/digits.zh.md) · [记录](data/digits_runs.csv) |
| [左转还是右转](https://junejulyaugust.github.io/euclidean-tensor-lab/turns.html) | 旋转或镜像一条路径，哪些特征能保留转向？ | [方法](experiments/turns.zh.md) · [记录](data/turns_runs.csv) |
| [张量补全](https://junejulyaugust.github.io/euclidean-tensor-lab/completion.html) | 展示表中 25%、50% 或 75% 的数值，预测相同的一组缺失项。 | [方法](experiments/completion.zh.md) · [记录](data/completion_runs.csv) |
| [检索](https://junejulyaugust.github.io/euclidean-tensor-lab/compare.html) | 保持八条记录不变，改变匹配规则。 | [方法](experiments/README.zh.md) · [记录](data/runs.csv) |
| [预留组合](https://junejulyaugust.github.io/euclidean-tensor-lab/research.html) | 用 48 种查询训练，留出 16 种，比较特征中有无正确规则时的表现。 | [方法](experiments/transfer.zh.md) · [记录](data/transfer_runs.csv) |
| [藏在编号里的圆](https://junejulyaugust.github.io/euclidean-tensor-lab/discovery.html) | 给符号重新编号，让模型学习角度，再换用更难区分的干扰项。 | [方法](experiments/discovery.zh.md) · [记录](data/discovery_runs.csv) |
| [多一个下标](https://junejulyaugust.github.io/euclidean-tensor-lab/joint.html) | 把一张二维表换成三维表，再逐格核对 64 种查询。 | [方法](experiments/joint.zh.md) · [记录](data/joint_runs.csv) |
| [重新编号](https://junejulyaugust.github.io/euclidean-tensor-lab/renaming.html) | 用八种换名方案，分别控制初始角度、并列计分和干扰项。 | [方法](experiments/renaming.zh.md) · [记录](data/renaming_runs.csv) |

使用 Python 3.13。以下命令把新结果写进独立目录，保留已发布的原始数据。

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r experiments/requirements.txt
python -m unittest discover -s experiments -v
python experiments/digits.py --output test-results/replay
python experiments/turns.py --output test-results/replay
python experiments/completion.py --output test-results/replay
python experiments/run.py --output test-results/replay
python experiments/transfer.py --output test-results/replay
python experiments/discovery.py --output test-results/replay
python experiments/joint.py --output test-results/replay
python experiments/renaming.py --output test-results/replay
```

每个训练脚本都可以单独运行。[数据字典](data/README.md)说明了各组原始记录、示例预测和汇总结果之间的关系。

## 在本机运行打包好的网站

从 [GitHub Releases](https://github.com/JuneJulyAugust/euclidean-tensor-lab/releases/latest) 下载文件名以 `-site.zip` 结尾的压缩包。解压后进入含有 `index.html` 的目录，运行 `python3 -m http.server 8000 --bind 127.0.0.1`，打开[中文课程](http://127.0.0.1:8000/)。压缩包已包含浏览器端的 Python 运行环境。通过本机服务器加载网页，浏览器才能正常启动执行练习的后台线程。

## 构建和扩展网页

使用 Node.js 22 或更新版本。构建时直接读取已提交的数据，不需要重新训练。页面、字体、Python 运行时和数据会输出到 `dist/`。

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run preview
```

打开[本机预览](http://127.0.0.1:8000/)。另开终端，首次使用时运行 `npx playwright install chromium webkit`。分别执行 `npm run check:browser` 和 `BROWSER=webkit npm run check:browser`。两种浏览器引擎都会执行全部练习，检查中英文页面的链接、交互和 320、375、1,366 像素宽度下的排版，并逐字节核对网页提供的下载数据与 `dist/` 中的文件。JavaScript 测试还会检查每次训练所得的系数是否满足分差下界。

- 在 [chapters](chapters) 中成对编写中英文 Markdown。每个段落写在一行，用空行分隔。每段 Python 都应能单独运行。KaTeX 在构建时渲染公式。
- 在 [site/topics.mjs](site/topics.mjs) 中登记新专题。[site/layout.mjs](site/layout.mjs) 管理主线课程标题和插图。[构建脚本](site/build.mjs)调用[课程渲染器](site/lessons.mjs)生成静态页面。
- 在 [math.js](site/assets/math.js) 和 [cyclic.js](site/assets/cyclic.js) 中维护交互数学计算。先检验公式，再接入控件。
- 比较新模型时保持样本和读出方式不变。事先写下预测和能推翻预测的对照，保留原始记录。更新数据后重新核对报告中的数字和结论。

每页的“最新发布”链接指向最近一次正式发布的 GitHub 版本。在线课程可能包含 `main` 的后续更新。发布新版本后，用 `gh release view --json tagName,publishedAt` 核对标签和发布日期，更新 `site/layout.mjs` 中的 `release`。中英文数学速查的算例分别保存在 `site/guide.zh.md` 和 `site/guide.en.md`。

网站由 `gh-pages` 分支的根目录发布，源码保存在 `main`。更新时先获取远端分支。如果还没有发布工作树，运行 `git worktree add test-results/pages gh-pages`。用 `cp -R dist/. test-results/pages/` 复制验证后的构建结果，检查差异和过期文件。需要发布时只在该分支提交并推送网页产物。

[第三方组件说明](THIRD_PARTY.md)
