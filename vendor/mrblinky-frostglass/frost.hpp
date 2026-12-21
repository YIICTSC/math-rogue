#pragma once
extern "C" {
void frost_begin(int stage,int trial);
int frost_tick(int edge);
int frost_get(int field);
int frost_tile(int pos);
}
