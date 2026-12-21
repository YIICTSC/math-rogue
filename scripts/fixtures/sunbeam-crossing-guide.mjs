export const guideCourses=[{"marks":[1,3,0],"start":[24,101],"speed":[2,-2]},{"marks":[0,2,1],"start":[34,119],"speed":[2,-3]},{"marks":[3,0,2],"start":[-4,102],"speed":[3,-2]},{"marks":[2,1,3],"start":[51,70],"speed":[3,-3]},{"marks":[1,0,3],"start":[37,56],"speed":[-3,2]},{"marks":[0,3,2],"start":[74,94],"speed":[2,-4]},{"marks":[3,2,1],"start":[91,38],"speed":[-4,3]},{"marks":[2,0,1],"start":[62,79],"speed":[3,-4]}];
export const guideTrial={"marks":[0,3],"start":[8,119],"speed":[2,-2]};
export const guidePosts=[24,48,77,102];
export function shiftGuide(x,d){x+=d;return x>142?-14:x< -14?142:x;}
// An A edge starts walk at 1 in the core; walk increments before the hazard check.
export function safeGuide(x,d,mark,hold=0){for(let age=2;age<=10;age++){if(hold>0)hold--;else x=shiftGuide(x,d);if(age>=5&&Math.abs(x-guidePosts[mark])<=8)return false;}return true;}
