# Experiment data · 实验数据

Each query selects a value from eight records sampled from a grid of 64 addresses. All data are synthetic. Keys can recur across examples. The generator, seed, software versions and sample counts are recorded so that raw tensors need not be stored.

每次查询面对八条记录，键来自 64 个地址。数据由程序合成，不同样本间允许重复的键。按脚本、随机种子与依赖版本可以重新生成训练张量。

| File · 文件 | Unit of observation · 每行或每项 |
| --- | --- |
| [examples.json](examples.json) | One test example per rule, seed 0. Zero-based slots. 每种规则一条样本，位置从 0 开始。 |
| [runs.csv](runs.csv) | One test score per task, model and seed. 45 次训练各一行。 |
| [curves.csv](curves.csv) | A fixed validation split per run, sampled at each checkpoint. 每次运行每个检查点的验证结果。 |
| [summary.json](summary.json) | Training configuration, means and between-seed sample standard deviations. 训练配置、均值和种子间样本标准差。 |
| [transfer_runs.csv](transfer_runs.csv) | Two test splits per fitted model, 25 fits. Blank weight cells mean the model does not use that feature. 每次训练测两组查询，空白权重表示未使用该特征。 |
| [transfer_ranks.csv](transfer_ranks.csv) | Four-table score terms and target rank among 64 keys, one row per seed and withheld query. 四张表的分数与正确键在全部 64 个键中的排名。 |
| [transfer.json](transfer.json) | Split configuration, example queries, means, sample standard deviations and correct counts. 预留组合实验设定、样本、均值、标准差和答对数。 |

`accuracy` is a fraction, `loss` is mean cross-entropy in nats per query, `train_seconds` is accumulated update time per run, and `batch_ms` is inference time per 64 queries. See [training](../experiments/README.md) and [transfer](../experiments/transfer.md) for timing and sampling controls.

`accuracy` 的范围为 0 到 1，`loss` 是每条查询的平均交叉熵，单位为奈特。`train_seconds` 是一次训练中更新耗时之和，单位为秒。`batch_ms` 是每批 64 条查询的推理毫秒数。计时与抽样方法见[训练对照](../experiments/README.zh.md)和[预留组合](../experiments/transfer.zh.md)。
