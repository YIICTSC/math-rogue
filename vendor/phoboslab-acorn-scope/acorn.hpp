#pragma once
extern "C" {
void acorn_begin(int stage,int trial);
int acorn_tick(int held,int edge);
int acorn_get(int field);
}
