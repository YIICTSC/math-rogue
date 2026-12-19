// BSD-3-Clause ©2018 Filmote: see COPYING.txt. Portable truth table lookup.
// https://github.com/Press-Play-On-Tape/Logix/blob/e1186dd2dc99e9c7699024312d62f0338cc88e74/src/utils/Enums.h
bool output() {

    constexpr uint8_t gateMasks[] = {8,7,14,1,6,9};
  
    switch (type) {

      case ItemType::AND: case ItemType::NAND: case ItemType::OR:
      case ItemType::NOR: case ItemType::XOR: case ItemType::XNOR:
        {
          uint8_t stateIdx = (input1 ? 2 : 0) + (input2 ? 1 : 0);
          return ((gateMasks[static_cast<uint8_t>(type)] >> stateIdx) & 1u) != 0u;
        }
        return false;

      case ItemType::NOT:
        return !input1;

      case ItemType::SWITCH_UP:
        return input1;

      case ItemType::SWITCH_DOWN:
        return input2;

      case ItemType::LED:
        return (input1 | input2);

      default: return false;

    }

  }
