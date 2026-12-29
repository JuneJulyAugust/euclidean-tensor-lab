## 练习 · 哪个数会收到更新？

只保留两个键 $(0,5)$ 和 $(2,5)$。第一个键的分数固定为零。第二个键的分数包含一个共用权重 $D(5,2)$，只有查询为 $(5,5)$ 时才加上专属权重 $T(5,5,2)$。如果训练只见过 $(3,5)$，哪个权重能改变损失？再预测加入 $(5,5)$ 后会发生什么。

```python
from math import exp, log

queries = [(3, 5)]

def loss(private, shared):
    total = 0.0
    for i, j in queries:
        score2 = shared + (private if (i, j) == (5, 5) else 0)
        target = (i + j) % 8
        total += log(1 + exp(score2))
        if target == 2:
            total -= score2
    return total

def slopes():
    h = 0.0001
    a = (loss(h, 0) - loss(-h, 0)) / (2 * h)
    b = (loss(0, h) - loss(0, -h)) / (2 * h)
    print(round(a, 3), round(b, 3))

slopes()
queries.append((5, 5))
slopes()
```

<details><summary>读懂两个斜率</summary>

从两个权重都为零开始，程序估算它们各自增加时总损失的变化率。第一列对应专属权重，第二列对应共用权重。查询 $(3,5)$ 想要 $k=0$，损失与专属权重无关，给 $k=2$ 加分会让损失增大。两个斜率是 $0$ 和 $0.5$。

查询 $(5,5)$ 想要 $k=2$。加入它以后，斜率变为 $-0.5$ 和 $0$。两个样本对共用权重的作用方向相反，大小相等。这种抵消依赖于起始分数。第一次计算时专属权重的斜率也为零，原因却是那次计算根本没有用到它。

</details>
