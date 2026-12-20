// Original adaptation: freshly pressed Left or B claims the open question.
// Timing/score reference: poevoid, exact scope in UPSTREAM.json / COPYING.txt.
extern "C" int sc_claim(int keys) {
 const bool p1=(keys&1)!=0,p2=(keys&32)!=0;
 // Same sample is a draw, not ordering bias. Both must release before a new claim.
 if(p1==p2)return p1?3:0;
 return p1?1:2;
}
extern "C" int sc_point(int selected,int correct) {
 return selected>=0&&selected<3&&selected==correct?1:0;
}
