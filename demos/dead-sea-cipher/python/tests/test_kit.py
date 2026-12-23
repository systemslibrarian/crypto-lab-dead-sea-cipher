import io
import json
import re
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import oracle  # noqa: E402
import run_game  # noqa: E402
from oracle import (  # noqa: E402
    ARGUMENT_MESSAGE,
    KEYS,
    LENGTH_MESSAGE,
    MULTIPLIER_MESSAGE,
    PARAGRAPHS,
    SHIFT_MESSAGE,
    TYPE_MESSAGE,
    VALID_A,
    WORDS,
    GameError,
    create_game,
    draw_plaintext,
    encrypt,
    evaluate,
    explain,
)

SOLUTION = (ROOT / "solutions" / "chi_square.py").read_text(encoding="utf-8")
STARTER = (ROOT / "starters" / "recover.py").read_text(encoding="utf-8")
# Control: the worked solution with its key idea removed (it scores the ciphertext without decrypting it).
CONTROL = SOLUTION.replace("score(decrypt(a, b))", "score(ciphertext)")
FIXTURE = json.loads((ROOT / "fixtures" / "affine-game.json").read_text(encoding="utf-8"))


def fixture_game():
    return create_game(a=FIXTURE["a"], b=FIXTURE["b"], plaintext=FIXTURE["plaintext"])


def answer_program(expression, before=""):
    return f"def recover(oracle) -> bytes:\n{before}    oracle.challenge(None)\n    return {expression}\n"


class KitTests(unittest.TestCase):
    def test_independent_fixture_matches_native_oracle(self):
        self.assertEqual((len(WORDS), len(set(WORDS)), len(PARAGRAPHS)), (518, 296, 10))
        self.assertEqual(KEYS[FIXTURE["key_index"]], (FIXTURE["a"], FIXTURE["b"]))
        self.assertEqual(" ".join(WORDS[index] for index in FIXTURE["word_indexes"]), FIXTURE["plaintext"])
        script = iter(FIXTURE["word_indexes"])
        self.assertEqual(draw_plaintext(lambda limit: next(script)), FIXTURE["plaintext"])
        self.assertEqual(encrypt(FIXTURE["plaintext"], FIXTURE["a"], FIXTURE["b"]), FIXTURE["ciphertext"])
        self.assertEqual(fixture_game().challenge(None), FIXTURE["ciphertext"])

    def test_solution_wins_and_control_and_starter_lose(self):
        self.assertNotEqual(CONTROL, SOLUTION)
        with run_game.Runner(SOLUTION) as runner:
            self.assertTrue(runner.play(fixture_game()).won)
            self.assertEqual(sum(runner.play(create_game()).won for _ in range(30)), 30)
        control = run_game.play(CONTROL, fixture_game())
        self.assertFalse(control.won)
        self.assertEqual(control.record, {"returned_a": 1, "returned_b": 0, "held_out_matched": False})
        self.assertFalse(run_game.play(STARTER, fixture_game()).won)

    def test_each_win_condition_and_its_explanation(self):
        key = (7, 3)
        self.assertEqual(evaluate(key, b"\x07\x03"), {"exact_multiplier": True, "exact_shift": True, "held_out": True, "won": True})
        self.assertEqual(evaluate(key, b"\x09\x03")["exact_multiplier"], False)
        self.assertEqual(evaluate(key, b"\x07\x04")["exact_shift"], False)
        for a, b in KEYS:
            self.assertEqual(evaluate(key, bytes([a, b]))["held_out"], (a, b) == key)
        ok = {"exact_multiplier": True, "exact_shift": True, "held_out": True, "won": True}
        self.assertEqual(explain(ok), "Both bytes are right: a is the multiplier and b is the shift that encrypted this text.")
        self.assertEqual(explain(dict(ok, exact_multiplier=False, won=False)), "Your first byte a is not the multiplier that encrypted this text.")
        self.assertEqual(explain(dict(ok, exact_shift=False, won=False)),
                         "Your multiplier a is right, but your second byte b is not the shift that encrypted this text.")
        self.assertEqual(explain(dict(ok, held_out=False, won=False)),
                         "Your key does not decrypt a second text that the game encrypted with the same key.")
        outcome = run_game.play(answer_program(f"bytes([{FIXTURE['a']}, {(FIXTURE['b'] + 1) % 26}])"), fixture_game())
        self.assertEqual((outcome.won, outcome.title), (False, "Returned key did not match"))
        self.assertIn("second byte b", outcome.detail)
        won = run_game.play(answer_program(f"bytes([{FIXTURE['a']}, {FIXTURE['b']}])"), fixture_game())
        self.assertEqual((won.won, won.title), (True, "Exact affine key recovered"))

    def test_random_guess_baseline_is_one_in_312(self):
        wins = 0
        for a, b in KEYS:
            game = fixture_game()
            game.challenge(None)
            wins += game.finish(bytes([a, b])).won
        self.assertEqual((len(KEYS), wins), (312, 1))

    def test_every_game_draws_a_fresh_key_and_text_with_secrets(self):
        with mock.patch.object(oracle.secrets, "randbelow", wraps=oracle.secrets.randbelow) as randbelow:
            games = [create_game() for _ in range(30)]
        limits = [call.args[0] for call in randbelow.call_args_list]
        self.assertEqual(limits.count(len(KEYS)), 30)
        self.assertGreater(limits.count(len(WORDS)), 30 * 40)
        self.assertGreater(len({game._key for game in games}), 1)
        self.assertEqual(len({game._plaintext for game in games}), 30)
        for game in games:
            self.assertGreaterEqual(sum(letter.isalpha() for letter in game._plaintext), oracle.MIN_LETTERS)
            self.assertTrue(all(word in WORDS for word in game._plaintext.split(" ")))
            self.assertNotIn(game._plaintext, PARAGRAPHS)

    def test_known_paragraphs_do_not_give_the_key_away(self):
        prefixes = [re.sub("[^A-Z]", "", paragraph)[:24] for paragraph in PARAGRAPHS]
        for _ in range(50):
            letters = re.sub("[^A-Z]", "", create_game().challenge(None))[:24]
            self.assertFalse(any(encrypt(prefix, a, b) == letters for prefix in prefixes for a, b in KEYS))

    def test_returned_value_is_checked_in_the_page_order(self):
        refused = (
            ("[7, 3]", TYPE_MESSAGE),
            ("(7, 3)", TYPE_MESSAGE),
            ("'73'", TYPE_MESSAGE),
            ("73", TYPE_MESSAGE),
            ("True", TYPE_MESSAGE),
            ("bytes([7])", LENGTH_MESSAGE.format(n=1)),
            ("bytes([7, 3, 0])", LENGTH_MESSAGE.format(n=3)),
            ("b''", LENGTH_MESSAGE.format(n=0)),
            ("bytes([2, 3])", MULTIPLIER_MESSAGE),
            ("bytes([13, 30])", MULTIPLIER_MESSAGE),
            ("bytes([7, 26])", SHIFT_MESSAGE),
            ("None", "finished without returning anything"),
            ("2**60", "too large to send"),
        )
        for expression, message in refused:
            with self.assertRaisesRegex(GameError, re.escape(message), msg=expression):
                run_game.play(answer_program(expression), fixture_game())
        # As on the page, bytearray and memoryview travel as bytes.
        for expression in ("bytearray([7, 3])", "memoryview(bytes([7, 3]))"):
            self.assertTrue(run_game.play(answer_program(expression), fixture_game()).won, expression)
        self.assertEqual(VALID_A, (1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25))

    def test_caught_misuse_still_ends_the_game(self):
        caught = "def recover(oracle) -> bytes:\n{before}    try:\n        {call}\n    except Exception:\n        pass\n    return bytes([7, 3])\n"
        cases = (
            ("", "oracle.challenge()", ARGUMENT_MESSAGE),
            ("", "oracle.challenge('please')", ARGUMENT_MESSAGE),
            ("", "oracle.challenge(None, None)", ARGUMENT_MESSAGE),
            ("", "oracle.challenge(0)", ARGUMENT_MESSAGE),
            ("    oracle.challenge(None)\n", "oracle.challenge(None)", "this game allows 1 oracle call, and your program made call number 2"),
        )
        for before, call, message in cases:
            source = caught.format(before=before, call=call)
            game = fixture_game()
            with self.assertRaisesRegex(GameError, re.escape(message), msg=source):
                run_game.play(source, game)
            with self.assertRaisesRegex(GameError, "This game has ended"):
                game.finish(b"\x07\x03")

    def test_oracle_offers_challenge_and_nothing_else(self):
        probe = (
            "def recover(oracle) -> bytes:\n"
            "    assert dir(oracle) == ['challenge'], dir(oracle)\n"
            "    assert repr(oracle) == '<oracle: challenge>', repr(oracle)\n"
            "    for name in ('a', 'b', '_key', '_plaintext', '_ciphertext', 'finish', '_calls', 'game', '__dict__'):\n"
            "        try:\n"
            "            getattr(oracle, name)\n"
            "        except AttributeError:\n"
            "            pass\n"
            "        else:\n"
            "            raise RuntimeError('the oracle has ' + name)\n"
            "    try:\n"
            "        oracle._key = (1, 0)\n"
            "    except AttributeError as error:\n"
            "        assert 'read-only' in str(error), error\n"
            "    else:\n"
            "        raise RuntimeError('the oracle can be changed')\n"
            "    oracle.challenge(None)\n"
            f"    return bytes([{FIXTURE['a']}, {FIXTURE['b']}])\n"
        )
        self.assertTrue(run_game.play(probe, fixture_game()).won)
        for source, message in (
            ("def recover(oracle):\n    return bytes([oracle.a, oracle.b])\n", "The oracle has no method 'a'. This game offers: challenge."),
            ("def recover(oracle):\n    return bytes(oracle._key)\n", "The oracle has no method '_key'. This game offers: challenge."),
            ("def recover(oracle):\n    oracle._key = (1, 0)\n    return bytes([1, 0])\n", "The oracle is read-only."),
            ("def recover(oracle):\n    return oracle.finish(bytes([1, 0]))\n", "The oracle has no method 'finish'. This game offers: challenge."),
        ):
            with self.assertRaisesRegex(run_game.GameStopped, re.escape(message), msg=source):
                run_game.play(source, fixture_game())

    def test_the_game_is_not_in_the_program_process(self):
        # Look for the game itself (its class, or a dict with the game's field types), never for key names alone.
        search = (
            "import gc, sys\n"
            "def is_game(value):\n"
            "    if type(value).__name__ == 'AffineGame':\n"
            "        return True\n"
            "    return isinstance(value, dict) and isinstance(value.get('_key'), tuple) and isinstance(value.get('_plaintext'), str)\n"
            "def reachable(function, depth=0):\n"
            "    for cell in getattr(function, '__closure__', None) or ():\n"
            "        value = cell.cell_contents\n"
            "        if is_game(value) or (callable(value) and depth < 6 and reachable(value, depth + 1)):\n"
            "            return True\n"
            "    return False\n"
            "def recover(oracle):\n"
            "    if any(is_game(value) for value in gc.get_objects()):\n"
            "        raise RuntimeError('found the game with gc')\n"
            "    frame = sys._getframe()\n"
            "    while frame is not None:\n"
            "        if any(is_game(value) for value in frame.f_locals.values()):\n"
            "            raise RuntimeError('found the game on the call stack')\n"
            "        frame = frame.f_back\n"
            "    if reachable(type(oracle).challenge):\n"
            "        raise RuntimeError('found the game in a closure')\n"
            "    oracle.challenge(None)\n"
            "    return bytes([1, 0])\n"
        )
        self.assertFalse(run_game.play(search, fixture_game()).won)
        # The same search finds a game that lives in the program's own process.
        namespace = {"__name__": "search"}
        exec(search, namespace)
        game = fixture_game()
        with self.assertRaisesRegex(RuntimeError, "found the game"):
            namespace["recover"](game)
        self.assertIsNotNone(game)

    def test_async_programs_must_await(self):
        awaited = f"async def recover(oracle):\n    await oracle.challenge(None)\n    return bytes([{FIXTURE['a']}, {FIXTURE['b']}])\n"
        forgotten = "async def recover(oracle):\n    oracle.challenge(None)\n    return bytes([7, 3])\n"
        self.assertTrue(run_game.play(awaited, fixture_game()).won)
        with self.assertRaisesRegex(GameError, "Await every oracle call"):
            run_game.play(forgotten, fixture_game())

    def test_exit_and_time_limit_are_errors(self):
        with self.assertRaisesRegex(GameError, "exit"):
            run_game.play("def recover(oracle):\n    raise SystemExit(0)\n", fixture_game())
        with self.assertRaisesRegex(GameError, "ended its Python process"):
            run_game.play("import os\ndef recover(oracle):\n    os._exit(0)\n", fixture_game())
        self.assertEqual(run_game.TIME_LIMIT, 4.0)
        slow = answer_program(f"bytes([{FIXTURE['a']}, {FIXTURE['b']}])", before="    import time\n    time.sleep(3)\n")
        with self.assertRaisesRegex(GameError, "took longer than 0.5 seconds"):
            # Without the limit, this program would win.
            run_game.play(slow, fixture_game(), time_limit=0.5)

    def test_run_game_command(self):
        def command(*arguments):
            return subprocess.run([sys.executable, "run_game.py", *arguments], cwd=ROOT, capture_output=True, text=True, timeout=120)

        done = command("solutions/chi_square.py", "--trials", "20")
        self.assertEqual(done.returncode, 0, done.stderr)
        self.assertIn("20/20 exact affine keys recovered", done.stdout)
        with tempfile.TemporaryDirectory() as folder:
            cheat = Path(folder) / "cheat.py"
            cheat.write_text("def recover(oracle) -> bytes:\n    return bytes([oracle.a, oracle.b])\n", encoding="utf-8")
            refused = command(str(cheat), "--trials", "5")
        self.assertEqual(refused.returncode, 1)
        self.assertIn("game 1: error: The oracle has no method 'a'", refused.stdout)
        self.assertIn("gives no success rate", refused.stdout)
        self.assertNotEqual(command("starters/recover.py", "--trials", "201").returncode, 0)
        out = io.StringIO()
        with redirect_stdout(out):
            self.assertEqual(run_game.main([str(ROOT / "starters" / "recover.py"), "--trials", "3"]), 0)
        self.assertEqual(len([line for line in out.getvalue().splitlines() if line.startswith("game ")]), 3)


if __name__ == "__main__":
    unittest.main()
