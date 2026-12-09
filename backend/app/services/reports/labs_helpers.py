"""
Хелперы для сбора данных лабораторных работ.
"""

from collections import defaultdict
from typing import Any


def calculate_grade_distribution(results: list[Any]) -> dict[str, int]:
    """Рассчитать распределение оценок."""
    distribution: defaultdict[str, int] = defaultdict(int)
    for result in results:
        if result.grade:
            distribution[result.grade] += 1
    return dict(distribution)
