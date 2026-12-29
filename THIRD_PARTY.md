# Third-party sources and notices · 第三方来源与许可

## Handwriting data · 手写数字数据

E. Alpaydin and C. Kaynak (1998). [Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49). UCI Machine Learning Repository. [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

The [original training and test files](data/optdigits/README.md) are unchanged. The [experiment](experiments/digits.py) divides pixel counts by 16 and shifts selected inputs with zero padding. The [interactive page](https://junejulyaugust.github.io/euclidean-tensor-lab/en/digits.html) uses ten test grids and allows local edits.

[原始训练与测试文件](data/optdigits/README.md)保持原样。[实验脚本](experiments/digits.py)将像素计数除以 16，对部分输入做平移并用零填补空位。[交互页面](https://junejulyaugust.github.io/euclidean-tensor-lab/digits.html)选取十张测试样图，允许在本地编辑。

## Runtime · 运行时

The build copies unmodified runtime files and licenses into the published site. Versions are pinned in [package-lock.json](package-lock.json). 构建脚本把下列原版文件和许可证放入发布分支，版本由锁文件固定。

- [Pyodide 0.29.3 source](https://github.com/pyodide/pyodide/tree/0.29.3) · [Mozilla Public License 2.0](site/assets/licenses/Pyodide.txt)
- [CPython 3.13.2 source](https://github.com/python/cpython/tree/v3.13.2) · [Python license](site/assets/licenses/CPython.txt)
- [KaTeX](https://github.com/KaTeX/KaTeX) · [MIT](https://junejulyaugust.github.io/euclidean-tensor-lab/assets/licenses/katex.txt)
- [DM Sans](https://junejulyaugust.github.io/euclidean-tensor-lab/assets/licenses/dm-sans.txt), [Newsreader](https://junejulyaugust.github.io/euclidean-tensor-lab/assets/licenses/newsreader.txt) and [IBM Plex Mono](https://junejulyaugust.github.io/euclidean-tensor-lab/assets/licenses/ibm-plex-mono.txt) · SIL Open Font License, distributed through Fontsource.
