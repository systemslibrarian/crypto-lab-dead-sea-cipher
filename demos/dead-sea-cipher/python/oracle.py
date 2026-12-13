"""Independent native mirror of the Dead Sea Cipher affine recovery game."""

import json
import secrets
from pathlib import Path

VALID_A = (1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25)
CORPUS = tuple(json.loads((Path(__file__).parent / "fixtures/affine-corpus.json").read_text(encoding="utf-8")))
HELD_OUT_TEXT = "HELD OUT AFFINE CHECK"


class GameError(Exception):
    pass


def _inverse(value):
    for candidate in range(1, 26):
        if value * candidate % 26 == 1:
            return candidate
    raise GameError("a is not invertible modulo 26")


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


class AffineGame:
    def __init__(self, a=None, b=None, plaintext=None):
        self.a = secrets.choice(VALID_A) if a is None else a
        self.b = secrets.randbelow(26) if b is None else b
        self.plaintext = secrets.choice(CORPUS) if plaintext is None else plaintext
        if self.a not in VALID_A or type(self.b) is not int or not 0 <= self.b < 26:
            raise GameError("invalid affine key")
        if self.plaintext not in CORPUS:
            raise GameError("plaintext is not in the curated corpus")
        self.ciphertext = encrypt(self.plaintext, self.a, self.b)
        self._calls = 0
        self._failure = None
        self._closed = False

    def _check(self):
        if self._failure is not None:
            raise self._failure
        if self._closed:
            raise GameError("this game has ended")

    def _fail(self, message):
        self._failure = GameError(message)
        raise self._failure

    def challenge(self, argument):
        self._check()
        if argument is not None:
            self._fail("call challenge(None)")
        self._calls += 1
        if self._calls > 1:
            self._fail("challenge may be called once")
        return self.ciphertext

    def finish(self, answer):
        self._check()
        if type(answer) is not bytes:
            self._fail("recover(oracle) must return bytes")
        if len(answer) != 2:
            self._fail("recover(oracle) must return exactly two bytes [a, b]")
        if answer[0] not in VALID_A or answer[1] >= 26:
            self._fail("returned bytes do not encode a valid affine key")
        self._closed = True
        held_out = decrypt(encrypt(HELD_OUT_TEXT, self.a, self.b), answer[0], answer[1]) == HELD_OUT_TEXT
        return answer[0] == self.a and answer[1] == self.b and held_out


def create_game(a=None, b=None, plaintext=None):
    return AffineGame(a, b, plaintext)
