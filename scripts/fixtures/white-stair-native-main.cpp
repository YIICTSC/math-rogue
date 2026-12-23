#include <cstdio>
extern "C" {
void stair_begin(unsigned, unsigned, unsigned);
unsigned stair_tick(unsigned);
int stair_get(unsigned);
}
int main() {
 unsigned op, stage, short_mode, host, key;
 while (std::scanf("%u", &op) == 1) {
   unsigned outcome = 0;
   if (op == 0 && std::scanf("%u%u%u", &stage, &short_mode, &host) == 3) {
     stair_begin(stage, short_mode, host);
   } else if (op == 1 && std::scanf("%u", &key) == 1) {
     outcome = stair_tick(key);
   } else return 2;
   std::printf("%u", outcome);
   for (unsigned i=0; i<=52; ++i) std::printf(" %d", stair_get(i));
   std::putchar('\n');
 }
 return 0;
}
