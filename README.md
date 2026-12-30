# Euclidean Tensor Lab

[中文说明](README.zh.md) · [English course](https://junejulyaugust.github.io/euclidean-tensor-lab/en/) · [中文课程](https://junejulyaugust.github.io/euclidean-tensor-lab/) · [Research highlights](https://junejulyaugust.github.io/euclidean-tensor-lab/en/highlights.html)

[Fill the corners of a square with zeros and ones](https://junejulyaugust.github.io/euclidean-tensor-lab/en/prelude.html). Read clockwise from the top left. In 0101 both diagonals have matching ends, so the answer is 1. Change the third digit and 0111 fails, giving 0. If each lookup table can read only two adjacent corners, how many products must we add to get the right answer on all 16 inputs?

If each term multiplies the results of a top and a bottom lookup, we need at least four terms. Allow left and right lookups as a second grouping and two terms suffice. What happens when the labels grow longer? **Euclidean geometry of tensors** places indices at points in space and uses lengths and projections to measure the cost of shared information. If the target costs more than the budget allows, one inequality rules out a whole family of formulas.

## Contents

[Course](#1-start-with-high-school-algebra) · [MNIST](#2-recognizing-handwritten-mnist-digits) · [Reproduction](#3-reproduce-the-measurements) · [Site ZIP](#4-run-the-packaged-site) · [Build and release](#5-build-and-extend-the-site)

## 1. Start with high school algebra

| Lesson | What you can check |
| --- | --- |
| [01 · How many products for a wire?](https://junejulyaugust.github.io/euclidean-tensor-lab/en/chapter-01.html) | Build an outer product from two vectors. See why one product cannot fill four cells correctly. |
| [02 · Two wires transpose a matrix](https://junejulyaugust.github.io/euclidean-tensor-lab/en/chapter-02.html) | Check the two terms cell by cell. Add a third label and find a counterexample. |
| [03 · Pricing a tensor](https://junejulyaugust.github.io/euclidean-tensor-lab/en/chapter-03.html) | Place two sites five units apart. Compare moving a site with changing its label. |
| [04 · The geometry of sharing](https://junejulyaugust.github.io/euclidean-tensor-lab/en/chapter-04.html) | Rotate a projection and derive why sharing one bit on a 3–4–5 triangle costs six. |
| [05 · A geometric lower bound](https://junejulyaugust.github.io/euclidean-tensor-lab/en/chapter-05.html) | Prove that for 32-bit labels, even $2^{32}$ products per grouping are too few. |
| [06 · Scores or just the winner?](https://junejulyaugust.github.io/euclidean-tensor-lab/en/chapter-06.html) | Change every class score by the same amount. Check why the winner stays put. |

Move the auxiliary points in the [geometry lab](https://junejulyaugust.github.io/euclidean-tensor-lab/en/lab.html) to see the bound change. Edit and run the Python exercises in your browser. The first run loads about 12 MB of files before compression. Each run starts a new interpreter. Run only code you trust.

[Eight proof guides](https://junejulyaugust.github.io/euclidean-tensor-lab/en/frontier.html) start from hand calculations and identify the theorems used and the scope of formal checks. Start with [the classical Riemann hypothesis](https://junejulyaugust.github.io/euclidean-tensor-lab/en/classical-riemann.html), then compare [the extension to Dedekind zeta functions](https://junejulyaugust.github.io/euclidean-tensor-lab/en/riemann.html). This project's tests check course computations. Each guide links to the full research arguments.

## 2. Recognizing handwritten MNIST digits

[Open the recognition lab](https://junejulyaugust.github.io/euclidean-tensor-lab/en/mnist.html) and select test image #33, a 4. With seed 0, the full template model reads it as 6 and the convolutional network reads it as 4. On #62 the full model correctly picks 9 and the network picks 5. These examples illustrate disagreement. To measure accuracy, use [all test predictions](data/mnist_predictions.csv).

**Limit rank during training.** Each digit has a 28 × 28 table of weights called a template. Limiting each template to a sum of four outer products takes 2,250 parameters in total. Full templates take 7,850.

Each model trained for five passes over the same 60,000 images in the same order within each seed. Averaged over three seeds on the same 10,000 test images, accuracy was 92.03% for the rank limit of four and 92.48% for full templates. The [training notes](experiments/mnist.md) and [15 runs](data/mnist_runs.csv) also cover rank limits of one and eight and a convolutional network.

**Compress after training.** The [research note](https://junejulyaugust.github.io/euclidean-tensor-lab/en/research.html) starts from the same trained full templates. At seed 0 they got 9,245 images right. Compressing each template directly to rank at most four gave 8,934 correct. Subtracting the mean of the ten templates from each one before the same compression gave 9,051.

Subtraction alone preserves the winner. Compression can change it. At rank eight, subtracting the mean before compression changed the correct count by +5, −3 and −19 across seeds. The benefit depends on the compression level. Inspect [all counts](data/template_study.csv) and [scores on disagreements](data/template_examples.json).

The bound in Chapter 5 requires exact equality in every cell. Recognizing a digit requires the correct class to win. Test accuracy must be measured separately. Earlier studies remain in the repository for offline reproduction only.

For a [second check at four terms](data/template_validation.csv), train again on the first 55,000 training images. Centering gave 45, 40 and 42 additional correct answers on the same 5,000 held-out images.

### 2.1 From one template to a network

[Inspect ranks 1, 4 and 8](https://junejulyaugust.github.io/euclidean-tensor-lab/en/mnist.html#mnist-factors) and [trace 64 neurons reading a 7](https://junejulyaugust.github.io/euclidean-tensor-lab/en/network.html). Each template still reads all 784 pixels. Rank caps the number of outer products per neuron. At rank cap one, clipping negatives to zero gave 426, 434 and 399 more correct answers across three runs. [15 runs](data/hidden_runs.csv) · [Predictions](data/hidden_predictions.csv) · [Three traces](data/hidden_trace.json)

[The information bound](https://junejulyaugust.github.io/euclidean-tensor-lab/en/bounds.html) uses a synthetic pair to show what restricted measurements can miss. [One more reading](https://junejulyaugust.github.io/euclidean-tensor-lab/en/repair.html) compares extra rank-one templates. Weighting by training row and column second moments reduced test gap error across all 135 comparisons while increasing worst-direction sensitivity in the original pixel coordinates. The pairwise and ten-way tasks have separate records. [Tests](data/probe_runs.csv) · [Holdout](data/probe_validation.csv) · [Ten-way](data/probe_ten.csv)

[The matching layer](https://junejulyaugust.github.io/euclidean-tensor-lab/en/crossing.html) returns to multi-site tensor prices. For one pair of 28 × 28 images, a three-index argument requires at least 38 terms in two prescribed coefficient groupings. For five pairs under two global groupings, Euclidean pricing rules out exact solutions below 46,696,356 total terms. Ordinary dot products and independent pairwise evaluation need not use these groupings.

### 2.2 Where does a Transformer look on the same 7?

[Open the attention experiment](https://junejulyaugust.github.io/euclidean-tensor-lab/en/attention.html#attention-trace), select image 0 at width eight and reverse the 16 patches. The seed 0 model switches from 7 to 4. Across 10,000 test images, the model with position vectors changed 8,175 predictions. The model trained without them changed none. Reversal can destroy the digit, so this measures dependence on order.

[How wide must one head be?](https://junejulyaugust.github.io/euclidean-tensor-lab/en/attention-bound.html) derives a query and key width bound from three patches. [Replace the attention scores](https://junejulyaugust.github.io/euclidean-tensor-lab/en/attention-distance.html) freezes a trained network. Subtract the final column or the row mean before finding a low-rank approximation per image. At one, four and eight terms over three seeds, row centering changed fewer predictions in all nine groups. It improved accuracy in seven groups, tied once and lost once. This comparison requires full scores and gives no timing result.

[Training counts](data/attention_runs.csv) · [Predictions](data/attention_predictions.csv) · [Attention on four images](data/attention_trace.json) · [Runnable weights](data/attention_k8.json) · [Singular values](data/attention_spectrum.json) · [Replacement counts](data/attention_summary.csv) · [Individual distances and decisions](data/attention_distances.csv)

### 2.3 Which images should we review first?

[Review 1,000 images per run](https://junejulyaugust.github.io/euclidean-tensor-lab/en/attention-audit.html#review-lab). Taking the smallest original top-two gaps found 580 of 611 changed predictions using only the original scores to rank images. We kept the same 10,000 test images, three seeds, width 32 single head and four-term row-mean replacements. The 611 changes come from 539 distinct images.

The [original prediction](https://github.com/JuneJulyAugust/euclidean-tensor-lab/blob/v0.3.0/site/attention-distance.en.md) failed. Replacing attention distance with output distance found 19 changes instead of 25 on seed 0. The gap and the first-order ranking were exploratory. The latter captured 610 changes in 3,000 review slots, including all 310 new errors. The [single miss](https://junejulyaugust.github.io/euclidean-tensor-lab/en/attention-audit.html#missed-case) was a correction from 9 to 4 on image 959. The first-order ranking needs the replacement head output and derivatives. We did not measure speed.

[Review code](experiments/attention_audit.py#L19-L82) · [Image records](data/attention_audit.csv) · [101 interpolation points](data/attention_path.json)

### 2.4 Do row relationships alone help?

[Separate rows from columns](https://junejulyaugust.github.io/euclidean-tensor-lab/en/probe-axes.html#axis-lab) using 64 fixed features from a dense network and one extra rank-one template per pair to approximate the score gap of a linear digit classifier. The diagonal control keeps the sum of squared intensities for each row and column. Either axis alone reduced pooled gap error across 90,000 decisions in each of three runs. For seed 0, adding row relationships reduced mean squared error by 0.35004 points². With column relationships already present, the reduction was only 0.18340 points².

Using both axes minimized gap error in 122 of 135 comparisons. Compared with the diagonal control, 37 groups had smaller errors and fewer correct answers. Each image enters nine two-way choices. Image 717 shows a 0. The reference linear classifier scored 0 above 7 by 0.138 points. The diagonal estimate was +2.501 and the full estimate was −0.427. The latter was closer, yet the sign change made 7 win. [Four fits](data/probe_axes.csv) · [Three changed decisions](data/probe_axis_cases.csv)

### 2.5 [Which digits will a Transformer classify differently after compression?](https://junejulyaugust.github.io/euclidean-tensor-lab/en/attention-midpoint.html)

We reduced a single-head Transformer’s attention score table to rank four and compared the predicted digits before and after. Across three runs, predictions differed 611 times. With 200 checks per run on the same 10,000 images, the midpoint slope identified **552 changes** and the initial slope identified 452.

In run 3, compression corrected image 959 from 9 to 4. Estimating score trends at the average of the two attention outputs moved it from priority 1,356 to 176, inside the 200 slots.

The list only sets the review order. Of those 552 changes, 181 fixed errors, 277 introduced errors and 94 switched between wrong digits. We did not measure runtime.

[attention_midpoint.csv](data/attention_midpoint.csv) · [attention_midpoint_case.json](data/attention_midpoint_case.json)

### 2.6 [Why does reducing the weight on row relationships fix some errors?](https://junejulyaugust.github.io/euclidean-tensor-lab/en/probe-half.html)

We used 64 frozen features from a dense network and one added feature per digit pair to estimate score gaps from a linear classifier on 784 pixels. Halving the weight given to rows lighting up together retained **65% to 69%** of the reduction in mean squared error from full weighting.

Image 717 is a 0. For the score of 0 minus that of 7, the reference gave +0.138 points. Full weighting estimated −0.427 and selected 7. Half weighting estimated +1.045, farther away but correctly selecting 0.

Each run evaluated 90,000 two-way decisions on the same 10,000 images. Half weighting gave 10 more correct decisions in the first run and 6 and 27 fewer in the other two. Accuracy gains were inconsistent.

[probe_half.csv](data/probe_half.csv) · [probe_half_cases.csv](data/probe_half_cases.csv) · [probe_717.json](data/probe_717.json)

### 2.7 [Can two sets of scores tell us which predictions will change?](https://junejulyaugust.github.io/euclidean-tensor-lab/en/attention-secant.html)

We reduced a single-head vision Transformer’s attention scores to rank four. Can we anticipate which digits it will classify differently? We scored each image at the original attention output and at the average of the original and compressed outputs. Three lists of 200 images covered **521 of 611 prediction changes**.

That covers 69 more changes than the initial slope and 31 fewer than the midpoint slope. In run 3, compression corrected image 959. The two-score method ranked it 424th, outside the 200 slots.

All three methods inspect the same predictions. They change the order of review and leave accuracy unchanged. We measured no runtime.

[attention_secant.csv](data/attention_secant.csv)

### 2.8 [Can a one-level change per pixel turn a 7 into a 0?](https://junejulyaugust.github.io/euclidean-tensor-lab/en/probe-pixel.html)

Two classifiers use 64 dense network features and one extra feature to distinguish 0 from 7. They weight shared row patterns differently when fitting a linear classifier’s score gap. Both recognized the 7 in image 3767. With up to one gray level of change per pixel, **only the half-weight fit could switch to 0**.

Even when pixels favor 0 as much as allowed, the score of 0 minus that of 7 can reach only −0.322 points at full weight. At half weight it can reach +0.181, enough to reverse the result.

All pixels may change together. The calculation checks whether such an edit exists. It gives no probability of error under everyday noise.

[probe_pixel.csv](data/probe_pixel.csv) · [probe_pixel_cases.csv](data/probe_pixel_cases.csv) · [probe_3767.json](data/probe_3767.json)

### 2.9 [Which images change predictions when attention is compressed?](https://junejulyaugust.github.io/euclidean-tensor-lab/en/attention-late.html)

Compressing a single-head vision Transformer’s attention scores to rank four changed its predictions on 192 of 10,000 MNIST images in the first run. We mixed the original and compressed attention outputs to estimate which predictions would change. Each method selected 200 images for review. Raising the share of compressed output from half to three quarters increased the number of changes on the list from **172 to 183 of the 192**.

Across three runs on the same 10,000 images, 611 predictions changed on 539 distinct images. With the three-quarter mix, the lists covered 557 of those changes on 497 distinct images.

Review order does not affect classification accuracy. In run 1, correct predictions fell from 9,524 to 9,488 after compression. Computing intermediate scores for every image has no demonstrated time saving.

[attention_late.csv](data/attention_late.csv)

## 3. Reproduce the measurements

Start at the repository root with Python 3.13. The [data loader](experiments/mnist.py#L25-L35) checks the [SHA-256 digest published by Keras](https://github.com/keras-team/keras/blob/master/keras/src/datasets/mnist.py#L52-L60) before reading the arrays.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r experiments/requirements.txt
python -m unittest discover -s experiments -v
mkdir -p test-results/mnist-raw
curl --fail --location https://storage.googleapis.com/tensorflow/tf-keras-datasets/mnist.npz --output test-results/mnist-raw/mnist.npz
```

To repeat only the compression study, use the [full templates for all three seeds](data/mnist_dense_seeds.json). The [study script](experiments/template_study.py#L32-L64) below replaces `data/template_study.csv` and `data/template_examples.json` with newly computed results.

```sh
python experiments/template_study.py test-results/mnist-raw/mnist.npz --output data
```

To [train all five models](experiments/mnist.py#L77-L95) from scratch, use the following commands instead. All three stages write to `test-results/mnist-replay/` and leave the published records intact. The last four commands compare files byte for byte. Floating-point results can vary across platforms.

```sh
python experiments/mnist.py --archive test-results/mnist-raw/mnist.npz --output test-results/mnist-replay
python experiments/template_study.py test-results/mnist-raw/mnist.npz --data test-results/mnist-replay --output test-results/mnist-replay
python experiments/validate_templates.py test-results/mnist-raw/mnist.npz --output test-results/mnist-replay
cmp data/template_validation.csv test-results/mnist-replay/template_validation.csv
cmp data/mnist_runs.csv test-results/mnist-replay/mnist_runs.csv
cmp data/mnist_predictions.csv test-results/mnist-replay/mnist_predictions.csv
cmp data/template_study.csv test-results/mnist-replay/template_study.csv
```

Reproduce the hidden layer and measurement studies in the same environment. The second command uses the archived full templates and retrains the rank-one hidden layer. The third retrains both networks using only the first 55,000 images.

```sh
python experiments/hidden.py test-results/mnist-raw/mnist.npz --output test-results/hidden-replay
python experiments/probes.py test-results/mnist-raw/mnist.npz --output test-results/hidden-replay
python experiments/probe_validation.py test-results/mnist-raw/mnist.npz --output test-results/hidden-replay
cmp data/hidden_runs.csv test-results/hidden-replay/hidden_runs.csv
cmp data/probe_pair.json test-results/hidden-replay/probe_pair.json
cmp data/probe_runs.csv test-results/hidden-replay/probe_runs.csv
cmp data/probe_validation.csv test-results/hidden-replay/probe_validation.csv
cmp data/probe_ten.csv test-results/hidden-replay/probe_ten.csv
```

For inference only, run `python3 experiments/attention_forward.py` at the repository root. It uses the standard library, saved weights and four images. Set `index` to 0 through 3 and change `reverse` to `True` to reverse the patches.

To [train the single-head Transformer](experiments/attention.py#L22-L75) and [compare score replacements](experiments/attention_distance.py#L19-L66), use the same environment and verified archive. The second training command independently refits the width 32 models. The original predictions from both runs should agree image by image.

```sh
python experiments/attention.py test-results/mnist-raw/mnist.npz --output test-results/attention-replay
python experiments/attention_distance.py test-results/mnist-raw/mnist.npz --output test-results/attention-replay
for name in attention_runs.csv attention_predictions.csv attention_trace.json attention_k8.json attention_spectrum.json attention_summary.csv attention_distances.csv
do
    cmp "data/$name" "test-results/attention-replay/$name" || break
done
```

The next command retrains the three wide heads from the same seeds. Tests check labels, original and replacement predictions and attention distance against the previous study row by row. The path is a retrospective inspection of a missed case.

```sh
python experiments/attention_audit.py test-results/mnist-raw/mnist.npz --output test-results/audit-replay
cmp data/attention_audit.csv test-results/audit-replay/attention_audit.csv
cmp data/attention_path.json test-results/audit-replay/attention_path.json
```

Retrain on both splits from the same archive. The [row and column experiment](experiments/probe_axes.py#L16-L73) reuses [pair scoring](experiments/probes.py#L134-L155). The tests check both archived controls and all three changed decisions for 0 versus 7.

```sh
python experiments/probe_axes.py test-results/mnist-raw/mnist.npz --output test-results/axes-replay
cmp data/probe_axes.csv test-results/axes-replay/probe_axes.csv
cmp data/probe_axis_cases.csv test-results/axes-replay/probe_axis_cases.csv
```

[Key calculation](experiments/attention_midpoint.py#L16-L37) · Which digits will a Transformer classify differently after compression?

```sh
python experiments/attention_midpoint.py test-results/mnist-raw/mnist.npz --output test-results/attention-midpoint-replay
cmp data/attention_midpoint.csv test-results/attention-midpoint-replay/attention_midpoint.csv
cmp data/attention_midpoint_case.json test-results/attention-midpoint-replay/attention_midpoint_case.json
```

[Key calculation](experiments/probe_half.py#L15-L21) · Why does reducing the weight on row relationships fix some errors?

```sh
python experiments/probe_half.py test-results/mnist-raw/mnist.npz --output test-results/probe-half-replay
cmp data/probe_half.csv test-results/probe-half-replay/probe_half.csv
cmp data/probe_half_cases.csv test-results/probe-half-replay/probe_half_cases.csv
cmp data/probe_717.json test-results/probe-half-replay/probe_717.json
```

[Key calculation](experiments/attention_secant.py#L15-L25) · Can two sets of scores tell us which predictions will change?

```sh
python experiments/attention_secant.py test-results/mnist-raw/mnist.npz --output test-results/attention-secant-replay
cmp data/attention_secant.csv test-results/attention-secant-replay/attention_secant.csv
```

[Key calculation](experiments/probe_pixel.py#L18-L61) · Can a one-level change per pixel turn a 7 into a 0?

```sh
python experiments/probe_pixel.py test-results/mnist-raw/mnist.npz --output test-results/probe-pixel-replay
cmp data/probe_pixel.csv test-results/probe-pixel-replay/probe_pixel.csv
cmp data/probe_pixel_cases.csv test-results/probe-pixel-replay/probe_pixel_cases.csv
cmp data/probe_3767.json test-results/probe-pixel-replay/probe_3767.json
```

[Key calculation](experiments/attention_late.py#L15-L25) · Which images change predictions when attention is compressed?

```sh
python experiments/attention_late.py test-results/mnist-raw/mnist.npz --output test-results/attention-late-replay
cmp data/attention_late.csv test-results/attention-late-replay/attention_late.csv
```

## 4. Run the packaged site

Download the site ZIP from [GitHub Releases](https://github.com/JuneJulyAugust/euclidean-tensor-lab/releases/latest). Extract it, enter the folder containing `index.html` and run `python3 -m http.server 8000 --bind 127.0.0.1`. Open [the English course](http://127.0.0.1:8000/en/). The archive includes the browser Python runtime. Loading the pages through the local server lets the browser start the exercise workers.

## 5. Build and extend the site

Use Node.js 22 or later. Start with an empty or absent `dist/` to keep obsolete pages out of the build. A website build uses the checked-in data and needs no model training. It writes the HTML, fonts, Python runtime and data to `dist/`.

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run preview
```

Open [the local course](http://127.0.0.1:8000/en/). In another terminal run `npx playwright install chromium webkit` once. Run `npm run check:browser` and `BROWSER=webkit npm run check:browser`. Each browser runs every lesson cell and checks both languages, links, controls and page widths of 320, 375 and 1,366 pixels. The test compares downloadable data with the files in `dist/` byte for byte. The [MNIST tests](tests/mnist.test.mjs) compare browser inference with exported scores.

- Add paired Markdown to [chapters](chapters). Write a paragraph on one line, separate paragraphs with a blank line, and keep each Python fence self-contained. The builder renders inline and display math with KaTeX and fails on invalid math.
- Register new frontier guides in [site/topics.mjs](site/topics.mjs). Edit course labels in [site/layout.mjs](site/layout.mjs) and illustrations in [site/diagrams.mjs](site/diagrams.mjs). The [build script](site/build.mjs) and [lesson renderer](site/lessons.mjs) produce static pages.
- Find geometric calculations in [math.js](site/assets/math.js) and inference in [mnist-model.js](site/assets/mnist-model.js). Test the mathematical rule before connecting controls.
- For a new model, keep the same train/test split, sample order and scoring rule. Record the prediction and a control that could disprove it. Preserve the old raw files when comparing experiments. Recheck narrative values and tables after changing the data.

For each published study, prepend a bilingual entry to [site/highlights.mjs](site/highlights.mjs). Preserve earlier dates and versions. Explain why it matters, give a count with its denominator and control, state a limit or counterexample, and link to the lesson and evidence. The home page uses the latest entry and the highlights page lists the full history. Daily local drafts and their bilingual index stay under `research-drafts/`, outside the build and published branch.

For every public update, run `git fetch --tags origin` and update the version and UTC publication date in `release` in `site/layout.mjs`. Bump the minor version for lessons or features and the patch version for corrections. Run `npm run build` and `npm run check:release`. This preflight requires a version above all local stable tags and matching English and Chinese release bars. After testing, package the contents of `dist/` as `euclidean-tensor-lab-vX.Y.Z-site.zip`. Create the corresponding GitHub release for the source commit with the archive attached. Confirm the record with `gh release view --json tagName,publishedAt`. Use dated iteration numbers for unpublished research drafts.

Edit the paired worked examples for Math help in `site/guide.zh.md` and `site/guide.en.md`.

GitHub Pages serves the root of `gh-pages`. The source lives on `main`. To update a checkout with no existing Pages worktree, run `git worktree add test-results/pages gh-pages` after fetching the branch. Copy the contents of the verified build with `cp -R dist/. test-results/pages/`. Inspect the diff, remove obsolete generated files, and commit and push only the generated site on that branch when publishing.

[Third-party notices](THIRD_PARTY.md)
