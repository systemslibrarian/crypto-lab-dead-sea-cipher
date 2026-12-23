"""The Dead Sea Cipher affine recovery game, written again in Python for the kit.

Same rules, limits and messages as the page. Each game draws a fresh key
(a, b) and a fresh text: random words from the ten teaching paragraphs in
fixtures/affine-corpus.json, joined by spaces, until the text has at least
300 letters. Your program reaches this game only through run_game.py, which
runs it in a separate Python process.
"""

import json
import re
import secrets
from pathlib import Path

EXERCISES = ("affine-key-recovery",)
VALID_A = (1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25)
KEYS = tuple((a, b) for a in VALID_A for b in range(26))
PARAGRAPHS = tuple(json.loads((Path(__file__).parent / "fixtures/affine-corpus.json").read_text(encoding="utf-8")))
WORDS = tuple(word for paragraph in PARAGRAPHS for word in re.findall(r"[A-Z]+", paragraph))
MIN_LETTERS = 300
BUDGET = 1
HELD_OUT_TEXT = "HELD OUT AFFINE CHECK"

ARGUMENT_MESSAGE = "Call challenge(None)."
BUDGET_MESSAGE = (
    "Over budget: this game allows 1 oracle call, and your program made call number {n} "
    "(oracle.challenge). The game ends as an error, never a win."
)
ENDED_MESSAGE = "This game has ended. Start a fresh game."
TYPE_MESSAGE = "recover(oracle) must return bytes, not a list, text or number."
LENGTH_MESSAGE = "recover(oracle) must return exactly two bytes [a, b]; received {n}."
MULTIPLIER_MESSAGE = "The first byte a must be one of the twelve invertible multipliers modulo 26."
SHIFT_MESSAGE = "The second byte b must be an integer from 0 through 25."
WIN_TITLE = "Exact affine key recovered"
LOSS_TITLE = "Returned key did not match"


class GameError(Exception):
    """A broken rule. The game ends as an error, never as a win or a loss."""


class Outcome:
    def __init__(self, won, title, detail, record):
        self.won = won
        self.title = title
        self.detail = detail
        self.record = record

    def __bool__(self):
        return self.won


def _inverse(value):
    for candidate in range(1, 26):
        if value * candidate % 26 == 1:
            return candidate
    raise ValueError(f"{value} has no inverse modulo 26")


def encrypt(text, a, b):
    return "".join(
        chr(65 + (a * (ord(letter) - 65) + b) % 26) if "A" <= letter <= "Z" else letter
        for letter in text
    )


def decrypt(text, a, b):
    inv = _inverse(a)
    return "".join(
        chr(65 + inv * (ord(letter) - 65 - b) % 26) if "A" <= letter <= "Z" else letter
        for letter in text
    )


def draw_plaintext(pick=None):
    """Random words from WORDS, joined by single spaces, until there are MIN_LETTERS letters."""
    pick = secrets.randbelow if pick is None else pick
    words = []
    letters = 0
    while letters < MIN_LETTERS:
        word = WORDS[pick(len(WORDS))]
        words.append(word)
        letters += len(word)
    return " ".join(words)


def evaluate(key, answer):
    """The win rule, one condition at a time."""
    a, b = key
    exact_multiplier = answer[0] == a
    exact_shift = answer[1] == b
    held_out = decrypt(encrypt(HELD_OUT_TEXT, a, b), answer[0], answer[1]) == HELD_OUT_TEXT
    return {
        "exact_multiplier": exact_multiplier,
        "exact_shift": exact_shift,
        "held_out": held_out,
        "won": exact_multiplier and exact_shift and held_out,
    }


def explain(result):
    """The first failed condition, in the page's words."""
    if result["won"]:
        return "Both bytes are right: a is the multiplier and b is the shift that encrypted this text."
    if not result["exact_multiplier"]:
        return "Your first byte a is not the multiplier that encrypted this text."
    if not result["exact_shift"]:
        return "Your multiplier a is right, but your second byte b is not the shift that encrypted this text."
    return "Your key does not decrypt a second text that the game encrypted with the same key."


class AffineGame:
    def __init__(self, a=None, b=None, plaintext=None):
        if (a is None) != (b is None):
            raise ValueError("give both a and b, or neither")
        self._key = KEYS[secrets.randbelow(len(KEYS))] if a is None else (a, b)
        if self._key not in KEYS:
            raise ValueError("invalid affine key")
        self._plaintext = draw_plaintext() if plaintext is None else plaintext
        self._ciphertext = encrypt(self._plaintext, *self._key)
        self._calls = 0
        self._failure = None
        self._closed = False

    def _check(self):
        if self._failure is not None or self._closed:
            raise GameError(ENDED_MESSAGE)

    def _fail(self, message):
        self._failure = GameError(message)
        raise self._failure

    def challenge(self, argument):
        """challenge(None) -> str: the ciphertext of this game. Once per game."""
        self._check()
        self._calls += 1
        if self._calls > BUDGET:
            self._fail(BUDGET_MESSAGE.format(n=self._calls))
        if argument is not None:
            self._fail(ARGUMENT_MESSAGE)
        return self._ciphertext

    def finish(self, answer):
        """Judge the returned value, checked in the page's order. Returns an Outcome."""
        self._check()
        if type(answer) is not bytes:
            self._fail(TYPE_MESSAGE)
        if len(answer) != 2:
            self._fail(LENGTH_MESSAGE.format(n=len(answer)))
        if answer[0] not in VALID_A:
            self._fail(MULTIPLIER_MESSAGE)
        if answer[1] >= 26:
            self._fail(SHIFT_MESSAGE)
        self._closed = True
        result = evaluate(self._key, answer)
        return Outcome(
            result["won"],
            WIN_TITLE if result["won"] else LOSS_TITLE,
            explain(result),
            {"returned_a": answer[0], "returned_b": answer[1], "held_out_matched": result["held_out"]},
        )


def create_game(exercise=EXERCISES[0], a=None, b=None, plaintext=None):
    """A fresh game. a, b and plaintext are only for tests."""
    if exercise not in EXERCISES:
        raise ValueError(f"unknown exercise {exercise!r}; this kit has {', '.join(EXERCISES)}")
    return AffineGame(a, b, plaintext)
