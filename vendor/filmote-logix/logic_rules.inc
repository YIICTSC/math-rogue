// BSD-3-Clause ©2018 Filmote: see COPYING.txt. Extracted computational rules only.
// https://github.com/Press-Play-On-Tape/Logix/blob/e1186dd2dc99e9c7699024312d62f0338cc88e74/src/utils/Utils.h
void updateResults(Gate gates[], Connector connectors[]) {

  
  // Switches ..

  for (uint8_t x = 0; x < 12; x++) { 

    Gate *gate = &gates[x];

    bool input1 = false;
    bool input2 = false;

    if (gate->type != ItemType::BLANK) {

      for (uint8_t y = 0; y < NUMBER_OF_CONNECTORS; y++) {

        Connector *connector = &connectors[y];


        if (connector->active && (connector->toItem == x) && (connector->toInput == CONNECTOR_INPUT_A) && (connector->fromItem == TERMINAL_PLUS)) { input1 = true; }
        if (connector->active && (connector->toItem == x) && (connector->toInput == CONNECTOR_INPUT_B) && (connector->fromItem == TERMINAL_PLUS)) { input2 = true; }

        if (connector->fromItem != TERMINAL_PLUS && connector->fromItem != TERMINAL_MINUS) {

          Gate *fromGate = &gates[connector->fromItem];

          if (connector->active && (connector->toItem == x) && (connector->toInput == CONNECTOR_INPUT_A) && (fromGate->output() == true)) { input1 = true; }
          if (connector->active && (connector->toItem == x) && (connector->toInput == CONNECTOR_INPUT_B) && (fromGate->output() == true)) { input2 = true; }

        }


      }

    }

    gate->input1 = input1;
    gate->input2 = input2;


  }

}

void test(Level *level, Connector connectors[] ) {

  for (uint8_t outcomeIdx = 0; outcomeIdx < level->numberOfOutcomes; outcomeIdx++) {

    level->outcome[outcomeIdx].successful = true;

    if (level->outcome[outcomeIdx].switchState0 <= 1) {

      level->items[0].type = (level->outcome[outcomeIdx].switchState0 == 0 ? ItemType::SWITCH_DOWN : ItemType::SWITCH_UP);

    }

    if (level->outcome[outcomeIdx].switchState1 <= 1) {

      level->items[1].type = (level->outcome[outcomeIdx].switchState1 == 0 ? ItemType::SWITCH_DOWN : ItemType::SWITCH_UP);

    }

    if (level->outcome[outcomeIdx].switchState2 <= 1) {

      level->items[2].type = (level->outcome[outcomeIdx].switchState2 == 0 ? ItemType::SWITCH_DOWN : ItemType::SWITCH_UP);

    }

    updateResults(level->items, connectors);

    if (level->outcome[outcomeIdx].ledState0 <= 1 && level->items[9].output() != level->outcome[outcomeIdx].ledState0) {
      level->outcome[outcomeIdx].successful = false;
    }

    if (level->outcome[outcomeIdx].ledState1 <= 1 && level->items[10].output() != level->outcome[outcomeIdx].ledState1) {
      level->outcome[outcomeIdx].successful = false;
    }

    if (level->outcome[outcomeIdx].ledState2 <= 1 && level->items[11].output() != level->outcome[outcomeIdx].ledState2) {
      level->outcome[outcomeIdx].successful = false;
    }

  } 

}

bool islevelFullyWired(Level *level, Connector connectors[] ) {

  bool oneGateUsed = false;

  for (uint8_t y = 0; y < NUMBER_OF_GATES; y++) {

    Gate *gate = &level->items[y];

    if (gate->type != ItemType::BLANK) { 

      if (y >= 3 && y <= 8) oneGateUsed = true;

      bool inputA = false;
      bool inputB = false;
      bool output = false;

      if (gate->type == ItemType::NOT) { inputB = true; }
      if (gate->type == ItemType::LED) { inputB = true; output = true; }

      for (uint8_t x = 0; x < NUMBER_OF_CONNECTORS; x++) {

        Connector *connector = &connectors[x];

        if (connector->active) {

          if (connector->fromItem == y)                                            output = true;
          if (connector->toItem == y && connector->toInput == CONNECTOR_INPUT_A)   inputA = true;
          if (connector->toItem == y && connector->toInput == CONNECTOR_INPUT_B)   inputB = true;

        }

      }

      if (!inputA || !inputB || !output) {

        return false;

      }

    }

  }

  return oneGateUsed;

}
