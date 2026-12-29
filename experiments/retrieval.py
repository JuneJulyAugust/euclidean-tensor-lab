"""A two-field associative memory with a common value decoder."""

from typing import NamedTuple

import torch
from torch import Tensor, nn
from torch.nn.functional import one_hot

FIELD_SIZE = 8
SLOTS = 8


class Batch(NamedTuple):
    query: Tensor     # [examples, 2]
    keys: Tensor      # [examples, slots, 2]
    values: Tensor    # [examples, slots], each row a permutation of the labels
    answers: Tensor   # [examples]


def draw(count: int, generator: torch.Generator, *, task: str) -> Batch:
    """Draw distinct keys within each example. Across examples keys can repeat."""
    indices = torch.multinomial(
        torch.ones(count, FIELD_SIZE**2), SLOTS, generator=generator
    )
    keys = torch.stack((indices // FIELD_SIZE, indices % FIELD_SIZE), dim=-1)
    values = torch.multinomial(torch.ones(count, SLOTS), SLOTS, generator=generator)
    slots = torch.randint(SLOTS, (count,), generator=generator)
    rows = torch.arange(count)
    query = keys[rows, slots]
    if task == "crossed":
        query = query.flip(1)
    elif task == "mixed":
        # Invert key(i,j) = ((i + j) mod FIELD_SIZE, j).
        query[:, 0] = (query[:, 0] - query[:, 1]) % FIELD_SIZE
    elif task != "aligned":
        raise ValueError(f"Unknown task: {task}")
    return Batch(query, keys, values, values[rows, slots])


def predict(model: nn.Module, batch: Batch) -> Tensor:
    """Each value appears exactly once. Permute slot logits into value order."""
    logits = model(batch.query, batch.keys)
    return torch.empty_like(logits).scatter(1, batch.values, logits)


class FieldScores(nn.Module):
    """Summing log scores multiplies positive factors before normalization."""

    def __init__(self, *, all_pairs: bool):
        super().__init__()
        self.pairs = [(0, 0), (1, 1)]
        if all_pairs:
            self.pairs.extend([(0, 1), (1, 0)])
        self.tables = nn.Parameter(torch.zeros(len(self.pairs), FIELD_SIZE, FIELD_SIZE))

    def forward(self, query: Tensor, keys: Tensor) -> Tensor:
        return sum(
            table[query[:, i, None], keys[:, :, j]]
            for table, (i, j) in zip(self.tables, self.pairs)
        )


class Transformer(nn.Module):
    """A position-free encoder followed by a dot-product pointer."""

    def __init__(self):
        super().__init__()
        width = 16
        self.inputs = nn.Linear(2 * FIELD_SIZE + 1, width)
        self.block = nn.TransformerEncoderLayer(
            d_model=width, nhead=2, dim_feedforward=32, dropout=0.0, batch_first=True
        )
        self.pointer = nn.Linear(width, width, bias=False)

    def forward(self, query: Tensor, keys: Tensor) -> Tensor:
        tokens = torch.cat([query[:, None], keys], dim=1)
        fields = one_hot(tokens, FIELD_SIZE).flatten(2).float()
        is_query = fields.new_zeros((*tokens.shape[:2], 1))
        is_query[:, 0] = 1
        hidden = self.block(self.inputs(torch.cat([fields, is_query], dim=-1)))
        query_vector = self.pointer(hidden[:, :1])
        return (query_vector * hidden[:, 1:]).sum(-1) / hidden.shape[-1]**0.5
