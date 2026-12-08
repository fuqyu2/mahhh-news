/* The way home, from the real map. Every street here is traced from OpenStreetMap (© OpenStreetMap contributors):
   east and north in metres from the road's end at Pomps Pond. The game squeezes the distance (K game units per metre)
   so a leg is a few minutes' walk for a cat, but keeps every bend, every side street and their order.
   Game space: x east, z south, y up. s is how far along the road she is, d how far to the left of its middle. */
(function(root){
var CJS=typeof module!=='undefined'&&module.exports;
var K=0.2, EXT0=14, EXT1=16, HALF=3.5, MINR=7.5;
function dec(s,div){ var x=0,y=0; return s.split(' ').map(function(t){ var a=t.split(','); x+=+a[0]; y+=+a[1]; return [x/div,y/div]; }); }
/* leg 1: Recreation Park Road from the pond, then north up Abbot Street to Phillips Street. 1,797 m. */
var LEG1={ id:1, title:'Pomps Pond to Phillips Street', metres:1797,
  line:dec('-26,224 70,-31 143,-47 169,-173 170,-164 129,-88 271,-115 77,-25 94,-34 146,-152 87,-109 199,-372 86,-68 100,-33 75,-2 82,80 -207,405 -96,224 -62,261 -57,388 -40,220 -151,893 -20,153 -38,475 44,418 45,211 27,126 161,375 237,356 144,151 263,198 119,75 171,97 292,173 100,74 142,95 105,80 83,70 66,60 105,141 46,58 59,99 28,42 -1,97 4,40 12,103 12,110 38,354 11,145 25,393 37,345 40,277 16,113 60,521 3,26 34,241 24,130 31,138 28,116 38,129 59,157 95,262 17,50 18,57 30,119 11,109 91,524 70,477 98,686 49,334 49,329 42,273 5,35 35,253 9,63 62,449 60,430 50,319 7,23 14,40 33,92',10),
  /* what is really there, by metres along the road. side: L or R as she walks. */
  streets:[{m:0,name:'Recreation Park Road'},{m:251,name:'Abbot Street'}],
  cross:[{m:240,side:'R',name:'Recreation Park',kind:'park'},{m:516,side:'R',name:'Spring Grove Cemetery',kind:'gate'},{m:949,side:'R',name:'Spring Grove Rd'},{m:1020,side:'R',name:'Prides Ln'},{m:1330,side:'L',name:'Eastman Rd'}],
  land:{ L:[[0,700,'woods'],[700,1797,'houses']], R:[[0,251,'woods'],[251,932,'cemetery'],[932,1797,'houses']] },
  houses:{ L:[0,0,0,0,0,0,0,1,2,2,1,2,4,4,1,1,3,5,0], R:[0,0,0,0,0,0,1,1,0,2,1,2,1,4,3,1,0,0,0] },       // houses in each 100 m, counted off the map
  gate:232, brook:898, end:{name:'Phillips Street',next:'Phillips Street and Central Street'},
  stops:[{m:0,name:'Pomps Pond'},{m:251,name:'Abbot Street'},{m:516,name:'Spring Grove Cemetery'},{m:898,name:'The brook'},{m:1020,name:'Prides Lane'},{m:1330,name:'Eastman Road'},{m:1797,name:'Phillips Street'}],
  start:'pond', finish:'woods', blades:['Abbot St'],
  ob:{ ridges:[232,726,1202,1604], crossers:{m:112,kind:'geese'}, vehicle:{kind:'plow',from:306,to:1287}, distract:{kind:'box',m:1020,ds:-4.2,d:-2.75}, snow:[{m:780,side:'L'}], ride:{kind:'pickup',from:1360,to:1700},
    friends:[{who:'goose',m:32,side:'R',face:'road'}] } };
/* leg 2: Phillips Street, then Central Street into town, to Memorial Hall Library at Elm Square. 1,106 m. */
var LEG2={ id:2, title:'Phillips Street to Memorial Hall Library', metres:1106,
  line:dec('4859,13100 -105,68 -753,457 -60,42 -227,161 -118,105 -89,81 -28,43 -23,36 -23,52 -14,52 -5,46 -4,32 0,40 0,40 28,185 31,63 152,346 45,105 220,510 75,175 241,554 58,150 160,415 307,744 113,287 57,147 60,154 64,176 40,132 10,33 45,180 15,61 16,99 7,41 54,248 47,165 31,104 39,94 27,68 113,263 67,182 114,281 54,133 76,179 70,172 26,63 66,153 91,208 58,125 29,60 139,298 14,31 44,94 28,60 14,30 153,328 31,68 50,112 72,189 28,72 23,83',10),
  streets:[{m:0,name:'Phillips Street'},{m:219,name:'Central Street'}],
  cross:[{m:108,side:'L',name:'Torr St'},{m:219,side:'L',name:'Central St'},{m:582,side:'R',name:'Central Ln'},{m:597,side:'L',name:'Old South Ln'},{m:742,side:'R',name:'School St'},{m:753,side:'L',name:'School St',quiet:true},{m:853,side:'R',name:'Chestnut St'},{m:897,side:'L',name:'Brook St'},{m:1062,side:'L',name:'Essex St'}],
  land:{ L:[[0,1000,'houses'],[1000,1106,'town']], R:[[0,1000,'houses'],[1000,1106,'town']] },
  houses:{ L:[4,4,4,2,4,2,2,0,4,3,0,0], R:[2,2,4,4,5,1,4,1,0,2,0,0] },
  marks:[{m:665,side:'L',kind:'church',name:'SOUTH CHURCH'},{m:705,side:'R',kind:'memorial'},{m:812,side:'L',kind:'stonechurch',name:'CHRIST CHURCH'},{m:832,side:'R',kind:'school',name:'ST. AUGUSTINE SCHOOL'},{m:1032,side:'L',kind:'church',name:'ANDOVER BAPTIST CHURCH',small:true},{m:1100,side:'L',kind:'library',name:'MEMORIAL HALL LIBRARY'}],
  stops:[{m:0,name:'Phillips Street'},{m:219,name:'Central Street'},{m:665,name:'South Church'},{m:742,name:'School Street'},{m:812,name:'Christ Church'},{m:1000,name:'Downtown Andover'},{m:1106,name:'Memorial Hall Library'}],
  end:{name:'Memorial Hall Library',next:'inside the library'}, start:'tee', finish:'main', blades:['Phillips St','Central St'],
  ob:{ ridges:[160,470,930], crossers:{m:735,kind:'kids'}, distract:{kind:'sun',m:640,d:0.9}, pigeons:{m:1015}, ride:{kind:'bus',from:125,to:385}, chase:{m:440,side:'L'}, snow:[{m:588,side:'R'}] } };   // Tux waits inside the library now (LEVEL1)
/* leg 3: North Main Street, past the fire station and over the railroad, to the McDonald's. 795 m. */
var LEG3={ id:3, title:"North Main Street to McDonald's", metres:795,
  line:dec('6712,22775 -89,117 -127,165 -105,137 -49,66 -50,66 -103,131 -108,142 -104,158 -89,156 -62,106 -69,117 -123,227 -77,140 -53,99 -393,714 -127,237 -89,178 -95,206 -69,176 -324,859 -22,58 -74,200 -278,762 -55,150 -40,103 -169,432 -204,443 -52,112 -45,99 -73,157 -42,91 -14,30 -118,261',10),
  streets:[{m:0,name:'North Main Street'}],
  cross:[{m:104,side:'L',name:'Pearson St'},{m:220,side:'L',name:'Lewis St'},{m:400,side:'R',name:'Sweeney Ct'},{m:625,side:'L',name:'Railroad St'},{m:724,side:'R',name:'Harding St'},{m:724,side:'L',name:'Stevens St'}],
  land:{ L:[[0,300,'town'],[300,465,'houses'],[465,600,'none'],[600,795,'houses']], R:[[0,300,'town'],[300,465,'houses'],[465,600,'none'],[600,795,'houses']] },
  houses:{ L:[0,0,0,3,2,0,3,2], R:[0,0,0,5,4,0,6,3] },
  marks:[{m:6,side:'L',kind:'library',name:'MEMORIAL HALL LIBRARY',behind:true},{m:190,side:'L',kind:'fire',name:'ANDOVER FIRE RESCUE'},{m:650,side:'L',kind:'grocery'},{m:792,side:'R',kind:'mcd'}],
  bridge:[480,592],
  stops:[{m:0,name:'North Main Street'},{m:190,name:'Andover Fire Station'},{m:480,name:'Over the railroad'},{m:795,name:"McDonald's"}],
  end:{name:"McDonald's",next:'North Main Street to Balmoral Street'}, start:'main', finish:'mcd', blades:['N Main St'],
  ob:{ ridges:[95,340,690], vehicle:{kind:'fire',from:120,to:380}, train:true, snow:[{m:420,side:'R'}], chase:{m:610,side:'L'},
    friends:[{who:'spidey',m:528,side:'L',face:'out',what:'train'},{who:'floofy',m:760,side:'R',face:'road',what:'fry'}] } };
/* Part E, the way home after McDonald's: North Main Street to 33 Balmoral Street at dusk, then Haverhill Street, the length of
   Waverley Road and Main Street to Saunders Street at night. Traced from OpenStreetMap like the rest; the houses in each 100 m are
   counted off its buildings (garages and sheds left out, halved and capped the way the game draws them). */
var LEG4={ id:4, title:'North Main Street to Balmoral Street', metres:1333,
  line:dec('3225,29853 -76,167 -82,182 -153,338 -119,263 -24,53 -39,86 -61,136 -21,46 -29,64 -40,88 -9,21 -29,63 -25,55 -137,302 -93,211 -381,827 -294,638 -126,274 -14,31 -14,30 -80,171 -40,97 -275,624 -289,654 -60,135 -66,141 -139,279 -289,571 -279,558 -176,342 -28,57 -134,269 -80,160 -133,257 -384,747 158,78 77,39 201,100 69,34 118,64 136,71 694,314 278,130 180,72 91,34 64,16 276,67 28,7 94,23 94,23 13,3 629,155',10),
  streets:[{m:0,name:'North Main Street'},{m:988,name:'Balmoral Street'}],
  cross:[{m:228,side:'L',name:'Joyce Ter'},{m:228,side:'R',name:'Washington Park Dr'},{m:319,side:'L',name:'Castle Heights Rd'},{m:445,side:'L',name:'Frye Cir'},{m:445,side:'R',name:'Washington Park Dr',quiet:true},{m:988,side:'L',name:'N Main St',quiet:true},{m:1257,side:'R',name:'York St'},{m:1257,side:'L',name:'York St',quiet:true}],
  land:{ L:[[0,120,'town'],[120,420,'houses'],[420,700,'woods'],[700,950,'houses'],[950,1150,'town'],[1150,1333,'houses']], R:[[0,120,'town'],[120,480,'houses'],[480,680,'woods'],[680,1000,'houses'],[1000,1130,'woods'],[1130,1333,'houses']] },
  houses:{ L:[2,1,3,1,0,0,0,1,1,1,1,1,2,2], R:[3,0,1,1,1,1,2,3,2,1,0,3,3,2] },
  marks:[{m:805,side:'L',kind:'church',name:'CHRISTIAN SCIENCE CHURCH',small:true}],
  brook:870, home:{m:1311,side:'R'},
  stops:[{m:0,name:'North Main Street'},{m:805,name:'Christian Science Church'},{m:870,name:'The Shawsheen River'},{m:988,name:'Balmoral Street'},{m:1333,name:'33 Balmoral Street'}],
  end:{name:'33 Balmoral Street',next:'Haverhill Street to Waverley Road'}, start:'main', finish:'house', blades:['N Main St','Balmoral St'],
  ob:{ ridges:[160,600,1100], snow:[{m:380,side:'R'}], sleds:[{m:470,to:760}], pigeons:{m:1030}, vehicle:{kind:'plow',from:820,to:960}, tape:'find' } };
var LEG5={ id:5, title:'Haverhill Street to Waverley Road', metres:1292,
  line:dec('2207,40020 767,188 98,24 -16,87 -80,449 -17,97 447,107 64,16 354,94 84,28 90,31 48,18 98,43 148,70 352,204 214,132 160,90 188,102 165,80 128,48 183,59 123,38 136,32 123,24 117,14 110,6 273,3 502,5 384,-1 94,1 325,4 219,6 169,-3 149,-15 119,-11 110,-8 303,-47 165,-19 211,-26 413,-21 156,-4 111,8 77,8 144,22 169,36 89,18 60,12 28,6 184,34 128,27 152,20 157,23 100,3 20,1 110,515 76,300 54,250 25,88 119,492 68,314 98,460 63,273',10),
  streets:[{m:0,name:'Balmoral Street'},{m:89,name:'Argyle Street'},{m:153,name:'Haverhill Street'},{m:1069,name:'High Street'}],
  cross:[{m:206,side:'L',name:'Brickstone Sq'},{m:399,side:'L',name:'Carlisle St'},{m:450,side:'R',name:'Linwood St'},{m:512,side:'L',name:'Liberty St'},{m:637,side:'L',name:'Stirling St'},{m:1016,side:'R',name:'High St',quiet:true}],
  land:{ L:[[0,150,'houses'],[150,300,'town'],[300,1292,'houses']], R:[[0,980,'houses'],[980,1060,'woods'],[1060,1292,'houses']] },
  houses:{ L:[1,0,1,3,3,2,3,2,1,1,0,1,1], R:[3,1,1,3,3,2,3,3,3,3,2,2,0] },
  stops:[{m:0,name:'Balmoral Street'},{m:153,name:'Haverhill Street'},{m:1069,name:'High Street'},{m:1292,name:'Waverley Road'}],
  end:{name:'Waverley Road',next:'Waverley Road'}, start:'main', finish:'tee', blades:['Argyle St','Haverhill St','High St'],
  ob:{ ridges:[120,1150], snow:[{m:230,side:'L'}], ride:{kind:'bus',from:300,to:990}, chase:{m:1100,side:'L'}, tape:'carry' } };
var LEG6={ id:6, title:'Waverley Road', metres:1746,
  line:dec('11915,44875 39,160 119,496 59,243 138,570 25,107 142,587 78,323 6,25 6,24 46,191 9,37 25,104 18,76 35,164 6,28 15,82 10,46 71,365 43,203 16,90 11,67 25,182 40,350 12,154 7,119 9,159 10,247 0,133 0,29 -1,67 -3,149 -5,183 -6,131 -15,214 -18,175 -6,49 -20,160 -11,80 -13,91 -26,142 -4,25 -15,69 -32,154 -4,18 -61,275 -7,32 -28,137 -24,99 -14,56 -141,482 -11,38 -38,131 -131,434 -109,408 -104,346 -104,357 -81,282 -62,223 -22,84 -29,107 -49,242 -5,23 -38,184 -36,189 -30,179 -28,196 -26,148 -20,172 -4,49 -22,316 -4,59 -15,229 -17,191 -13,210 -5,74 -7,123 -6,103 -18,310 -2,50 -8,156 -5,83 0,11 -12,199 -1,26 -5,94 -2,23 -11,201 -5,88 -13,216 0,12 -6,82 -5,61 -3,50 -4,48 -18,250 -8,153 -2,35 -11,167 -5,76 -10,168 -5,86 -5,88 -11,217 -2,24 -18,248 -1,32 -11,231 -13,198 -13,183 -4,61',10),
  streets:[{m:0,name:'Waverley Road'}],
  cross:[{m:295,side:'R',name:'Turnpike St'},{m:295,side:'L',name:'Winthrop Ave'},{m:303,side:'R',name:'Cotuit St',quiet:true},{m:660,side:'R',name:'Wood Ridge Dr'},{m:1184,side:'L',name:'Marengo St'},{m:1259,side:'L',name:'Hawthorne Pl'},{m:1330,side:'L',name:'Halifax St'},{m:1404,side:'L',name:'Margate St'},{m:1568,side:'L',name:'Delucia Way'}],
  land:{ L:[[0,330,'town'],[330,820,'houses'],[820,1100,'woods'],[1100,1746,'houses']], R:[[0,330,'town'],[330,760,'houses'],[760,1080,'cemetery'],[1080,1746,'houses']] },
  houses:{ L:[0,1,2,1,2,2,2,2,0,0,0,2,2,3,3,1,1,1], R:[0,0,1,3,0,0,0,1,1,0,0,1,1,2,2,2,1,2] },
  marks:[{m:1110,side:'R',kind:'farmstand',name:'ROCHE FARMSTAND'}],
  stops:[{m:0,name:'Waverley Road'},{m:930,name:'Holy Sepulchre Cemetery'},{m:1110,name:'Roche Farmstand'},{m:1746,name:'Greene Street'}],
  end:{name:'Greene Street',next:'Saunders Street'}, start:'main', finish:'tee', blades:['Waverley Rd'],
  ob:{ ridges:[200,1300,1650], snow:[{m:1450,side:'L'}], sleds:[{m:380,to:740}], ride:{kind:'pickup',from:1180,to:1600}, crossers:{m:1240,kind:'kids'}, tape:'carry' } };
var LEG7={ id:7, title:'Waverley Road to Saunders Street', metres:1639,
  line:dec('11228,62048 -19,339 -8,145 -7,101 -3,39 -21,325 -8,114 -5,117 -14,282 -2,50 -3,68 -8,158 -11,193 -1,26 -6,94 -12,213 -6,99 -12,142 -8,182 -2,31 -16,269 -28,377 -7,89 -14,232 -14,266 -9,134 -24,353 -18,319 -5,78 -9,171 -12,223 -3,62 -6,307 5,112 -1,84 21,375 4,45 14,199 6,83 10,130 10,141 7,118 33,204 63,375 10,42 13,57 10,47 15,65 100,379 13,44 120,412 63,213 64,185 36,105 11,38 98,309 9,29 55,190 66,205 19,61 38,119 12,39 38,116 25,76 17,56 51,159 36,110 34,109 91,264 40,122 75,257 55,175 38,121 79,249 23,74 13,41 72,218 36,108 34,105 77,249 18,60 16,52 54,171 12,40 12,39 45,143 42,137 14,43 62,144 15,36 94,82 65,33 -71,330 4,270 -14,186 76,-2 10,0 93,0 199,23 187,22 182,25 84,6 64,0 43,-9 47,-30 106,-267 73,-194 26,-65 32,-39',10),
  streets:[{m:0,name:'Waverley Road'},{m:1398,name:'Main Street'},{m:1478,name:'Saunders Street'}],
  cross:[{m:62,side:'L',name:'Mablin Ave'},{m:95,side:'R',name:'Trinity Ct'},{m:251,side:'L',name:'Massachusetts Ave'},{m:251,side:'R',name:'Massachusetts Ave',quiet:true},{m:272,side:'R',name:'Herrick Rd'},{m:445,side:'L',name:'William St'},{m:530,side:'L',name:'Dewey St'},{m:572,side:'R',name:'Saltonstall Rd'},{m:618,side:'L',name:'Dana St'},{m:690,side:'R',name:'Norman Rd'},{m:690,side:'L',name:'Harold St'},{m:914,side:'L',name:'Union St'},{m:914,side:'R',name:'Second St'},{m:1033,side:'L',name:'Patriot St'},{m:1107,side:'R',name:'First St'},{m:1293,side:'L',name:'Sargent St'},{m:1432,side:'L',name:'Morton St'},{m:1534,side:'R',name:'Ellis Ct'}],
  land:{ L:[[0,1340,'houses'],[1340,1478,'town'],[1478,1639,'houses']], R:[[0,430,'houses'],[430,520,'none'],[520,1340,'houses'],[1340,1478,'town'],[1478,1639,'houses']] },
  houses:{ L:[1,2,1,3,3,3,3,2,3,3,2,2,3,3,3,3,3], R:[2,3,2,3,0,1,3,2,3,3,3,2,3,2,1,1,2] },
  marks:[{m:473,side:'R',kind:'school',name:'THOMSON SCHOOL'}], home:{m:1622,side:'R'},
  stops:[{m:0,name:'Waverley Road'},{m:473,name:'Thomson School'},{m:1398,name:'Main Street'},{m:1443,name:"Heav'nly Donuts"},{m:1478,name:'Saunders Street'},{m:1639,name:'51 Saunders Street'}],
  end:{name:'51 Saunders Street',next:null}, start:'main', finish:'home', blades:['Waverley Rd','Main St','Saunders St'],
  ob:{ ridges:[150,820,1250], snow:[{m:340,side:'L'}], sleds:[{m:740,to:1010}], chase:{m:560,side:'R'}, pigeons:{m:1420}, tape:'home' } };
/* Part D: inside Memorial Hall Library, three rooms played between leg 2 and leg 3. From the library's own pages: the front doors on Main St
   open into the Hall on Level 2 (the marble tablets, the G.A.R. flag, the cases of Civil War things); Level 1 has the circulation desk;
   the Children's Room is on the Lower Level just inside the rear door. No floor plan is published, so the shapes of the rooms are made up.
   A room is laid out in its own units (K 1, about half a metre each): x to the right as she comes in, y ahead. line: the way she walks.
   box: the walls [x0,y0,x1,y1]; h: how tall they stand. stairs: the room ends at a stair door and the next room follows with no map. */
var HALL={ id:21, inside:true, room:'hall', K:1, minr:6, title:'Memorial Hall Library, Level 2', metres:36,
  line:[[0,-1],[0,27],[11.4,27]], box:[-12,-3.2,12,31], h:6.2, stairs:true,
  stops:[{m:0,name:'Memorial Hall'},{m:21,name:'The marble tablets'}], walk:[[15,30]],
  end:{name:'the stairs',next:'Level 1'}, ob:{} };
var LEVEL1={ id:22, inside:true, room:'level1', K:1, minr:6, title:'Memorial Hall Library, Level 1', metres:44,
  line:[[0,-1],[0,34],[-14.2,34]], box:[-15,-3.2,15,38], h:5.2, stairs:true,
  stops:[{m:0,name:'Level 1'},{m:6,name:'The circulation desk',quiet:true},{m:14,name:'The stacks'}], walk:[[3,9],[17,22]],
  end:{name:'the stairs',next:"the Children's Room"}, ob:{ distract:{kind:'sun',m:27,d:-1.0}, friends:[{who:'tux',m:19,side:'L',what:'nap',book:true}] } };
var KIDS={ id:23, inside:true, room:'kids', K:1, minr:6, title:'Memorial Hall Library, Lower Level', metres:30,
  line:[[0,-1],[0,29.5]], box:[-12,-3.2,12,31], h:4.6, exit:true,
  stops:[{m:0,name:"The Children's Room"}],
  end:{name:"the library's back door",next:'North Main Street'}, ob:{ chase:{m:9,side:'L'} } };
/* Pomps Pond's shore */
var POND=dec('-828,7 -379,456 -298,189 -432,164 -1443,-176 -191,-93 -157,-213 -174,-542 -156,-89 -56,-187 -20,-712 425,-299 202,-320 380,-72 539,-622 61,-330 -91,-358 -115,-751 -253,-73 -369,-221 -65,-256 -269,-152 -94,225 -426,402 -320,-71 -363,-205 -369,-509 32,-180 -113,-143 -415,-223 -629,-845 281,-210 -86,-435 351,-439 692,-483 384,630 310,311 131,325 -95,533 289,457 448,166 351,-219 105,-211 -219,-816 456,-237 509,35 216,160 98,393 -147,641 316,210 272,422 246,605 377,527 -35,571 702,412 299,360 87,272 44,597 -540,944 -57,322 -227,363',10);
/* the whole way, for the map (metres, same origin), from the router on OpenStreetMap. All seven legs are built now, so the map draws the legs themselves; this stays for the names. */
var WAY=[ {n:1,name:'Abbot St',line:dec('-2,22 68,-50 44,-17 52,-70 25,4 -36,89 -27,166 1,89 23,71 23,36 134,94 39,47 29,276 34,116 63,428 5,16',1)},
  {n:2,name:'Phillips St',line:dec('486,1310 177,-112 34,36 -34,-36 -46,28 -246,157 -28,32 1,39',1)}, {n:2,name:'Central St',line:dec('344,1454 152,365 33,124 142,334',1)},
  {n:3,name:'North Main St',line:dec('671,2277 -73,99 -118,218 -146,367 51,25 -12,25 -51,-24 29,-64',1)},
  {n:4,name:'North Main St',line:dec('366,2976 19,10 -12,25 -51,-24 -257,570 -208,409 279,83 40,-219 36,-45 56,-23 -43,219',1)},
  {n:5,name:'Haverhill St',line:dec('225,3981 -4,23 86,21 -11,64 108,29 116,64 60,23 228,9 179,-15 142,22',1)},
  {n:6,name:'Waverley Rd',line:dec('1154,4221 136,583 19,103 8,117 -17,171 -97,352 -24,133 -64,1108 7,109 24,117 165,525 24,29',1)} ];
var PLACES=[{x:-150,y:-60,name:'Pomps Pond'},{x:670,y:2279,name:'Memorial Hall Library'},{x:351,y:2923,name:"McDonald's"},{x:221,y:4002,name:'33 Balmoral St',key:true},{x:1173,y:5571,name:'Roche Farmstand'}];

/* turn a leg's real line into the road she walks: squeezed, bends rounded so the road never folds over itself, and
   sampled every unit. x,z: the middle of the road; tx,tz: the way it runs; k: how sharply it bends to the left. */
function Path(leg){ var KK=leg.K||K, MR=leg.minr||MINR, P=leg.line.map(function(p){ return [p[0]*KK,-p[1]*KK]; }), i, j;
  function resample(P,step){ var out=[P[0].slice()], need=step; for(var i=1;i<P.length;i++){ var a=P[i-1], b=P[i], l=Math.hypot(b[0]-a[0],b[1]-a[1]), u=0; while(l-u>=need){ u+=need; out.push([a[0]+(b[0]-a[0])*u/l,a[1]+(b[1]-a[1])*u/l]); need=step; } need-=l-u; } out.push(P[P.length-1].slice()); return out; }
  var a=P[0], b=P[1], l=Math.hypot(b[0]-a[0],b[1]-a[1]); P.unshift([a[0]-(b[0]-a[0])/l*EXT0,a[1]-(b[1]-a[1])/l*EXT0]);          // a little road before the start and past the end
  a=P[P.length-2]; b=P[P.length-1]; l=Math.hypot(b[0]-a[0],b[1]-a[1]); P.push([b[0]+(b[0]-a[0])/l*EXT1,b[1]+(b[1]-a[1])/l*EXT1]);
  P=resample(P,1); var m=P.length, soft=new Uint8Array(m), Q;
  function relax(all){ Q=P.map(function(p){ return p.slice(); }); for(i=1;i<m-1;i++) if(all||soft[i]){ Q[i][0]=(P[i-1][0]+2*P[i][0]+P[i+1][0])/4; Q[i][1]=(P[i-1][1]+2*P[i][1]+P[i+1][1])/4; } P=Q; }
  for(var it=0;it<24;it++) relax(true);
  for(it=0;it<1500;it++){ var tight=false; soft.fill(0);                                           // a bend tighter than the road is wide gets eased open, and only that bend
    for(i=1;i<m-1;i++){ var ux=P[i][0]-P[i-1][0], uz=P[i][1]-P[i-1][1], vx=P[i+1][0]-P[i][0], vz=P[i+1][1]-P[i][1], lu=Math.hypot(ux,uz), lv=Math.hypot(vx,vz), kk=Math.abs(ux*vz-uz*vx)/(lu*lv)/((lu+lv)/2);
      if(kk>1/MR){ tight=true; for(j=Math.max(1,i-8);j<=Math.min(m-2,i+8);j++) soft[j]=1; } }
    if(!tight) break; for(j=0;j<8;j++) relax(false); }
  P=resample(P,1); var n=P.length-1; P.length=n;                                               // the last piece is shorter than a unit: drop it
  var ox=P[EXT0][0], oz=P[EXT0][1]; this.n=n; this.s0=-EXT0; this.L=n-1-EXT0-EXT1; this.x=new Float32Array(n); this.z=new Float32Array(n); this.tx=new Float32Array(n); this.tz=new Float32Array(n); this.k=new Float32Array(n);
  for(i=0;i<n;i++){ this.x[i]=P[i][0]-ox; this.z[i]=P[i][1]-oz; }
  for(i=0;i<n;i++){ a=Math.max(0,i-1); b=Math.min(n-1,i+1); var dx=this.x[b]-this.x[a], dz=this.z[b]-this.z[a]; l=Math.hypot(dx,dz)||1; this.tx[i]=dx/l; this.tz[i]=dz/l; }
  for(i=0;i<n;i++){ a=Math.max(0,i-1); b=Math.min(n-1,i+1); this.k[i]=-(this.tx[a]*this.tz[b]-this.tz[a]*this.tx[b])/Math.max(1,b-a); }   // + bends left
  this.leg=leg; this.perM=this.L/leg.metres; this.ox=ox; this.oz=oz; this.kk=KK;
  if(leg.inside){ this.perM=1; leg.metres=this.L; var a0=this.w(leg.box[0],leg.box[1]), a1=this.w(leg.box[2],leg.box[3]); this.box={x0:Math.min(a0[0],a1[0]),x1:Math.max(a0[0],a1[0]),z0:Math.min(a0[1],a1[1]),z1:Math.max(a0[1],a1[1]),h:leg.h}; } }
/* a point given in the leg's own layout (a room's units, or metres east and north) -> [x,z] in the game */
Path.prototype.w=function(X,Y){ return [X*this.kk-this.ox,-Y*this.kk-this.oz]; };
/* metres along the real road -> s */
Path.prototype.sAt=function(m){ return m*this.perM; };
/* the road at s: {x,z,tx,tz,k}; the left of the road is (tz,-tx) */
Path.prototype.at=function(s){ var f=s-this.s0, i=Math.max(0,Math.min(this.n-2,Math.floor(f))), u=f-i, x=this.x, z=this.z; if(u<0||u>1){ return {x:x[i]+(u)*this.tx[i],z:z[i]+(u)*this.tz[i],tx:this.tx[i],tz:this.tz[i],k:0}; }
  var tx=this.tx[i]+(this.tx[i+1]-this.tx[i])*u, tz=this.tz[i]+(this.tz[i+1]-this.tz[i])*u, l=Math.hypot(tx,tz)||1; return {x:x[i]+(x[i+1]-x[i])*u,z:z[i]+(z[i+1]-z[i])*u,tx:tx/l,tz:tz/l,k:this.k[i]+(this.k[i+1]-this.k[i])*u}; };
/* a place beside the road: [x,z] */
Path.prototype.xz=function(s,d){ var p=this.at(s); return [p.x+p.tz*d,p.z-p.tx*d]; };
/* where a point is along the road: {s,d}. hint: an s to look near (her last one) */
Path.prototype.locate=function(x,z,hint,span){ span=span||8; var c=Math.round((hint===undefined?0:hint)-this.s0), lo=hint===undefined?0:Math.max(0,c-span), hi=hint===undefined?this.n-2:Math.min(this.n-2,c+span), best=1e9, bs=0, bd=0;
  for(var i=lo;i<=hi;i++){ var ax=this.x[i], az=this.z[i], dx=this.x[i+1]-ax, dz=this.z[i+1]-az, l2=dx*dx+dz*dz, u=((x-ax)*dx+(z-az)*dz)/l2; if(i>0&&u<0) u=0; if(i<this.n-2&&u>1) u=1; var px=ax+dx*u, pz=az+dz*u, e=(x-px)*(x-px)+(z-pz)*(z-pz);
    if(e<best){ best=e; bs=i+u+this.s0; var l=Math.sqrt(l2); bd=((x-ax)*dz-(z-az)*dx)/l; } }
  return {s:bs,d:bd}; };
/* the trip in the order she plays it: the streets, with the library's rooms between leg 2 and leg 3. LEGS are the streets alone (the map). */
var TRIP=[LEG1,LEG2,HALL,LEVEL1,KIDS,LEG3,LEG4,LEG5,LEG6,LEG7], LEGS=[LEG1,LEG2,LEG3,LEG4,LEG5,LEG6,LEG7];
function tripOf(id){ for(var i=0;i<TRIP.length;i++) if(TRIP[i].id===id) return i; return -1; }
/* the street a place in the trip belongs to, for the map: the rooms are where leg 2 ends */
function roadOf(i){ var lg=TRIP[i]; return lg.inside?1:LEGS.indexOf(lg); }
var Route={K:K,HALF:HALF,EXT0:EXT0,EXT1:EXT1,LEGS:LEGS,TRIP:TRIP,tripOf:tripOf,roadOf:roadOf,POND:POND,WAY:WAY,PLACES:PLACES,Path:Path};
if(CJS) module.exports=Route; else root.Route=Route;
})(this);
