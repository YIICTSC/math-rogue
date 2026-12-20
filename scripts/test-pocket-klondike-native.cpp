#include "../vendor/andy-oneill-solitaire/workshop.cpp"
#include <iostream>
static unsigned long long snapshot(){
 unsigned long long a=17;
 auto add=[&](int k){a=(a^static_cast<unsigned>(k+3))*1099511628211ull;};
 for(int i=0;i<18;i++)add(kc_read(i));
 for(int i=0;i<7;i++)add(kc_hidden(i));
 for(int p=0;p<13;p++){int n=kc_len(p);add(n);add(kc_legal(p));for(int i=0;i<n;i++)add(kc_card(p,i));}
 return a;
}
int main(){
 int k,j,h;
 while(std::cin>>k){
  if(k<0){if(!(std::cin>>j>>h))return 2;kc_reset(-1-k,j,h);}
  else kc_cmd(k);
  std::cout<<snapshot()<<'\n';
 }
}
