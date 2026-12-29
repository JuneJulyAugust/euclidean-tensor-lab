# Optical Recognition of Handwritten Digits · 手写数字原始数据

E. Alpaydin and C. Kaynak (1998). [Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49). UCI Machine Learning Repository. [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

[Source archive](https://archive.ics.uci.edu/static/public/80/optical+recognition+of+handwritten+digits.zip). We retain the two files byte for byte. Each row holds 64 counts in row order followed by the label. Each count records how many of 16 pixels in a 4 × 4 block were set. The 30 writers in training and 13 writers in testing are disjoint. [Training code](../../experiments/digits.py) divides counts by 16, applies horizontal shifts in selected conditions and exports the first test example of each class into [digits.json](../digits.json).

两个文件直接取自原始压缩包，内容未修改。每行按行序存储 64 个计数，最后是类别。每个计数表示一个 4 × 4 小块中有多少个像素被点亮。训练集与测试集分别来自 30 位和另外 13 位书写者。[训练脚本](../../experiments/digits.py)把计数除以 16，在指定条件下做水平平移，并把每类第一张测试图导出到[网页数据](../digits.json)。

| File · 文件 | Rows · 行数 | SHA-256 |
| --- | ---: | --- |
| [optdigits.tra](optdigits.tra) | 3,823 | `e1b683cc211604fe8fd8c4417e6a69f31380e0c61d4af22e93cc21e9257ffedd` |
| [optdigits.tes](optdigits.tes) | 1,797 | `6ebb3d2fee246a4e99363262ddf8a00a3c41bee6014c373ed9d9216ba7f651b8` |
