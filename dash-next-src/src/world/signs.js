// The sheet of sign faces, painted once per street: the real street blades, the park board, the cemetery gate.
// (The drawing is the game's own, carried over as it is.)
export function paintSigns(signs, SHEET){ var cv=document.createElement('canvas'), S=SHEET; cv.width=cv.height=S; var g=cv.getContext('2d'); g.clearRect(0,0,S,S); g.textAlign='center'; g.textBaseline='middle';
  function fit(text,font,px,maxW){ g.font=font.replace('%',px); while(g.measureText(text).width>maxW&&px>20){ px-=2; g.font=font.replace('%',px); } }
  signs.list.forEach(function(e){ var x=e.x, y=e.y, w=e.w, h=e.h, cx=x+w/2, cy=y+h/2;
    if(e.style==='blade'){ g.fillStyle='#0b6a3a'; g.fillRect(x,y,w,h); g.strokeStyle='#fff'; g.lineWidth=5; g.strokeRect(x+7,y+7,w-14,h-14); g.fillStyle='#fff'; fit(e.text,'700 %px Arial, Helvetica, sans-serif',74,w-44); g.fillText(e.text,cx,cy+3); }
    else if(e.style==='park'){ g.fillStyle='#55331b'; g.fillRect(x,y,w,h); g.strokeStyle='#f1e2bd'; g.lineWidth=6; g.strokeRect(x+10,y+10,w-20,h-20); g.fillStyle='#f6e9c8'; fit(e.text,'700 %px Georgia, serif',72,w-56); g.fillText(e.text,cx,cy-(e.sub?24:0)); if(e.sub){ g.font='italic 34px Georgia, serif'; g.fillText(e.sub,cx,cy+48); } }
    else if(e.style==='gate'){ g.fillStyle='#16171b'; g.fillRect(x,y,w,h); g.fillStyle='#efe6cf'; fit(e.text,'700 %px Georgia, serif',74,w-60); g.fillText(e.text,cx,cy+2); }
    else if(e.style==='stop'){ var r=w/2-6; g.beginPath(); for(var i=0;i<8;i++){ var a=Math.PI/8+i*Math.PI/4; g[i?'lineTo':'moveTo'](cx+r*Math.cos(a),cy+r*Math.sin(a)); } g.closePath(); g.fillStyle='#fff'; g.fill(); g.beginPath(); r-=10; for(i=0;i<8;i++){ a=Math.PI/8+i*Math.PI/4; g[i?'lineTo':'moveTo'](cx+r*Math.cos(a),cy+r*Math.sin(a)); } g.closePath(); g.fillStyle='#c5261c'; g.fill(); g.fillStyle='#fff'; g.font='700 72px Arial, Helvetica, sans-serif'; g.fillText('STOP',cx,cy+4); }
    else if(e.style==='mcd'){ g.fillStyle='#d81f1f'; g.fillRect(x,y,w,h); g.fillStyle='#ffc72c'; g.font='700 150px Arial, Helvetica, sans-serif'; g.fillText('M',cx,cy-28); fit(e.text,'700 %px Arial, Helvetica, sans-serif',58,w-40); g.fillStyle='#fff'; g.fillText(e.text,cx,cy+78); } });
  return cv; }
