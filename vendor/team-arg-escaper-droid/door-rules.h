// TEAM a.r.g. MIT ©2016; portable analogue of collision.h L37–57.
#pragma once
namespace escaper_droid_author {
inline bool openDoor(bool exitDoor,int& ordinary,int& exit){
 int& need=exitDoor?exit:ordinary;
 if(need==0)return false;
 --need;
 return true;
}
}
