/* Independent fictional wheel experiment. No upstream game code, constants, or assets. */
enum { L=1,R=2,U=4,D=8,A=16,B=32,CANCEL=64 };
enum { SETUP=0,CHARGE=1,ROLL=2,REVIEW=3 };
/* target, first marker and height window, second marker and height window. */
static const int courses[9][7]={
 {310,50,0,3,240,0,1},{320,50,6,10,150,2,7},{380,70,10,18,210,3,10},
 {400,90,0,4,270,1,4},{420,70,10,17,180,4,12},{430,50,1,5,300,2,6},
 {440,90,7,13,240,4,10},{460,70,10,18,300,4,10},{270,50,6,10,150,2,7}
};
static const int launchBoost[3]={0,110,-20},liftBoost[3]={50,0,-20},
 rebound[3]={150,184,204},groundDrag[3]={5,0,8},rampLift[3]={0,12,40};
static int phase,age,mode,row,material,air,slope,charge,charge_dir,spent,x,y,vx,vy,peak,hits,
 score,reason,stage,short_mode,host,run_ticks,bounces,bumps,launch_charge,perfect,best_dist,last_y1,last_y2;
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static int clamp(int v,int a,int b){return min(b,max(a,v));}
static int dist(void){return x/256;}
static int surface_at(int tile){
 if(tile==0)return 0;
 if((tile+stage*2)%5==0)return 2;
 return (tile+stage)%3==1?1:0;
}
static void prep(void){
 mode=SETUP;charge=0;charge_dir=1;x=y=vx=vy=peak=hits=run_ticks=bounces=bumps=0;
 launch_charge=perfect=score=reason=0;last_y1=last_y2=-1;
}
void wheel_begin(int course,int is_short,int host_deadline){
 phase=age=spent=best_dist=row=0;material=1;air=1;slope=0;
 short_mode=is_short!=0;host=host_deadline!=0;stage=short_mode?8:clamp(course,0,7);prep();
}
static void launch(void){
 mode=ROLL;spent++;launch_charge=charge;perfect=charge>=19&&charge<=21;
 vx=430+charge*30+launchBoost[material]+air*40-slope*55;
 vy=165+slope*135+air*25+liftBoost[material];x=y=peak=hits=0;run_ticks=bounces=bumps=0;last_y1=last_y2=-1;
}
static int finish(int why){
 best_dist=max(best_dist,dist());
 score=dist()+80*((hits&1)!=0)+80*((hits&2)!=0)+40*perfect-10*spent;
 score=max(0,score);reason=why;mode=REVIEW;
 if(!why){phase=1;return phase;}
 if(spent>=3){phase=2;return phase;}
 return 0;
}
static void marker(int prev_x,int position,int lo,int hi,int bit,int *sample){
 if(prev_x<position*256&&x>=position*256){
  *sample=y/256;
  if(*sample>=lo&&*sample<=hi)hits|=bit;
 }
}
int wheel_tick(int held,int edge){
 if(phase)return phase;
 /* Losing focus or pausing during charge can never trigger a launch. */
 if(edge&CANCEL){if(mode==CHARGE){mode=SETUP;charge=0;charge_dir=1;}return 0;}
 age++;
 if(short_mode&&!host&&age>=600){phase=2;reason=3;mode=REVIEW;return phase;}
 if(mode==REVIEW){if(edge&(A|B))prep();return 0;}
 if(mode==SETUP){
  if(edge&U)row=(row+2)%3;
  else if(edge&D)row=(row+1)%3;
  else if(edge&(L|R)){
   int dir=edge&L?-1:1;
   if(row==0)material=clamp(material+dir,0,2);
   else if(row==1)air=clamp(air+dir,0,2);
   else slope=clamp(slope+dir,0,2);
  }
  if(edge&B){row=0;material=1;air=1;slope=0;}
  if(edge&A){mode=CHARGE;charge=1;charge_dir=1;}
  return 0;
 }
 if(mode==CHARGE){
  if(!(held&A)){launch();return 0;}
  charge+=charge_dir;
  if(charge>=24){charge=24;charge_dir=-1;}
  else if(charge<=0){charge=0;charge_dir=1;}
  return 0;
 }
 /* Flight and roll are entirely passive. Controls cannot steer, boost or brake. */
 const int old_x=x,old_tile=x/(48*256);
 x+=vx;y+=vy;vy-=31;run_ticks++;
 const int tile=x/(48*256),surface=surface_at(tile);
 if(y<=0){
  y=0;
  if(vy < -90){
   int r=min(230,rebound[material]+air*8+(surface==1?-28:surface==2?22:0));
   vy=(-vy*r)/256;bounces++;
  }else vy=0;
  if(surface==2&&tile!=old_tile&&vx>280){
   vy=max(vy,150+air*22+rampLift[material]);vx+=32;bumps++;
  }
  vx=max(0,vx-(10+groundDrag[material]-air*2+(surface==1?13:surface==2?-3:0)));
 }else vx=max(0,vx-3);
 peak=max(peak,y);
 const int *c=courses[stage];
 marker(old_x,c[1],c[2],c[3],1,&last_y1);marker(old_x,c[4],c[5],c[6],2,&last_y2);
 if(x>=c[0]*256)return finish(hits==3?0:2);
 if((vx==0&&y==0)||run_ticks>=360)return finish(1);
 return 0;
}
int wheel_get(int i){
 const int *c=courses[stage];
 switch(i){
  case 0:return phase;case 1:return age;case 2:return mode;case 3:return row;case 4:return material;case 5:return air;case 6:return slope;
  case 7:return charge;case 8:return charge_dir;case 9:return spent;case 10:return x;case 11:return y;case 12:return vx;case 13:return vy;
  case 14:return peak;case 15:return hits;case 16:return c[0];case 17:return c[1];case 18:return c[2];case 19:return c[3];
  case 20:return c[4];case 21:return c[5];case 22:return c[6];case 23:return score;case 24:return reason;case 25:return stage;
  case 26:return short_mode;case 27:return host;case 28:return run_ticks;case 29:return bounces;case 30:return bumps;
  case 31:return launch_charge;case 32:return perfect;case 33:return best_dist;case 34:return last_y1;case 35:return last_y2;case 36:return 3-spent;
  default:return -1;
 }
}
