## Exercise · Can you fool a rule with one rotation?

Take right as positive horizontal and up as positive vertical. Walk from $P$ to $Q$ to $R$. Rotate the whole route around the starting point. Do you still turn the same way at $Q$?

The first test path is $P=(0,0)$, $Q=(10,-2)$, $R=(-9,14)$. One rule predicts a left turn whenever $R$ lies above the horizontal axis. A second uses the sign of the double area $D=Q_xR_y-Q_yR_x$. Predict what each says after a half turn. Run the code, then replace the final loop's 4 with 5 to check that a full turn restores the original points.

```python
q, r = (10, -2), (-9, 14)

def rotate(point):
    x, y = point
    return -y, x

for step in range(4):
    area2 = q[0] * r[1] - q[1] * r[0]
    print(step * 90, q, r, area2, r[1] > 0, area2 > 0)
    q, r = rotate(q), rotate(r)
```

<details><summary>Read the two predictions</summary>

Start with the unrotated path. With the origin as the starting point, $D=10\times14-(-2)(-9)=140-18=122$. The function `rotate` sends right $(1,0)$ to up $(0,1)$ and up $(0,1)$ to left $(-1,0)$. Each call turns the route 90° counterclockwise.

The final two columns are the two predictions, with `True` meaning left. At 180°, $R=(9,-14)$. The first rule predicts right, but $D=(-10)(-14)-2\cdot9=122$ still gives left. Under a half turn every coordinate changes sign and each product keeps its value.

The first rule fits every training path in this experiment. Its failure under rotation shows why a perfect score at the original orientation can mislead. Agreement on a few examples cannot tell us exactly which rule a trained model uses.

</details>
