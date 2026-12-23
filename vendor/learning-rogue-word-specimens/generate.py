#!/usr/bin/env python3
import json
from collections import Counter
from pathlib import Path
import sys
raw = json.loads(Path(sys.argv[1]).read_text(encoding="utf8"))
assert len(raw) == 9
print("struct Deck { int rack[6], lengths[3], n; int words[28][6]; int dictionarySize; };")
print("static constexpr Deck decks[9][2]={")
for i, row in enumerate(raw):
    assert set(row) == {"ja", "en"}
    print("{")
    for language in ("ja","en"):
        item = row[language]
        rack, goals, words = item["rack"], item["goals"], item["words"]
        assert len(rack) == 6
        for word in [rack, *words]:
            assert all(0x3041 <= ord(ch) <= 0x3096 if language == "ja" else "A" <= ch <= "Z" for ch in word)
        assert len(set(words)) == len(words) <= 28
        assert len(goals) == (2 if i == 8 else 3) and 2 <= min(goals) <= max(goals) <= 6
        assert all(2 <= len(w) <= 6 and not (Counter(w)-Counter(rack)) for w in words)
        assert not (Counter(goals)-Counter(map(len, words)))
        def ints(seq): return ",".join(map(str, seq))
        print("{{"+ints(map(ord,rack))+"},{"+ints(goals)+"},"+str(len(goals))+",{"+",".join("{"+ints(map(ord,w))+"}" for w in words)+"},"+str(len(words))+"},")
    print("},")
print("};")
