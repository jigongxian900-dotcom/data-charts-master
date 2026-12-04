import unittest

from priority_bounds import Candidate, priority_bounds


class PriorityBoundsTests(unittest.TestCase):
    def test_pending_can_flip_priority(self):
        first = Candidate("a", 100, 81, 8)
        second = Candidate("b", 100, 87, 0)
        self.assertEqual((first.minimum, first.maximum), (11, 19))
        self.assertEqual(priority_bounds([first, second]), ((first, second), None))

    def test_worst_case_tie_is_not_a_unique_leader(self):
        first = Candidate("a", 100, 80, 7)
        second = Candidate("b", 100, 87, 0)
        self.assertEqual(priority_bounds([first, second]), ((first, second), None))

    def test_pessimistic_peers_cannot_overtake_stable_leader(self):
        first = Candidate("a", 100, 80, 6)
        second = Candidate("b", 100, 87, 0)
        self.assertEqual(priority_bounds([first, second]), ((first,), "a"))

    def test_no_open_gap_requires_no_priority(self):
        self.assertEqual(priority_bounds([Candidate("a", 100, 101, 2)]), ((), None))

    def test_duplicate_or_imprecise_inputs_are_rejected(self):
        with self.assertRaises(ValueError):
            Candidate("a", 90.0, 80, 10)
        with self.assertRaises(ValueError):
            priority_bounds([Candidate("a", 90, 70, 0), Candidate("a", 90, 75, 0)])
