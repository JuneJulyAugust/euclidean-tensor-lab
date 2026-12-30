## Index and vector · 下标和向量

A vector here is an ordered list of numbers. The two entries of $x=(3,7)$ start at index zero, so $x_0=3$ and $x_1=7$. To read $x_i$, find the value of $i$ first, then fetch the entry at that position. Address 1 holds the reading 7.

## Vector addition, scaling and linear combination · 向量加法、数乘、线性组合

Multiply each entry by a number. We get $3(1,0)=(3\times1,3\times0)=(3,0)$ and $7(0,1)=(7\times0,7\times1)=(0,7)$. For vector addition, add first entries together and then second entries together. This gives $(3+0,0+7)=(3,7)$. Scaling and then adding makes a linear combination.

## Parentheses, negative signs and the distributive law · 括号、负号、分配律

Evaluate inside the parentheses first to get $3(5-7)=3(-2)=-6$. Or distribute 3 across both terms to get $3\times5-3\times7=15-21=-6$. A minus outside parentheses multiplies by $-1$. Thus $-(5-7)=-5+7=2$. The last term has two minus signs that cancel.

## Set, element ∈ and inequalities ≤ ≥ · 集合、属于、不等号

The statement $i\in\lbrace0,1\rbrace$ lets $i$ take the value 0 or 1. For integer $i$, writing $0\le i<2$ selects the same two numbers. Include 0 and exclude 2. The point faces the smaller side. Multiplication by a negative number reverses the order. Start with $2<3$. Multiplying by $-1$ gives $-2>-3$. On the number line $-2$ lies to the right of $-3$.

## Sum and sigma ∑ · 求和

In $\sum_{i=0}^2 x_i$ the bottom gives the start 0 and the top gives the end 2. Include both. For $x=(3,7,2)$ this is $x_0+x_1+x_2=3+7+2=12$. In Python use `sum(x[i] for i in range(3))`.

## Matrix, shape and transpose · 矩阵与转置

A matrix is a rectangular table. Its shape gives rows first and columns second. Entry $M_{01}$ is in row 0, column 1. In the left table that is 7. The transpose $M^\top$ turns each row into a column, moving 7 to row 1, column 0.

$$
M=\begin{pmatrix}3&7\cr2&4\end{pmatrix},
\quad M^\top=\begin{pmatrix}3&2\cr7&4\end{pmatrix}.
$$

## Dot product, inner product · 点积、内积

Take vectors of equal length and multiply entries at matching positions, then add. For $u=(2,3),v=(5,7)$ the first pair gives 10 and the second gives 21. The answer is a single number.

$$
u\cdot v=2\times5+3\times7=31.
$$

## Outer product ⊗ · 外积

Use $u=(2,3)$ for rows and $v=(5,7)$ for columns. First multiply 2 by both 5 and 7. Then multiply 3 by both 5 and 7. Keep all four entries separate. The 14 at the top right is $u_0v_1$.

$$
\begin{pmatrix}2\times5&2\times7\cr3\times5&3\times7\end{pmatrix}
=\begin{pmatrix}10&14\cr15&21\end{pmatrix}.
$$

Vectors of lengths $m,n$ give an outer product of $m$ rows and $n$ columns. A dot product uses matching entries only, giving $10+21=31$ here.

## Matrix multiplication · 矩阵乘法

For row 0, column 1 of $XY$, take row 0 of $X$ and column 1 of $Y$. If the row is $(3,7)$ and the column reads $(2,1)$, the answer is $3\times2+7\times1=6+7=13$. Each output cell uses a dot product. The left column count must equal the right row count.

## Bit, label and basis vector · 比特、标签、独热编码

A bit has two possible values, 0 and 1. Two bits allow $00,01,10,11$. To select one of three positions numbered 0, 1, 2, use three switches. Position 1 uses $e_1=(0,1,0)$, a standard basis vector. Only the selected position is on. Its dot product with $(3,7,2)$ is $0+7+0=7$.

## Indicator · 指示函数

The expression $\mathbf{1}_{i=j}$ turns a test into a number. For $i=j=1$ it gives 1. For $i=0,j=1$ it gives 0. Multiplying 7 by it selects either 7 or 0. A product of two indicators returns 1 only when both tests pass.

## Tensor, order and slice · 张量、阶、切片

In chosen coordinates a tensor can be represented by a multidimensional array. Entry $T_{ijk}$ needs three indices, so its tensor has order three. With 2, 3 and 4 choices for $i,j,k$ there are $2\times3\times4=24$ cells. Fixing $i=1$ leaves $j,k$ and a slice with $3\times4=12$ cells.

## Contraction and wire · 收缩与连线

Multiply and sum along the shared index. In $R_{jk}=\sum_i x_iT_{ijk}$ hold $j,k$ fixed. If $x=(3,7)$ and the two selected cells are 0 and 1, we get $3\times0+7\times1=7$. The loop removes $i$ and keeps $j,k$. Selecting the same numbered input for every request acts like a wire.

## Delta Δ, tensor product and direct sum · 对角张量、张量积、直和

In $\Delta_3(2)$ three sites each choose 0 or 1. Only $000$ and $111$ have all labels equal and receive a 1. A tensor product pairs local addresses and multiplies entries. Two independent binary choices give $2\times2=4$ possibilities. A direct sum places the tables in separate blocks with zeros elsewhere. Blocks with 2 and 3 addresses give $2+3=5$ addresses.

## Weight, coefficient and linear map · 权重、系数、线性映射

In $2x+3y$ the coefficients 2 and 3 weight the inputs. Set $x=4,y=1$ to get $8+3=11$. Double both inputs and get $16+6=22$. A fixed weighted sum respects addition and scaling. Adding a constant 5 breaks linearity because zero inputs would give 5.

## Independence, matrix rank and flattening · 独立方向、矩阵秩、展开

The rows $(1,2)$ and $(2,4)$ need one direction because the second is twice the first. Rank is 1. Add $(0,1)$, which no multiple of the first can make, and rank becomes 2. In general count independent rows that cannot be made from weighted sums of those already chosen. Flattening combines some indices into a row and the rest into a column before computing rank.

We can also count outer products. Stack the row $(1,2)$, twice that row and the row $(0,1)$. We obtain

$$
\begin{aligned}
\begin{pmatrix}1&2\cr2&4\cr0&1\end{pmatrix}
&=(1,2,0)\otimes(1,2)\cr
&\quad+(0,0,1)\otimes(0,1).
\end{aligned}
$$

The first term supplies the top two rows and the second supplies the last. One outer product can only give multiples of one row, so the minimum is two.

## Bilinear, product channel and tensor rank · 双线性、乘积通道、张量秩

Form $x_0+x_1$ on the left and $y_0-y_1$ on the right. Multiply them to get $p$. Holding either side fixed gives a linear function of the other, hence bilinear. One channel forms one such product. Outputting $(p,2p)$ still uses just one channel. The minimum number of channels needed for all inputs gives the rank of the coefficient tensor.

## Square, square root √, absolute value and distance · 平方根、绝对值、距离

$(-3)^2=(-3)(-3)=9$. The square root $\sqrt9$ takes the nonnegative value 3. Absolute value $|-3|=3$ measures distance to zero. From $(1,1)$ to $(4,5)$, the changes are 3 across and 4 up. Pythagoras gives the diagonal squared as $3^2+4^2=9+16=25$. The distance is $\sqrt{25}=5$.

## Angle, radian and projection · sin, cos, π · 角度、弧度、投影

The unit circle has radius 1. A full turn covers $2\pi$, a half turn $\pi$, a quarter turn $\pi/2$. Radians measure signed arc length on this circle. Turn counterclockwise from the right by $\theta$. The endpoint has coordinates $\cos\theta,\sin\theta$. Projecting $(3,4)$ onto this direction gives $3\cos\theta+4\sin\theta$. Pointing up gives direction $(0,1)$ and projection $0+4=4$.

## Geometric cost, monotonicity and spectral point · 几何代价、单调性、谱点

Place indices at fixed sites. A local linear map forms weighted sums of inputs at its own site with fixed coefficients. Put three sites on a triangle with sides 3, 4 and 5. Sharing one bit across all three costs $(3+4+5)/2=6$. Giving each edge its own independent bit costs $3+4+5=12$. Local linear maps cannot raise cost, so the first arrangement cannot produce the second.

A spectral point $F$ assigns a nonnegative number to each table. It gives 0 to the zero table and 1 to a single 1. Local linear maps cannot increase it. It multiplies on tensor products and adds on direct sums. For a nonzero table the geometric cost is $\log_2 F$ times the normalized mean width of the sites.

## Powers, exponents and logarithms · log, ln, e · 幂、指数、对数

$2^3$ means $2\times2\times2=8$. What power of 2 gives 8? The answer is $\log_2 8=3$. A negative exponent takes the reciprocal, so $2^{-3}=1/8$. For a fraction, take the root first. We get $16^{3/4}=(\sqrt[4]{16})^3=2^3=8$ because $2^4=16$.

Use the constant $e\approx2.71828$. We write $\exp(x)$ for $e^x$. The natural logarithm $\ln$ asks for the exponent of $e$, so $\ln(e^3)=3$. Python's `math.exp(-1)` gives $1/e\approx0.368$. The sign $\approx$ means approximately equal.

## Limit, infinity ∞, integral ∫ and mean · 极限、积分、平均

Divide 1 into $n$ equal parts. At $n=1,2,10,100$, one part measures $1,0.5,0.1,0.01$. By increasing the count we can get as close to 0 as we please. We write $1/n\to0$ as $n\to\infty$. We call 0 the limit.

Take a base of length 2 with constant height 3. Make four strips. Each has width $2/4=0.5$ and area $3\times0.5=1.5$. The total is $4\times1.5=6$. For a varying continuous height, the limit of these sums as the strips get finer is the integral. Divide it by the base length to get the mean height, here $6/2=3$.

## Asymptotic growth, bounds, O, ω · 增长速度、渐近、上下界

Suppose $n$ records cost $3n^2+n$ operations. Doubling $n$ quadruples the square term and doubles the linear term. For $n\ge1$, $n\le n^2$, so the total lies between $3n^2$ and $4n^2$. These are lower and upper bounds. $O(n^2)$ says only that some constant times $n^2$ eventually bounds the count from above.

## Norm and normalization · 范数、归一化

The Euclidean norm of $v=(3,4)$ is its length $\lVert v\rVert=\sqrt{9+16}=5$. Divide each coordinate by 5 to get $(3/5,4/5)$. Its squared length is $9/25+16/25=1$. This normalization requires a nonzero vector. To turn nonnegative values into probabilities, check that the sum is positive, then divide each entry by that sum.

## Remainder, modulo, mod and period · 余数、模运算、周期

Label a dial from 0 through 7. Take five steps from 6 to visit 7, 0, 1, 2 and 3. We get $6+5=11$, and $11=1\times8+3$. Remove one full turn and 3 remains. Write $11\bmod8=3$ or `11 % 8` in Python. Adding another 8 lands on 3 again. The period is 8.

## Probability, combinations and independence · 概率、组合、独立

Toss a fair coin twice independently. The first result leaves the second toss unchanged. The ordered outcomes HH, HT, TH and TT each have probability $1/2\times1/2=1/4$. Exactly one head occurs in HT or TH, so its probability is $1/4+1/4=1/2$. Independence justified the multiplication.

## Binomial coefficient and sampling without replacement · 组合数、无放回抽样

Pick two items from A, B, C and D without putting the first one back. We have 4 choices, then 3. Counting orders gives $4\times3=12$ outcomes. If order does not matter, AB and BA describe the same pair. Each pair was counted twice, leaving $\binom42=12/2=6$ choices. Python writes this as `math.comb(4, 2)`.

## Max, argmax, margin and classification · 最大值、下标、分差、分类

The scores for three classes are $(-1,3,2)$. The maximum is 3. Its index, the argmax, is 1, so the model picks class 1. If class 1 is correct, the strongest rival scores 2 and the margin is $3-2=1$. A positive margin means a strict win. If class 2 is correct, the margin becomes $2-3=-1$ and the prediction is wrong.

Check the subtraction order in an experiment. The highest score minus the runner-up gives $3-2=1$ without using any label. For class 0 minus class 2 we get $-1-2=-3$. The negative sign means class 0 trails. These gaps answer different questions.

## Softmax, score, weighted average, β · 分数、权重、加权平均

Turn scores 0 and $-1$ into positive numbers $e^0=1$ and $e^{-1}\approx0.368$. Their sum is about $1.368$. Divide each by that sum to get about $0.731$ and $0.269$. This is softmax. For values 7 and 3 the weighted reading is about $0.731\times7+0.269\times3=5.924$.

Scaling the scores first by $\beta=2$ gives 0 and $-2$. The first weight rises to $1/(1+e^{-2})\approx0.881$. Equal scores would each keep half the weight.

## Attention, query Q, key K, value V, Transformer · 注意力、查询、键、值

A query asks a question. A key is what we match. A value holds what we read. In one dimension query 2 times keys 1 and 0 gives 2 and 0. Divide by $\sqrt1=1$. Softmax gives about 0.881 and 0.119. For values 7 and 3 the reading is about $6.167+0.357=6.524$.

A Transformer learns weights that turn inputs into queries, keys and values. One head performs one such read. Multiple heads concatenate their results and mix them with learned weights. A feed-forward network then processes each position separately.

Patch attention scores and final class scores have different jobs. Each of 16 patches scores itself and the other 15 patches, giving $16\times16=256$ scores. The classifier eventually gives each digit from 0 to 9 one score. It chooses the digit by comparing those ten scores.

## Training, loss and cross-entropy · 训练、损失、交叉熵

Suppose the model assigns probability $p$ to the only correct answer. The cross-entropy loss is $-\ln p$. Raise the probability from $1/2$ to $3/4$ and loss falls from $-\ln(0.5)\approx0.693$ to $-\ln(0.75)\approx0.288$. At $p=1$, loss is 0. Training averages loss over a batch of questions and adjusts model parameters to try to lower that average.

## Slope, derivative, gradient, learning rate, Adam · 斜率、导数、梯度、学习率

Let the loss be $w^2$. Moving from $w=2$ to $2+h$ adds $(2+h)^2-4=4h+h^2$ to the loss. Divide by the nonzero step $h$ to get $4+h$. As $h$ approaches 0, the quotient approaches 4, the derivative at 2. Move in the opposite direction with learning rate 0.1. The new value is $2-0.1\times4=1.6$. Loss falls from 4 to $1.6^2=2.56$.

Hold all other parameters fixed while varying one. Collect these derivatives in a vector called the gradient. Automatic differentiation computes them from the operations in a program. Adam also tracks weighted averages of recent gradients and squared gradients for each parameter to adjust direction and step size.

## Feature, parameter, bias and embedding · 特征、参数、偏置、嵌入

Describe a small image by two numbers, say 3 units of ink on the left and 7 on the right. These inputs are features. Give the image score $2\times3+(-1)\times7+4=6-7+4=3$. If training can change both multipliers and the added 4, we have three learnable parameters. The 4 is a bias. It survives even when both inputs are zero.

Given digit label 1, a lookup can pass a vector such as $(0.2,-0.4)$ to the next computation. This vector representation of a label is an embedding. A learned table of 8 rows and 2 numbers per row contains $8\times2=16$ parameters.

## Error and root mean square error, RMSE · 误差、均方根误差

Suppose the true readings are $(3,7)$ and predictions are $(4,4)$. Subtract truth from prediction to obtain $4-3=1$ and $4-7=-3$. Square to get 1 and 9 so signs cannot cancel. Take the mean $(1+9)/2=5$. The square root $\sqrt5\approx2.236$ restores the original units. Perfect predictions give zero error.

Keeping the average of the squares, 5, gives the mean squared error in squared units. When comparing methods, check whether the reported error includes the square root.

## Mean, sample variance and standard deviation · 均值、方差、样本标准差

Three runs get 7, 8 and 9 questions right. Their mean is $(7+8+9)/3=8$. Subtract 8 to get $-1,0,1$. The sum of squared differences is $1+0+1=2$. To estimate variation across repeated runs, the sample variance divides this sum by $3-1=2$. The three differences sum to zero, so two determine the third. Only two can vary freely.

The sample variance is $2/2=1$. Taking its square root gives a sample standard deviation of $\sqrt1=1$ question. This measures the spread across runs. Changing test questions for a single run would require another experiment.

## Accuracy, strict win, control and seed · 准确率、独赢、对照、种子

Four right out of five gives accuracy $4/5=0.8=80\%$. Suppose one answer won on a tie-break. Requiring a strict win leaves $3/5=60\%$, a drop of 20 percentage points. To compare scoring rules, keep the questions and scores fixed and change only the rule. That gives a controlled comparison. A seed initializes a pseudorandom process. Keeping the program, environment and seed fixed helps reproduce a draw.

## Train, test, split, generalization and inductive bias · 训练集、预留、泛化、归纳偏置

Train on $(0,0),(0,1),(1,0)$ and hold out $(1,1)$ for testing. Each position has seen a 1. The pair is new. Answering new combinations correctly is one kind of generalization. Requiring the answer to stay fixed when the inputs swap narrows the rules available to a model. This built-in preference is an inductive bias. It would mislead a model predicting the difference of two numbers.

## Rounding, precision, binary16, tie and ceiling · 舍入、精度、并列、向上取整

At one decimal place $0.96$ and $1.03$ both round to $1.0$. Different scores now tie. The binary16 format stores a floating-point number in 16 bits. Its representable values have gaps that vary with the magnitude range. A separate convention, the ceiling $\lceil2.1\rceil=3$, takes the smallest integer at least as large as the original number.

## Prime, factor, coprime, divisibility and radical · 质数、素因子、互质、整除

A prime is an integer greater than 1 with just two positive divisors, 1 and itself. Since $12=2\times2\times3$, its prime factors are 2 and 3. Use each once to get $\mathrm{rad}(12)=2\times3=6$. Divide by 2 twice to get 6 and then 3. A third division would leave a remainder, so $v_2(12)=2$. We call 5 and 12 coprime because they share no prime factor.

## Determinant, area, symmetry and invariant · 行列式、面积、对称性

Use vectors $(a,b),(c,d)$ as the rows of a matrix. Its determinant is $ad-bc$. For $(3,0),(0,4)$ we get $3\times4-0\times0=12$. Its absolute value is the area of the parallelogram spanned by those edges. Swap the rows to get $0-4\times3=-12$. Area stays 12 and orientation reverses. A quantity preserved by a transformation is an invariant of that transformation.

## Polynomial, algebraic independence and transcendence · 多项式、代数独立、超越数

A polynomial adds terms built by multiplying variables together and scaling them by coefficients. For instance $P(x,y)=x^2-y$. At $x=\sqrt2,y=2$ we obtain $2-2=0$. The polynomial itself is nonzero since $P(1,0)=1$. This one example establishes algebraic dependence of the two numbers over the rationals.

Algebraic independence over the rationals requires ruling out every nonzero polynomial with rational coefficients that vanishes on the numbers. For one number this property is called transcendence. A finite search can miss a relation of higher degree.

## Series, Riemann zeta, zero and complex number · 级数、黎曼 ζ 函数、零点、复数

Start with real $s=2$. Add $1/n^s$ from $n=1$ onward. The first three terms give $1+1/4+1/9=(36+9+4)/36=49/36$. The limit of the partial sums is called $\zeta(2)$. For $s=3$ the first three terms become $1+1/8+1/27$.

A complex number $s=a+bi$ has real part $a$ and imaginary part $b$, with $i^2=-1$. The series above works when $a>1$. Reaching points with real part $1/2$ requires extending the function using complex analysis. An input where the extended function equals 0 is a zero. Direct summation of the original series fails there.

## Mean width, price H, W · 平均宽度与定价

Project three points onto a line at $-1,2,4$. The width in this direction is $4-(-1)=5$. Average the widths over evenly spaced directions. Divide by the average for a unit segment. The limit as directions get denser is $W$. For a convex polygon, $W$ is half its perimeter. A unit square gives $4/2=2$. Sharing one bit across the four corners costs $H$ equal to 2. Two diagonals carrying independent bits cost $\sqrt2+\sqrt2=2\sqrt2$.

## Singular value decomposition, SVD, truncation · 奇异值分解与截断

A two-by-two matrix with 3 at top left, 1 at bottom right and zeros elsewhere is a sum of outer products.

$$
3(1,0)\otimes(1,0)+(0,1)\otimes(0,1).
$$

On each side the vectors have length 1 and dot product 0. The nonnegative coefficients 3 and 1 in this decomposition are singular values. Truncating to one term keeps the term for 3. The bottom right changes from 1 to 0. The total squared error is $0+0+0+1=1$.

## Convolution, kernel, window · 卷积与窗口

For pixels $(1,4,2)$ slide the weights $(-1,1)$ from the first pair to the next. The dot products are $-1+4=3$ and $-4+2=-2$. Positive indicates rising brightness, negative falling. Image convolution layers extend this to rows and columns. The small table of shared weights is called a kernel. This uses the neural-network convention of keeping the weights in their stored order.
