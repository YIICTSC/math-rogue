#pragma once
// Adapted narrowly from Filmote / Press Play On Tape, German Whist (2019).
// See COPYING.txt (BSD-3-Clause) and UPSTREAM.json. No original AI or media.
namespace whist_rules {
inline int suit(int card) { return card / 13; }
inline int rank(int card) { return card % 13 + 2; }
// Normalize inputs to first-played and reply. Same suit compares rank; otherwise
// only the reply being trump can displace the lead, itself possibly a trump.
inline int winning_side(int lead, int reply, int trump) {
  const int ls = suit(lead), rs = suit(reply);
  if (ls == rs) return rank(lead) > rank(reply) ? 0 : 1;
  if (ls == trump) return 0;
  if (rs == trump) return 1;
  return 0;
}
// Same follower-side legality as isValidPlay, also enforced for the local AI.
inline bool legal(const int* cards, int count, int selection, int lead) {
  if (selection < 0 || selection >= count) return false;
  if (lead < 0 || suit(cards[selection]) == suit(lead)) return true;
  for (int i = 0; i < count; ++i)
    if (suit(cards[i]) == suit(lead)) return false;
  return true;
}
}
