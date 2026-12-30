import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Small studio-scale dioramas. Each owns its materials and geometries.
export function buildModel(kind, accent, secondary) {
  const group = new T.Group();
  const ink = "#19243d", ivory = "#fff3da", gold = "#ffb844", blue = "#63cfee";
  const materials = new Map();
  function add(geo, color, x = 0, y = 0, z = 0) {
    if (!materials.has(color)) materials.set(color, new T.MeshPhongMaterial({
      color, shininess: color === gold ? 70 : 28, specular: 0x555555,
      emissive: new T.Color(color).multiplyScalar(0.08),
    }));
    const mesh = new T.Mesh(geo, materials.get(color));
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  const box = (w,h,d,c,x,y,z,r=0) => add(r ? new RoundedBoxGeometry(w,h,d,1,r) :
    new T.BoxGeometry(w,h,d),c,x,y,z);
  const tube = (top,bottom,h,c,x,y,z) => add(new T.CylinderGeometry(top,bottom,h,32),c,x,y,z);
  const ball = (r,c,x,y,z) => add(new T.SphereGeometry(r,32,20),c,x,y,z);
  const hoop = (r,d,c,x,y,z) => add(new T.TorusGeometry(r,d,8,64),c,x,y,z);
  switch (kind) {
    case "stadium":
    case "formation":
    case "pitch":
    case "running":
    case "delivery": {
      const arena = kind === "stadium";
      const field = kind === "formation" || arena;
      group.rotation.x = field ? .79 : .62;
      tube(1.36,1.32,.13,"#164e48",0,-.1,0);
      tube(1.32,1.32,.05,"#349461",0,-.02,0);
      hoop(1.22,.013,ivory,0,.02,0).rotation.x=Math.PI/2;
      const length = field ? .86 : 2.06;
      box(field ? .24:.52,.04,length,"#d7aa6e",0,.03,0);
      for (const s of [-1,1]) {
        box(field ? .31:.76,.012,.024,ivory,0,.06,s*length*.39);
        if (!field) for (const x of [-.09,0,.09])
          tube(.016,.016,.22,ivory,x,.16,s*.94);
      }
      if (arena) {
        for (let j=0;j<3;j++)
          hoop(1.31+j*.063,.052,[blue,ink,ivory][j],0,.09+j*.095,0).rotation.x=Math.PI/2;
        for (const x of [-1,1]) for(const z of [-.82,.82]) {
          tube(.02,.03,.64,ink,x,.35,z);
          box(.33,.19,.055,ivory,x,.69,z);
          box(.34,.028,.06,blue,x,.69,z);
        }
      }
      if (kind === "formation") {
        const spots = [[0,.56],[0,-.62],[-.35,.47],[.37,.58],[-.76,.23],[.71,-.12],
          [-.61,-.51],[.55,-.69],[.87,.59],[-.84,.69],[-.18,-1.04]];
        const markers = spots.map(([x,z],i)=>tube(.078,.078,.085,i===0?gold:ivory,x,.12,z));
        group.userData.pose = u => markers.forEach((m,i) => {
          const s = .18 + .82*T.MathUtils.smoothstep(u, i*.044, i*.044+.25);
          m.scale.setScalar(s);
        });
      }
      if (kind === "running") {
        const runners = [-1,1].map(s => tube(.115,.12,.15,s===1?gold:blue,s*.22,.14,0));
        group.userData.pose = u => runners.forEach((m,i) => {
          m.position.z = (i?1:-1)*.9*(1-2*T.MathUtils.smoothstep(u,.12,.88));
        });
      }
      if (kind === "delivery") {
        const path = t => new T.Vector3(.17*(1-t),.125+(t<.64? .86*(1-(t/.64)**2):.24*Math.sin((t-.64)*6)),1.1-2*t);
        const b = ball(.095,"#ef223e",0,0,0);
        const dots = Array.from({length:23},(_,i)=>ball(.023,ivory,...path(i/23).toArray()));
        group.userData.pose = u => {
          const t = T.MathUtils.smoothstep(u,.1,.88);
          b.position.copy(path(t));
          dots.forEach((m,i)=>{m.visible=i/23<t;});
        };
      }
      break;
    }
    case "bat": {
      const blade = box(.5,1.67,.21,"#f2bf7d",0,-.41,0,.085);
      const grip = tube(.087,.085,.95,ink,0,.87,0);
      const stripe = box(.49,.25,.225,accent,0,.15,0,.03);
      const tape = tube(.096,.096,.11,gold,0,1.22,0);
      const b = ball(.177,"#e72940",0,0,0);
      const seam = hoop(.176,.009,ivory,0,0,0);
      group.userData.pose = u => {
        const t = T.MathUtils.smoothstep(u,.22,.74);
        const a = .64-t*1.19;
        for (const [m,y] of [[blade,-.41],[grip,.87],[stripe,.15],[tape,1.22]]) {
          m.rotation.z=a;
          m.position.set(-y*Math.sin(a),y*Math.cos(a),0);
        }
        const f = Math.abs(u-.47);
        b.position.set(.11+2.56*f,-.67+3.4*f*f,.28);
        seam.position.copy(b.position);
        seam.rotation.y=u*7;
      };
      break;
    }
    case "overs": {
      box(2.58,1.3,.22,ink,0,0,0,.1);
      box(2.19,.027,.04,blue,0,.38,.12);
      const balls = Array.from({length:6},(_,i)=>{
        const x = (i-2.5)*.38;
        hoop(.15,.014,ivory,x,0,.13);
        return ball(.126,accent,x,0,.14);
      });
      const bar = box(2.19,.056,.05,gold,0,-.37,.13);
      group.userData.pose = u => {
        const t = T.MathUtils.smoothstep(u,.04,.9);
        balls.forEach((b,i)=>b.scale.setScalar(.01+.99*T.MathUtils.smoothstep(t*6,i,i+1)));
        bar.scale.x=t;
        bar.position.x=(t-1)*1.095;
      };
      break;
    }
    case "archive": {
      box(1.88,2.14,.06,"#edc68a",0,0,0);
      for (const s of [-1,1]) {
        tube(.13,.13,2.16,"#c18243",0,s*1.05,0).rotation.z=Math.PI/2;
        box(.03,1.79,.02,"#983e29",s*.8,0,.035);
      }
      const lines = Array.from({length:8},(_,i)=>box(i%3?1.26:.84,.052,.02,"#7e452f",0,.74-i*.18,.04));
      tube(.24,.24,.09,"#ad2532",.39,-.59,.09).rotation.x=Math.PI/2;
      group.userData.pose = u => lines.forEach((m,i)=>{m.scale.x=.01+.99*T.MathUtils.smoothstep(u,i*.07,.3+i*.07);});
      break;
    }
    case "satellite": {
      const metal="#b7cee6";
      box(.59,.65,.6,gold,0,0,0,.05);
      for(const y of [-.29,.29]) box(.62,.055,.63,metal,0,y,0);
      box(.45,.34,.06,ink,0,0,.3,.02);
      for(const r of [.165,.112,.073]) {
        const lens=tube(r,r,.052,r===.112?metal:"#11233e",0,0,.51-r);
        lens.rotation.x=Math.PI/2;
      }
      ball(.027,blue,-.023,.022,.48);
      box(.9,.06,.08,metal,0,0,0);
      const hinges=[];
      for(const sign of [-1,1]){
        const hinge=new T.Group();
        hinge.position.x=sign*.39;
        group.add(hinge);
        hinges.push({sign,hinge});
        hinge.add(box(.98,.76,.035,metal,sign*.49,0,0));
        for(let i=0;i<4;i++)for(let j=0;j<4;j++){
          const x=sign*(.133+i*.238);
          hinge.add(box(.225,.17,.018,(i+j)%2?"#193f7f":"#215296",x,(j-1.5)*.181,.027));
        }
        for(let i=0;i<8;i++)hinge.add(box(.005,.72,.005,"#72a5e2",sign*(.07+i*.119),0,.039));
      }
      tube(.38,.07,.19,ivory,0,.455,0);
      tube(.018,.018,.3,ink,0,.61,0);
      ball(.048,accent,0,.76,0);
      for(const x of [-.21,.21]){
        tube(.009,.009,.46,metal,x,-.53,0);
        ball(.018,ivory,x,-.76,0);
      }
      group.rotation.z=.32;
      group.userData.pose=u=>{
        const open=T.MathUtils.smoothstep(u,.08,.72);
        for(const {hinge,sign} of hinges) hinge.rotation.y=sign*1.47*(1-open);
        group.rotation.x=.15*Math.cos(u*Math.PI);
      };
      break;
    }
    case "circuit": {
      const nodes=[];
      box(.64,.64,.38,ink,0,0,0,.09);
      box(.45,.45,.39,blue,0,0,0,.05);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4, x=Math.cos(a), y=Math.sin(a);
        box(.86,.036,.04,ivory,.76*x,.76*y,0).rotation.z=a;
        nodes.push(ball(.145,i%2?accent:gold,1.22*x,1.22*y,0));
      }
      group.userData.pose=u=>nodes.forEach((n,i)=>n.scale.setScalar(.78+.3*Math.sin(8*u+i)));
      break;
    }
    case "bank":
      for (const x of [-.87,-.29,.29,.87]) tube(.15,.17,1.32,ivory,x,0,0);
      box(2.41,.2,.92,ink,0,-.76,0);
      box(2.22,.18,.8,gold,0,.74,0);
      add(new T.ConeGeometry(1.8,.57,4,1,false,Math.PI/4),blue,0,1.1,0).scale.z=.42;
      break;
    case "mountains":
      for(const [x,y,z] of [[-.76,.75,.21],[.57,1,.16],[-.16,1.29,-.27]]) {
        add(new T.ConeGeometry(.82,1.64*y,6),"#498099",x,.82*y-1,z);
        add(new T.ConeGeometry(.267,.52*y,6),ivory,x,1.38*y-.99,z);
      }
      break;
    case "cell":
      ball(.54,accent,0,0,0);
      for(let i=0;i<16;i++) ball(.135,blue,1.05*Math.cos(i*Math.PI/8),1.05*Math.sin(i*Math.PI/8),.16*Math.sin(i));
      hoop(1.24,.045,ivory,0,0,0);
      break;
    case "skyline":
      box(2.78,.16,1.2,ink,0,-.94,0);
      for(let i=0;i<5;i++) {
        const h=[1.3,1.7,2.17,1.25,1.59][i];
        box(.42,h,.65,i%2?secondary:blue,i*.5-1,h/2-.86,0,.04);
      }
      break;
    case "wicket":
      tube(1.24,1.32,.14,"#20715d",0,-1,0);
      box(1.96,.02,.76,"#c8945d",0,-.92,0);
      for (const x of [-.42,0,.42]) {
        tube(.058,.058,1.98,ivory,x,.06,0);
        for (const y of [.62,.74]) tube(.061,.061,.05,accent,x,y,0);
      }
      for (const x of [-.21,.21]) tube(.042,.042,.41,gold,x,1.09,0).rotation.z=Math.PI/2;
      ball(.34,"#bc102d",.65,-.56,.6);
      for (const r of [.329,.34]) hoop(r,.011,ivory,.65,-.56,.6).rotation.y=1.07;
      break;
    case "cup":
      tube(.62,.69,.33,ink,0,-1,0);
      box(.52,.16,.09,gold,0,-1,.645);
      tube(.18,.52,.28,gold,0,-.71,0);
      tube(.11,.15,.55,gold,0,-.38,0);
      for (const side of [-1,1]) hoop(.37,.053,gold,side*.65,.55,0).scale.y=1.18;
      tube(.83,.22,.99,gold,0,.35,0);
      tube(.82,.82,.04,"#ae6015",0,.86,0);
      hoop(.83,.047,gold,0,.89,0).rotation.x=Math.PI/2;
      break;
    case "planet":
      ball(.86,"#df9862",0,0,0);
      for (let i=-4;i<=4;i++) {
        const y=i*.16;
        tube(Math.sqrt(.75-(y+.03)**2),Math.sqrt(.75-(y-.03)**2),.06,
          i%2 ? "#ffc68f" : "#b87056",0,y,0);
      }
      for (const r of [1.08,1.16,1.22,1.33,1.4,1.48])
        hoop(r,.024,ivory,0,0,0).rotation.x=Math.PI/2;
      group.rotation.z=.32;
      ball(.13,blue,1.04,.77,-.18);
      break;
    case "rocket":
      tube(.35,.35,1.55,ivory,0,0,0);
      tube(0,.35,.58,accent,0,1.065,0);
      tube(.24,.32,.24,ink,0,-.88,0);
      tube(.2,.015,.54,gold,0,-1.25,0);
      for (const x of [-.38,.38]) tube(0,.19,.72,accent,x,-.49,0);
      ball(.17,ink,0,.32,.295);
      hoop(.17,.025,blue,0,.32,.363);
      group.rotation.z=-.36;
      break;
    case "books":
      for (let i=0;i<5;i++) {
        const x=Math.sin(i*2)*.17, y=i*.39-.8;
        box(1.82,.28,1.22,ivory,x,y,0);
        const c=[accent,ink,"#268172",secondary,"#a53e31"][i];
        for (const dy of [-.16,.16]) box(1.93,.065,1.3,c,x,y+dy,0,.025);
        box(.18,.38,1.3,c,x-.89,y,0,.07);
        box(.16,.04,.44,gold,x+.53,y+.14,.54);
      }
      break;
    case "temple":
      for (let i=0;i<3;i++) box(2.5-i*.18,.14,1.7-i*.15,"#ce9366",0,-1+i*.14,0);
      for (const z of [-.5,.5]) for (const x of [-.84,-.28,.28,.84]) {
        tube(.115,.15,1.19,ivory,x,0,z);
        for (const y of [-.59,.59]) box(.36,.14,.36,"#dda16a",x,y,z);
      }
      box(2.38,.19,1.62,ivory,0,.74,0);
      add(new T.ConeGeometry(1.72,.56,4,1,false,Math.PI/4),"#b65d3e",0,1.1,0).scale.z=.71;
      break;
    case "dna":
      for (let i=0;i<18;i++) {
        const a=i*.49, y=(i-8.5)*.14;
        for (const s of [-1,1]) ball(.096,s>0 ? accent : blue,s*.57*Math.cos(a),y,s*.57*Math.sin(a));
        box(1.12,.042,.042,ivory,0,y,0).rotation.y=-a;
      }
      group.rotation.z=-.38;
      break;
    case "forest":
      tube(1.26,1,.42,"#80614c",0,-.88,0);
      tube(1.28,1.28,.09,"#6baf84",0,-.64,0);
      for (const [x,z,h] of [[0,-.44,1.8],[-.68,0,1.3],[.62,.15,1.42],[-.15,.56,.91]]) {
        tube(.06,.09,.55,"#884828",x,-.4,z);
        for(let j=0;j<3;j++) tube(0,.34*h*(1-j*.18),.54*h,
          ["#13584e","#248060","#67b76e"][j],x,-.34+h*(.22+j*.21),z);
      }
      break;
    case "coins":
      for (const [x,z,n] of [[-.65,.28,4],[0,-.47,10],[.69,.4,7]])
        for (let i=0;i<n;i++) {
          tube(.48,.48,.175,gold,x,i*.19-.91,z);
          hoop(.44,.012,ivory,x,i*.19-.82,z).rotation.x=Math.PI/2;
        }
      break;
    case "city":
      for (const [x,z,h] of [[-.75,0,1.65],[0,-.46,2.54],[.7,.12,1.89],[-.12,.55,1.23]]) {
        box(.62,h,.66,ink,x,h/2-1.14,z);
        for (let i=.14;i<h-.05;i+=.19) box(.51,.054,.675,i<1 ? blue : gold,x,i-1.14,z);
      }
      break;
    case "server":
      for (let i=-2;i<3;i++) {
        box(1.97,.37,1.35,ink,0,i*.44,0,.07);
        for(let j=0;j<7;j++) box(.064,.18,.04,blue,j*.13-.78,i*.44,.68);
        for(const x of [.49,.73]) ball(.055,x>.5 ? accent : "#74ffb3",x,i*.44,.68);
      }
      break;
    case "chip":
      box(1.9,1.9,.4,ink,0,0,0,.12);
      box(1.31,1.31,.12,secondary,0,0,.24,.06);
      for (const side of [-1,1]) for(let i=-3;i<=3;i++) {
        box(.33,.09,.12,gold,1.08*side,i*.23,0);
        box(.09,.33,.12,gold,i*.23,1.08*side,0);
      }
      for (let i=-1;i<=1;i++) for(let j=-1;j<=1;j++)
        box(.33,.33,.09,i===j ? accent : ink,i*.39,j*.39,.33,.03);
      break;
  }
  return group;
}
