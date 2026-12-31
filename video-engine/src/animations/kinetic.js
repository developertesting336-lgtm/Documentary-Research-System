const { drawMotif } = require("./motifs");
const { drawNoiseBackdrop } = require("../engine/noiseBackground");
const { drawRoughAccents } = require("../engine/roughLayer");
const { getQualityMode } = require("../engine/qualityModes");
// All positions use a 1920 x 1080 design space. No time or random state
// survives a frame so parallel renders and Studio scrubbing agree.
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => 1 - (1 - clamp(x)) ** 3;
const { sin, cos } = Math;

function hex6(value, fallback) {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

function resolvePalette(palette, base = "#08091c") {
  const bgA = hex6(palette?.bgA, hex6(base, "#08091c"));
  const bgB = hex6(palette?.bgB, "#100b27");
  const accent = hex6(palette?.accent, "#7dd3fc");
  const secondary = hex6(palette?.secondary, "#a5b4fc");
  const highlight = hex6(palette?.highlight, "#e0f2fe");
  return { bgA, bgB, accent, secondary, highlight, text: hex6(palette?.text, "#faf9ff") };
}

function gradient(ctx, x, y, w, h, stops) {
  const g = ctx.createLinearGradient(x,y,w,h);
  stops.forEach((s,i) => g.addColorStop(i/(stops.length-1),s));
  return g;
}

// Two continuously deforming sheets. Keep their brightest folds near the
// safe area's outer edges and leave the middle dark for the copy.
function silk(ctx, t, ink, base, bgB = "#100b27") {
  ctx.fillStyle = gradient(ctx,0,0,1920,1080,[base,bgB,base]);
  ctx.fillRect(0,0,1920,1080);
  for (let side=0; side<2; side++) {
    ctx.save();
    if (side) { ctx.translate(1920,1080); ctx.rotate(Math.PI); }
    const phase = t * .75 + side * 2.8;
    const x = 920 + 830*sin(phase*.65);
    const glow = ctx.createRadialGradient(x,0,0,x,0,980);
    glow.addColorStop(0,ink[1]+"9a");
    glow.addColorStop(.5,ink[2]+"40");
    glow.addColorStop(1,ink[2]+"00");
    ctx.fillStyle = glow;
    ctx.fillRect(0,0,1920,1080);
    const paint = gradient(ctx,0,0,1920,0,[ink[2],ink[1],ink[0],ink[2],ink[1]]);
    for(let i=0;i<36;i++) {
      const k=i/35;
      const a=sin(phase+k*2.6), b=cos(phase*.85-k*2);
      ctx.beginPath();
      ctx.moveTo(-10,190+145*a);
      ctx.bezierCurveTo(550,320*a-120*k,1120+270*b,310*b+260*k,1930,90+165*b);
      if (i%12===0) {
        ctx.save();
        ctx.globalAlpha=.22;
        ctx.fillStyle=paint;
        ctx.fill();
        ctx.restore();
      }
      ctx.lineWidth=i%12===0?2.5:1;
      ctx.strokeStyle=paint;
      ctx.globalAlpha=i%12===0?.8:.23;
      ctx.stroke();
    }
    ctx.restore();
  }
}

// Alternate compositions, with independent color and movement cycles.
function atmosphere(ctx, t, ink, base, bgB, family) {
  if (!family) return silk(ctx,t,ink,base,bgB);
  ctx.save();
  ctx.fillStyle=gradient(ctx,0,0,1920,1080,[base,bgB,base]);
  ctx.fillRect(0,0,1920,1080);
  if (family===1) {
    // Sliding panes of refracted light.
    ctx.transform(1,0,-.36,1,0,0);
    for(let i=-1;i<10;i++) {
      const x=i*310+130*sin(t*.82+i*.79);
      ctx.fillStyle=gradient(ctx,x,0,x+420,0,
        [ink[i%2?1:2]+"aa",ink[0]+"20",ink[1]+"00"]);
      ctx.fillRect(x,0,420,1080);
      ctx.fillStyle=gradient(ctx,x,0,x,1080,[ink[0],"#ffffff00",ink[2]]);
      ctx.fillRect(x,0,2,1080);
    }
  } else if(family===2) {
    // A moving horizon of light, with horizontal scan lines at the edges.
    for(const y of [0,1080]) {
      const x=960+870*cos(t*.74+y);
      const glow=ctx.createRadialGradient(x,y,0,x,y,940);
      glow.addColorStop(0,ink[0]); glow.addColorStop(.33,ink[1]+"cb");
      glow.addColorStop(.76,ink[2]+"66"); glow.addColorStop(1,ink[2]+"00");
      ctx.fillStyle=glow; ctx.fillRect(0,0,1920,1080);
      for(let i=0;i<32;i++) {
        ctx.fillStyle="#06061977";
        ctx.fillRect(0,Math.abs(y-i*8-t%1*8),1920,4-i*.12);
      }
    }
  } else {
    // Soft, intersecting sweeps of color.
    for(let i=0;i<3;i++) {
      const u=t*.42+2.09*i;
      const x=960+1050*sin(u), y=540+650*cos(u);
      ctx.fillStyle=gradient(ctx,x,y,960,540,[ink[i]+"da",ink[i]+"00"]);
      ctx.fillRect(0,0,1920,1080);
    }
  }
  ctx.restore();
}

const font = (size, bold) => (bold?"900 ":"700 ")+size+
  'px Montserrat, Arial, "Noto Sans Devanagari", "Nirmala UI", sans-serif';
function rowsFor(ctx, text, title, focus="") {
  const words=text.trim().split(/\s+/);
  // Prefer quantities, then proper nouns or long content words.
  const score = (w,i) => /[0-9०-९]/.test(w)?100:
    /^(underpants|underwear|wearing|fondness|malfunctioning|sometimes|referred|centering)\b/i.test(w)?-2:
    focus && w.toLowerCase().replace(/[.,!?।]$/,"")===focus.toLowerCase()?90:
    /^(others|which|their|these|those|having|while|there|about|through|using|traditional|published|approximately|character|between|before|after|from|this|that|with|because|they|allowing|displaying|including|making|being|becoming|without|within|across|around|along|against|into|over|under|उसके|जिसके|उन्होंने|लेकिन|लिए|साथ|होता|होती|करता|करती|किया|करते)\W*$/i.test(w)?-1:
    (/^[A-Z]/.test(w) && i ? 5 : 0) + w.length;
  let hero=0;
  words.forEach((word,i)=>{ if(score(word,i)>score(words[hero],hero)) hero=i; });
  const lines=[];
  function wrap(chunk) {
    let line="";
    ctx.font=font(100,false);
    for(const word of chunk) {
      if(line && ctx.measureText(line+" "+word).width>1430) {
        lines.push({text:line}); line="";
      }
      line=line?line+" "+word:word;
    }
    if(line) lines.push({text:line});
  }
  if(title) {
    wrap(words);
    lines.forEach(line=>line.big=true);
  } else {
    let first=hero===1 && /^(a|an|the)$/i.test(words[0])?0:hero;
    let end=quantityEnd(words,hero);
    // Preserve short names within this caption, without crossing punctuation.
    const name = w => /^[A-Z][\p{L}’-]+$/u.test(w || "") && !/^(The|In|A|An|At|By|From|To|And|For|With|On|Of|When|As)$/.test(w);
    if (name(words[hero])) {
      while(first>0 && end-first<3 && name(words[first-1])) first--;
      while(end-first<3 && name(words[end])) end++;
    }
    wrap(words.slice(0,first));
    lines.push({text:words.slice(first,end).join(" "),big:true});
    wrap(words.slice(end));
  }
  let total=0;
  for(const line of lines) {
    const size=line.big ? 207 : 100;
    ctx.font=font(size,line.big);
    line.size=size*Math.min(1,1530/Math.max(1,ctx.measureText(line.text).width));
    line.y=total+line.size*.5;
    total+=line.size*1.21;
  }
  return {lines,total};
}

function drawKinetic(ctx, {text,label="",scene=0,beat=0,time,elapsed,duration,
  base="#08091c",palette=null,motif=null,mood="cinematic",renderMode="standard",variant=0,title=false,backgroundOnly=false,foreground=false,side=null,focus="",typography=""}) {
  ctx.save();
  ctx.scale(ctx.canvas.width/1920,ctx.canvas.height/1080);
  const qMode=getQualityMode(renderMode);
  const style=scene*5+beat*(variant%2?5:1)+variant;
  const pal=resolvePalette(palette,base);
  const ink=[pal.accent,pal.secondary,pal.highlight];
  const p=clamp(elapsed/duration);
  const enter=clamp(elapsed/Math.min(.68,duration*.31));
  const exit=clamp(1-(duration-elapsed)/Math.min(.22,duration*.12));
  const family=(Math.floor(variant/4)+scene)%4;
  const cleanMode = renderMode === "clean";
  if(!foreground){
  atmosphere(ctx,time+variant%16+scene*2,ink,pal.bgA,pal.bgB,family);
  if(!cleanMode && qMode.useNoiseBackdrop) drawNoiseBackdrop(ctx,{time,palette:pal,seed:`${variant}:${scene}`,step:qMode.noiseGridStep,mood});
  if(!cleanMode && motif) drawMotif(ctx,motif,time,pal,variant+scene*31);
  if(!cleanMode && qMode.useRoughLayer) drawRoughAccents(ctx,{canvas:ctx.canvas,palette:pal,time,sceneIndex:scene,seed:variant+1});
  ctx.fillStyle=gradient(ctx,0,0,0,1080,[pal.bgA+"00",pal.bgA+"88",pal.bgA+"8c",pal.bgA+"00"]);
  ctx.fillRect(0,0,1920,1080);
  }
  if(backgroundOnly) {ctx.restore();return;}
  // Keep text cleanly centered and evenly aligned across every scene
  const align = side ? (side==="right"?"left":"right") : "center";
  const x = align==="left"?178:align==="right"?1742:960;
  ctx.textAlign=align;
  ctx.textBaseline="middle";
  if(label) {
    ctx.font=font(32,false);
    ctx.fillStyle="#e2e8f0";
    ctx.globalAlpha=ease(time/.45) * 0.9;
    ctx.fillText(label,x,148,1480);
    ctx.globalAlpha=1;
  }
  const {lines,total}=rowsFor(ctx,text,title,focus);
  const scale=Math.min(side ? .5 : 1,620/total)*(.98+.03*p);
  ctx.translate(x,545-70*exit**2);
  ctx.scale(scale,scale);
  for(const [i,line] of lines.entries()) {
    const u=clamp((enter-.32*i/Math.max(1,lines.length-1))/.68);
    const r=1-ease(u);
    const bounce=(1-u)**2*(1-3.8*u);
    ctx.save();
    ctx.translate(0,line.y-total/2);
    ctx.globalAlpha=clamp(u*3)*(1-exit);
    switch(style%6) {
      case 0: ctx.translate((i%2?1:-1)*950*r,0); ctx.transform(1,0,-.35*r,1,0,0); break;
      case 1: ctx.translate(0,-550*bounce); break;
      case 2: ctx.scale(1-.72*bounce,1-.72*bounce); break;
      case 3: ctx.rotate(-.16*r); ctx.translate(750*r,270*r); break;
      case 4: ctx.scale(1+1.6*r,1+1.6*r); break;
      case 5: ctx.translate(0,230*r); ctx.scale(1,1-r); break;
    }
    ctx.font=font(line.size,line.big);
    if(/editorial|serif/i.test(typography) && line.big) ctx.font="bold "+line.size+"px Georgia, serif";
    if(line.big) {
      const w=ctx.measureText(line.text).width;
      if(style%3===2 && u<1) {
        ctx.save();
        ctx.strokeStyle=ink[0];
        ctx.lineWidth=2;
        ctx.globalAlpha*=.5*(1-u);
        for(const gap of [-2,-1,1,2]) ctx.strokeText(line.text,0,gap*(1-u)*line.size);
        ctx.restore();
      }
      const start=align==="left"?0:align==="right"?-w:-w/2;
      const sweep=sin(p*5-2)*w*.22;
      ctx.fillStyle=gradient(ctx,start+sweep,-50,start+w+sweep,65,
        [ink[0],"#ffffff",ink[0],ink[1]]);
      ctx.shadowColor=ink[1]+"55";
      ctx.shadowBlur=22*ctx.canvas.width/1920;
    } else ctx.fillStyle="#faf9ff";
    ctx.fillText(line.text,0,0,1530);
    ctx.restore();
  }
  ctx.restore();

  // A quick translucent diagonal wipe bridges phrases without a white flash.
  if(beat && enter<.7) {
    ctx.save();
    const w=ctx.canvas.width, h=ctx.canvas.height;
    const head=(enter/.7*1.65-.25)*w;
    ctx.fillStyle=gradient(ctx,head-w*.24,0,head,h*.12,[ink[2]+"00",ink[1]+"52",ink[0]+"00"]);
    ctx.fillRect(0,0,w,h);
    ctx.restore();
  }
}
function quantityEnd(words,hero) {
    let end=hero+1;
    if (/[0-9०-९]/.test(words[hero])) {
      if (/^(to|से|–|-)$/i.test(words[end]) && /^[0-9०-९]/.test(words[end+1])) end+=2;
      if (/^(days?|years?|hours?|minutes?|seconds?|km|kg|watts?|kilograms?|percent|million|billion|दिन|साल|वर्ष|घंटे|किलोमीटर|प्रतिशत)[.,।]?$/i.test(words[end])) end++;
    }
  return end;
}

// Keep narration in order, breaking near punctuation without splitting words.
// Allocate time by word count when the voice track has no word timestamps.
function phrases(text, seconds) {
  const tokens = text.split(" ");
  const words = [];
  for (let i=0; i<tokens.length;) {
    const end=quantityEnd(tokens,i);
    words.push(tokens.slice(i,end).join(" "));
    i=end;
  }
  const count = Math.max(1, Math.min(Math.min(words.length, Math.ceil(tokens.length / 7)), Math.floor(seconds / 2)));
  const result = [];
  let start = 0, spoken = 0;
  for (let left = count; left > 0; left--) {
    const target = Math.round((words.length - start) / left);
    let end = start + target;
    if (left > 1) {
      for (const shift of [0, -1, 1, -2, 2]) {
        const cut = end + shift;
        if (cut >= start + 3 && words.length - cut >= 3 * (left - 1) &&
            /[.,;!?।]$/u.test(words[cut - 1])) {
          end = cut;
          break;
        }
      }
    }
    const line=words.slice(start,end).join(" ");
    const from=seconds*spoken/tokens.length;
    spoken+=line.split(" ").length;
    result.push({text:line,from,to:seconds*spoken/tokens.length});
    start = end;
  }
  return result;
}

module.exports={drawKinetic,rowsFor,phrases};
