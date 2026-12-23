def recover(oracle) -> bytes:
    ciphertext = oracle.challenge(None)
    valid_multipliers = (1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25)
    english_percent = {
        "A": 8.167, "B": 1.492, "C": 2.782, "D": 4.253,
        "E": 12.702, "F": 2.228, "G": 2.015, "H": 6.094,
        "I": 6.966, "J": 0.153, "K": 0.772, "L": 4.025,
        "M": 2.406, "N": 6.749, "O": 7.507, "P": 1.929,
        "Q": 0.095, "R": 5.987, "S": 6.327, "T": 9.056,
        "U": 2.758, "V": 0.978, "W": 2.360, "X": 0.150,
        "Y": 1.974, "Z": 0.074,
    }

    def inverse(value):
        # The number that undoes "multiply by value" modulo 26.
        return next(candidate for candidate in range(1, 26) if value * candidate % 26 == 1)

    def decrypt(a, b):
        # Undo y = a*x + b (mod 26) letter by letter: x = a^-1 * (y - b) (mod 26).
        inv = inverse(a)
        return "".join(
            chr(65 + inv * (ord(letter) - 65 - b) % 26) if "A" <= letter <= "Z" else letter
            for letter in ciphertext
        )

    def score(text):
        # Chi-square: how far the letter counts are from the counts English would give.
        # Small means "looks like English". A wrong key moves common letters such as
        # E and T onto rare ones, so its score is large.
        counts = {letter: 0 for letter in english_percent}
        total = 0
        for letter in text:
            if "A" <= letter <= "Z":
                counts[letter] += 1
                total += 1
        return sum(
            (counts[letter] - percent * total / 100) ** 2 / (percent * total / 100)
            for letter, percent in english_percent.items()
        )

    # There are only 12 * 26 = 312 keys, so try them all and keep the lowest score.
    candidates = ((score(decrypt(a, b)), a, b) for a in valid_multipliers for b in range(26))
    _, a, b = min(candidates)
    return bytes([a, b])
