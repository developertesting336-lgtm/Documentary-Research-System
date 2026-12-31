import React from "react";

const series = (n,draw)=>Array.from({length:n},(_,i)=><g key={i}>{draw(i)}</g>);
function Illustration({id,p,a,b}){
  const ink="#101933", paper="#fff6e5";
  const wave=Math.sin(Math.PI*p);
  switch(id){
    case "village":
      return <g>
        <circle cy={-70-52*p} cx="78" r="76" fill={a}/>
        <path d="M-225 45Q-110 -122 32 0T225 30V120H-225Z" fill={b} opacity=".75" transform={`translate(${22*p-11})`}/>
        <path d="M-235 98Q-30 0 235 100Q80 222 -235 98" fill={ink} stroke={a} strokeWidth="4"/>
        {series(3,i=><g transform={`translate(${(i-1)*134+10-20*p} ${i===1?8:46}) scale(${i===1?1.16:.83})`}>
          <rect x="-56" width="112" height="88" fill={paper}/>
          <path d="M-76 0L0 -65L76 0Z" fill={i===1?a:b} stroke={ink} strokeWidth="5"/>
          <path d="M-15 88V51a15 15 0 0 1 30 0V88" fill={ink}/>
          <rect x="26" y="24" width="18" height="21" fill={a}/>
        </g>)}
        {series(3,i=><path d="M-16 0Q-8 -8 0 0 Q8 -8 16 0" stroke={paper} fill="none" strokeWidth="4" transform={`translate(${-195+100*p+32*i} ${-120-i*21+6*Math.sin(12*p+i)})`}/>)}
      </g>;
    case "sweets":
      return <g>
        <ellipse rx="181" ry="44" cy="36" fill={ink} stroke={paper} strokeWidth="6"/>
        {series(6,i=>{
          const t=Math.min(1,Math.max(0,(p-i*.075)*4));
          return <g opacity={t} transform={`translate(${[-98,0,98,-49,49,0][i]} ${[25,25,25,-52,-52,-127][i]-90*(1-t)**2})`}>
            <circle r="50" fill="#c45c17"/><circle cy="-5" r="46" fill="#ffb633"/>
            {series(9,j=><circle cx={32*Math.sin(j*2.4)} cy={j*7-32} r="4" fill={j%2?paper:"#e47b22"}/>)}
          </g>;
        })}
        <path d="M-180 39 Q0 105 180 39 Q153 153 0 155 Q-153 153 -180 39" fill={b} stroke={paper} strokeWidth="6"/>
        <path d="M-148 93Q0 145 148 93" fill="none" stroke={a} strokeWidth="10"/>
      </g>;
    case "workshop":
      return <g transform="rotate(-28)">
        {series(2,i=><g transform={`translate(${i?116:-75}) rotate(${(i?-1:1)*p*135+i*15})`} fill={i?b:a}>
          {series(12,j=><rect transform={`rotate(${j*30})`} x="-13" y="-110" width="26" height="30" rx="4"/>)}
          <circle r="90"/><circle r="66" fill={ink}/><circle r="22" fill={paper}/>
          {series(6,j=><path d="M0 -65V-22" stroke={i?b:a} strokeWidth="16" transform={`rotate(${j*60})`}/>)}
        </g>)}
      </g>;
    case "broadcast":
      return <g stroke={paper} strokeWidth="7" fill="none">
        <path d="M-90 -184L0 -105L85 -160"/>
        <rect x="-190" y="-116" width="380" height="245" rx="38" fill={b}/>
        <rect x="-163" y="-91" width="246" height="194" rx="29" fill={ink}/>
        {series(3,i=><circle cx="134" cy={i*55-50} r="15" fill={a}/>)}
        {series(3,i=><circle cx="-40" cy="6" r={8+79*((p+i/3)%1)} opacity={1-(p+i/3)%1} stroke={a}/>)}
      </g>;
    case "shield":
      return <g transform={`scale(${.89+.1*wave})`}>
        <path d="M0 -210Q80 -143 182 -142Q190 110 0 209Q-190 110 -182 -142Q-80 -143 0 -210Z" fill={ink} stroke={a} strokeWidth="17"/>
        <path d="M0 -175Q74 -122 150 -118Q155 85 0 173Z" fill={b} opacity=".7"/>
        <path d="M-88 0L-25 64L99 -67" fill="none" stroke={paper} strokeWidth="23" strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset={Math.max(0,1-p*2.4)}/>
      </g>;
    case "languages":
      return <g>
        {series(3,i=><g transform={`translate(${i===1?82:-66} ${(i-1)*110+9*Math.sin(p*6+i)})`}>
          <path d="M-88 -52H88Q121 -52 121 -19V20Q121 52 88 52H-42L-85 85V52Q-121 52 -121 20V-19Q-121 -52 -88 -52" fill={[a,b,ink][i]} stroke={paper} strokeWidth="5"/>
          {series(3,j=><circle cx={45*(j-1)} cy={-8*Math.sin(p*12+j+i)} r="11" fill={i===2?paper:ink}/>)}
        </g>)}
      </g>;
    case "world":
      return <g transform="rotate(-18)">
        <circle r="172" fill={ink} stroke={a} strokeWidth="5"/>
        {series(7,i=><ellipse rx={Math.abs(171*Math.cos((i+p)*Math.PI/7))} ry="171" fill="none" stroke={a} opacity=".55" strokeWidth="2"/>)}
        {series(5,i=><path d={`M${-Math.sqrt(171**2-((i-2)*55)**2)} ${(i-2)*55} h${2*Math.sqrt(171**2-((i-2)*55)**2)}`} stroke={a} strokeWidth="2"/>)}
        <ellipse rx="231" ry="67" stroke={paper} strokeWidth="4" fill="none"/>
        <circle cx={231*Math.cos(6.28*p)} cy={67*Math.sin(6.28*p)} r="13" fill={b}/>
      </g>;
    case "tunnel":
      return series(22,i=>{
        const z=(i/22+p*1.6)%1;
        return <rect x="-180" y="-180" width="360" height="360" rx="46" fill="none" stroke={i%2?a:b} strokeWidth="6" opacity={Math.sin(z*Math.PI)} transform={`rotate(${z*105}) scale(${z*z*1.18})`}/>;
      });
    case "snack":
      return <g transform="rotate(-12)">
        {["#df8734","#552439","#ffa54d"].map((c,i)=><g key={c} transform={`translate(0 ${(1-i)*(42+50*wave)})`}>
          <ellipse rx="168" ry="60" cy="16" fill={c}/>
          <ellipse rx="168" ry="60" fill={["#ffd27e","#863e49","#ca6724"][i]} stroke={i===1?"#552439":"#ffdc93"} strokeWidth="6"/>
          {series(12,j=><ellipse cx={107*Math.sin(j*4)} cy={32*Math.cos(j*3)} rx="7" ry="4" fill="#fff2cf" opacity=".4"/>)}
        </g>)}
      </g>;
    case "cake":
      return <g>
        <ellipse cy="136" rx="204" ry="42" fill={b}/>
        <rect x="-161" y="-40" width="322" height="179" rx="32" fill="#ffad97"/>
        <path d="M-161 65H161" stroke={paper} strokeWidth="22"/>
        <rect x="-162" y="-57" width="324" height="72" rx="28" fill={paper}/>
        {series(7,i=><rect x={-160+i*46} width="43" y="-18" height={i%2?65:39} rx="20" fill={paper}/>)}
        {series(3,i=><g transform={`translate(${(i-1)*80} -60)`}><rect x="-10" width="20" height="78" y="-78" fill={a}/><ellipse cy="-104" rx="14" ry={18+4*Math.sin(p*34+i)} fill="#ffcb54"/></g>)}
      </g>;
    case "phone":
      return <g transform={`rotate(${12-22*p})`}>
        <rect x="-112" y="-201" width="224" height="402" rx="39" fill={ink} stroke={paper} strokeWidth="7"/>
        {series(9,i=><rect x="-92" y={-136+i*34} width={120+60*Math.sin(p*5+i*.35)} height="28" rx="14" fill={i%2?a:b}/>)}
        <rect x="-33" y="-179" width="66" height="9" rx="5" fill={paper}/>
      </g>;
    case "film":
      return <g transform="rotate(-14)">
        <rect x="-223" y="-124" width="446" height="248" fill={ink} stroke={paper} strokeWidth="3"/>
        {series(13,i=>[-112,94].map(y=><rect key={y} x={-215+i*32+25*p} y={y} width="16" height="16" rx="3" fill={paper}/>))}
        <rect x="-185" y="-80" width="370" height="160" fill={a}/>
        <path d="M-30 -49 L50 0 -30 49Z" fill={ink}/>
      </g>;
    case "pages":
      return series(3,i=><g transform={`rotate(${(i-1)*(8+16*wave)} 0 158)`}>
        <rect x="-124" y="-170" width="248" height="340" rx="6" fill={paper} stroke={ink} strokeWidth="5"/>
        <rect x="-103" y="-147" width="206" height="160" fill={ink}/>
        <circle cy="-67" r={29+21*wave} fill={a}/>
        {series(18,j=><path d="M0 -56V-72" transform={`translate(0 -67) rotate(${20*j+70*p})`} stroke={paper} strokeWidth="3"/>)}
        <path d="M-103 35h80v110h-80zM-8 35h111v110H-8z" fill={b} stroke={ink} strokeWidth="4"/>
      </g>);
    default:return null;
  }
}
export function ShotArt({id,side,p,palette,camera}){
  const opacity=Math.min(1,p*9,(1-p)*9);
  const zoom=/out|pull/i.test(camera)?1-p:p;
  return <svg viewBox="-260 -260 520 520" style={{position:"absolute",width:"42%",top:"13%",[side]:"4%",opacity,
    filter:"drop-shadow(0 18px 20px #05081977)",transform:`translateY(${(1-opacity)*32}px) scale(${.88+.1*zoom})`}}>
    <Illustration id={id} p={p} a={palette.accent} b={palette.secondary}/>
  </svg>;
}
