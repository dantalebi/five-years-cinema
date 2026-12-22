// Fixed local review fixtures. Film commentary belongs to this selection, never to a jacket.
const after=require('../../src/shelf/programme.json');
after.films=after.films.map(({tm,commentary})=>[tm,commentary]);
const guest = {
  title:'By ear', attribution:'Mina', introduction:'I chose ten films by the sounds I remember. A hotel radio, a pair of heels, a trumpet on an empty street.',
  films:[
    [11305,'I like the thought of all those strangers hearing the same Elvis song at once. I always turn the volume up when the radio comes on.'],
    [592,'I keep trying to hear the conversation before Harry cleans up the tape. Each time I listen, a different word seems to matter.'],
    [10843,'My New York is the one in the diner. There’s always somebody awake who’ll tell you a terrible story.'],
    [86814,'Sometimes I strain to hear the letter over the traffic. Sometimes I catch myself listening to the traffic instead.'],
    [56616,'When I go to an almost empty cinema, I think of the way these seats sound when someone gets up to leave.'],
    [11644,'One night, a microphone, and a sound that won’t fit the picture. I’d put this right next to The Conversation.'],
    [11553,'I can remember the pulse of that opening walk more clearly than the street I lived on when I first saw it.'],
    [1093,'The first time I heard Miles Davis play over that walk through Paris, I forgot all about the man stuck in the lift.'],
    [339,'I’d take the long way home if it meant getting another few minutes in the Helsinki cab.'],
    [76,'A record ends and the spell breaks. I love the little pocket of silence between two people trying so hard to look casual.']
  ]
};
const fixtures = [592,86814,11644,1093,59143,575428,284,252171,20126,565743,41050,631,32040,1847,15244,655,9652,4495,11222,54898,11657,25188,7974,49964,499,1600,77771,29264,46919,843,47060,213938,11524,253450,1538,3112,60567,29069,144,976];
module.exports={after,guest,fixtures};
