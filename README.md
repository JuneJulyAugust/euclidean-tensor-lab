# Euclidean Tensor Lab

[中文说明](README.zh.md) · [Start the English course](https://junejulyaugust.github.io/euclidean-tensor-lab/en/) · [中文课程](https://junejulyaugust.github.io/euclidean-tensor-lab/) · [Research notebook](https://junejulyaugust.github.io/euclidean-tensor-lab/en/research.html)

Can a model use familiar numbers in an unfamiliar combination? On one controlled lookup task, a one-layer Transformer got 99.46% of familiar queries and 25.71% of withheld queries right. A four-weight model given the correct periodic feature among its choices ranked every answer first. The rule is built into the feature set. The [research notebook](experiments/transfer.md) explains what the model learned, what we supplied, and how to tell the difference.

## Learn by running the examples

Start with [a loop that reads one number from a list](chapters/prelude.en.md). High school algebra and some Python are enough to begin. Each lesson has editable examples and worked exercises. Python runs locally in your browser. Its first use loads about 12 MB of runtime files before compression. Each run starts a new interpreter. Run only code you trust.

| Question | Read | Try |
| --- | --- | --- |
| How does an index carry a bit? | [Shared indices](chapters/01.en.md) · [Geometric price](chapters/02.en.md) | [Rotate a projection](https://junejulyaugust.github.io/euclidean-tensor-lab/en/lab.html#triangle) |
| How much work can products share? | [Tensor rank](chapters/03.en.md) · [Crossed routes](chapters/04.en.md) | [Change the matrix shape](https://junejulyaugust.github.io/euclidean-tensor-lab/en/lab.html#matrix) |
| What does a correct answer conceal? | [Ranking and rounding](chapters/05.en.md) · [Learning and attention](chapters/06.en.md) | [Compare trained retrieval models](https://junejulyaugust.github.io/euclidean-tensor-lab/en/compare.html) |
| How do the mathematical claims fit together? | [Seven guides](https://junejulyaugust.github.io/euclidean-tensor-lab/en/frontier.html) | [Check the original statements](https://github.com/openai/math/blob/main/history.md) |

This independent study project separates exact tensor restrictions, approximate retrieval and empirical learning. The December 2026 papers have different formalization scopes. The guides link the individual statements and checks. The included tests check this project's computations.

## Reproduce the experiments

The [first study](experiments/README.md) compares two table scorers with a Transformer encoder on three synthetic retrieval rules. Each task uses five seeds. Each seed supplies identical ordered samples to each model. The [second study](experiments/transfer.md) trains five scorers on 48 query pairs and holds out 16. Every model uses the same value decoder. Parameter counts differ. Neither study measures language modeling.

Use Python 3.13. The commands below write to a separate directory so the published runs stay intact.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r experiments/requirements.txt
python -m unittest discover -s experiments -v
python experiments/run.py --output test-results/replay
python experiments/transfer.py --output test-results/replay
```

[Data dictionary](data/README.md) · [Test runs](data/runs.csv) · [Validation curves](data/curves.csv) · [Transfer scores](data/transfer_runs.csv) · [Rank checks](data/transfer_ranks.csv)

## Build and extend the site

Use Node.js 22 or later. A website build uses the checked-in data and needs no model training. It writes the HTML, fonts, Python runtime and data to `dist/`.

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run preview
```

Open [the local course](http://127.0.0.1:8000/en/). In another terminal run `npx playwright install chromium` once, then `npm run check:browser`. This runs every lesson cell and checks both languages, navigation, controls and viewport widths. The JavaScript tests also check a lower bound on the winning margin against every candidate fit and all 64 keys.

- Add paired Markdown to [chapters](chapters). Write a paragraph on one line, separate paragraphs with a blank line, and keep each Python fence self-contained. The builder renders inline and display math with KaTeX and fails on invalid math.
- Register new frontier guides in [site/topics.mjs](site/topics.mjs). Course labels and illustrations live in [site/layout.mjs](site/layout.mjs). The [build script](site/build.mjs) and [lesson renderer](site/lessons.mjs) produce static pages.
- Keep interactive math in [site/assets/math.js](site/assets/math.js) or [site/assets/cyclic.js](site/assets/cyclic.js). Test the mathematical rule before connecting controls.
- For a new model, keep the same draws and readout. Record the prediction and a control that could disprove it. Preserve the old raw files when comparing experiments. Recheck narrative values and tables after changing the data.

GitHub Pages serves the root of `gh-pages`. The source lives on `main`. To update a checkout with no existing Pages worktree, run `git worktree add test-results/pages gh-pages` after fetching the branch. Copy the contents of the verified build with `cp -R dist/. test-results/pages/`. Inspect the diff, check for obsolete files, and commit and push only the generated site on that branch when publishing.

[Third-party notices](THIRD_PARTY.md)
