"""Run one MNIST Transformer with plain Python and the trained k8 weights."""

import json
import sys
from math import erf, exp, sqrt

index = 0
reverse = False


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def add(a, b):
    return [x + y for x, y in zip(a, b)]


def softmax(scores):
    largest = max(scores)
    terms = [exp(x - largest) for x in scores]
    total = sum(terms)
    return [term / total for term in terms]


def predict(pixels, weights, reverse):
    def linear(name, x):
        rows = weights[name + ".weight"]
        return add([dot(row, x) for row in rows], weights[name + ".bias"])

    def normalize(name, x):
        mean = sum(x) / len(x)
        variance = sum((v - mean) ** 2 for v in x) / len(x)
        scale = sqrt(variance + 1e-5)
        gains = weights[name + ".weight"]
        return add([(v - mean) / scale * g for v, g in zip(x, gains)], weights[name + ".bias"])

    patches = []
    for top in range(0, 28, 7):
        for left in range(0, 28, 7):
            patch = [pixels[(top + r) * 28 + left + c] / 255 for r in range(7) for c in range(7)]
            patches.append(patch)
    if reverse:
        patches.reverse()
    tokens = [add(linear("embed", p), pos) for p, pos in zip(patches, weights["position"])]
    inputs = [normalize("before_attention", x) for x in tokens]
    keys = [linear("key", x) for x in inputs]
    values = [linear("value", x) for x in inputs]

    outputs = []
    for token, x in zip(tokens, inputs):
        query = linear("query", x)
        scores = [dot(query, key) / sqrt(len(query)) for key in keys]
        attention = softmax(scores)
        mixed = [dot(attention, column) for column in zip(*values)]
        token = add(token, linear("project", mixed))

        hidden = linear("feedforward.0", normalize("before_feedforward", token))
        activated = [v * (1 + erf(v / sqrt(2))) / 2 for v in hidden]
        token = add(token, linear("feedforward.2", activated))
        outputs.append(normalize("final", token))

    pooled = [sum(column) / len(outputs) for column in zip(*outputs)]
    return linear("head", pooled)


if __name__ == "__main__":
    if sys.platform == "emscripten":
        from pyodide.http import open_url
        data = json.load(open_url("../data/attention_k8.json"))
    else:
        with open("data/attention_k8.json") as source:
            data = json.load(source)
    pixels = data["examples"][index]["pixels"]
    scores = predict(pixels, data["weights"], reverse)
    print("scores", [round(x, 4) for x in scores])
    print("prediction", scores.index(max(scores)))
