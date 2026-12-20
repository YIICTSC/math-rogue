#pragma once
extern "C" {
void knight_reset(int unlocked,int trial);
int knight_open(int stage);
void knight_tick(int input);
void knight_release();
int knight_read(int index);
}
