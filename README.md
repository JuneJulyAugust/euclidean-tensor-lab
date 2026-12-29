# Euclidean Tensor Lab

[中文说明](README.zh.md) · [Start the English course](https://junejulyaugust.github.io/euclidean-tensor-lab/en/) · [中文课程](https://junejulyaugust.github.io/euclidean-tensor-lab/) · [Eight interactive experiments](https://junejulyaugust.github.io/euclidean-tensor-lab/en/experiments.html)

Two traffic cameras count 3 and 7 cars. Why would a screen show 7 and an archive file it under the wrong camera? [Choose a camera](https://junejulyaugust.github.io/euclidean-tensor-lab/en/chapter-01.html#step-2), then [trace the filing error](https://junejulyaugust.github.io/euclidean-tensor-lab/en/chapter-01.html#step-4). The same readings return in a matrix product, a search problem and an attention calculation. Each chapter ends with a new case and feedback for each answer.

## Learn by running the examples

Start with [a loop that reads one number from a list](chapters/prelude.en.md). High school algebra and some Python are enough to begin. Each lesson has editable examples and worked exercises. Python runs locally in your browser. Its first use loads about 12 MB of runtime files before compression. Each run starts a new interpreter. Run only code you trust.

| Question | Read | Try |
| --- | --- | --- |
| How does an index carry a bit? | [Shared indices](chapters/01.en.md) · [Geometric price](chapters/02.en.md) | [Rotate a projection](https://junejulyaugust.github.io/euclidean-tensor-lab/en/lab.html#triangle) |
| How much work can products share? | [Tensor rank](chapters/03.en.md) · [Crossed routes](chapters/04.en.md) | [Change the matrix shape](https://junejulyaugust.github.io/euclidean-tensor-lab/en/lab.html#matrix) |
| What does a correct answer conceal? | [Ranking and rounding](chapters/05.en.md) · [Learning and attention](chapters/06.en.md) | [Compare trained retrieval models](https://junejulyaugust.github.io/euclidean-tensor-lab/en/compare.html) |
| How do the mathematical claims fit together? | [Seven guides](https://junejulyaugust.github.io/euclidean-tensor-lab/en/frontier.html) | [Check the original statements](https://github.com/openai/math/blob/main/history.md) |

This independent study project separates exact tensor restrictions, approximate retrieval and empirical learning. The December 2026 papers have different formalization scopes. The guides link the individual statements and checks. The included tests check this project's computations.

In studies 07 and 08, copy the address after changing a control. [Open the withheld query (5, 5)](https://junejulyaugust.github.io/euclidean-tensor-lab/en/joint.html#model=joint&regime=split&seed=0&i=5&j=5) and switch languages. Both pages show the same trial. Only experiment settings travel with the link. Edits to Python cells stay in the current page.

## Reproduce the experiments

What changes if one table can read both fields of a query at once? [Chapter 6](chapters/06.en.md) proves that the original model cannot solve four cases together. [Experiment 07](experiments/joint.md) replaces one table with a three-index table. When all query pairs appeared in training, the new model answered all 10,240 ordinary tests correctly. After training on just 48 pairs it got only 423 of 10,240 ordinary tests on the remaining pairs right. [Inspect the eight scores for any query](https://junejulyaugust.github.io/euclidean-tensor-lab/en/joint.html).

Each study uses five seeds. The digit study uses [UCI handwriting data](data/optdigits/README.md) from different writers in training and testing. The other seven studies generate their own examples. Compare models within a study. Tasks, features, parameter counts and metrics differ.

| Interactive study | What changes? | Methods and raw scores |
| --- | --- | --- |
| [Handwritten digits](https://junejulyaugust.github.io/euclidean-tensor-lab/en/digits.html) | Shift a digit one column. Compare low-rank templates, full templates and a Transformer. | [Methods](experiments/digits.md) · [Runs](data/digits_runs.csv) |
| [Left or right](https://junejulyaugust.github.io/euclidean-tensor-lab/en/turns.html) | Rotate a path or reflect it. Which features keep the sign of the turn? | [Methods](experiments/turns.md) · [Runs](data/turns_runs.csv) |
| [Tensor completion](https://junejulyaugust.github.io/euclidean-tensor-lab/en/completion.html) | Reveal 25%, 50% or 75% of a table and predict the same missing entries. | [Methods](experiments/completion.md) · [Runs](data/completion_runs.csv) |
| [Retrieval](https://junejulyaugust.github.io/euclidean-tensor-lab/en/compare.html) | Change the matching rule while keeping the eight records fixed. | [Methods](experiments/README.md) · [Runs](data/runs.csv) |
| [Unseen combinations](https://junejulyaugust.github.io/euclidean-tensor-lab/en/research.html) | Train on 48 query pairs and withhold 16. Test with and without the correct rule in the feature set. | [Methods](experiments/transfer.md) · [Runs](data/transfer_runs.csv) |
| [Hidden circle](https://junejulyaugust.github.io/euclidean-tensor-lab/en/discovery.html) | Rename the symbols, learn their angles and test against harder distractors. | [Methods](experiments/discovery.md) · [Runs](data/discovery_runs.csv) |
| [One more index](https://junejulyaugust.github.io/euclidean-tensor-lab/en/joint.html) | Replace one pair table with a triple table, then inspect all 64 queries. | [Methods](experiments/joint.md) · [Runs](data/joint_runs.csv) |
| [Renaming symbols](https://junejulyaugust.github.io/euclidean-tensor-lab/en/renaming.html) | Separate initialization, ties and rival choice over eight renamings. | [Methods](experiments/renaming.md) · [Runs](data/renaming_runs.csv) |

Use Python 3.13. The commands below write to a separate directory so the published runs stay intact.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r experiments/requirements.txt
python -m unittest discover -s experiments -v
python experiments/digits.py --output test-results/replay
python experiments/turns.py --output test-results/replay
python experiments/completion.py --output test-results/replay
python experiments/run.py --output test-results/replay
python experiments/transfer.py --output test-results/replay
python experiments/discovery.py --output test-results/replay
python experiments/joint.py --output test-results/replay
python experiments/renaming.py --output test-results/replay
```

Run any one training script independently. The [data dictionary](data/README.md) explains how the raw scores, example predictions and summaries relate.

## Run the packaged site

Download the site ZIP from [GitHub Releases](https://github.com/JuneJulyAugust/euclidean-tensor-lab/releases/latest). Extract it, enter the folder containing `index.html` and run `python3 -m http.server 8000 --bind 127.0.0.1`. Open [the English course](http://127.0.0.1:8000/en/). The archive includes the browser Python runtime. Loading the pages through the local server lets the browser start the exercise workers.

## Build and extend the site

Use Node.js 22 or later. A website build uses the checked-in data and needs no model training. It writes the HTML, fonts, Python runtime and data to `dist/`.

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run preview
```

Open [the local course](http://127.0.0.1:8000/en/). In another terminal run `npx playwright install chromium webkit` once. Run `npm run check:browser` and `BROWSER=webkit npm run check:browser`. Each browser runs every lesson cell and checks both languages, links, controls and page widths of 320, 375 and 1,366 pixels. The test compares downloadable data with the files in `dist/` byte for byte. The JavaScript tests also check a lower bound on the winning margin against every candidate fit and all 64 keys.

- Add paired Markdown to [chapters](chapters). Write a paragraph on one line, separate paragraphs with a blank line, and keep each Python fence self-contained. The builder renders inline and display math with KaTeX and fails on invalid math.
- Register new frontier guides in [site/topics.mjs](site/topics.mjs). Course labels and illustrations live in [site/layout.mjs](site/layout.mjs). The [build script](site/build.mjs) and [lesson renderer](site/lessons.mjs) produce static pages.
- Keep interactive math in [site/assets/math.js](site/assets/math.js) or [site/assets/cyclic.js](site/assets/cyclic.js). Test the mathematical rule before connecting controls.
- For a new model, keep the same draws and readout. Record the prediction and a control that could disprove it. Preserve the old raw files when comparing experiments. Recheck narrative values and tables after changing the data.

The bar on every page links to the latest published GitHub release. Pages can include newer changes from `main`. When publishing a release, check its tag and publication date with `gh release view --json tagName,publishedAt` and update `release` in `site/layout.mjs`. Edit the paired worked examples for Math help in `site/guide.zh.md` and `site/guide.en.md`.

GitHub Pages serves the root of `gh-pages`. The source lives on `main`. To update a checkout with no existing Pages worktree, run `git worktree add test-results/pages gh-pages` after fetching the branch. Copy the contents of the verified build with `cp -R dist/. test-results/pages/`. Inspect the diff, check for obsolete files, and commit and push only the generated site on that branch when publishing.

[Third-party notices](THIRD_PARTY.md)
