#pragma once
extern "C" {
void lens_begin(int stage,int trial);
int lens_tick(int held,int edge);
void lens_cancel();
int lens_get(int field);
}
