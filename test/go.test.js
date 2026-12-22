const test=require('node:test');
const assert=require('node:assert/strict');
const {GoGame}=require('../go-game');
test('Go: all board sizes, turn and occupied points validated',()=>{
 for(const size of [9,13,19]){const g=new GoGame(size);assert.equal(g.board.length,size*size);g.act(1,'place',0);assert.throws(()=>g.act(1,'place',1));assert.throws(()=>g.act(2,'place',0));g.act(2,'place',1);assert.equal(g.turn,1);}
 assert.throws(()=>new GoGame(10));
});
test('Go: capture, no self capture, turn unaffected by failed move',()=>{
 const g=new GoGame(9);g.act(1,'place',1);g.act(2,'place',0);g.act(1,'place',9);assert.equal(g.board[0],0);assert.equal(g.captures[1],1);
 assert.throws(()=>g.act(2,'place',0),/Самоубийственный/);assert.equal(g.turn,2);assert.equal(g.board[0],0);
});
test('Go: ko repetition forbidden',()=>{
 const g=new GoGame(9); // arranged local ko: B at (1,0),(0,1),(2,1); W at (1,1),(0,2),(2,2),(1,3)
 for(const i of [1,9,11])g.board[i]=1;
 for(const i of [10,18,20,28])g.board[i]=2;
 g.history=new Set([g.board.join('')]);g.act(1,'place',19);assert.equal(g.board[10],0);
 assert.throws(()=>g.act(2,'place',10),/ко/);
});
test('Go: passes, mark group, reset approval, resume, agreement',()=>{
 const g=new GoGame(9);g.act(1,'place',0);g.act(2,'place',80);g.act(1,'pass');g.act(2,'pass');assert.equal(g.phase,'score');
 g.act(1,'approve');assert(g.approved[1]);g.act(2,'mark',80);assert(!g.approved[1]);assert(g.dead.has(80));assert.equal(g.score().black,81);
 g.act(1,'resume');assert.equal(g.phase,'play');assert.equal(g.dead.size,0);assert.equal(g.board[80],2);
 g.act(1,'pass');g.act(2,'pass');g.act(1,'approve');g.act(2,'approve');assert.equal(g.phase,'over');assert.equal(g.result.black,1);assert.equal(g.result.white,8.5);assert.equal(g.result.neutral,79);
});
test('Go: end by resignation, no moves after game over',()=>{
 const g=new GoGame();g.act(2,'resign');assert.equal(g.result.winner,1);assert.throws(()=>g.act(1,'place',0));
});
