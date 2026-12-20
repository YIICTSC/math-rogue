// Original MIT rules credited to Sebastian Nowozin (2022), pin in SOURCE.txt.
// New implementation: keep component marks in a separate local bitset; never
// overwrite displayed degrees. The original orthogonal strict-interior test
// is normalized to one canonical orientation instead of two axis branches.
namespace hashi_law {
struct Point { int x,y,need; };
struct Edge { int a,b; };
constexpr bool crosses(Point a,Point b,Point c,Point d) {
 if ((a.y==b.y)==(c.y==d.y))return false;
 if(a.y!=b.y){const Point p=a,q=b;a=c;b=d;c=p;d=q;}
 const int xl=a.x<b.x?a.x:b.x,xr=a.x>b.x?a.x:b.x,yt=c.y<d.y?c.y:d.y,yb=c.y>d.y?c.y:d.y;
 return xl<c.x&&c.x<xr&&yt<a.y&&a.y<yb;
}
constexpr bool compatible(const Point* board,const int* degree,int n){
 for(int i=0;i<n;++i)if(degree[i]!=board[i].need)return false;
 return true;
}
constexpr bool connected(const Edge* links,const int* bridges,int count,int n) {
 if(n<1||n>20)return false;
 unsigned int reached=1;
 for(int p=1;p<n;++p){
  const auto before=reached;
  for(int j=0;j<count;++j)if(bridges[j]>0){
   const unsigned int touch=(1u<<links[j].a)|(1u<<links[j].b);
   if(reached&touch)reached|=touch;
  }
  if(before==reached)break;
 }
 return reached==(1u<<n)-1;
}
}
