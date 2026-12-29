export type Lesson = { id: string; title: string; category: string; summary: string; fen?: string; moves: string[] };
export const lessons: Lesson[] = [
  {id:'center',title:'Claim the center',category:'Openings',summary:'See how central pawns and a bishop influence the center.',moves:['e4','e5','Nf3','Nc6','Bc4']},
  {id:'queens',title:'Queen’s Gambit structure',category:'Openings',summary:'Explore how c4 challenges the d5 pawn.',moves:['d4','d5','c4','e6','Nc3','Nf6']},
  {id:'castle',title:'Castle into safety',category:'Openings',summary:'Develop the kingside before castling.',moves:['e4','e5','Nf3','Nc6','Bc4','Nf6','d3','Bc5','O-O']},
  {id:'fork',title:'A pawn fork',category:'Tactics',summary:'A pawn advance can attack two pieces at once.',fen:'4k3/8/2n1b3/8/3P4/8/8/4K3 w - - 0 1',moves:['d5']},
  {id:'pin',title:'The bishop pin',category:'Tactics',summary:'See the Spanish bishop pressure the c6 knight.',moves:['e4','e5','Nf3','Nc6','Bb5','a6','Bxc6','dxc6']},
  {id:'back-rank',title:'Back-rank mate',category:'Tactics',summary:'A rook can mate when the king’s own pawns block its escape.',fen:'6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',moves:['Re8#']},
  {id:'opposition',title:'King opposition',category:'Endgames',summary:'Practice the distance between kings in a pawn ending.',fen:'8/8/4k3/8/4K3/8/4P3/8 w - - 0 1',moves:['Kf4','Kf6']},
  {id:'rook',title:'An active rook',category:'Endgames',summary:'Move the rook onto the seventh rank to attack a pawn.',fen:'8/5pk1/6p1/8/4R3/8/5PK1/8 w - - 0 1',moves:['Re7','Kg8']},
  {id:'queen-mate',title:'Queen and king mate',category:'Endgames',summary:'The king protects the queen on the mating square.',fen:'7k/8/5KQ1/8/8/8/8/8 w - - 0 1',moves:['Qg7#']},
  {id:'fools',title:'Early queen threats',category:'Tricks',summary:'Watch how weakening the king’s diagonal can allow a quick mate.',moves:['f3','e5','g4','Qh4#']},
  {id:'queen-skewer',title:'Capture with check',category:'Tactics',summary:'A rook captures the queen while checking the king.',fen:'4k3/8/8/8/8/8/4q3/4R1K1 w - - 0 1',moves:['Rxe2+','Kf7']},
  {id:'promotion',title:'Pawn promotion',category:'Endgames',summary:'Promote a pawn on the last rank.',fen:'8/P7/6k1/8/8/8/8/6K1 w - - 0 1',moves:['a8=Q','Kh5']},
];
