## 练习 · 哪些符号落在同一格？

[换名后，种子 1 的实测记录](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/data/discovery_keys.csv#L885)中，原始查询 $(1,2)$ 需要的第一字段是 3，模型却偏向 7。为什么这两个符号会难以区分？把圆周均分成八格，每格 $45^\circ$。从零出发，符号每增加一就走两格。3 和 7 分别落在哪一格？先预测改成每次走五格会怎样，再把步长从 1 到 7 都试一遍。

```python
def winners(step, i, j):
    ticks = [(step * x) % 8 for x in range(8)]
    goal = (ticks[i] + ticks[j]) % 8
    return [k for k, tick in enumerate(ticks) if tick == goal]

held_out = [(i, j) for i in range(8) for j in range(8)
            if (j - i) % 8 in (0, 1)]
for step in (2, 5):
    unique = sum(winners(step, i, j) == [(i + j) % 8]
                 for i, j in held_out)
    print(step, winners(step, 1, 2), unique, "/", len(held_out))
```

<details><summary>核对两种步长</summary>

每次走两格，3 和 7 都落在第 6 格。每过四个符号，位置就开始重复。每个目标都有一个同格的对手，16 个预留查询都没有唯一赢家。每次走五格会遍历全部八格，16 个查询全部命中。所有奇数步长都可以，因为它们都要走八次才第一次回到零。

代码使用理想的等间距角度。实际训练后，两个符号的位置相近，分数略有差别。目标键得了 4.69803 分，竞争对手得了 4.69993 分。微小的角度误差可能让原本并列的任一方胜出。

</details>
