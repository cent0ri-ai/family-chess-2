// A capture is an animation cue only, not a second move or game rule.
export function captureTransition(Chess,beforeFen,previousPly,state){
 if(previousPly===null||!Array.isArray(state.history)||state.history.length!==previousPly+1)return null;
 try{
  const verified=new Chess(beforeFen),move=verified.move(state.history.at(-1));
  return move?.captured&&verified.fen()===state.fen?move:null;
 }catch{return null;}
}
