#include <cstdio>
extern "C" {
void cart_begin(unsigned, unsigned, unsigned);
unsigned cart_tick(unsigned);
int cart_get(unsigned);
}
int main() {
 unsigned op, stage, short_mode, host, key;
 while (std::scanf("%u", &op) == 1) {
   unsigned outcome = 0;
   if (op == 0 && std::scanf("%u%u%u", &stage, &short_mode, &host) == 3) {
     cart_begin(stage, short_mode, host);
   } else if (op == 1 && std::scanf("%u", &key) == 1) {
     outcome = cart_tick(key);
   } else return 2;
   std::printf("%u", outcome);
   for (unsigned i=0; i<=54; ++i) std::printf(" %d", cart_get(i));
   std::putchar('\n');
 }
 return 0;
}
