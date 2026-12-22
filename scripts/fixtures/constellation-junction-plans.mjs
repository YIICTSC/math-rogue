// Independent coordinate/slot solutions exercised only through real input.
const E=0,S=1,W=2,N=3;
export const trialMoves=[[1,3,E,2],[3,3,N,0],[3,3,S,1,1]];
export const charts=[
 [[3,5,N,1],[3,3,W,2],[3,3,E,0,1]],
 [[7,3,W,2,1],[5,3,W,4],[3,3,N,1],[3,3,S,3,1],[3,3,W,5,1]],
 [[1,3,E,1],[3,3,E,4],[5,3,E,3,1],[3,3,N,0],[3,3,S,2,1]],
 [[1,3,E,1],[3,3,E,4],[3,3,N,3],[5,3,S,2,1],[5,3,E,0]],
 [[1,1,E,1],[3,1,S,4],[3,3,W,0],[3,3,E,2],[3,3,S,3,1],[3,1,E,5]],
 [[7,5,W,2],[5,5,N,5],[5,3,W,1,1],[3,3,W,6],[1,3,N,4],[1,3,S,0],[5,3,N,3,1]],
 [[3,1,S,0],[3,3,W,3],[3,3,E,6],[1,3,N,4],[1,3,S,1],[5,3,N,5,1],[5,3,S,2,1]],
 [[7,1,W,0],[5,1,W,1],[3,1,W,2,1],[5,1,S,3],[5,3,E,4,1],[5,3,W,5],[3,3,S,6],[5,3,S,7,1]],
];
export const junctionId='lab/pocket-constellation-junction';
export const junctionKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
