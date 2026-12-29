## 练习 · 并列第一能帮上忙吗？

按换名前的编号，查询 $(1,2)$ 要找的键是 $(3,2)$。[用编号方案 2026 和训练种子 1 得到的模型](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/main/data/renaming.json#L527-L550)给这个键的分数高于 62 个对手，只有 $(7,2)$ 得分更高。从这 63 个对手里随机抽出 7 个，互不重复。目标有多大概率获胜？

现在把最强对手的分数调低到与目标相等。先规定并列就算输，再规定并列时随机分到的数值较小者获胜。两种规则下，胜率各是多少？运行代码，再把 `draws` 改成 3。函数 `comb(n, k)` 算的是从 $n$ 个不同物品中挑出 $k$ 个的选法数。

```python
from fractions import Fraction
from math import comb

draws = 7
total = comb(63, draws)
absent = comb(62, draws)
present = comb(62, draws - 1)
assert absent + present == total

strict = Fraction(absent, total)
with_tie = strict + Fraction(present, 2 * total)
print("stronger rival", strict)
print("tied rival, strict", strict)
print("tied rival, random values", with_tie)
```

<details><summary>两种规则为什么会有不同的结果？</summary>

那个特殊对手出现的概率是 $7/63=1/9$，其余 $8/9$ 的时候目标都赢。把对手改成与目标同分，要求独占第一时，胜率仍是 $8/9$。若给各个键随机分配互不相同的数值，目标在并列时有一半机会获胜，胜率就升到 $8/9+1/18=17/18$。

这里的并列是假设。训练后的模型实际打出了 4.69803 和 4.69993 两个分数。若要求 7 个对手的第二格全都等于 2，$(7,2)$ 就一定出现。按实际分数，目标每次都会输。

</details>
