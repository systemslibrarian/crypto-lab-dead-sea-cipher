import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from oracle import CORPUS, GameError, VALID_A, create_game, encrypt
from run_game import load_program


class KitTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fixture = json.loads((ROOT / "fixtures/affine-game.json").read_text(encoding="utf-8"))

    def test_independent_fixture_matches_native_oracle(self):
        game = create_game(self.fixture["a"], self.fixture["b"], self.fixture["plaintext"])
        self.assertEqual(game.challenge(None), self.fixture["ciphertext"])
        self.assertEqual(
            encrypt(self.fixture["plaintext"], self.fixture["a"], self.fixture["b"]),
            self.fixture["ciphertext"],
        )

    def test_solution_recovers_the_fixture_exactly(self):
        game = create_game(self.fixture["a"], self.fixture["b"], self.fixture["plaintext"])
        answer = load_program(ROOT / "solutions/chi_square.py")(game)()
        self.assertEqual(answer, bytes([self.fixture["a"], self.fixture["b"]]))
        self.assertTrue(game.finish(answer))

    def test_solution_recovers_every_corpus_message_for_several_keys(self):
        solution = load_program(ROOT / "solutions/chi_square.py")
        for plaintext in CORPUS:
            for a, b in ((1, 0), (7, 3), (25, 25)):
                game = create_game(a, b, plaintext)
                self.assertTrue(game.finish(solution(game)()))

    def test_starter_is_a_losing_control_for_the_fixture(self):
        game = create_game(self.fixture["a"], self.fixture["b"], self.fixture["plaintext"])
        answer = load_program(ROOT / "starters/recover.py")(game)()
        self.assertFalse(game.finish(answer))

    def test_limits_schema_and_sticky_errors_fail_closed(self):
        bad = create_game(self.fixture["a"], self.fixture["b"], self.fixture["plaintext"])
        with self.assertRaisesRegex(GameError, r"challenge\(None\)"):
            bad.challenge("please")
        with self.assertRaises(GameError):
            bad.finish(bytes([self.fixture["a"], self.fixture["b"]]))
        for answer in ([self.fixture["a"], self.fixture["b"]], bytearray([7, 3]), b"", b"\x02\x03", b"\x07\x1a"):
            fresh = create_game(self.fixture["a"], self.fixture["b"], self.fixture["plaintext"])
            with self.assertRaises(GameError):
                fresh.finish(answer)
        self.assertEqual(len(VALID_A) * 26, 312)


if __name__ == "__main__":
    unittest.main()
