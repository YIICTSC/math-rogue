#ifndef NOTEBOOK_FIELD_H
#define NOTEBOOK_FIELD_H
#include <stdint.h>
enum { NF_FORK=0,NF_READY,NF_ROLLED,NF_RETRY,NF_REVIEW,NF_WIN,NF_LOSS };
enum { NF_NONE=0,NF_ENTRY,NF_SUPPLY,NF_REPORT,NF_QUIT,NF_CLOCK };
enum { NF_L=1,NF_R=2,NF_U=4,NF_D=8,NF_A=16,NF_B=32 };
enum { NF_FIELDS=45 };
void notebook_begin(int stage,int short_game,uint32_t variant,int timed);
int notebook_act(int input);
int notebook_tick(void);
int notebook_get(int index);
#endif
