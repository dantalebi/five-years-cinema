export const programme={
  "title": "After dark",
  "introduction": "A cinema about to close. A train about to leave. Ten films for the hours in between.",
  "films": [
    {
      "tm": 56616,
      "commentary": "It’s raining in Taipei. At a cinema’s final screening, listen for a pair of footsteps between the sword fights on screen."
    },
    {
      "tm": 10843,
      "commentary": "Paul loses a twenty-dollar bill on the way downtown. The price of a subway ride home starts to seem like a fortune."
    },
    {
      "tm": 11553,
      "commentary": "Vicky walks down a blue passageway, her hair catching the light. The voice telling us about her life in Taipei is looking back from ten years away."
    },
    {
      "tm": 5511,
      "commentary": "A man lies perfectly still in a grey room. A bird stirs in its cage. Before Jef Costello goes to work, we already know how quiet he likes it."
    },
    {
      "tm": 11305,
      "commentary": "Three stories check in to the same Memphis hotel. Listen for a song on the radio, then for a sound that carries through the walls."
    },
    {
      "tm": 1092,
      "commentary": "A writer arrives in Vienna to find his friend Harry Lime dead. A cat in a doorway gives him reason to look again."
    },
    {
      "tm": 45706,
      "commentary": "A yakuza trying to go straight leaves Tokyo. A tune keeps following him, even as the sets seem to change colour around him."
    },
    {
      "tm": 11220,
      "commentary": "A killer and his partner share a room at different hours. Look at how close the camera gets to people who can barely reach one another."
    },
    {
      "tm": 339,
      "commentary": "Five taxis, five cities, one stretch of night. In New York, a passenger has to show his driver how to get to Brooklyn."
    },
    {
      "tm": 76,
      "commentary": "Two strangers get off a train in Vienna. In a record shop they step into a listening booth. Watch how often each looks up just as the other looks away."
    }
  ]
}
;
const markup="<header>\n <button id=\"home\" aria-label=\"The Shelf entrance\"><svg class=\"fx-word\" viewBox=\"0 0 541 100\" width=\"87\" height=\"16\" role=\"img\" aria-label=\"TVC15\" focusable=\"false\"><g class=\"w-ink\" fill=\"currentColor\" stroke=\"currentColor\" stroke-width=\"0\"><path d=\"M0 0h112v22H0z\"/><path d=\"M45 0h22v100H45z\"/><path d=\"M124 0h24l36 74 36-74h24l-48 100h-24z\"/></g><g class=\"w-ink\" stroke=\"currentColor\"><path fill=\"none\" stroke-width=\"22\" d=\"M368 11h-71a30 30 0 0 0-30 30v18a30 30 0 0 0 30 30h71\"/></g><g class=\"w-on\" fill=\"var(--green)\"><path d=\"M404 0h22v100h-22V27l-18 11-9-17z\"/></g><g class=\"w-on\" stroke=\"var(--green)\"><path fill=\"none\" stroke-width=\"22\" stroke-linejoin=\"miter\" d=\"M541 11h-90v39h56a19.5 19.5 0 0 1 0 39h-67\"/></g></svg></button>\n <button id=\"collections\" aria-haspopup=\"dialog\"><span></span><svg width=\"12\" height=\"8\" viewBox=\"0 0 12 8\" aria-hidden=\"true\"><path d=\"M1 1l5 5 5-5\"/></svg></button>\n <nav aria-label=\"Review\">\n  <button id=\"listToggle\">Film list</button>\n  <button id=\"edit\">Curate</button>\n  <button id=\"theme\" aria-label=\"Change theme\"><svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 3a9 9 0 0 0 0 18Z\" fill=\"currentColor\" stroke=\"none\"/></svg></button>\n </nav>\n</header>\n<main tabindex=\"-1\"></main>\n<dialog id=\"menu\" aria-label=\"Collections\"></dialog>\n<dialog id=\"inspect\" aria-labelledby=\"selected\">\n <button id=\"close\" autofocus>← &nbsp; Put back</button>\n <article><div id=\"showcase\"><div id=\"object\"></div><button id=\"flip\">Turn over</button></div>\n <section><div id=\"info\" aria-live=\"polite\" aria-atomic=\"true\"></div>\n <div id=\"paging\"><button id=\"prev\" aria-label=\"Previous film\">←</button><button id=\"next\" aria-label=\"Next film\">→</button></div></section></article>\n</dialog>\n<dialog id=\"workshop\" aria-label=\"Local curation preview\"></dialog>\n",styles=".surface {\n --bg:#f8f7f2;--ink:#171d1b;--muted:#525d58;--green:#136040;--line:#c9ccc5;--paper:#eeeae0;\n --fall:#dcd4c3;--wall:#faf7ed;--shade:#69513329;--glow:#fffefa;\n --serif:'Cormorant Garamond',Georgia,serif;--pad:clamp(22px,4.6vw,104px);\n color-scheme:light;scrollbar-color:var(--line) var(--bg);scrollbar-width:thin;\n}\n.surface[data-theme=dark]{\n --bg:#141918;--ink:#f4f2e9;--muted:#bac4bd;--line:#46504b;--green:#8dd9ae;--paper:#1f2421;\n --fall:#101110;--wall:#191a18;--shade:#0008;--glow:#583423;color-scheme:dark;\n}\n*{box-sizing:border-box}\n.surface,h1,h2,h3,p,ol{margin:0}\n.surface{background:var(--bg);color:var(--ink);font:400 16px/1.45 Archivo,sans-serif}\n.surface.reading{overflow:hidden}\nbutton{color:inherit;background:none;border:0;padding:0;cursor:pointer;font:inherit;min-height:44px;min-width:44px;display:inline-flex;align-items:center;justify-content:center;touch-action:manipulation}\nbutton:disabled{opacity:.35;cursor:default}\nbutton:not(.pick):enabled:hover,summary:hover{color:var(--green);text-decoration:underline;text-underline-offset:.25em}\n:focus-visible{outline:2px solid var(--green);outline-offset:4px}\nmain:focus{outline:none}\n[hidden]{display:none!important}\nheader,nav,.bar{display:flex;align-items:center}\nheader{position:fixed;inset:0 0 auto;z-index:60;padding:clamp(9px,2.4svh,32px) var(--pad);background:linear-gradient(to bottom,var(--bg) 10%,transparent);pointer-events:none}\nheader>*{pointer-events:auto}\nheader,#close,#flip{font-size:14px;font-weight:510}\nheader svg:not(.fx-word){stroke:currentColor;fill:none;stroke-width:1.55}\nnav{margin-left:auto;gap:clamp(18px,2vw,40px)}\n#theme{margin-right:-12px}\n#collections{margin-left:26px;gap:10px;max-width:37vw}\n#collections span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n#collections svg{flex:none}\n.eyebrow,.counter,.edition{font:550 12px/1.4 Archivo,sans-serif;text-transform:uppercase;letter-spacing:.11em}\n.eyebrow{display:flex;gap:16px;align-items:center;color:var(--muted)}\n.eyebrow span{display:inline-block;width:38px;height:1px;background:currentColor;opacity:.65}\nh1,.bar h2{font:500 clamp(54px,8vw,130px)/.93 var(--serif);letter-spacing:-.055em}\n.entrance{\n position:relative;min-height:100svh;display:flex;align-items:center;justify-content:space-between;\n padding:92px 7vw 70px 10vw;\n background:radial-gradient(ellipse at 68% 53%,var(--glow),var(--wall) 48%,var(--bg) 84%);\n}\n.entrance:before{content:\"\";position:absolute;inset:auto 0 0;height:19%;background:linear-gradient(var(--fall),var(--bg))}\n.entrance:after{content:\"\";position:absolute;inset:0 0 19%;background:var(--grain);opacity:.027;pointer-events:none}\n.invitation{position:relative;z-index:2;max-width:36vw}\n.invitation h1{font-size:clamp(84px,min(12vw,18svh),240px);line-height:.78;letter-spacing:-.062em;margin:4.7svh 0 5.2svh}\n.invitation h1 em{display:block;font-weight:400;margin-left:.35em}\n.invitation h1.long{font-size:min(7vw,10svh);line-height:.95;overflow-wrap:anywhere}\n.invitation p,.index p{font-size:clamp(17px,1.42vw,28px);max-width:30ch;line-height:1.48;color:var(--muted);text-wrap:pretty;overflow-wrap:anywhere}\n#enter{margin-top:5svh;font-weight:570;gap:38px;border-bottom:1px solid;color:var(--green);padding-bottom:4px}\n#enter span{font-size:23px;transition:translate .2s}\n#enter:hover span{translate:0 3px}\n.still{position:relative;z-index:30;width:min(46vw,73svh);aspect-ratio:1.06;container-type:inline-size}\n.still:before{content:\"\";position:absolute;inset:auto -12% -3% -9%;height:13%;background:radial-gradient(ellipse,#08060591,transparent 68%)}\n.pile{position:absolute;bottom:5%;left:13%;transform:rotate(2deg) skewY(-4.8deg);width:74%;display:grid}\n.pile .pick{font-size:74cqw;grid-column:1;left:var(--shift);box-shadow:0 2px 3px #0005}\n.pile .pick:first-child{z-index:1}\n.still .opener{position:absolute;font-size:var(--height,60cqw);bottom:calc(10% + var(--pile,31cqw));left:27%;z-index:3}\n.opener:before,.stand:before,#object:before{content:\"\";position:absolute;inset:97% -12% -9%;background:radial-gradient(ellipse,#07060652,transparent 70%)}\n.opener:before{inset:97% -4% -4%;background:radial-gradient(ellipse,#000a,transparent 70%)}\n.opener .case{transform:perspective(3em) rotateY(18deg) rotateZ(-3.3deg) rotateX(-3deg)}\n/* All dimensions are expressed in units of case height, even when laid flat. */\n.pick,.case,.case>span,#object{position:relative;display:block}\n.pick,.case{transform-style:preserve-3d;overflow:visible}\n.pick{min-width:0;min-height:0}\n.horizontal,.flat{width:1em;height:calc(var(--thick)*1em)}\n.vertical,.standing,#object{height:1em;width:calc(var(--ratio)*1em)}\n.case{--depth:calc(var(--thick)*1em);pointer-events:none;transition:translate .2s ease}\n.case>span{position:absolute;top:0;left:0;overflow:hidden;background:var(--cloth);transform-origin:top left;backface-visibility:hidden}\n.pick .face,.pick .edge{pointer-events:auto}\n.case canvas{width:100%;height:100%;display:block}\n.edge{width:1em;height:var(--depth);border-radius:.006em}\n.face,.back{width:calc(var(--ratio)*1em);height:1em;border-radius:.012em .004em .004em .012em}\n.flat .face{transform:rotateX(90deg) rotateZ(-90deg)}\n.standing .edge{transform:rotateZ(90deg) rotateX(-90deg)}\n.case .back{transform:translateZ(calc(-1 * var(--depth))) translateX(100%) rotateY(180deg)}\n.case .lip{width:100%;height:var(--depth);transform:rotateX(-90deg);backface-visibility:visible}\n.lip:after{content:\"\";position:absolute;inset:12% 1.5% 13% 3%;background:repeating-linear-gradient(#0003 0 .65px,#fff1 .65px 1.3px),#b0a994;box-shadow:inset 0 .01em .013em #0008}\n.face:after,.edge:after,.back:after,.face:before,.back:before,.edge:before{content:\"\";position:absolute;inset:0;pointer-events:none}\n.face:after,.back:after{background:linear-gradient(90deg,#09080766,#fff3 1%,#fff0 2%,#0002 3.2%,#0000 5%),linear-gradient(128deg,#fff1,transparent 45%,#0001);box-shadow:inset 0 0 0 .002em #0003,inset 0 .003em .003em #fff5}\n.edge:after{background:linear-gradient(#fffe 0,#fff2 2%,#0001 5%,#fff1 10%,#fff0 27%,#0000 65%,#0001 89%,#0003 93%,#fff2 94%,#0005 100%),linear-gradient(90deg,#0003,#fff1 .7%,transparent 2%,transparent 98%,#0002);box-shadow:inset 0 0 1px #0006}\n.face:before,.edge:before,.back:before{background:var(--grain);opacity:.145}\n.cloth span:before{background:repeating-linear-gradient(90deg,#0005 0 1px,#fff3 1px 2px),var(--grain);opacity:.17}\n.gloss span:before{background:linear-gradient(135deg,#fff6,transparent 52%),var(--grain)}\n.pick.away{visibility:hidden!important}\n@media (hover:hover) and (prefers-reduced-motion:no-preference){\n .pick:hover .case{translate:0 -4px 12px}\n}\n.browse{position:relative}\n.camera{position:sticky;top:0;height:100svh;overflow:clip;background:radial-gradient(ellipse at 21% 40%,color-mix(in srgb,var(--glow) 34%,var(--bg)),var(--bg) 56%)}\n.camera:after{content:\"\";position:absolute;inset:0;z-index:25;background:linear-gradient(var(--bg) 7%,transparent 17%,transparent 87%,var(--bg));pointer-events:none}\n.stand,.caption{position:absolute;left:22%;text-align:center;translate:-50% -50%}\n.stand{font-size:min(35vw,48svh);height:1em;top:42%;width:0}\n.stand .vertical{font-size:inherit;left:50%;translate:-50% 0}\n.stand:before{inset:96% -.4em -11%}\n.feature .case{transform:perspective(3em) rotateY(15deg) rotateZ(-3deg) rotateX(-5deg)}\n.caption{top:79%;width:36%;color:var(--muted);font-size:clamp(14px,1.1vw,22px);z-index:26}\n.caption h2{font:600 clamp(25px,2.6vw,54px)/1 var(--serif);color:var(--ink);letter-spacing:-.035em;margin:9px 0;text-wrap:balance}\n.counter{font-variant-numeric:tabular-nums}\n.rail .pick{font-size:min(46vw,72svh,765px);position:absolute;left:69%;top:0}\n.rail .case{will-change:transform}\n.rail .pick:after{content:\"\";position:absolute;inset:-.015em 0}\ndialog{background:var(--bg);color:var(--ink);border:none;overscroll-behavior:contain;padding:0;max-height:92dvh}\ndialog::backdrop{background:#070908a8}\n#inspect{width:100%;max-width:none;height:100%;max-height:none;background:transparent;isolation:isolate}\n#inspect::backdrop{background:transparent}\n#inspect:before{content:\"\";position:fixed;z-index:-1;inset:0;background:radial-gradient(ellipse at 31% 43%,color-mix(in srgb,var(--glow) 52%,var(--bg)),var(--bg) 68%);animation:surround .31s both}\n#inspect.leaving:before{animation:unveil .34s .06s both}\n#inspect.leaving section,#inspect.leaving button{opacity:0;transition:opacity .15s}\n@keyframes surround{from{opacity:0}to{opacity:1}}\n@keyframes unveil{from{opacity:1}to{opacity:0}}\n#close{position:absolute;left:var(--pad);top:20px;gap:12px;z-index:3}\narticle{min-height:100%;padding:80px var(--pad);display:flex;align-items:center;justify-content:center;gap:10vw;overflow:clip}\n#object {font-size:min(44vw,63svh,780px)}\n#object .case{transform-origin:top left}\n#showcase{display:grid;justify-items:center;gap:4svh}\n#flip{color:var(--muted);z-index:1}\narticle section{width:min(37vw,620px)}\narticle h2{font-size:clamp(40px,5vw,99px);line-height:.98;font-weight:590;letter-spacing:-.055em;text-wrap:balance;margin:26px 0 18px}\n.director{font-size:clamp(17px,1.5vw,28px)}\n.where{font-size:clamp(14px,1.1vw,22px);color:var(--muted);margin:5px 0}\n.note{font-size:clamp(17px,1.34vw,27px);line-height:1.52;max-width:37ch;margin-top:1.5em;overflow-wrap:anywhere}\n.edition{color:var(--muted);margin-top:25px;font-size:11px}\n#paging{display:flex;margin-top:18px;gap:12px;margin-left:-8px}\n#paging button{font:26px Arial}\n.index{width:min(980px,90%);margin:auto;padding:132px 0}\n.index p{margin:22px 0 44px;max-width:48ch}\n.index ol{list-style:none;padding:0}\n.index button{display:grid;width:100%;grid-template-columns:42px 1.3fr 1fr 54px;text-align:left;border-top:1px solid var(--line);padding:19px 0;gap:9px}\n.index button span:last-child{text-align:right}\n.index button span{font-size:15px;color:var(--muted)}\n.index button strong{font-weight:550;font-size:20px;letter-spacing:-.025em}\n.surface:has(.index) header{background:var(--bg)}\n#menu{width:min(470px,94%);padding:26px 36px}\n.bar{justify-content:space-between;gap:20px}\n.bar h2{font-size:38px}\n.bar button,summary{font-size:14px}\n#menu .set{display:grid;grid-template-columns:1fr auto;width:100%;gap:5px;text-align:left;border-bottom:1px solid var(--line);padding:24px 0}\n.set span,#menu p{font-size:14px;color:var(--muted)}\n.set span:first-child{grid-column:1/-1}\n.set b{font:530 25px Archivo;letter-spacing:-.035em;overflow-wrap:anywhere}\n#menu p{margin:20px 0}\n#menu details button{margin-right:24px}\nsummary{cursor:pointer;line-height:44px}\n@media(max-height:600px) and (orientation:landscape){\n .entrance{padding:80px 7vw 45px}\n .invitation h1{font-size:min(10vw,16svh);margin:18px 0}\n .invitation p{font-size:15px}\n #enter{margin-top:12px}\n .stand{font-size:40svh;top:40%}\n .caption{top:80%}\n .caption h2{font-size:22px}\n .counter{display:none}\n .rail .pick{font-size:min(49vw,84svh)}\n}\n@media(max-width:740px){\n header{padding:8px 17px;font-size:13px}\n .fx-word{width:63px;height:auto}\n nav{gap:14px}\n #collections{margin-left:14px;gap:6px;max-width:27vw}\n .index{padding:84px 0}\n .index button{grid-template-columns:30px 1fr 44px;gap:4px}\n .index button strong{font-size:18px}\n .index button span:nth-child(3){grid-column:2;grid-row:2}\n .index button span:last-child{grid-column:3;grid-row:1}\n}\n@media(max-width:360px){\n .fx-word{width:51px}\n #collections{margin-left:10px;max-width:23vw}\n nav{gap:10px}\n}\n@media(max-width:740px) and (orientation:portrait),(max-width:900px) and (min-height:920px){\n .entrance{padding:76px var(--pad) 36px;display:grid;justify-items:center;justify-content:center;align-content:center;gap:3.3svh}\n .entrance:before{height:39%}\n .entrance:after{bottom:39%}\n .invitation{display:contents}\n .invitation .eyebrow{order:-2;font-size:11px}\n .invitation h1,.invitation h1.long{order:-1;font-size:clamp(50px,16vw,100px);margin:0;text-align:center;line-height:.95}\n .invitation h1.long{font-size:10vw}\n .invitation h1 em{display:inline;margin-left:-.07em}\n .invitation p{text-align:center;font-size:clamp(16px,3vw,20px)}\n .invitation p,#enter{position:relative;z-index:2}\n #enter{margin:0}\n .still{order:-1;width:min(93vw,45svh)}\n .stand{top:24%;left:50%;font-size:min(47vw,24svh);z-index:28}\n .caption{top:44%;left:50%;width:92%}\n .caption .counter{display:none}\n .caption h2{font:560 clamp(16px,4.7vw,23px)/1 Archivo;margin:0 0 5px}\n .rail{clip-path:inset(51% 0 0);height:100%}\n .rail .pick{left:50%;font-size:min(89vw,57svh)}\n .camera:after{background:linear-gradient(var(--bg) 51%,transparent 59%,transparent 93%,var(--bg))}\n #close{top:7px}\n article{padding:74px 7vw 22px;flex-direction:column;gap:2svh}\n #showcase{gap:2svh}\n #object{font-size:min(71vw,33svh)}\n article section{width:min(100%,520px)}\n article h2{font-size:clamp(31px,9vw,54px);margin:10px 0 12px}\n .note{font-size:16px;margin-top:16px}\n .edition{margin-top:16px}\n #paging{margin-top:8px}\n}\n@media(prefers-reduced-motion:reduce){\n *,*:before,*:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}\n}\n/* Local curation proof */\n#workshop{width:min(980px,96%);max-width:100%;padding:0 3vw;font-size:15px}\n#workshop .bar,.apply{position:sticky;z-index:5;top:0;background:var(--bg);padding:13px 0}\n#workshop .bar{border-bottom:1px solid var(--line)}\n.editing{display:grid;grid-template-columns:1fr 1fr;gap:4vw;padding:16px 0}\n.proof{position:sticky;top:84px;align-self:start;display:grid;justify-items:center;gap:20px;align-content:center;min-height:60svh}\n#mock{font-size:min(40svh,32vw,420px)}\n#strip{font-size:min(35vw,392px)}\n#reverse,#restore,.order button{color:var(--green)}\n#modes,.order,.apply{display:flex;align-items:center;gap:20px}\n#modes{margin-bottom:20px;border-bottom:1px solid var(--line)}\n#modes button[aria-pressed=true]{color:var(--green);box-shadow:0 2px var(--green)}\n#fields label{display:grid;font-size:14px;gap:4px;margin:9px 0;min-width:0}\n#fields p,.apply small{font-size:14px;color:var(--muted)}\n#fields p{margin:8px 0 16px}\n.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 18px}\nselect,input,textarea{font:400 16px/1.3 Archivo,sans-serif;color:var(--ink);background:var(--paper);border:1px solid var(--line);border-radius:1px;width:100%;min-width:0;min-height:42px;padding:8px;accent-color:var(--green)}\ninput[type=range]{margin:0;padding:0}\ntextarea{resize:vertical}\n.apply{top:auto;bottom:0;justify-content:space-between;border-top:1px solid var(--line)}\n#apply{background:var(--green);color:var(--bg);padding:0 16px;font-weight:600;white-space:nowrap}\n#apply:hover{color:var(--bg)}\n.settings,.editing,.proof{min-width:0}\n@media(max-width:740px) and (orientation:portrait){\n #workshop{padding:0 16px}\n #workshop .bar,.apply{padding:6px 0}\n .editing{display:block;padding:0}\n .proof{top:56px;z-index:2;background:var(--bg);min-height:0;padding:10px 0 0;gap:8px;grid-template-columns:38% 58%;grid-template-rows:1fr 1fr;align-items:end;justify-content:center}\n #mock{grid-row:1/3;font-size:min(31vw,17svh)}\n #strip{font-size:49vw}\n #reverse{align-self:start}\n .apply small{font-size:12px}\n #apply{font-size:14px;padding:0 9px}\n #fields{padding:0 5px}\n}\n#workshop :focus{scroll-margin-block:85px}\n@media(max-width:740px) and (orientation:portrait){#workshop :focus{scroll-margin-top:calc(18svh + 85px)}}\n@media(max-height:500px){#workshop .bar,.apply,.proof{position:static}}\nmain{overflow-x:clip}\n.entrance{overflow-x:clip}\n@media(max-width:740px) and (orientation:portrait){\n .entrance{padding-inline:3vw}\n .invitation h1,.invitation p,.invitation .eyebrow{max-width:90vw}\n .invitation p{max-width:min(90vw,30ch)}\n .rail .pick{min-height:44px;display:grid;align-content:center}\n}\n#collections,.index button{scroll-margin-top:100px}\n.index h1{overflow-wrap:anywhere}\n@media(max-width:360px) {\n header{padding-inline:11px;font-size:12px}\n #collections{max-width:26vw}\n nav{gap:6px}\n #theme{margin-right:-6px}\n}\n@media(min-width:741px) and (max-width:1100px) and (orientation:portrait){\n .rail .pick{font-size:min(50vw,64svh)}\n}\n#collections{font-variant-numeric:tabular-nums}\n.rail .pick:focus-visible{outline-offset:6px}\n#mock .case{transform-style:preserve-3d}\n#workshop .bar{background-color:var(--bg)}\n@media(max-width:740px) and (orientation:portrait),(max-width:900px) and (min-height:920px){\n .invitation h1{margin-bottom:1.75svh}\n .invitation h1 em{margin-left:0}\n .still{width:min(90vw,43svh)}\n}\n.case .face,.case .back{display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;text-align:left;padding:.056em;line-height:1.04}\n.case strong{font:600 .095em/.96 var(--serif);letter-spacing:-.04em;overflow-wrap:anywhere;max-width:100%}\n.case small{font:520 .033em/1.26 Archivo,sans-serif;letter-spacing:.045em;max-width:100%;overflow-wrap:anywhere}\n.case img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0}\n.case .printed img{opacity:1}\n.case .printed strong,.case .printed small{visibility:hidden}\n.case .printed:before{opacity:.025;z-index:1}\n.case .printed:after{z-index:2}\n/* A fixed reading line throughout the programme, including the end stops. */\n.reading{overflow:hidden}\n.caption{translate:-50% 0;top:73%;pointer-events:none}\n.caption h2{margin:8px 0}\n.focused:before{content:\"\";position:absolute;right:103%;width:.025em;top:50%;height:2px;background:var(--green)}\n.credit{color:var(--muted);font-size:13px;margin:6px 0}\n.actions{display:flex;gap:24px;color:var(--green);font-size:15px}\n@media(max-height:600px) and (orientation:landscape){\n .caption{top:68%}\n}\n@media(max-width:740px) and (orientation:portrait),(max-width:900px) and (min-height:920px){\n .stand{top:21%;font-size:min(42vw,20svh)}\n .caption{top:34%;width:94%;font-size:13px}\n .caption h2{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n .rail{clip-path:inset(40% 0 0)}\n .camera:after{background:linear-gradient(var(--bg) 40%,transparent 46%,transparent 94%,var(--bg))}\n .focused:before{right:101%;width:.02em}\n}\n@media(max-height:650px) and (orientation:portrait){\n .stand{top:22%;font-size:18svh}\n .caption{top:32.5%}\n .caption h2{font-size:16px}\n}\n#posters{display:flex;align-items:stretch;gap:12px;overflow-x:auto;padding:7px}\n#posters button{flex:none;display:grid;align-content:space-between;font-size:13px;width:86px;padding:4px;gap:5px;color:var(--muted)}\n#posters img{width:78px;height:117px;object-fit:contain}\n#posters button[aria-pressed=true]{box-shadow:0 0 0 2px var(--green);color:var(--green)}\n#posters button[aria-pressed=true]:after{content:\"Current\"}\n#posters .missing:before{content:\"Unavailable\";display:block;font-size:12px;line-height:3}\n#fields #inherit{margin-left:18px}\n#fields #source{margin-bottom:4px}\n#fields #availability{margin-top:0}\n#fields .permission{grid-template-columns:24px 1fr;align-items:center}\n.permission input{width:18px;height:18px;margin:0}\n#publication button{margin-right:20px;text-decoration:underline}\n#publicationResult{font-weight:600}\n\n.surface{position:relative;height:100dvh;overflow-y:auto;overscroll-behavior:contain}.surface.reading{overflow:hidden}";
// Loaded only by the dedicated route. The public article remains authoritative.
const shared=new Map(),local=new Map(),previewVersions=new Map();
export function mount(app){
  const outer=document.createElement('dialog');
  outer.setAttribute('aria-label','The Shelf');
  outer.style.cssText='position:fixed;inset:0;margin:0;padding:0;border:0;width:100%;height:100%;max-width:none;max-height:none;overflow:hidden';
  const host=document.createElement('div'),scope=host.attachShadow({mode:'open'});
  outer.append(host);
  const root=document.createElement('div');
  root.className='surface';
  const css=document.createElement('style');css.textContent=styles;
  scope.append(css,root);
  root.innerHTML=markup;
  const sets={[app.key]:app.collection},library=app.library;
  const oldOverflow=document.documentElement.style.overflow;
  document.documentElement.style.overflow='hidden';
  document.body.append(outer);outer.showModal();
  outer.oncancel=e=>{e.preventDefault();app.exit()};
  let stop;
  try{
    stop=run(app,scope,root,sets,library);
  }catch(error){
    outer.close();outer.remove();
    document.documentElement.style.overflow=oldOverflow;
    throw error;
  }
  return ()=>{
    stop();
    for(const modal of scope.querySelectorAll('dialog[open]'))modal.close();
    outer.close();outer.remove();
    document.documentElement.style.overflow=oldOverflow;
  };
}

function run(app,scope,root,sets,library){
// Poster paths must be sourced from the catalogue or the same film's Posters.images response.
const validPoster=p=>typeof p==='string' && /^\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(p);
const posterUrl=(path,size)=>validPoster(path)?'https://image.tmdb.org/t/p/'+size+path:'';
const inks=[['#263b3b','#ffe1b9'],['#e3cfaa','#31211a'],['#393552','#efc9cd'],
  ['#7f3020','#ffe2c1'],['#bac7a5','#1f322f'],['#183150','#e6cb99'],['#f3bf80','#2a2923']];
const sampled=new Map();
const sharedEdits=app?.owner?shared:new Map(),localEdits=app?.owner?local:new Map();
const localId=id=>key+'/'+id;
const edition=id=>localEdits.get(localId(id))||sharedEdits.get(id)||(bindings[id]?original(library[id]):defaults(library[id]));
function defaults(f){
  const [ink,paper]=inks[f.tm%inks.length];
  const type=f.title.length>18?'Condensed':['Book','Wide','Condensed'][f.tm%3];
  return {ink,paper,...sampled.get(f.tm),type,thick:.098+(f.tm%5)*.004,ratio:.667,stock:'Matte',front:'Default',
    poster:validPoster(f.poster)?f.poster:'',back:'Credits',zoom:100,x:50,y:50};
}
// Local programme spine direction. No front graphics, film stills or invented publisher marks.
const bindings={
  56616:['#771c1c','#ffdfab','Book',.119,.676,'Cloth'],
  10843:['#f45127','#191912','Condensed',.094,.69,'Satin'],
  11553:['#182e97','#87f7ee','Wide',.106,.655,'Gloss'],
  5511:['#bdcdd1','#172636','Wide',.099,.682,'Matte'],
  11305:['#edafa8','#251e36','Italic',.123,.705,'Cloth'],
  1092:['#e8d9ba','#121d1b','Book',.11,.66,'Matte'],
  45706:['#ffdaaf','#96111c','Condensed',.095,.69,'Satin'],
  11220:['#171f19','#e0ef78','Italic',.107,.665,'Gloss'],
  339:  ['#efbb39','#211f1a','Condensed',.117,.708,'Satin'],
  76:   ['#582323','#ffce98','Book',.101,.675,'Matte']
};
function original(f){
  const d=bindings[f.tm];
  if(!d)return {...defaults(f),front:'Curated'};
  const [ink,paper,type,thick,ratio,stock]=d;
  return {...defaults(f),ink,paper,type,thick,ratio,stock,front:'Curated'};
}
const serif='"Cormorant Garamond"',sans='Archivo';
function press(g){
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const circle=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()};
  const path=(p,c)=>{g.fillStyle=c;g.fill(new Path2D(p))};
  const line=(p,c,w=1)=>{g.lineWidth=w;g.strokeStyle=c;g.stroke(new Path2D(p))};
  const turn=(x,y,a,fn)=>{g.save();g.translate(x,y);g.rotate(a);fn();g.restore()};
  function type(t,x,y,size,color,weight=500,font=sans,spacing=0,alignment='left',max=560,italic=false){
    g.save();
    g.font=(italic?'italic ':'')+weight+' '+size+'px '+font;
    if('letterSpacing' in g)g.letterSpacing=spacing+'px';
    g.textAlign=alignment;
    g.fillStyle=color;
    g.fillText(t,x,y,max);
    g.restore();
  }
  return {box,circle,line,type,turn,path};
}
// Contain by default. Failed images leave a quiet title and never an unrelated picture.
const failed=new Set();
function photograph(layer,path,size,e,id){
  const url=posterUrl(path,size);
  if(!url||failed.has(url))return;
  const img=new Image();
  if(e.front==='Default'&&!sampled.has(id))img.crossOrigin='anonymous';
  img.decoding='async';img.alt='';img.referrerPolicy='no-referrer';
  img.style.cssText='object-position:'+e.x+'% '+e.y+'%;transform-origin:'+e.x+'% '+e.y+'%;transform:scale('+e.zoom/100+')';
  img.onload=()=>{
    layer.classList.add('printed');
    if(e.front==='Default')tintBinding(id,img);
  };
  img.onerror=()=>{
    if(img.crossOrigin){img.removeAttribute('crossorigin');img.src=url;return}
    failed.add(url);img.remove();
  };
  layer.append(img);
  img.src=url;
}
// Use small same-poster samples when CORS permits. A blocked canvas leaves the preset inks intact.
function tintBinding(id,img){
  if(sampled.has(id))return;
  sampled.set(id,null);
  try{
    const g=canvas(8,8).getContext('2d');
    g.drawImage(img,0,0,8,8);
    const bytes=g.getImageData(0,0,8,8).data;
    const avg=[0,0,0];
    for(let i=0;i<bytes.length;i+=4)for(let k=0;k<3;k++)avg[k]+=bytes[i+k]/64;
    const ink='#'+avg.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');
    const [r,green,b]=avg.map(n=>n<10.315?n/3294.6:((n/255+.055)/1.055)**2.4);
    sampled.set(id,{ink,paper:.2126*r+.7152*green+.0722*b>.179?'#000000':'#ffffff'});
    for(const node of scope.querySelectorAll('[data-default-edge="'+id+'"]')){
      node.replaceChildren(surface(id,defaults(library[id])));
    }
  }catch{}
}

const surfaces=new Map();
function canvas(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  c.setAttribute('aria-hidden','true');
  return c;
}
function makeGrain(){
  const c=canvas(180,180),g=c.getContext('2d'),noise=g.createImageData(180,180);
  let seed=5;
  for(let i=0;i<noise.data.length;i+=4){
    seed=Math.imul(seed,1664525)+1013904223|0;
    const value=seed>>>24;
    noise.data.set([value,value,value,255],i);
  }
  g.putImageData(noise,0,0);
  root.style.setProperty('--grain','url('+c.toDataURL()+')');
}
function spine(g,f,e){
  const {box,circle,line,type,turn,path}=press(g);
  const c=e.paper;
  box(0,0,1000,108,e.ink);
  const id=f.tm,custom=e.front==='Curated';
  let x=43,end=907,mid=306;
  if(custom){
    switch(id){
      case 56616:
        for(let i=0;i<6;i++)for(let j=0;j<4;j++){
          const a=i*24-8*(j%2),b=j*27;
          path('M'+a+' '+(b+25)+'v-17q1 -10 21 -5v22Z','#eb5739');
          path('M'+a+' '+(b+25)+'v-13q5 -9 19 -5v18Z','#35131c');
        }
        x=157;mid=396;break;
      case 10843:
        for(let i=0;i<24;i++)turn(78,55,i*Math.PI/12,()=>box(23,0,28,5,c));
        line('M54 33L78 55 95 43',c,5);circle(78,55,5,c);x=145;mid=373;break;
      case 11553:
        for(let i=0;i<10;i++)line('M'+(i*10-30)+' 0l38 108',i%2?'#4a8dff':c,4);
        x=138;mid=354;break;
      case 5511:
        line('M315 16H865M315 92H865',c,1.3);break;
      case 11305:
        box(0,0,111,108,'#282039');circle(56,54,30,c);
        line('M0 68L110 42','#c84754',9);x=137;mid=338;break;
      case 1092:
        path('M0 0H159L0 108Z',c);line('M0 98L166 0','#da3323',7);x=142;mid=337;break;
      case 45706:
        circle(68,55,41,c);x=134;mid=354;break;
      case 11220:
        for(let j=0;j<24;j++)for(let i=0;i<34;i++){
          const a=(i-17)/17,b=(j-12)/7;
          if(Math.abs(b)<1-a*a && Math.hypot(a*2.7,b)>.59)circle(i*4.4,j*4.5,2,c);
        }
        x=163;mid=367;break;
      case 339:
        for(let i=0;i<5;i++)for(let j=0;j<3;j++)box(j*21+(i%2)*-9,i*22,18,22,(i+j)%2?e.ink:c);
        x=91;mid=308;break;
      case 76:
        for(let j=0;j<25;j++)turn(35,107,j*.25,()=>box(0,0,94,1.25,c));
        line('M-51 108a86 86 0 1 1 172 0',c,5);x=142;mid=377;break;
    }
  }else{
    line('M25 14V94',c,3);
  }
  const styles={
    Book:[serif,650,57,-1.7],Italic:[id===11305?serif:sans,750,56,-1.5],
    Condensed:[sans,900,57,-2],Wide:[sans,600,45,2]
  };
  const [family,weight,size,kern]=styles[e.type];
  const title=['Condensed','Wide'].includes(e.type)||id===11220?f.title.toUpperCase():f.title;
  const name=f.director.toUpperCase();
  const parts=name.split(' ');
  if(name.length>14){
    const last=parts.pop();
    type(parts.join(' '),x,49,22,c,600,sans,.3,'left',mid-x-20);
    type(last,x,74,22,c,600,sans,.3,'left',mid-x-20);
  }else type(name,x,63,25,c,590,sans,.05,'left',mid-x-18);
  if(title.length>23){
    const bits=title.split(' '),cut=Math.ceil(bits.length/2);
    [bits.slice(0,cut),bits.slice(cut)].forEach((words,j)=>type(words.join(' '),(mid+end)/2,45+j*40,40,c,weight,family,0,'center',end-mid-14,e.type==='Italic'));
  }else{
    type(title,(mid+end)/2,family===serif?71:55+size*.35,size,c,weight,family,kern,'center',end-mid-16,e.type==='Italic');
  }
  type('T15',966,64,26,c,820,sans,-1,'right');
}

function surface(id,e){
  const key=[id,e.type,e.ink,e.paper,e.front].join('|');
  let art=surfaces.get(key);
  if(!art){
    art=canvas(960,104);
    const g=art.getContext('2d',{alpha:false,willReadFrequently:true});
    g.scale(960/1000,104/108);spine(g,library[id],e);
  }
  surfaces.delete(key);surfaces.set(key,art);
  while(surfaces.size>20)surfaces.delete(surfaces.keys().next().value);
  if(!art.isConnected)return art;
  const copy=canvas(960,104);
  copy.getContext('2d').drawImage(art,0,0);
  return copy;
}
function panel(id,side,e,flat=false,full=false){
  const layer=document.createElement('span'),f=library[id];
  layer.className=side;
  if(side==='edge'){
    if(e.front==='Default')layer.dataset.defaultEdge=id;
    layer.append(surface(id,e));
    return layer;
  }
  layer.style.color=e.paper;
  layer.innerHTML='<small>'+esc(f.director)+'</small><strong>'+esc(f.title)+'</strong><small>'+esc(f.year)+'</small>';
  const back=side==='back';
  if(back)layer.lastChild.textContent=[f.country,f.year,f.minutes&&f.minutes+' min'].filter(Boolean).join(' · ');
  const path=back?e.back:e.poster;
  // A single w342 variant covers both the grazing angle and the stand.
  photograph(layer,path,full||back?(innerWidth<600?'w500':'w780'):'w342',e,id);
  return layer;
}
function jacket(id,flat=false,e=edition(id),full=false){
  const shell=document.createElement('span');
  const stock=/^(cloth|gloss|matte|satin)$/i.test(String(e.stock||''))?String(e.stock).toLowerCase():'cloth';
  const ratio=Math.max(0.5,Math.min(1,Number(e.ratio)||0.67));
  const thick=Math.max(0.05,Math.min(0.2,Number(e.thick)||0.1));
  const ink=/^#[0-9a-fA-F]{6}$/.test(String(e.ink||''))?e.ink:'#171d1b';
  shell.className='case '+(flat?'flat':'standing')+' '+stock;
  shell.setAttribute('aria-hidden','true');
  shell.style.cssText='--ratio:'+ratio+';--thick:'+thick+';--cloth:'+ink;
  shell.append(panel(id,'face',e,flat,full),panel(id,'edge',e,false));
  if(!flat){
    const end=document.createElement('span');
    end.className='lip';shell.append(end);
    if(full===true)shell.append(panel(id,'back',e,false));
  }
  return shell;
}
function pick(i,flat,extra=''){
  const id=collection.films[i].tm,f=library[id], e=edition(id);
  const b=document.createElement('button');
  b.className='pick '+(flat?'horizontal':'vertical')+' '+extra;
  b.dataset.i=i;
  b.setAttribute('aria-label','Inspect '+f.title+', '+f.director+', '+f.year);
  b.style.cssText='--ratio:'+Math.max(0.5,Math.min(1,Number(e.ratio)||0.67))+';--thick:'+Math.max(0.05,Math.min(0.2,Number(e.thick)||0.1));
  b.append(jacket(id,flat));
  return b;
}

const $=s=>scope.querySelector(s);
const viewport=app?root:window;
const pageY=()=>app?root.scrollTop:window.scrollY;
const events=new AbortController();
const main=$('main'),inspect=$('#inspect'),menu=$('#menu'),workshop=$('#workshop');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const portrait=matchMedia('(max-width:740px) and (orientation:portrait), (max-width:900px) and (min-height:920px)');
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=n=>String(n).padStart(2,'0');
const easing='cubic-bezier(.22,.74,.22,1)';
const isReduced=()=>document.documentElement.dataset.motion==='reduced'||(document.documentElement.dataset.motion!=='standard'&&reduce.matches);
const time=n=>isReduced()?0:n;
function remember(key,value){
  try{
    if(value===undefined)return localStorage.getItem('tvc15-c-'+key);
    localStorage.setItem('tvc15-c-'+key,value);
  }catch{}
}
function theme(value){
  root.dataset.theme=value;
  $('#theme').title='Use '+(value==='dark'?'light':'dark')+' theme';
  $('#theme').setAttribute('aria-label',$('#theme').title);
}
theme(app?document.documentElement.dataset.palette:remember('theme')||'dark');
$('#theme').onclick=()=>{
  theme(root.dataset.theme==='dark'?'light':'dark');remember('theme',root.dataset.theme);
};
function go(y,smooth=true){
  viewport.scrollTo({top:y,behavior:smooth&&!isReduced()?'smooth':'instant'});
}
if(!app)history.scrollRestoration='manual';
const slots=new Map(),positions=new Map();
let key=Object.keys(sets)[0],collection=sets[key],active=-1,list=false,geometry,queued=false,seen=false;
let source,selected,closing=false,turned=false,opening;
let openerEl,standEl,railEl,captionEl,resizeQueued=false;
const count=()=>collection.films.length;
const place=i=>geometry.top+geometry.step*i;
function lock(dialog){
  root.classList.add('reading');
  dialog.showModal();dialog.scrollTop=0;
}
function unlock(dialog){
  dialog.close();
  root.classList.remove('reading');
}
if(app){
  $('#collections').onclick=app.exit;
  $('#collections svg').remove();
  $('#edit').hidden=!app.owner;
}
function entrance(){
  const words=collection.title.trim().split(/\s+/);
  const title=words.length===2?esc(words[0])+' <em>'+esc(words[1])+'</em>':esc(collection.title);
  return `<section class="entrance" aria-label="Collection entrance">
    <div class="invitation">
      <div class="eyebrow">${collection.attribution?'Guest Picks &nbsp; / &nbsp; '+esc(collection.attribution)+(app?'':' · Sample'):'The Shelf'} <span></span> ${number(count())} films</div>
      <h1 class="${collection.title.length>12||words.some(w=>w.length>6)?'long':''}">${title}</h1>
      <p>${esc(collection.introduction)}</p>
      <button id="enter">Enter the collection <span>↓</span></button>
    </div><div class="still"><div class="pile"></div></div></section>
    <section class="browse" aria-label="Film shelf">
      <div class="camera">
        <div class="stand"></div>
        <div class="caption"></div>
        <div class="rail" role="group" aria-label="Film cases"></div>
      </div>
    </section>`;
}
function filmList(){
  return `<section class="index"><div class="eyebrow">${collection.attribution?(app?'Guest Picks':'Guest Picks · Sample'):'The Shelf'} &nbsp; / &nbsp; ${count()} films</div>
    <h1>${esc(collection.title)}</h1>
    <p>${esc(collection.introduction)}</p><ol>${collection.films.map(({tm},i)=>{
      const f=library[tm];return `<li><button data-i="${i}"><span>${number(i+1)}</span><strong>${esc(f.title)}</strong><span>${esc(f.director)}</span><span>${f.year}</span></button></li>`;
    }).join('')}</ol></section>`;
}
function render(position=0){
  active=-1;slots.clear();seen=false;
  $('#listToggle').textContent=list?'Shelf':'Film list';
  $('#collections span').textContent=app?'← Back':key==='guest'?'Guest Picks':key.startsWith('test')?count()+' films':collection.title;
  $('#collections').setAttribute('aria-label',app?'Leave The Shelf':'Collections, '+$('#collections span').textContent);
  document.title=collection.title+' · The Shelf · TVC15';
  main.innerHTML=list?filmList():entrance();
  main.focus({preventScroll:true});
  if(list){go(0,false);return}
  const pile=$('.pile');
  const top=collection.films.findIndex(row=>row.tm===collection.coverFilm);
  const hero=top<0?0:top;
  const samples=collection.films.map((r,i)=>i).filter(i=>i!==hero).slice(0,4);
  samples.forEach((i,j)=>{
    const b=pick(i,true);
    b.style.setProperty('--shift',[1,-2,2,0][j]+'%');
    b.firstChild.style.transform='perspective(4.5em) rotateX(-'+(j===0?10:1)+'deg)';
    pile.append(b);
  });
  const depth=samples.reduce((n,i)=>n+74*edition(collection.films[i].tm).thick,0);
  $('.still').style.setProperty('--pile',depth+'cqw');
  if(depth>32)$('.still').style.setProperty('--height',Math.max(51,92-depth)+'cqw');
  openerEl=pick(hero,false,'opener');
  $('.still').append(openerEl);
  standEl=$('.stand');railEl=$('.rail');captionEl=$('.caption');
  $('#enter').onclick=()=>{
    if(!slots.size){
      const first=pick(0,true);first.style.zIndex=count();
      $('.rail').append(first);slots.set(0,first);
    }
    go(geometry.top);
    slots.get(0)?.focus({preventScroll:true});
  };
  measure();
  go(position==='shelf'?geometry.top:position,false);
  update();
}
function measure(){
  if(list||!$('.camera'))return;
  const camera=$('.camera'),w=innerWidth,h=camera.offsetHeight;
  const top=$('.browse').offsetTop,mobile=portrait.matches;
  const step=mobile?Math.max(84,Math.min(h*.124,w*.268)):Math.max(82,Math.min(w*.114,h*.178));
  const axis=h*(mobile ? .61:.5);
  const a=$('.opener'),stand=$('.stand');
  a.style.transform='';
  const b=a.getBoundingClientRect(),to=stand.getBoundingClientRect();
  const dx=to.left+to.width/2-b.left-b.width/2,dy=to.top+to.height/2-b.top-b.height/2-Math.max(0,pageY()-top);
  const scale=stand.offsetHeight/a.offsetHeight;
  geometry={w,h,top,mobile,step,axis,dx,dy,scale};
  $('.browse').style.height='calc(100dvh + '+Math.ceil(step*(count()-1))+'px)';
}
function rowMode(i){
  const film=library[collection.films[i].tm];
  if(captionEl)captionEl.innerHTML=`<span class="counter">${number(i+1)} &nbsp; / &nbsp; ${number(count())}</span>
    <h2>${esc(film.title)}</h2><span>${esc(film.director)} &nbsp;·&nbsp; ${film.year}</span>`;
  const cover=pick(i,false,'feature');
  cover.tabIndex=-1;
  if(standEl)standEl.replaceChildren(cover);
}
function update(){
  queued=false;
  if(list||!geometry||events.signal.aborted)return;
  const {h,w,mobile,step,axis,top,dx,dy,scale}=geometry;
  const py=pageY();
  const offset=py-top,last=count()-1,t=clamp(py/top,0,1);
  const position=clamp(offset/step,0,last),idx=Math.round(position);
  if(geometry.drawn===py&&active===idx)return;
  geometry.drawn=py;
  const at=position,reduced=isReduced();
  const opener=openerEl||$('.opener');
  const link=!reduced&&!mobile&&opener&&+opener.dataset.i===0;
  if(standEl)standEl.style.visibility=link&&t<1?'hidden':'';
  if(opener){
    const tr=link?'translate3d('+(Math.round(dx*t*10)/10)+'px,'+(Math.round(dy*t*10)/10)+'px,0) scale('+(Math.round((1+(scale-1)*t)*1000)/1000)+')':'';
    if(opener._tr!==tr){opener.style.transform=tr;opener._tr=tr}
    opener.style.visibility=link&&t===1?'hidden':'';
  }
  if(!seen && t>.92){remember('opened-'+key,'1');seen=true}
  if(idx!==active){
    active=idx;rowMode(idx);
  }
  if(t===0){
    for(const b of slots.values())b.tabIndex=-1;
    return;
  }
  // Only materialise the visible range plus one neighbour at each edge.
  const y0=axis;
  const start=Math.max(0,Math.floor(at+((mobile?h*.39:0)-y0)/step)-1);
  const end=Math.min(last,Math.ceil(at+(h-y0)/step)+1);
  for(const [i,b] of slots){
    if(i<start||i>end){b.remove();slots.delete(i)}
  }
  const rail=railEl||$('.rail');
  for(let i=start;i<=end;i++){
    let b=slots.get(i);
    if(!b){
      b=pick(i,true);
      rail.insertBefore(b,slots.get(i+1)||null);
      b.style.zIndex=last-i+1;
      slots.set(i,b);
    }
    const d=i-at,focus=Math.max(0,1-Math.abs(d));
    const distance=step*(d-(!reduced&&focus ? .105*Math.sin(Math.PI*d):0));
    const x=reduced?0:Math.round(-focus*Math.min(mobile?6:25,w*.02)*100)/100;
    const y=Math.round((y0+distance)*100)/100;
    const bTr='translate3d(calc(-50% + '+x+'px),calc(-50% + '+y+'px),0)';
    if(b._tr!==bTr){b.style.transform=bTr;b._tr=bTr}
    const ang=reduced?4:Math.round(clamp(4.5+distance/h*15,1,8.5)*100)/100;
    const sc=reduced?1:Math.round((.961+focus*.05)*1000)/1000;
    b.angle=ang;
    const cTr='perspective(4.5em) rotateX(-'+ang+'deg) scale('+sc+')';
    if(b._ctr!==cTr){b.firstChild.style.transform=cTr;b._ctr=cTr}
    const wantTab=i===idx?0:-1;
    if(b.tabIndex!==wantTab)b.tabIndex=wantTab;
    b.classList.toggle('focused',i===idx);
  }
}
function frame(){if(!queued){queued=true;requestAnimationFrame(update)}}
viewport.addEventListener('scroll',frame,{passive:true,signal:events.signal});
function adjust(){
  if(list||!geometry||events.signal.aborted)return;
  const {top,step}=geometry,at=(pageY()-top)/step;
  measure();active=-1;
  if(at>=0)go(place(at),false);
  update();
}
window.addEventListener('resize',()=>{if(!resizeQueued){resizeQueued=true;requestAnimationFrame(()=>{resizeQueued=false;adjust()})}},{signal:events.signal});
reduce.addEventListener('change',adjust,{signal:events.signal});
$('#home').onclick=()=>{if(list){list=false;render()}else go(0)};
$('#listToggle').onclick=()=>{
  if(!list)positions.set(key,pageY());
  list=!list;render(positions.get(key)||0);
};
const object=$('#object');
function describe(i){
  selected=i;turned=false;
  const {tm,commentary}=collection.films[i],f=library[tm],e=edition(tm);
  object.style.setProperty('--ratio',e.ratio);
  const book=jacket(tm,false,e,'reader');
  object.replaceChildren(book);
  $('#info').innerHTML=`<div class="eyebrow">${esc(collection.title)} &nbsp; / &nbsp; ${number(i+1)} of ${number(count())}</div>
    <h2 id="selected">${esc(f.title)}</h2>
    <p class="director">${esc(f.director)} · ${f.year}</p>
    <p class="where">${esc([f.country,f.minutes?f.minutes+' min':''].filter(Boolean).join(' · '))}</p>
    ${commentary?`<p class="note">${collection.attribution?'“'+esc(commentary)+'”':esc(commentary)}</p>
    ${collection.attribution?'<p class="where">— '+esc(collection.attribution)+(app?'':' · Sample guest note')+'</p>':''}`:''}
    <p class="edition">TVC15 &nbsp; / &nbsp; ${e.front} Edition · ${e.stock}</p>
    <p class="credit">${e.poster?'TMDB'+(e.credit?' · '+esc(e.credit):e.poster===f.poster?' · Catalogue artwork':' · Alternate poster'):'Poster unavailable'}</p>
    ${app?'<div class="actions"><button id="details">Film details →</button><button id="save"></button></div>':''}`;
  if(app){
    const ref={tm,t:f.title,y:f.year,p:posterUrl(f.poster,'w185')};
    $('#details').onclick=()=>app.visit(f,pageY());
    const save=$('#save');
    if(!app.wl)save.hidden=true;
    else{
      const sync=()=>{
        const on=app.wl.has(ref);
        save.textContent=on?'In Watchlist':'Add to Watchlist';
        save.setAttribute('aria-pressed',String(on));
      };
      save.onclick=()=>{app.wl.set(ref,!app.wl.has(ref));sync()};
      sync();
    }
  }
  const cover=book.querySelector('.face img');
  const label=$('.credit');
  const fallback=()=>{label.textContent='Poster unavailable · Title cover'};
  if(!cover)fallback();else cover.addEventListener('error',()=>{if(!cover.isConnected)fallback()});
  $('#flip').textContent='Turn over';
  $('#prev').disabled=!i;$('#next').disabled=i===count()-1;
  inspect.scrollTop=0;
}
const upright='perspective(1700px) translate3d(0,0,0) rotateX(-5deg) rotateY(15deg) rotateZ(-2deg) scale(1)';
function poses(){
  const target=object.getBoundingClientRect();
  const flat=source.classList.contains('horizontal');
  const from=source.querySelector(flat?'.edge':'.face').getBoundingClientRect();
  const x=from.left-target.left,y=from.top-target.top,s=from.width/(flat?target.height:target.width);
  const a=flat?90-(source.angle||6):-5;
  function pose(dx,dy,z,rx,ry,rz,scale){
    return {transform:`perspective(1700px) translate3d(${dx}px,${dy}px,${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${scale})`};
  }
  return [pose(x,y,0,a,flat?0:16,flat?-90:-4,s),
    {...pose(x*.89,y*.90,42,flat?a-8:-8,flat?0:18,flat?-86:0,s),offset:.24},
    {transform:upright}];
}
function reveal(button){
  if(inspect.open||closing)return;
  source=button;
  describe(+button.dataset.i);
  inspect.classList.remove('leaving');
  lock(inspect);
  object.firstChild.style.transform=upright;
  const frames=list?[{opacity:0},{opacity:1}]:poses();
  if(!list)source.classList.add('away');
  opening=object.firstChild.animate(frames,{duration:time(list?170:590),easing});
  $('#info').animate([{opacity:0,translate:'0 8px'},{opacity:1,translate:'none'}],
    {duration:time(275),delay:time(list?0:160),fill:'backwards',easing});
}
function change(delta){
  if(closing||!collection.films[selected+delta])return;
  describe(selected+delta);
  object.firstChild.style.transform=upright;
  object.firstChild.animate([{transform:'perspective(1700px) translateX('+delta*36+'px) rotateY('+delta*32+'deg)',opacity:.15},{transform:upright,opacity:1}],{duration:time(300),easing});
  if(scope.activeElement?.disabled)$(delta===1?'#prev':'#next').focus({preventScroll:true});
}
function flip(){
  if(closing)return;
  turned=!turned;
  const c=object.firstChild;
  if(turned&&!c.querySelector('.back')){
    const id=collection.films[selected].tm;
    c.append(panel(id,'back',edition(id),false));
  }
  c.style.transition='transform '+time(480)+'ms '+easing;
  c.style.transform=turned?'perspective(1700px) translateX(100%) rotateY(192deg)':upright;
  $('#flip').textContent=turned?'Show front':'Turn over';
}
async function dismiss(){
  if(!inspect.open||closing)return;
  closing=true;
  const same=!list&&+source.dataset.i===selected&&source.isConnected&&!turned;
  if(same){
    inspect.classList.add('leaving');
    if(opening.playState==='running')opening.finish();
    await object.firstChild.animate(poses(),{duration:time(420),direction:'reverse',easing:'cubic-bezier(.58,.04,.5,.95)',fill:'forwards'}).finished.catch(()=>{});
  }else await object.animate([{opacity:1},{opacity:0}],{duration:time(145)}).finished;
  source.classList.remove('away');unlock(inspect);object.replaceChildren();
  (source.isConnected?source:slots.get(active))?.focus({preventScroll:true});
  closing=false;
}
$('#close').onclick=dismiss;
inspect.oncancel=e=>{e.preventDefault();dismiss()};
inspect.onclick=e=>{if(e.target===inspect||e.target.tagName==='ARTICLE')dismiss()};
$('#next').onclick=()=>change(1);$('#prev').onclick=()=>change(-1);$('#flip').onclick=flip;
main.onclick=e=>{const b=e.target.closest('button[data-i]');if(b)reveal(b)};
scope.addEventListener('keydown',e=>{
  if(app)e.stopPropagation();
  if(e.ctrlKey||e.metaKey||e.altKey||workshop.open||menu.open)return;
  const dir={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];
  if(inspect.open){
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();change(dir)}
    return;
  }
  if(list||!geometry||e.target.closest('header')||pageY()<geometry.top*.85)return;
  const b=e.target.closest('.rail .pick');
  const tab=e.key==='Tab'&&b;
  if(!dir&&!tab&&!['Home','End'].includes(e.key))return;
  if(!b&&['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  const target=tab?+b.dataset.i+(e.shiftKey?-1:1):dir?active+dir:e.key==='Home'?0:count()-1;
  if(tab&&(target<0||target>=count()))return;
  e.preventDefault();
  const i=clamp(target,0,count()-1);
  go(place(i),false);update();slots.get(i).focus({preventScroll:true});
},{signal:events.signal});
makeGrain();
const ready=Promise.all(['500 16px Archivo','600 36px "Cormorant Garamond"'].map(f=>document.fonts.load(f).catch(()=>null)));
ready.then(()=>{
  if(!events.signal.aborted)render(app?.returnY??(remember('opened-'+key)?'shelf':0));
});

// Draft changes stay local unless an owner explicitly publishes one reviewed jacket.
let draft,changes,tm,mode,backView;
let level='global';
const draftId=()=>level==='local'?localId(tm):tm;
const globalEdition=()=>changes.get(tm)||sharedEdits.get(tm)||(bindings[tm]?original(library[tm]):defaults(library[tm]));
const current=()=>level==='global'?globalEdition():
  (changes.has(localId(tm))?changes.get(localId(tm)):localEdits.get(localId(tm)))||globalEdition();
const choices=new Map();
async function variants(id){
  if(!app?.owner||id<1||choices.has(id))return;
  choices.set(id,[]);
  try{
    const result=await app.images(id);
    choices.set(id,result.posters.filter(validPoster));
  }catch{choices.delete(id)}
  if(workshop.open&&tm===id&&mode==='Jacket')paintChoices();
}
function paintChoices(){
  const target=$('#posters');
  if(!target)return;
  const e=current(),f=library[tm];
  const paths=[...new Set([f.poster,...(choices.get(tm)||[]),e.poster].filter(validPoster))];
  target.replaceChildren();
  for(const [index,path] of paths.entries()){
    const btn=document.createElement('button');
    const caption=path===f.poster?'Catalogue':'Poster '+(index+1);
    btn.setAttribute('aria-label',caption);
    btn.setAttribute('aria-pressed',String(path===e.poster));
    const img=new Image();
    img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';
    img.onerror=()=>{img.remove();btn.classList.add('missing')};
    img.src=posterUrl(path,'w154');
    btn.append(img,caption);
    btn.onclick=()=>{
      changes.set(draftId(),{...current(),front:'Curated',poster:path,credit:'',zoom:100,x:50,y:50});
      backView=false;fields('#posters [aria-pressed=true]');
    };
    target.append(btn);
  }
  const back=$('#rear');
  back.innerHTML='<option value="Credits">Credits</option>'+paths.map((path,i)=>'<option value="'+esc(path)+'">Poster '+(i+1)+'</option>').join('');
  back.value=e.back;
  $('#source').textContent=paths.length?'TMDB · '+(e.poster===f.poster?'Catalogue selection':'Alternate poster')+' · '+(e.credit||'Credit and use rights unconfirmed.'):'No catalogue image available.';
  $('#availability').textContent=!app?'Additional posters use the signed-in TVC15 image picker.':
    paths.length>1?'Choose a poster to preview it.':'No additional posters loaded.';
}
const filmOptions=(ids,chosen)=>ids.map(id=>'<option value="'+id+'" '+(id===chosen?'selected':'')+'>'+esc(library[id].title)+'</option>').join('');
function openEditor(){
  draft=structuredClone(collection);
  changes=new Map();level='global';
  tm=draft.films[list?0:Math.max(active,0)].tm;
  mode='Jacket';backView=false;
  workshop.innerHTML=`
    <div class="bar"><h2>Curate</h2><button id="cancel" autofocus>Cancel</button></div>
    <div class="editing"><div class="proof">
      <div id="mock"></div><div id="strip"></div>
      <button id="reverse">Turn over</button>
    </div><div class="settings">
      <div id="modes"><button>Jacket</button><button>Collection</button></div>
      <div id="fields"></div>
    </div></div>
    <div class="apply"><small>${app?'Preview changes stay local unless you publish a jacket.':'Local preview only. Reload to discard edits.'}</small><button id="apply">Preview on shelf →</button></div>`;
  $('#cancel').onclick=cancelEditor;
  $('#apply').onclick=()=>{
    changes.forEach((value,k)=>{
      const map=typeof k==='number'?sharedEdits:localEdits;
      if(value)map.set(k,value);else map.delete(k);
    });
    collection=sets[key]=draft;
    const pos=mode==='Collection'?0:pageY();
    if(mode==='Collection')list=false;
    published=false;cancelEditor();render(pos);
  };
  $('#reverse').onclick=()=>{backView=!backView;proof()};
  for(const button of workshop.querySelectorAll('#modes button')){
    button.onclick=()=>{mode=button.textContent;fields()};
  }
  fields();lock(workshop);
}
function cancelEditor(){
  unlock(workshop);workshop.replaceChildren();draft=null;changes=null;
  if(app&&published){published=false;render(pageY())}
}
workshop.oncancel=e=>{e.preventDefault();cancelEditor()};
$('#edit').onclick=openEditor;
function proof(){
  const e=current(),book=jacket(tm,false,e,true);
  book.style.transform=backView?'perspective(3em) rotateY(193deg)':'perspective(3em) rotateY(17deg) rotateZ(-2deg)';
  $('#mock').replaceChildren(book);
  $('#strip').replaceChildren(jacket(tm,true,e));
  $('#reverse').textContent=backView?'Show front':'Turn over';
}
function selectField(label,k,options,value){
  return `<label>${label}<select data-setting="${k}">${options.map(o=>'<option '+(o===value?'selected':'')+'>'+o+'</option>').join('')}</select></label>`;
}
function slider(label,k,lo,hi,value){
  return `<label>${label}<input type="range" min="${lo}" max="${hi}" data-setting="${k}" value="${Math.round(value)}"></label>`;
}
function fields(focus){
  const area=$('#fields');
  for(const button of workshop.querySelectorAll('#modes button'))button.setAttribute('aria-pressed',mode===button.textContent);
  const e=current(),f=library[tm],ids=draft.films.map(r=>r.tm),at=ids.indexOf(tm),guest=key==='guest'||!!collection.attribution;
  const picker=`<label>Film · ${at+1} of ${ids.length}<select id="film">${filmOptions(ids,tm)}</select></label>`;
  if(mode==='Jacket'){
    area.innerHTML=picker+`
      <label>Apply to<select id="level"><option value="global">This film across shelves</option><option value="local">Only this collection</option></select></label>
      <p>${level==='global'&&((changes.has(localId(tm))?changes.get(localId(tm)):localEdits.get(localId(tm))))?'This collection has its own override. Choose Only this collection to change it.':''}</p>
      <div id="posters" role="group" aria-label="Front poster"></div>
      <p id="source"></p><p id="availability"></p>
      <div class="pair">${selectField('Binding','front',['Curated','Default'],e.front)}
      <label>Back<select id="rear" data-setting="back"></select></label></div>
      <div class="pair">
      <label>Spine<input type="color" data-setting="ink" value="${/^#[0-9a-fA-F]{6}$/.test(e.ink)?e.ink:'#171d1b'}"></label>
      <label>Lettering<input type="color" data-setting="paper" value="${/^#[0-9a-fA-F]{6}$/.test(e.paper)?e.paper:'#f4f2e9'}"></label>
      ${selectField('Spine type','type',['Book','Condensed','Wide','Italic'],e.type)}
      ${selectField('Finish','stock',['Cloth','Gloss','Matte','Satin'],e.stock)}
      ${slider('Thickness','thick',80,136,Number(e.thick)*1000||100)}
      ${slider('Width','ratio',610,747,Number(e.ratio)*1000||670)}</div>
      ${e.poster?`<details><summary>Frame the cover</summary>${slider('Zoom','zoom',100,150,e.zoom)}<div class="pair">${slider('Horizontal','x',0,100,e.x)}${slider('Vertical','y',0,100,e.y)}</div></details>`:''}
      <button id="restore">Restore default</button>
      ${level==='local'?'<button id="inherit">Use shared jacket</button>':''}
      <p>Local overrides take priority over a shared binding. Switching the binding resets the treatment.</p>`;
    area.insertAdjacentHTML('beforeend',publication());
    wirePublication();
    $('#level').value=level;
    $('#level').onchange=e=>{level=e.target.value;fields('#level')};
    if($('#inherit'))$('#inherit').onclick=()=>{changes.set(localId(tm),null);fields('#level')};
    paintChoices();variants(tm);
    $('#restore').onclick=()=>{changes.set(draftId(),defaults(f));fields('#restore')};
    for(const input of area.querySelectorAll('[data-setting]')){
      input.oninput=()=>{
        const k=input.dataset.setting;
        if(k==='front'){
          changes.set(draftId(),input.value==='Default'?defaults(f):{...original(f),poster:current().poster});
          backView=false;fields('[data-setting=front]');return;
        }
        let value=input.value;
        if(input.type==='range')value=Number(value)/(['thick','ratio'].includes(k)?1000:1);
        changes.set(draftId(),{...current(),front:'Curated',[k]:value});
        $('[data-setting=front]').value='Curated';
        if(k==='back'){backView=true;if($('#credit'))$('#credit').value=''}
        if($('#cleared'))$('#cleared').checked=false;
        proof();
      };
    }
  }else{
    const spare=Object.keys(library).map(Number).filter(id=>!ids.includes(id)).sort((a,b)=>library[a].title.localeCompare(library[b].title));
    area.innerHTML=`
      <label>Title<input id="name" maxlength="36" value="${esc(draft.title)}"></label>
      <label>Introduction<textarea id="intro" maxlength="180" rows="3">${esc(draft.introduction)}</textarea></label>
      <div class="pair"><label>Entrance cover<select id="hero">${filmOptions(ids,draft.coverFilm||ids[0])}</select></label>
      <label>Visibility study<select id="visibility"><option>Draft</option><option>Public preview</option></select></label></div>
      ${picker}
      <div class="order"><button id="earlier" ${at===0?'disabled':''}>↑ Earlier</button><button id="later" ${at===ids.length-1?'disabled':''}>↓ Later</button>
      ${!guest?'<button id="remove" '+(ids.length<=1?'disabled':'')+'>Remove</button>':''}</div>
      <label>${guest?'Guest note · Read only':'Collection note'}<textarea id="note" rows="4" ${guest?'readonly':''}>${esc(draft.films[at].commentary)}</textarea></label>
      ${guest?'<p>Guest Picks keeps the guest’s ten films and notes together.</p>':spare.length?`<label>Add from review catalogue<select id="add"><option value="">Select a film…</option>${filmOptions(spare)}</select></label>`:''}
      <p>Visibility is simulated. Nothing is published.</p>`;
    $('#name').oninput=e=>{draft.title=e.target.value.trim()||collection.title};
    $('#intro').oninput=e=>{draft.introduction=e.target.value};
    $('#note').oninput=e=>{if(!guest)draft.films[at].commentary=e.target.value};
    $('#hero').onchange=e=>{tm=draft.coverFilm=Number(e.target.value);fields('#hero')};
    $('#visibility').value=draft.statusPreview||'Draft';
    $('#visibility').onchange=e=>{draft.statusPreview=e.target.value};
    function move(delta){
      draft.films.splice(at+delta,0,...draft.films.splice(at,1));
      fields(at+delta===0||at+delta===ids.length-1?'#film':delta<0?'#earlier':'#later');
    }
    $('#earlier').onclick=()=>move(-1);$('#later').onclick=()=>move(1);
    if($('#remove'))$('#remove').onclick=()=>{
      draft.films.splice(at,1);
      if(draft.coverFilm===tm)delete draft.coverFilm;
      tm=draft.films[Math.min(at,draft.films.length-1)].tm;
      fields('#film');
    };
    if($('#add'))$('#add').onchange=e=>{
      if(!e.target.value)return;
      tm=Number(e.target.value);draft.films.push({tm,commentary:''});fields('#film');
    };
  }
  $('#film').onchange=e=>{tm=Number(e.target.value);backView=false;fields('#film')};
  proof();if(focus)$(focus).focus({preventScroll:true});
}

let published=false;
// The same owner/version checks as Editorial protect the persistent action.
// Previewing on the shelf stays in memory. Publish affects only the named binding.
const versions=new Map();
for(const row of app?.bindings||[]){
  const id=row.scope==='global'?row.tm:localId(row.tm);
  versions.set(id,row.version);
  const target=typeof id==='number'?sharedEdits:localEdits;
  // A newer publication invalidates any preview made against the prior version.
  if(app.owner&&previewVersions.get(id)!==row.version){
    target.delete(id);
    previewVersions.set(id,row.version);
  }
  if(row.edition&&!target.has(id))target.set(id,row.edition);
}
function publication(){
  if(!app?.owner)return '';
  if(!app.bindings)return '<p>Saved artwork could not load. Publishing is disabled.</p>';
  const id=draftId();
  return `<details id="publication"><summary>Publish this jacket</summary>
    <p>${level==='global'?'All shelves using the shared jacket':'Only this collection'} · ${esc(library[tm].title)}</p>
    <label>Artwork credit<input id="credit" maxlength="160" value="${esc(current().credit||'')}"></label>
    <label class="permission"><input type="checkbox" id="cleared"> I have verified permission for this artwork and framing.</label>
    <button id="publish">Publish jacket</button>
    ${versions.has(id)?'<button id="unpublish">Remove saved override</button>':''}
    <p id="publicationResult" role="status"></p></details>`;
}
function wirePublication(){
  if(!$('#publication'))return;
  const message=$('#publicationResult'),publish=$('#publish'),remove=$('#unpublish');
  async function submit(action){
    if(action==='publish'&&(!$('#credit').value.trim()||!$('#cleared').checked||!current().poster)){
      message.textContent='Select a poster, enter the credit and verify permission.';return;
    }
    const id=draftId(),scope=level==='global'?'global':key;
    const edition={...current(),credit:$('#credit').value.trim()};
    if(!confirm((action==='publish'?'Publish this jacket':'Remove this saved override')+' for '+library[tm].title+
      (level==='global'?' across shelves?':' in this collection?')))return;
    const batch=changes;
    publish.disabled=true;if(remove)remove.disabled=true;
    const result=await app.publish({action,tm,scope,edition,version:versions.get(id)||0,cleared:$('#cleared').checked});
    publish.disabled=false;if(remove)remove.disabled=false;
    if(!result.ok){
      message.textContent=result.status===409?'The saved jacket changed. Reload before editing.':
        'Could not save this jacket. Check the image source, permissions and connection.';return;
    }
    versions.set(id,result.j.version);
    previewVersions.set(id,result.j.version);
    published=true;
    const target=typeof id==='number'?sharedEdits:localEdits;
    if(result.j.edition)target.set(id,result.j.edition);else target.delete(id);
    batch.delete(id);
    if(message.isConnected){
      fields('#publication summary');
      $('#publication').open=true;
      $('#publicationResult').textContent=action==='publish'?'Jacket published.':'Override removed.';
    }
  }
  publish.onclick=()=>submit('publish');
  if(remove)remove.onclick=()=>submit('remove');
}

return ()=>events.abort();
}