# Experiment data · 实验数据

The [handwriting files](optdigits/README.md) come from the UCI Machine Learning Repository. The remaining studies use generated examples. Each JSON summary records the settings for five seeds. CSV rows count evaluations, so one trained model may contribute several rows.

[手写数字文件](optdigits/README.md)来自 UCI 机器学习数据库。其余实验用程序生成样本。各组 JSON 汇总文件记录了五个随机种子的实验配置。同一个训练好的模型可能在多种条件下接受评估，因而占用多行 CSV 记录。

## Images, paths and tables · 图像、路径与表格

| File · 文件 | Unit of observation · 每行或每项 |
| --- | --- |
| [digits_runs.csv](digits_runs.csv) | 105 evaluations across classifiers, seeds and horizontal shifts of −1, 0 or +1 grid column. 105 次评估，按分类器、种子和水平平移列数划分。 |
| [digits.json](digits.json) | Means over the same 1,797 test images, ten example grids and seed 0 linear templates. 固定测试集的平均成绩、十张样图与种子 0 的线性模板。 |
| [turns_runs.csv](turns_runs.csv) | 100 evaluations, each on the same 2,048 paths at one angle in degrees. 100 次评估，每次将同一批 2,048 条路径旋转到指定角度。 |
| [turns.json](turns.json) | Counts pooled over five seeds, left-turn probabilities for three mirror pairs at four angles from seed 0 and 20 evaluations of the rotation-trained Transformer on its own training paths grouped by angle. 五次运行的合计正确数、种子 0 下三对镜像路径在四种角度的左转概率，以及旋转训练后按角度分别评估训练路径的 20 条记录。 |
| [completion_runs.csv](completion_runs.csv) | 60 fits. Train and test root mean squared error in table units for each model, seed and fraction revealed. 60 次拟合，记录训练与测试的均方根误差，单位与原表一致。 |
| [completion.json](completion.json) | Mean errors and one slice of the seed 0 tensor, including which entries were revealed. 平均误差和种子 0 的一个张量切片，含各位置的可见条件。 |

## Eight-record retrieval · 八条记录中的检索

Each query selects a value from eight records sampled from 64 addresses. Keys can recur across examples. In the transfer and discovery studies the split controls which query pairs were seen during training.

每次查询面对八条记录，键来自 64 个地址。不同样本间允许重复的键。预留组合和符号重命名实验按查询组合划分训练与测试范围。

| File · 文件 | Unit of observation · 每行或每项 |
| --- | --- |
| [examples.json](examples.json) | One test example per rule, seed 0. Zero-based slots. 每种规则一条样本，位置从 0 开始。 |
| [runs.csv](runs.csv) | One test score per task, model and seed. 45 次训练各一行。 |
| [curves.csv](curves.csv) | A fixed validation split per run, sampled at each checkpoint. 每次运行每个检查点的验证结果。 |
| [summary.json](summary.json) | Training configuration, means and between-seed sample standard deviations. 训练配置、均值和种子间样本标准差。 |
| [transfer_runs.csv](transfer_runs.csv) | Two test splits per fitted model, 25 fits. Blank weight cells mean the model does not use that feature. 每次训练测两组查询，空白权重表示未使用该特征。 |
| [transfer_ranks.csv](transfer_ranks.csv) | Four-table score terms and target rank among 64 keys, one row per seed and withheld query. 四张表的分数与正确键在全部 64 个键中的排名。 |
| [transfer.json](transfer.json) | Split configuration, example queries, means, sample standard deviations and correct counts. 预留组合实验设定、样本、均值、标准差和答对数。 |
| [discovery_runs.csv](discovery_runs.csv) | 80 evaluations by encoding, model, seed and split. Each row includes ordinary and strict accuracy. 80 次评估，按符号编码、模型、种子和查询集划分，含普通和严格两种准确率。 |
| [discovery_keys.csv](discovery_keys.csv) | 2,560 target scores and best rival scores, one pair per query, encoding, model and seed. Each rival matches the second field. 2,560 组目标与最强对手的分数，对手的第二字段都正确。 |
| [discovery.json](discovery.json) | Symbol permutation, trained angles and aggregate scores. 符号置换、学到的角度和汇总成绩。 |
| [joint_runs.csv](joint_runs.csv) | 45 evaluations from 30 fits. `signs` counts four specific gap checks per fit. Both split rows repeat that count. `strict_correct` counts unique wins among `queries` queries. 30 次训练产生 45 行评估。每个模型的四道分差题只测一次，预留和已见行重复显示。严格答对数按各自查询集统计。 |
| [joint.json](joint.json) | Records, training counts by query, and all eight scores at every query for 30 fits. Row `8*i+j` lists keys (0,j) through (7,j) in order. 逐次评估、每对查询的训练出现次数，以及 30 个模型对每对查询的八个分数。 |
| [renaming_runs.csv](renaming_runs.csv) | 135 fits using nine labelings, five seeds and three scoring conditions. `accuracy` uses 2,048 sampled trials per fit. `expected` and `strict` average over all possible random rival sets with and without tie credit. `hard` requires a unique win against seven matching second fields. 九种编号、五个种子、三种设置。每次抽测 2,048 条，另计算随机干扰项下允许并列获胜和要求独占第一的期望，以及第二字段均匹配时的严格胜率。 |
| [renaming.json](renaming.json) | Nine permutations including the identity, one worked example, per-run rates and five-seed means. 含原编号在内的九种排列、一道具体题、逐次成绩和五次均值。 |

`accuracy` is a fraction. `loss` is mean cross-entropy in nats per example. The suffix `_sd` denotes sample standard deviation across seeds. In [retrieval](../experiments/README.md), `train_seconds` sums update times per run and `batch_ms` measures inference time per 64 queries.

`accuracy` 的范围为 0 到 1，`loss` 是每个样本的平均交叉熵，单位为奈特。后缀 `_sd` 表示种子间的样本标准差。在[检索实验](../experiments/README.zh.md)中，`train_seconds` 是一次训练中更新耗时之和，单位为秒。`batch_ms` 是每批 64 条查询的推理毫秒数。
