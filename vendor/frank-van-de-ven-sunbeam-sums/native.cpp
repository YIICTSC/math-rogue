#include <iostream>
extern "C" int sun_begin(int,int,unsigned);
extern "C" int sun_tick(int);
extern "C" int sun_get(int);
extern "C" int sun_answer_slot(int);
int main(){
 char c;
 while(std::cin>>c){
   if(c=='b'){int x,y;unsigned seed;std::cin>>x>>y>>seed;sun_begin(x,y,seed);}
   else if(c=='t'){int fresh;std::cin>>fresh;sun_tick(fresh);}
   else return 2;
   for(int i=0;i<19;++i)std::cout<<sun_get(i)<<',';
   for(int j=0;j<5;++j)std::cout<<sun_answer_slot(j)<<(j==4?'\n':',');
 }
}
