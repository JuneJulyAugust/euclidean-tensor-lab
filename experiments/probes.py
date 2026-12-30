"""Compute invisible perturbations and compare one extra rank-one measurement."""

import argparse
import csv
from fractions import Fraction
from itertools import combinations
import json
from pathlib import Path

import numpy as np
import torch

from hidden import fit
from mnist import SEEDS, load_mnist, write_json

RADIUS = 0.05
SWEEPS = 5


def exact_contrast_rank(first, second):
    """Gaussian elimination over the exact binary rationals of the stored weights."""
    rows = [[Fraction(float(a)) - Fraction(float(b)) for a, b in zip(x, y, strict=True)]
            for x, y in zip(first, second, strict=True)]
    return eliminate(rows)


def eliminate(rows):
    # The caller supplies a fresh array of rational numbers for row operations.
    rank = 0
    for j in range(len(rows[0])):
        pivot = next((i for i in range(rank, len(rows)) if rows[i][j]), None)
        if pivot is None:
            continue
        rows[rank], rows[pivot] = rows[pivot], rows[rank]
        for i in range(rank + 1, len(rows)):
            factor = rows[i][j] / rows[rank][j]
            for k in range(j, len(rows[i])):
                rows[i][k] -= factor * rows[rank][k]
        rank += 1
    return rank


def augmented_minor_rank(u, v, first, second):
    """An exact nonzero minor certifies that the target is outside the filter span."""
    width = first.shape[1]
    columns = range(len(u) + 1)
    rows = [[Fraction(float(a[i // width])) * Fraction(float(b[i % width])) for i in columns]
            for a, b in zip(u, v, strict=True)]
    rows.append([Fraction(float(first.flat[i])) - Fraction(float(second.flat[i])) for i in columns])
    return eliminate(rows)


def invisible(basis, vector):
    """Remove the projection onto the orthonormal columns of basis."""
    return vector - basis @ (basis.T @ vector)


def improve_probe(basis, residual, left, right, sweeps=SWEEPS):
    """Alternate least squares after projecting out already observable directions."""
    identity = np.eye(len(right))
    for _ in range(sweeps):
        # Stack all matrices e_i v^T, then u e_j^T, as columns of the design.
        design = np.kron(np.eye(len(left)), right[:, None])
        left = np.linalg.lstsq(invisible(basis, design), residual, rcond=None)[0]
        design = np.kron(left[:, None], identity)
        right = np.linalg.lstsq(invisible(basis, design), residual, rcond=None)[0]
    return left, right


def approximations(basis, target, sweeps=SWEEPS):
    residual = invisible(basis, target.ravel())
    left, _, right = np.linalg.svd(residual.reshape(target.shape), full_matrices=False)
    u, v = left[:, 0], right[0]
    yield 'base', residual
    for name, (a, b) in [('leading', (u, v)), ('projected', improve_probe(basis, residual, u, v, sweeps))]:
        new = invisible(basis, np.outer(a, b).ravel())
        energy = new @ new
        # If the extra reading is redundant, its best coefficient is zero.
        scale = (new @ residual) / energy if energy > 0 else 0
        yield name, residual - scale * new


def row_column_factors(train):
    """Uncentered row and column second moments. Normalize to mean eigenvalue one."""
    x = train.numpy().astype(np.float64)
    row = (x @ x.transpose(0, 2, 1)).mean(axis=0)
    col = (x.transpose(0, 2, 1) @ x).mean(axis=0)
    return tuple(np.linalg.cholesky(moment / np.diag(moment).mean()) for moment in (row, col))


def transform(bank, factors):
    left, right = factors
    return left.T @ bank @ right


def restore(bank, factors):
    left, right = factors
    columns = np.linalg.solve(left.T, bank).swapaxes(-1, -2)
    return np.linalg.solve(right.T, columns).swapaxes(-1, -2)


def weighted_space(basis, factors):
    transformed = transform(basis.T.reshape(-1, 28, 28), factors)
    weighted_basis, _ = np.linalg.qr(transformed.reshape(len(transformed), -1).T, mode='reduced')
    return weighted_basis


def compare_metrics(basis, weighted_basis, target, factors):
    yield from approximations(basis, target)
    for name, rotated in approximations(weighted_basis, transform(target, factors)):
        residual = restore(rotated.reshape(28, 28), factors)
        yield 'weighted_' + name, residual.ravel()


def count_pairs(weights, bias, basis, pixels, labels, seed, factors):
    weighted_basis = weighted_space(basis, factors)
    # The diagonal control preserves each row/column's energy, discarding cross terms.
    diagonal = tuple(np.diag(np.linalg.norm(f, axis=1)) for f in factors)
    diagonal_basis = weighted_space(basis, diagonal)

    def methods(target):
        yield from compare_metrics(basis, weighted_basis, target, factors)
        fits = dict(approximations(diagonal_basis, transform(target, diagonal)))
        control = restore(fits['projected'].reshape(target.shape), diagonal)
        yield 'diagonal', control.ravel()

    rows = evaluate_pairs(weights, bias, pixels, labels, seed, methods)
    for row in rows:
        assert row['projected_norm'] <= row['leading_norm'] + 1e-10
        assert row['leading_norm'] <= row['base_norm'] + 1e-10
    return rows


def evaluate_pairs(weights, bias, pixels, labels, seed, methods, audit=None):
    rows = []
    for a, b in combinations(range(10), 2):
        mask = (labels == a) | (labels == b)
        target = weights[a] - weights[b]
        offset = bias[a] - bias[b]
        truth = labels[mask] == a
        x = pixels[mask]
        margins = dict(teacher=x @ target.ravel() + offset)
        teacher = margins['teacher'] >= 0
        row = dict(seed=seed, a=a, b=b, images=len(truth), teacher_correct=int((teacher == truth).sum()))
        for method, residual in methods(target):
            margins[method] = x @ (target.ravel() - residual) + offset
            predicted = margins[method] >= 0
            row[method + '_sse'] = float(np.sum((x @ residual)**2))
            row[method + '_norm'] = float(np.linalg.norm(residual))
            row[method + '_agree'] = int((teacher == predicted).sum())
            row[method + '_correct'] = int((truth == predicted).sum())
        if audit is not None:
            audit(seed, a, b, mask, margins)
        rows.append(row)
    return rows


def ten_way(weights, bias, basis, pixels, labels, seed, factors):
    """Freeze the 64 readings. Permit one private extra reading for each class."""
    weighted_basis = weighted_space(basis, factors)
    centered = weights - weights.mean(axis=0)
    scores = pixels @ centered.reshape(10, -1).T + bias
    teacher = scores.argmax(1)
    errors = {}
    for digit, target in enumerate(centered):
        for method, residual in compare_metrics(basis, weighted_basis, target, factors):
            if method not in errors:
                errors[method] = np.zeros_like(scores)
            errors[method][:, digit] = pixels @ residual
    for method, error in errors.items():
        prediction = (scores - error).argmax(1)
        yield dict(seed=seed, method=method, teacher_correct=int((teacher == labels).sum()),
                   agree=int((prediction == teacher).sum()), correct=int((prediction == labels).sum()),
                   gained=int(((teacher != labels) & (prediction == labels)).sum()),
                   lost=int(((teacher == labels) & (prediction != labels)).sum()))


def witness(weights, bias, model, filters, basis, pixels):
    # Mix #0 (7) and #3 (0) after reserving room for both perturbation signs.
    first, second = RADIUS + (1 - 2*RADIUS) * pixels[[0, 3]]
    bank = weights.reshape(10, -1)
    gradient = bank[7] - bank[0]
    change = (second - first) @ gradient
    mixing = -(first @ gradient + bias[7] - bias[0]) / change
    assert 0 < mixing < 1
    center = first + mixing * (second - first)
    residual = invisible(basis, gradient)
    unit = residual / np.linalg.norm(residual)
    pair = center + RADIUS * np.array([-unit, unit])
    assert pair.min() >= 0 and pair.max() <= 1
    scores = pair @ bank.T + bias
    center_scores = center @ bank.T + bias
    assert scores.argmax(1).tolist() == [0, 7]
    separation = min(center_scores[i] - center_scores[j] - RADIUS*np.linalg.norm(bank[i]-bank[j])
                     for i in (0, 7) for j in range(10) if j not in (0, 7))
    assert separation > 0
    hidden = pair @ filters.T + model.bias.detach().numpy()
    torch_pair = torch.from_numpy(pair).float()
    with torch.no_grad():
        live = model.preactivations(torch_pair)
        predictions = model(torch_pair).argmax(1).tolist()
    augmented = augmented_minor_rank(model.u.detach().numpy()[:, 0], model.v.detach().numpy()[:, 0],
                                    weights[7], weights[0])
    assert augmented == len(filters) + 1
    return dict(augmented_minor_rank=augmented, images=[0, 3], radius=RADIUS, mixing=float(mixing), center=center.tolist(),
                direction=unit.tolist(), scores=scores.tolist(), other_class_slack=float(separation),
                residual_norm=float(np.linalg.norm(residual)), hidden_delta=float(np.max(abs(hidden[1]-hidden[0]))),
                float32_delta=float((live[0]-live[1]).abs().max()), student=predictions,
                singular_values=np.linalg.svd(gradient.reshape(28,28), compute_uv=False).tolist(),
                exact_rank=exact_contrast_rank(weights[7], weights[0]),
                u=model.u.detach()[:, 0].tolist(), v=model.v.detach()[:, 0].tolist(),
                hidden_bias=model.bias.detach().tolist())


def first_layer(model):
    # Evaluate the stored factors in double precision before projecting.
    u = model.u.detach().double().numpy()
    v = model.v.detach().double().numpy()
    filters = (u.transpose(0, 2, 1) @ v).reshape(len(u), -1)
    assert np.linalg.matrix_rank(filters) == len(filters)
    basis, _ = np.linalg.qr(filters.T, mode='reduced')
    return filters, basis


def run(archive, data, output):
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    (train, labels), (test, targets) = load_mnist(archive)
    x = train.float() / 255
    pixels = test.numpy().reshape(len(test), -1).astype(np.float64) / 255
    factors = row_column_factors(x)
    teachers = json.loads((data / 'mnist_dense_seeds.json').read_text())
    rows, ten = [], []
    output.mkdir(exist_ok=True, parents=True)
    for seed, teacher in zip(SEEDS, teachers, strict=True):
        model = fit('rank1', seed, x, labels)
        filters, basis = first_layer(model)
        weights = np.array(teacher['weight']).reshape(10, 28, 28)
        bias = np.array(teacher['bias'])
        rows.extend(count_pairs(weights, bias, basis, pixels, targets.numpy(), seed, factors))
        ten.extend(ten_way(weights, bias, basis, pixels, targets.numpy(), seed, factors))
        if seed == 0:
            write_json(output / 'probe_pair.json', witness(weights, bias, model, filters, basis, pixels))
    for name, records in [('probe_runs.csv', rows), ('probe_ten.csv', ten)]:
        write_rows(output / name, records)


def write_rows(path, rows):
    with path.open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=rows[0], lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    parser.add_argument('--data', default='data', type=Path)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    run(args.archive, args.data, args.output)
