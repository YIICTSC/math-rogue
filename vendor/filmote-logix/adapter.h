#pragma once
extern "C" {
void logix_reset(int unlocked);
int logix_open(int level);
int logix_gate(int slot,int kind);
int logix_wire(int source,int destination,int port);
void logix_tick(int mask);
void logix_release();
int logix_read(int key);
}
