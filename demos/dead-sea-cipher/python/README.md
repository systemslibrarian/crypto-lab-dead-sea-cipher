# Dead Sea Cipher Python kit

The same game as the Challenge tab of the page, on your own computer. You need Python 3.10 or newer and nothing else.

## Start here

```bash
python3 run_game.py starters/recover.py
```

Open `starters/recover.py`, write your attack where it says `TODO`, and run the command again.

## The exercise: recover an affine key

The affine cipher turns each letter x (A = 0, ..., Z = 25) into y = a·x + b (mod 26). The key is the pair (a, b): a is one of the twelve multipliers that can be undone modulo 26 (1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25), and b is a shift from 0 to 25. That makes 12 × 26 = 312 keys.

Write `def recover(oracle) -> bytes:`. In every game:

- The game picks a new random key (a, b) and a new random text. The text is made of words picked at random from the ten teaching paragraphs in `fixtures/affine-corpus.json`, joined by single spaces, until it has at least 300 letters. It has capital letters A–Z and spaces only. The words are public, but their order is new in every game, so you cannot look the text up.
- `oracle.challenge(None)` returns the ciphertext: the text encrypted with the key. You may call it once per game.
- Return the key as two bytes, the multiplier first: `return bytes([a, b])`.

You win a game when both bytes are right. The game also checks that your key decrypts a second, hidden text that it encrypted with the same key; only the right key does that. A random guess wins 1 game in 312.

These end the whole run as an error, never as a win or a loss, even when your program catches the error: a second call to `challenge`, an argument other than `None`, a return value that is not two bytes, a first byte that is not one of the twelve multipliers, a second byte above 25, and a game that takes longer than 4 seconds. A run has 1 to 200 games (20 if you do not say).

As on the page, your program runs in a separate Python process and gets an oracle with the one method `challenge`. The key and the text stay in `run_game.py`'s process. The helpers `hex`, `xor`, `blocks`, `concat`, `equal`, `complement` and `fill` are in scope, as on the page.

## Commands

```bash
python3 run_game.py starters/recover.py               # your program, 20 games
python3 run_game.py solutions/chi_square.py --trials 200
python3 -m unittest discover -s tests -v               # the kit's own tests
```

## What is in the kit

- `starters/recover.py`: the program you start from. It returns a fixed key, so it wins only by luck.
- `solutions/chi_square.py`: a worked answer. Try the exercise first.
- `oracle.py`: the game, written again in Python with the page's rules and messages.
- `run_game.py`: runs your program against fresh games and prints the success rate with a 95% interval.
- `fixtures/affine-corpus.json`: the ten paragraphs that the words come from. `fixtures/affine-game.json`: one fixed game that the page's tests and the kit's tests both reproduce.
- `labkit/helpers.py`: the byte helpers. `tests/test_kit.py`: the kit's tests.

The worked solution tries all 312 keys and keeps the decryption whose letter counts are closest to English (the smallest chi-square score). On one million random texts made the same way, it found the key every time (`challenge-corpus-evidence.json` on the lab's repository). That is a measurement for this toy game with texts of at least 300 letters, not a promise for short texts or for other ciphers.
