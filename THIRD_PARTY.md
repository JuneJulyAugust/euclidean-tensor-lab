# Third-party sources and notices · 第三方来源与许可

## MNIST handwritten digits · MNIST 手写数字

MNIST © Yann LeCun and Corinna Cortes. Derived from the original NIST datasets. [Keras dataset documentation](https://keras.io/api/datasets/mnist/) · [Creative Commons Attribution-ShareAlike 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/).

The [Keras loader](https://github.com/keras-team/keras/blob/master/keras/src/datasets/mnist.py#L52-L60) publishes the [archive URL](https://storage.googleapis.com/tensorflow/tf-keras-datasets/mnist.npz) and its SHA-256 digest. The [experiment](experiments/mnist.md) reads the original 60,000 training images and 10,000 test images. For model input it divides pixel values by 255. The full archive stays outside the repository.

The [browser examples](data/mnist.json) store 12 original test images as flat lists of pixel values in row order. The examples, [prediction records](data/mnist_predictions.csv) and [compression comparisons](data/template_examples.json) include test labels. The [neuron examples](data/hidden_trace.json) include test pixels and labels. The [network predictions](data/hidden_predictions.csv) include labels. The [synthetic example](data/probe_pair.json) rescales and mixes test images 0 and 3. The [Transformer trace](data/attention_trace.json) and [Python example](data/attention_k8.json) preserve four images and their labels. The [order comparison](data/attention_predictions.csv) and [score replacements](data/attention_distances.csv) include labels. The [audit](data/attention_audit.csv) includes labels and the [interpolation record](data/attention_path.json) includes image 959 and its label. The [row and column comparison](data/probe_axis_cases.csv) includes the labels of three test images. The [example of 717](data/probe_717.json) preserves test image 717 and its label. The [example of 3767](data/probe_3767.json) preserves test image 3767 and its label. The reproduced and adapted MNIST pixels and labels retain the [CC BY-SA 3.0 license](https://creativecommons.org/licenses/by-sa/3.0/).

MNIST 由美国国家标准与技术研究院（NIST）的原始数据集衍生而来，版权归 Yann LeCun 和 Corinna Cortes 所有。[Keras 数据集说明](https://keras.io/api/datasets/mnist/)列明其许可为[知识共享署名－相同方式共享 3.0 未本地化版本](https://creativecommons.org/licenses/by-sa/3.0/)。

[Keras 加载代码](https://github.com/keras-team/keras/blob/master/keras/src/datasets/mnist.py#L52-L60)给出原始压缩包地址和 SHA-256 校验值。[实验](experiments/mnist.zh.md)读取原有的 60,000 张训练图和 10,000 张测试图，把像素值除以 255 后输入模型。仓库未收录完整压缩包。

[网页样本](data/mnist.json)把 12 张原始测试图逐行展开，保留原始像素值。样本、[逐图预测](data/mnist_predictions.csv)和[压缩对照样本](data/template_examples.json)含有测试标签。[神经元示例](data/hidden_trace.json)保存测试图像素和标签，[网络预测](data/hidden_predictions.csv)保留标签。[合成示例](data/probe_pair.json)对第 0、3 号测试图做亮度缩放和混合。[Transformer 跟踪记录](data/attention_trace.json)和 [Python 示例](data/attention_k8.json)保存四张图及其标签。[顺序对照](data/attention_predictions.csv)和[分数替换实验](data/attention_distances.csv)包含测试标签。[复查对照](data/attention_audit.csv)含有测试标签，[插值记录](data/attention_path.json)保存第 959 张图及其标签。[行列对照](data/probe_axis_cases.csv)保存三张测试图的标签。[717 号示例](data/probe_717.json)保留原图像素及标签。[3767 号示例](data/probe_3767.json)保留原图像素及标签。收录及改编的 MNIST 像素和标签沿用 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) 许可。

## Historical data for offline reproduction · 旧版离线复现数据

E. Alpaydin and C. Kaynak (1998). [Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49). UCI Machine Learning Repository. [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

The [original training and test files](data/optdigits/README.md) are unchanged. The [archived experiment](experiments/digits.py) divides pixel counts by 16 and shifts selected inputs with zero padding. These files are excluded from the current site.

[原始训练与测试文件](data/optdigits/README.md)保持原样。[旧版实验脚本](experiments/digits.py)将像素计数除以 16，对部分输入做平移并用零填补空位。当前站点不再包含这些文件。

## Runtime · 运行时

The build copies unmodified runtime files and licenses into the published site. Versions are pinned in [package-lock.json](package-lock.json). 构建脚本把下列原版文件和许可证放入发布分支，版本由锁文件固定。

- [Pyodide 0.29.3 source](https://github.com/pyodide/pyodide/tree/0.29.3) · [Mozilla Public License 2.0](site/assets/licenses/Pyodide.txt)
- [CPython 3.13.2 source](https://github.com/python/cpython/tree/v3.13.2) · [Python license](site/assets/licenses/CPython.txt)
- [KaTeX](https://github.com/KaTeX/KaTeX) · [MIT](https://junejulyaugust.github.io/euclidean-tensor-lab/assets/licenses/katex.txt)
- [DM Sans](https://junejulyaugust.github.io/euclidean-tensor-lab/assets/licenses/dm-sans.txt), [Newsreader](https://junejulyaugust.github.io/euclidean-tensor-lab/assets/licenses/newsreader.txt) and [IBM Plex Mono](https://junejulyaugust.github.io/euclidean-tensor-lab/assets/licenses/ibm-plex-mono.txt) · SIL Open Font License, distributed through Fontsource.
