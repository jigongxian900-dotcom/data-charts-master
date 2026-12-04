"""Bounds for ranking a shortfall against fixed integer targets."""

from collections.abc import Iterable
from dataclasses import dataclass


@dataclass(frozen=True)
class Candidate:
    key: str
    target: int
    confirmed: int
    pending: int

    def __post_init__(self):
        if not self.key:
            raise ValueError("candidate key is required")
        if any(type(count) is not int or count < 0 for count in (
            self.target, self.confirmed, self.pending
        )):
            raise ValueError("target, confirmed and pending must be nonnegative integers")

    @property
    def minimum(self):
        return max(0, self.target - self.confirmed - self.pending)

    @property
    def maximum(self):
        return max(0, self.target - self.confirmed)


def priority_bounds(
    candidates: Iterable[Candidate],
) -> tuple[tuple[Candidate, ...], str | None]:
    """Return candidates that could tie for first, plus a guaranteed unique leader."""
    rows = tuple(candidates)
    if len({row.key for row in rows}) != len(rows):
        raise ValueError("duplicate candidate key")
    highest_minimum = max((row.minimum for row in rows), default=0)
    possible = tuple(
        row for row in rows if row.maximum > 0 and row.maximum >= highest_minimum
    )
    guaranteed = next(
        (row.key for row in possible if row.minimum > 0 and all(
            row.minimum > peer.maximum for peer in rows if peer.key != row.key
        )),
        None,
    )
    return possible, guaranteed
