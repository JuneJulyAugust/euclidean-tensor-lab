## 练习 · 哪些符号落在同一格？

先定一条查表规则。输入两个编号 $i,j$，相加后除以 8 取余数。例如 $(1,2)$ 对应 3，$(7,2)$ 对应 1。Python 用 `% 8` 表示取这个余数。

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

走两格时，3 和 7 对应 $2\times3=6$ 和 $2\times7=14$，而 $14=8+6$。两者落在同一格。任意编号加 4 都会多走 8 格，刚好一圈。因此 16 个预留问题都没有唯一赢家。

步长换成 5，八个编号依次落在 $0,5,2,7,4,1,6,3$，互不重复。此时 16 题全对。任何奇数步长都行。要回到起点，步长乘步数得含有三个因子 2。奇数步长一个也不提供，所以步数至少是 8。

代码使用理想的等间距角度。实际训练后，两个符号的位置相近，分数略有差别。目标键得了 4.69803 分，竞争对手得了 4.69993 分。微小的角度误差可能让原本并列的任一方胜出。

</details>
