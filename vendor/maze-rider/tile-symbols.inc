enum class Parts{
  wheel,
  stem,
  seat,
  peddels,
  crank,
  nothing,
};

enum class GameState{
  SPLASH,
  HELP,
  SELECT,
  MAZE,
  MENU,
  NEXTlEVEL,
  WIN,
  NEXTLEVEL,
};



const char PROGMEM OPENSPACE[] = " ";
const char PROGMEM VERTICAL[] = "|";
const char PROGMEM DASH[] = "-";
const char PROGMEM UPSTAIR[] = "U";
const char PROGMEM DOWNSTAIR[] = "D";

const char PROGMEM LEFTGATE[] = "<";
const char PROGMEM RIGHTGATE[] = ">";
const char PROGMEM UPGATE[] = "^";
const char PROGMEM DOWNGATE[] = "v";

const char PROGMEM BUTTON[] = "@";
const char PROGMEM CLOSEDGATE[] = "*";
const char PROGMEM OPENGATE[] = "#";

const char PROGMEM WHEEL[] = "o";
const char PROGMEM STEM[] = "l";
const char PROGMEM SEAT[] = "~";
const char PROGMEM PEDDELS[] = "=";
const char PROGMEM CRANK[] = "z";
