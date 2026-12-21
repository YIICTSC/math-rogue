/*
 * Buck Off reaction window and strike/recovery rules adapted from jaychugstein:
 * https://github.com/jaychugstein/Buck-Off/blob/44f5d8cf1cf514dd64abd3887a82fe90293c022c/BuckOff/BuckOff.ino#L105-L137
 * https://github.com/jaychugstein/Buck-Off/blob/44f5d8cf1cf514dd64abd3887a82fe90293c022c/BuckOff/BuckOff.ino#L268-L299
 * Copyright (c) 2026 jaychugstein; MIT (COPYING.txt).
 * Adaptation: original courses, prompt decks, UI/art, audio, difficulty tiers,
 * lesson goals, and clock/drawing interface. No device or media code imported.
 */
namespace {
enum { Title, Wait, Play, Win, Lose, Time, Finish };
enum { Left=1, Right=2, Up=4, Down=8, A=16, B=32 };
enum { Correct=1, Wrong=2, Late=3, Recover=4, Cleared=5 };
struct Course { unsigned goal, cadence, warmup; };
constexpr Course courses[8] = {
  {10,430,0},{12,390,4},{14,370,8},{16,350,12},
  {18,320,16},{20,290,20},{22,260,26},{24,230,32}
};
// Each shift has a hand-authored 12-signal phrase. The rotation prevents rote
// play across difficulties, while the core never repeats prompts back-to-back.
constexpr unsigned phrases[8][12] = {
 {Up,Right,A,Down,Left,B,Down,A,Left,Up,Right,B},
 {Left,Down,B,Right,Up,A,Down,B,Left,A,Up,Right},
 {A,Left,Right,Down,B,Up,Left,B,Right,Up,Down,A},
 {Down,Right,Up,B,Left,A,Up,A,Down,Right,Left,B},
 {Right,B,Left,Up,Down,A,Left,Right,Up,A,Down,B},
 {B,Up,Down,A,Right,Left,A,Down,Up,B,Left,Right},
 {A,B,Right,Up,Left,Down,B,Right,A,Left,Down,Up},
 {Up,A,Right,B,Down,Left,Right,Down,A,Up,B,Left}
};
bool untimedTrial;
unsigned phase, stage, progress, rate, trial, held, prompt, lastPrompt;
unsigned wait, before, elapsed, clean, promptTime, allowance, visible;
unsigned score, hits, tries, strikes, streak, qualified, event, serial, lastRt, result, target;
unsigned speedUp, cueOffset, unlocks;
int clamp(int x,int lo,int hi) {return x<lo?lo:(x>hi?hi:x);}
unsigned winFrames(unsigned seconds) {
 float w=78.0f;
 for(;seconds;--seconds) {
  w *= 0.9729f;
  if(w<18.0f)return 18;
 }
 return static_cast<unsigned>(w);
}
unsigned windowMs(unsigned rideMs,unsigned pace) {
 const unsigned nativeMs=winFrames(rideMs/1000)*50/3;
 if(pace==1)return nativeMs*3/2+150;
 if(pace==2)return nativeMs*2+450;
 return nativeMs;
}
void signal(unsigned code) {event=code; ++serial;}
void start() {
 phase=Wait; wait=trial?620:880; before=elapsed=clean=promptTime=allowance=visible=0;
 score=hits=tries=strikes=streak=qualified=event=lastRt=result=prompt=lastPrompt=unlocks=0;
 target=trial?8:courses[stage].goal;
 speedUp=trial?0:courses[stage].warmup;
 cueOffset=0;
}
void selectPrompt() {
 const unsigned ci=trial?0:stage;
 const unsigned cycle=tries/12;
 cueOffset=(tries+cycle*3U)%12U;
 prompt=phrases[ci][cueOffset];
 if(prompt==lastPrompt)prompt=phrases[ci][(cueOffset+1)%12];
 lastPrompt=prompt;
 allowance=windowMs(elapsed+speedUp*1000,rate);
 promptTime=0; phase=Play;visible=0;before=elapsed;
 ++tries;
}
void resolved(unsigned outcome,unsigned when) {
 lastRt=when;result=outcome;prompt=0;visible=0;
 if(outcome==Correct) {
  // Original response score: 10–100 based on still-remaining milliseconds.
  score+=10+(90*(allowance-when)+allowance/2)/allowance; ++hits;
  if(++streak>=8&&strikes) {--strikes;streak=0;signal(Recover);}
  else signal(Correct);
  if(hits>=target) {
   phase=Win;signal(Cleared);
   if(!trial && stage==progress && progress<8) {++progress;unlocks=1;}
   return;
  }
 } else {
  ++strikes;streak=0;clean=0;signal(outcome);
  if(strikes>=3) {phase=Lose;return;}
 }
 phase=Wait;
 wait=trial?420:courses[stage].cadence;
 if(rate==1)wait+=100;
 if(rate==2)wait+=200;
}
}
extern "C" {
void buck_reset(int saved,int speed,int shortMode) {
 progress=static_cast<unsigned>(clamp(saved,0,8));
 rate=static_cast<unsigned>(clamp(speed,0,2));trial=shortMode?1U:0U;untimedTrial=shortMode==2;
 stage=progress<8?progress:7;
 serial=held=0;start();
 if(!trial)phase=Title;
}
void buck_clock(unsigned delta) {
 if(phase!=Wait&&phase!=Play)return;
 if(delta>1000U)delta=1000U;
 if(phase==Wait) {
  const unsigned spent=delta<wait?delta:wait;
  elapsed+=spent;wait-=spent;
  if(trial&&!untimedTrial&&elapsed>=26000U){phase=Time;signal(Late);return;}
  if(!wait)selectPrompt();
  return;
 }
 if(!visible)return;
 elapsed+=delta;promptTime=elapsed-before;
 if(trial&&!untimedTrial&&elapsed>=26000U){phase=Time;visible=0;prompt=0;signal(Late);return;}
 if(promptTime>=allowance)resolved(Late,allowance);
}
void buck_shown() {
 if(phase==Play&&!visible){before=elapsed;promptTime=0;visible=1;}
}
void buck_clear_input() {held=0;}
void buck_reveal_again() {
 held=0;
 if(phase==Play){visible=0;promptTime=0;}
}
void buck_set_rate(int speed) {if(phase==Title)rate=static_cast<unsigned>(clamp(speed,0,2));}
void buck_input(unsigned mask) {
 mask&=63;const unsigned down=mask&~held;held=mask;
 if(!down)return;
 if(phase==Title) {
   if(down&A)start();
   else if(down&Left)stage=stage>0?stage-1:stage;
   else if((down&Right)&&stage<7&&stage<progress)++stage;
   else if(down&Up)rate=rate==2?0:rate+1;
   else if(down&Down)rate=rate==0?2:rate-1;
   return;
 }
 if(phase==Win||phase==Lose||phase==Finish) {
   if(trial)return;
   if(down&B){phase=Title;return;}
   if(down&A){
    if(phase==Win&&unlocks&&stage==7){phase=Finish;return;}
    if(phase==Finish){phase=Title;return;}
    if(phase==Win&&stage<7&&stage<progress)++stage;
    start();
   }
   return;
 }
 if(phase!=Play||!visible)return;
 qualified=1;
 resolved((down&prompt)?Correct:Wrong,promptTime);
}
unsigned buck_rule_window(unsigned rideMs,unsigned pace) {return windowMs(rideMs,pace);}
unsigned buck_read(unsigned f) {
 switch(f) {
 case 0:return phase;case 1:return stage;case 2:return progress;case 3:return rate;
 case 4:return prompt;case 5:return promptTime;case 6:return allowance;case 7:return elapsed;
 case 8:return hits;case 9:return strikes;case 10:return streak;case 11:return score;
 case 12:return qualified;case 13:return phase==Title?courses[stage].goal:target;
 case 14:return event;case 15:return serial;case 16:return lastRt;case 17:return visible;
 case 18:return result;case 19:return tries;case 20:return trial;case 21:return wait;
 }
 return 0;
}
}
