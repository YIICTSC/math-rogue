// SPDX-License-Identifier: BSD-3-Clause
// Modified Learning Rogue interpretation of timing windows only.
// Copyright 2019–2020 shiyouganai, author's CONDITIONS AND EXCEPTIONS in COPYING.txt.
// See UPSTREAM.json and excluded title, art, sprite code, music and charts.
extern "C" int rb_judge(int until,int tight,int lenient) {
  if(tight<0||lenient<tight||lenient>25)return 0;
  if(until < -lenient)return -1; // the note expired, input is irrelevant
  if(until > lenient)return 0;  // too early to react, never queued
  if(until < -tight || until > tight)return 1;
  return 2;
}
