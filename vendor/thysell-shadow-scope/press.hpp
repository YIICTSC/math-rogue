#pragma once
extern "C" void press_begin(int stage,int trial);
extern "C" int press_tick(int held,int edge);
extern "C" int press_get(int field);
