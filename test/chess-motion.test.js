const test=require('node:test');
const assert=require('node:assert/strict');
const {Chess}=require('chess.js');
test('Confirmed capture animation only for a new matching server move',async()=>{
 const {captureTransition}=await import('../public/chess-motion.mjs'),g=new Chess();
 g.move('e4');g.move('d5');const before=g.fen();g.move('exd5');
 const state={fen:g.fen(),history:g.history()};
 let m=captureTransition(Chess,before,2,state);
 assert.equal(m.from,'e4');assert.equal(m.to,'d5');assert.equal(m.captured,'p');
 assert.equal(captureTransition(Chess,before,null,state),null);
 assert.equal(captureTransition(Chess,before,3,state),null);
 assert.equal(captureTransition(Chess,before,0,state),null);
 assert.equal(captureTransition(Chess,before,2,{...state,fen:before}),null);
 assert.equal(captureTransition(Chess,before,2,{...state,history:['e4','d5','bogus']}),null);
});
test('En passant capture retained, regular move not animated',async()=>{
 const {captureTransition}=await import('../public/chess-motion.mjs'),g=new Chess();
 let before=g.fen();g.move('e4');assert.equal(captureTransition(Chess,before,0,{fen:g.fen(),history:g.history()}),null);
 g.move('a6');g.move('e5');g.move('d5');before=g.fen();g.move('exd6');
 const m=captureTransition(Chess,before,4,{fen:g.fen(),history:g.history()});
 assert.equal(m.captured,'p');assert(m.flags.includes('e'));
});
