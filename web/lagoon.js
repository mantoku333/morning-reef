async function lagoon(state){
const capture=window.__REEF_CAPTURE__ === true;
const residents=state.fish.length;
const first=state.history[0];
document.querySelector('#stats').textContent='DAY '+String(state.day).padStart(3,'0')+'   /   '+residents+' 匹   /   水草 '+state.plants+' 株';
document.querySelector('#journal').textContent=first[0]+'　'+first[1];
const T=THREE,$=sel=>document.querySelector(sel),canvas=$('canvas'),gl=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:"high-performance"});
const gpu=gl.getContext(),ex=gpu.getExtension('WEBGL_debug_renderer_info');
const lightMode=!capture&&((ex&&/swiftshader|llvmpipe|software|basic render/i.test(gpu.getParameter(ex.UNMASKED_RENDERER_WEBGL)))||(/Android|iPhone/i.test(navigator.userAgent)));
const {PI,sin,cos,sqrt,pow,abs,min,max,exp}=Math,TAU=2*PI,V=(...a)=>new T.Vector3(...a),sat=x=>min(1,max(0,x)),blend=(a,b,k)=>a+(b-a)*k;
let seed=2924331;const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647),rand=(a,b)=>blend(a,b,rnd()),pick=a=>a[Math.floor(rnd()*a.length)];
const world=new T.Scene(),cam=new T.PerspectiveCamera(43,1,.09,95);
const uniforms={time:{value:0},sunset:{value:0},night:{value:0},pixel:{value:1}};
await Promise.all(['waves','grain'].map(async(key,i)=>{
const tex=await new T.TextureLoader().loadAsync(i?'@NOI@':'@CAU@');tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=2;uniforms[key]={value:tex};
}));
const base=`
uniform float time,sunset,night,pixel;
uniform sampler2D grain,waves;
float sat(float f){return clamp(f,0.,1.);}
float sq(float x){return x*x;}
vec3 pal(vec3 a,vec3 b,vec3 c){return mix(mix(a,b,sunset),c,night);}
vec3 topLight(){return pal(vec3(.74,1.,1.),vec3(1.,.65,.32),vec3(.21,.59,1.));}
vec3 deep(){return pal(vec3(.009,.109,.228),vec3(.068,.058,.193),vec3(.016,.021,.095));}
vec3 shallow(){return pal(vec3(.055,.73,.811),vec3(.895,.418,.33),vec3(.044,.267,.49));}
float noise1(vec2 p){return texture2D(grain,p).x;}
float caustic(vec3 p){
 vec2 uv=(p.xz+p.y*vec2(.43,-.25))*.141;
 vec2 d=texture2D(grain,uv*.5+time*vec2(.009,-.018)).zy-.5;
 vec2 w=texture2D(grain,uv*.8-time*vec2(.021,.011)).rb-.5;
 vec2 v=uv+d*.063+w*.03;
 float f=texture2D(waves,v+time*.014).x;
 float g=texture2D(waves,v*.91-time*vec2(.018,.013)).x;
 return (f*f+g*g)*.95+g*f*.5;
}
float beams(vec3 d){
 vec2 p=vec2((d.x+.085)/(1.0-d.y*1.36),d.y*.071);
 float a=texture2D(grain,p*.74+vec2(.25,.008*time)).z;
 float b=texture2D(grain,p*1.13+vec2(-.006*time,.3)).x;
 float c=texture2D(grain,p*3.7+.01*time).y;
 return max(0.,.82*a+.5*b+.21*c-.43);
}
vec3 water(vec3 dir){
 float h=smoothstep(-.27,.42,dir.y);
 vec3 col=mix(deep(),shallow(),h*.84);
 float f=exp(-sq((dir.x+.19-dir.y*.52)*2.18));
 col+=topLight()*(.08+f*.41)*pow(h,2.);
 col+=topLight()*(beams(dir)*(.1+f*.48)*(.06+.94*h));
 return col;
}
vec3 foggy(vec3 rgb,vec3 p){
 vec3 dir=p-cameraPosition;float z=length(dir);
 float d=max(0.,z-8.);
 vec3 fog=water(dir/z)*(1.-.48*(1.-smoothstep(-3.,1.,p.y))*(1.-smoothstep(7.,25.,d)));
 vec3 tr=exp(-vec3(.172,.098,.076)*d*(.4+smoothstep(1.,11.,d)));
 return mix(fog,rgb,tr);
}
`;
function mat(vs,fs,opts={},more={}){return new T.ShaderMaterial({uniforms:{...uniforms,...more},vertexShader:vs,fragmentShader:base+fs,...opts})}
function put(mesh){world.add(mesh);return mesh}
let sky=put(new T.Mesh(new T.SphereGeometry(72,36,22),mat(`
varying vec3 look;
void main(){look=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,`
varying vec3 look;
void main(){
 vec3 rd=normalize(look);vec3 rgb=water(rd);
 float y=max(.035,rd.y);
 vec2 p=rd.xz/y*.245;
 vec2 ripple=texture2D(grain,p*vec2(.52,.92)+vec2(.008*time,-.017*time)).rg-.5;
 vec2 drift=texture2D(grain,p*.34+vec2(-.016*time,.007*time)).zy-.5;
 vec3 n=texture2D(grain,p+drift*.071+time*.01).xyz-.5;
 vec2 small=texture2D(grain,p*vec2(2.,3.)-.017*time+ripple*.052).rg-.5;
 float wave=n.x*.42+n.y*.16+n.z*.17+ripple.x*.41+small.y*.19+drift.x*.45;
 float sun=exp(-sq((rd.x+.1+.14*ripple.y)*5.)-sq((rd.y-.42+wave*.16)*7.));
 vec3 surface=mix(shallow()*.42,shallow()*1.25+topLight()*.14,smoothstep(-.25,.18,wave));
 float spec=smoothstep(.145,.43,wave+.27*sun);
 surface+=topLight()*(sun*.72+spec*(.39+sun*1.25));
 float fade=smoothstep(.181,.42,rd.y+wave*.071);
 rgb=mix(rgb,surface,fade*.94);
 rgb+=topLight()*(.25*sun+.32*exp(-sq((rd.x+.1)*8.)-sq((rd.y-.394)*14.)));
 gl_FragColor=vec4(rgb,1.);
}`,{side:T.BackSide,depthWrite:false})));
sky.renderOrder=-500;sky.frustumCulled=false;
const rgb=c=>[(c>>16)/255,((c>>8)&255)/255,(c&255)/255],mul=(c,k)=>c.map(a=>a*k),mix=(a,b,f)=>a.map((v,i)=>blend(v,b[i],f));
function geo(p,idx,attr){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);
 for(let k in attr)g.setAttribute(k,new T.Float32BufferAttribute(attr[k],attr[k].length*3/p.length));
 g.computeVertexNormals();return g
}
let coords=[],cols=[],index=[],props=[];
function flush(){
 if(!index.length)return;let g=geo(coords,index,{shade:cols,info:props});
 put(new T.Mesh(g,reefMat));coords=[];cols=[];index=[];props=[];
}
function point(x,y,z,c,kind,sway=0,glow=0){
 coords.push(x,y,z);cols.push(...c);props.push(kind,sway,glow)
}
function grid(n,m,fun,loop=true){
 let start=coords.length/3;
 for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
 fun(i/(loop?n:n-1),j/m);
 if(j&&(loop||i<n-1)){
 let a=start+(j-1)*n+i,b=start+(j-1)*n+(i+1)%n;index.push(a,a+n,b,b,a+n,b+n)
 }}
 if(coords.length>330000)flush()
}
const reefMat=mat(`
attribute vec3 shade,info;varying vec3 P,N,C,K;
uniform float time;
void main(){P=position;C=shade;K=info;
 P.x+=info.y*(.49*sin(time*1.2+position.x*.8+position.z)+.43*sin(.79*time+position.z));
 P.z+=.54*info.y*cos(.92*time+position.x*.63);N=normal;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,`
varying vec3 P,N,C,K;
void main(){
 vec3 n=normalize(N),eye=normalize(cameraPosition-P);if(dot(n,eye)<0.)n=-n;
 vec2 uv=vec2(P.x+.53*P.z,P.y+.78*P.z);
 vec3 tex=texture2D(grain,uv*.62).rgb-.5;
 vec3 tex2=texture2D(grain,uv*2.9).rgb-.5;
 float rock=1.-step(.5,K.x);
 n=normalize(n+tex*mix(.42,1.25,rock)+tex2*.32);
 vec3 L=normalize(vec3(-.48,1.,.35));
 float light=sat(dot(n,L));
 float ca=caustic(P);
 float rim=pow(1.-sat(dot(eye,n)),3.);
 float detail=1.+dot(tex+tex2,vec3(.28,.22,.09))*(.68+.62*rock);
 vec3 color=C*max(.35,detail);
 vec3 diff=vec3(.33,.45,.68)*(.8+.2*n.y)+vec3(1.1,.97,.76)*light;
 diff*=pal(vec3(1.),vec3(1.11,.73,.75),vec3(.207,.35,.67));
 vec3 col=diff*color+topLight()*(ca*.63*light*(color+.19)+rim*(.04+.13*light));
 col+=K.z*color*(.24+night*1.5)+K.z*vec3(.08,.35,.85)*night;
 col+=K.z*.05;
 gl_FragColor=vec4(foggy(col,P),1.);
}`,{side:T.DoubleSide});
function sandHeight(x,z){return -2.83+.104*sin(x*.88+z*.48)+.071*cos(z*1.45+x*.91)+.06*cos(x*1.76-z*.42)}
let floor=new T.PlaneGeometry(58,45,85,72);floor.rotateX(-PI/2);floor.translate(0,0,-13);
let pos=floor.attributes.position;
for(let i=0;i<pos.count;i++)pos.setY(i,sandHeight(pos.getX(i),pos.getZ(i)));
let rocks=[],shadow=document.createElement('canvas');shadow.width=shadow.height=768;
let ctx=shadow.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,768,768);
function spot(x,z,w,h,k){
 ctx.save();ctx.translate((x+16)*24,(z+16)*24);ctx.scale(w*24,h*24);let g=ctx.createRadialGradient(0,0,.18,0,0,1);
 g.addColorStop(0,'rgba(0,0,0,'+k+')');g.addColorStop(.62,'rgba(0,0,0,'+k*.58+')');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
}
let occlusion=new T.CanvasTexture(shadow);occlusion.flipY=false;
put(new T.Mesh(floor,mat(`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,`
varying vec3 P;uniform sampler2D ao;
void main(){
 vec2 v=P.xz;vec3 n=texture2D(grain,v*.13).xyz;
 float s=texture2D(ao,v/32.+.5).r;
 float lines=sin(v.y*17.+v.x*2.4+5.*n.x+3.*sin(v.x*1.42)+n.z);
 float speck=texture2D(grain,v*1.1).g-.5;
 float cloud=noise1(v*.05);
 float c=caustic(P);
 float level=(.93+.12*n.y+.038*lines+speck*.35);
 vec3 bg=pal(vec3(.118,.32,.412),vec3(.22,.16,.31),vec3(.04,.086,.19));
 vec3 lit=pal(vec3(.89,.903,.73),vec3(.98,.659,.39),vec3(.08,.29,.51));
 vec3 col=mix(bg,lit,s*(.63+.37*cloud))*level;
 col+=topLight()*(.62*c+.055*lines)*s;
 gl_FragColor=vec4(foggy(col,P),1.);
}`,{}, {ao:{value:occlusion}})));
function boulder(x,y,z,w,h,d,tiny=false){
 let a=rand(0,9),base=pick([0x26395a,0x273951,0x234764,0x375766,0x25505c]);
 let top=rgb(pick([0x589583,0x469385,0x54557b,0x508093]));
 if(!tiny){rocks.push({x,y,z,w,h,d});spot(x+.33*h,z-.22*h,w*1.86,d*1.66,.96)}
 else spot(x,z,w*1.42,d*1.6,.68);
 grid(tiny?5:z<-5?10:17,tiny?3:z<-5?6:11,(u,v)=>{
 let t=u*TAU,f=(v-.5)*PI,dx=cos(t)*cos(f),dy=sin(f),dz=sin(t)*cos(f);
 let q=1+.124*sin(dx*5+dz*4+a)*cos(dy*7+a)+.083*cos(dx*10-dz*6+dy*3+a)+.043*sin(dx*17+dy*13+dz*19);
 let c=tiny?rgb(0xd2b58f):mix(rgb(base),top,sat((dy-.28)*1.42)*(.52+cos(u*31+a)*.28));
 point(x+w*dx*q,y+h*dy*q,z+d*dz*q,mul(c,(.72+.37*dy)*rand(.87,1.12)),0)
 })
}
for(let s of [-1,1]){
 for(let i=0;i<19;i++){
 let z=rand(-16,-4),x=s*(rand(6,14)+sin(z)),h=rand(1.5,4.8);
 boulder(x,-3,z,rand(1.6,3),h,rand(1,3))
 }
 for(let [x,z,w,h] of [[6.4,-2,2.8,2.8],[5.2,-.3,1.98,1.49],[4.55,1.4,1.62,1.23],[3.17,2.1,1.27,.72],[2.44,3.8,1,.54],[5,3.72,1.76,1.3],[6,4.36,2,2.1],[8.5,1.5,2.5,3.2],[3.9,-3.7,1.41,1.2],[3.62,-7,1.41,1.07]]){
 boulder(x*s,-2.88,z,w,h*rand(.8,1.18),w*rand(.7,1.04))
 }
}
for(let i=0;i<180;i++){let x=rand(-6,6),z=rand(-6,4),w=.012+pow(rnd(),4)*.15*sat(abs(x)/2.5);boulder(x,sandHeight(x,z),z,w,w*.62,w*.9,true)}

function stalk(start,end,ra,rb,c1,c2,flex=0,glow=0){
 const dir=end.clone().sub(start).normalize(),e=V(dir.y,-dir.x,0).normalize(),f=V().crossVectors(dir,e);
 grid(lightMode?4:5,lightMode?2:4,(u,v)=>{
 let h=v===1?1:v===.75?.93:v*(lightMode?1.72:1.49),t=u*TAU,w=v===1?.002:v===.75?rb*.74:blend(ra,rb,v*1.78);
 let pt=start.clone().lerp(end,h).addScaledVector(e,w*cos(t)).addScaledVector(f,w*sin(t));
 point(pt.x,pt.y,pt.z,mix(c1,c2,v),1,flex*v,glow*v*v);
 })
}
function branch(x,y,z,size,tone,scale=1){
 const low=rgb(tone),light=mix(low,rgb(0xffdfbf),.73);
 function grow(p,d,len,w,depth){
 let q=p.clone().addScaledVector(d,len);
 let a=depth==3?.33:depth==2?.72:depth==1?.93:1;
 let end=depth===0?light:mul(low,a+.32);
 stalk(p,q.clone().addScaledVector(d,.65*w),w,depth?w*.79:w*.92,mul(low,a),end,0,depth?0:.38);
 if(!depth)return;
 for(let i=0;i<((z<-.5||scale===0)&&depth===1?2:3);i++){
 let angle=i*2.1+rand(-.81,.81)+.82*d.x,amp=rand(.47,1.2);
 let dir=d.clone().multiplyScalar(.78).add(V(cos(angle)*amp,rand(.13,.65),sin(angle)*amp*.72)).normalize();
 grow(p.clone().lerp(q,i===0?1:rand(.52,.95)),dir,len*rand(.56,.98),w*.69,depth-1)
 }}
 for(let i=0;i<7;i++){
 let dir=V((i-3)*.45,rand(.68,1),rand(-.84,.84)).normalize();
 grow(V(x,y,z),dir,size*rand(.31,.51),size*.057,scale===1?3:2)
 }}
function cup(x,y,z,h,w,c){
 let a=rand(-.33,.33),b=rand(-.24,.24),phase=rnd()*5;
 grid(lightMode?11:19,13,(u,v)=>{
 let j=Math.round(v*13),t=u*TAU, r=[.68,.79,.93,1,1.04,1.09,1.1,1.12,1.16,1.1,.96,.88,.73,.001][j]*w;
 let f=[0,.22,.41,.57,.68,.82,.89,.96,.997,1,.98,.89,.61,.39][j];
 let shade=[.25,.4,.58,.73,.87,.91,.95,1,1.05,1.14,1,.51,.24,.035][j];
 let k=.04*cos(t*3+phase);r*=1+k;
 let rim=j>=8&&j<=10;
 point(x+a*f*h+cos(t)*r,y+h*f+k*w*2,z+b*f*h+sin(t)*r,mul(mix(rgb(c),rgb(0xffbded),rim?.59:.07),shade),1,0,rim?.25:0)
 })}
function flower(x,y,z,w,h,c,tips,n=100){
 for(let i=0;i<n;i++){
 let a=i*2.401,rad=sqrt((i+.5)/n),dx=cos(a)*w*rad,dz=sin(a)*w*rad;
 let hi=h*(1-.43*rad*rad)*rand(.68,1.19),b=rand(-.1,.1),ww=w*rand(.023,.065);
 grid(lightMode?4:5,lightMode?6:8,(u,v)=>{
 let t=u*TAU,f=[0,.24,.5,.72,.83,.92,.975,.995,1][Math.round(v*8)],r=ww*[1.2,1,.83,.63,.81,1.18,.97,.58,.04][Math.round(v*8)];
 point(x+dx*(.68+f*.32)+r*cos(t)+b*f*f,y+hi*f,z+dz*(.59+.41*f)+r*sin(t),
 mul(mix(rgb(c),rgb(tips),v*v*v),.21+.77*f),1,.22*f*f*h,v*v*.51)
 })
 }}
function plate(x,y,z,w,c){
 let a=rnd()*6,tilt=rand(.05,.38);
 grid(lightMode?29:41,lightMode?6:11,(u,v)=>{
 let t=u*TAU,r=v*w*(1+.12*sin(5*t+a)+.057*sin(t*11-a)+.045*cos(7*t+a));
 point(x+r*cos(t),y+v*w*(tilt+.095*sin(t*6+a)+.075*cos(t*3-a)+.27*cos(t+1.1)),z+r*sin(t),
 mul(mix(rgb(c),rgb(0xffdf8a),pow(v,10)),(.32+v*.71)*(.91+.093*cos(20*t))),1,0,.22*pow(v,6))
 })}
function kelp(x,y,z,h){
 let H=rand(.65,1.31)*h,b=rand(-.66,.66),c=rgb(pick([0x127e83,0x14ad8b,0x3ed397,0x85c766,0x1f908d]));
 let w=rand(.024,.061)*H,a=rand(0,6);
 grid(4,10,(u,v)=>{
 let f=(u-.5)*2,r=w*pow(sin(v*PI),.62)*(1+sin(v*18+a)*.14);
 point(x+f*r*cos(a+v*2)+b*v+.135*v*sin(v*6+a),y+v*H,z+f*r*sin(a+v*2)+abs(f)*r*.38,
 mul(c,(.27+.85*v)*(1-.24*abs(f))),1,.234*H*v*v,.048*v)
 },false)
}
for(let s of [-1,1]){
 for(let i=0;i<56;i++)kelp(s*rand(3.15,7.6),-2.84,rand(-1.92,.87),rand(1.2,3.6));
 for(let i=0;i<35;i++)kelp(s*rand(1.87,3.64),-2.93,rand(2.4,3.8),rand(.31,1.06));
 for(let i=0;i<10;i++)branch(s*rand(3.3,10.2),rand(-2.5,-1.34),rand(-8,-2.7),rand(.66,2.06),pick([0x139996,0x537ca7,0x5b4f93]),0)
 for(let i=0;i<7;i++)branch(s*rand(3.5,6.2),rand(-2.5,-1.84),rand(-.9,1.8),rand(.55,1.21),pick([0xbf4148,0xff6659,0x1faaa7,0xb2439f]),0);
 for(let i=0;i<15;i++){let w=rand(.086,.266);
 cup(s*rand(2.86,4.36),-2.4,rand(1.96,2.94),rand(.52,1.22),w,pick([0x6926a2,0x9249cc,0xd45194]))}
 for(let i=0;i<17;i++)plate(s*rand(2.32,3.92),-2.6+i*.055,2.89+rand(-.5,.6),rand(.27,.68),s<0?0xff7135:0xee404d);
 for(let i=0;i<7;i++)plate(s*rand(4.12,5.46),-1.65+i*.109,1.23+rand(-.21,.22),rand(.36,.87),0xff6561)
 flower(s*3.85,-1.75,1.49,.59,.55,0xdf367d,0xffc666,75);
 flower(s*2.07,-2.85,1.99,.56,.65,0xff7c45,0xffbf80,84);
}
branch(-4.32,-1.84,1.16,1.96,0xff4752);
branch(-3.26,-1.94,1.82,.94,0xfb8140);
branch(4.38,-1.55,1.32,1.53,0xfc6f54);
branch(3.14,-1.95,2.03,.94,0x9678fe);
branch(5.45,-.89,.18,2.25,0xe5437b);
branch(-6.55,-1.38,.23,2.3,0x9f64db);
flower(-2.36,-2.66,3.15,.79,1.09,0x148d92,0xccffbb,145);
flower(2.85,-2.35,3.31,.87,.68,0xc5347f,0xff9955,120);
flower(4.43,-1.82,2.73,.66,.71,0x21a786,0xeaff88,110);
flush();


// Distant heads of the reef, with a narrow channel between them
for(let s of [-1,1]){
for(let i=0;i<25;i++){
 let x=rand(.2,18);let z=rand(-24,-10)-max(0,7-x);
 let h=rand(.6,2.7)+min(x,11)*.35;
 boulder(s*x,-3,z,rand(1.4,3.1),h,rand(1,3))
}
}
flush();
// Young plants appear along the two front banks. Mature plants give way to new shoots.
let oldSeed=seed;
for(let i=5;i<state.plants;i++){
 if(i<state.plants-32)continue;
 seed=(i+72)*1837;
 // Start at the open edges of the sand channel, then spread along the reef.
 let side=i%2?1:-1,bank=Math.floor((i-5)/2)%16;
 let x=side*(1.33+((bank*7)%8)*.136),z=1.70+(((bank*5+4)%9)-4)*.48;
 let ground=sandHeight(x,z);
 spot(x+.12,z,.42,.24,.51);
 for(let j=0;j<9;j++){
   const a=j*2.40, spread=(.14+.047*j), height=(1.08-j*.067)*rand(.89,1.15)+.23*sat((state.plants-i-1)/4);
   const tip=rgb(pick([0xc5fc69,0x8affbd,0xbdfc81]));
   grid(7,11,(u,v)=>{
     const f=u*2-1,w=(.072+j*.002)*pow(sin(PI*v),.72);
     const along=spread*(.24*v+.76*v*v),cross=f*w;
     point(x+along*cos(a)-cross*sin(a),ground-.042+v*height+.11*sin(v*PI)-.025*abs(f),
           z+along*sin(a)+cross*cos(a)+.022*abs(f),
           mul(mix(rgb(0x04695d),tip,v*v),1-.19*abs(f)),1,.11*v*v,.34*v*v);
   },false)
 }
}
flush();seed=oldSeed;
let packs=[];
const bodyProfiles=[
[[.81,.012,.012,-.032],[.782,.082,.074,-.022],[.684,.187,.134,.017],[.49,.32,.198,.021],[.22,.39,.222,.021],[.02,.398,.208,.018],[-.23,.329,.151,.028],[-.53,.171,.08,.012],[-.71,.105,.044,.002],[-.79,.099,.021,0]],
[[.84,.017,.013,-.103],[.79,.138,.072,-.065],[.636,.298,.139,.004],[.42,.44,.198,.037],[.15,.492,.211,.02],[-.195,.456,.17,.009],[-.49,.291,.103,0],[-.69,.139,.054,0],[-.79,.067,.025,0]],
[[.896,.015,.013,-.12],[.801,.065,.039,-.11],[.701,.126,.067,-.061],[.575,.32,.112,.021],[.385,.48,.152,.036],[.09,.56,.18,.033],[-.245,.49,.126,.013],[-.56,.31,.07,.004],[-.75,.094,.021,0]],
[[.75,.01,.01,0],[.62,.135,.082,0],[.33,.241,.124,.01],[0,.241,.12,.016],[-.34,.16,.07,.015],[-.68,.047,.024,0]]
];
function model(kind){
 let p=[],ix=[],meta=[];
 function patch(r,s,type,fn){
 let start=p.length/3;
 for(let i=0;i<=s;i++)for(let j=0;j<=r;j++){
 let u=j/r,v=i/s,pt=fn(u,v);
 p.push(...pt);meta.push(type,u,v);
 if(j<r&&i<s){let a=start+i*(r+1)+j;ix.push(a,a+r+1,a+1,a+1,a+r+1,a+r+2)}
 }}
 let profile=bodyProfiles[kind];
 function shape(t){let n=profile.length-1,f=t*n,i=min(n-1,Math.floor(f)),w=f-i;
 return profile[i].map((a,k)=>{let b=profile[i+1][k],da=(b-profile[max(0,i-1)][k])*.5,db=(profile[min(n,i+2)][k]-a)*.5;
 return a+(da+w*(3*(b-a)-2*da-db+w*(2*(a-b)+da+db)))*w})}
 let small=kind===3;
 patch(small?7:30,small?8:43,0,(u,v)=>{let [x,h,w,y]=shape(v);return [x,y+h*cos(TAU*u),w*sin(TAU*u)]});
 patch(small?5:22,small?1:8,1,(u,v)=>{
 let b=2*u-1,tail=kind===0?.48-.154*b*b:kind===1?.31+.22*b*b:.28+.2*b*b;
 return [-.68-v*tail, b*(.052+v*(kind===0?.245:kind===2?.315:.26))*(1-.095*pow(b,8)*pow(v,5)),.015*sin(u*30)*v]
 });
 for(let side of [-1,1]){
  patch(small?4:30,small?1:6,side===1?2:3,(u,v)=>{
  let [x,h,w,y]=shape(.254+u*.665),height=kind===2?.155+.127*u:kind===1?.1+.094*u:.112+.055*sin(10*u);
  let finH=pow(max(.00001,sin(PI*u)),.6)*height*(side===1?1:.72);
  return [x-.125*v*pow(u,.6),y+side*(h*.77+v*(finH+.25*h)),.006*sin(u*57)*v]});
  if(!small){
  let [xx,yy,zz]=[[.559,.093,.176],[.59,.12,.163],[.523,.135,.128]][kind],rs=kind===0?.096:.09;
  patch(17,11,4,(u,v)=>[xx+rs*cos(TAU*u)*sin(PI*v),yy+rs*sin(TAU*u)*sin(PI*v),side*(zz-.031+rs*.84*cos(PI*v))]);
  patch(19,11,5,(u,v)=>[.214-(.326+.09*sin(PI*u))*v,-.034-.103*v+.157*(u*2-1)*v,side*((kind===2?.177:.21)+v*.215+.028*sin(v*PI))]);
  patch(12,6,6,(u,v)=>[.2-v*(.21+.085*sin(PI*u)),-shape(.415)[1]*.8-v*(.075+.10*u),side*(.056+.105*v*u)]);
  }
 }
 return geo(p,ix,{role:meta})
}
const fishVs=`
uniform float time,phase,speed;
attribute vec3 role;varying vec3 P,N,R,local;
void main(){
 float a=time*speed+phase;
 R=role;local=position;vec3 p=position;
 if(role.x>4.5&&role.x<5.5){
 p.z+=sign(p.z)*.13*role.z*sin(a*1.36);p.x+=role.z*.061*sin(a*1.36);
 p.y+=role.z*.044*cos(a*1.36);
 }
 float k=max(0.,.35-p.x);
 float angle=a+2.61*p.x;
 p.z+=.119*k*k*sin(angle);
 p.x+=.03*k*k*abs(sin(angle));
 p.y+=.015*k*sin(angle*.5);
 vec3 norm=normal;norm.x-=norm.z*(.31*k*k*cos(angle)-.238*k*sin(angle));
 N=mat3(modelMatrix)*norm;
 P=(modelMatrix*vec4(p,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const fishFs=`
varying vec3 P,N,R,local;
uniform float kind,phase;
float band(float x,float w){float f=max(.004,fwidth(x)*.83);return 1.-smoothstep(w-f,w+f,abs(x));}
void main(){
 vec3 eye=normalize(cameraPosition-P);vec3 n=normalize(N);if(dot(eye,n)<0.)n=-n;
 vec3 sun=normalize(vec3(-.43,.82,.33));
 float side=abs(dot(n,eye)),rim=pow(1.-side,2.);
 float u=R.y,v=R.z,x=local.x,y=local.y;vec3 c;
 vec3 ink=vec3(.044,.046,.089);
 vec3 orange=mix(vec3(1.,.227,.013),vec3(1.,.55,.038),sat(.48+y*1.85));
 float shine=0.,gloss=0.;
 if(R.x<.5){
 if(kind<.5){
 float s=x+.035*sin(13.*y)+.011*sin(24.*y+phase);
 float m=min(min(abs(x-.421-.119*y+.29*y*y),abs(s+.128+.063*exp(-sq(y*14.)))*.69),abs(x+.6-.12*y)*1.5);
 float d=.085+.019*sin(12.*y+1.);
 c=mix(orange,ink,band(m,d+.043));c=mix(c,vec3(1.,.987,.906),band(m,d));
 }else if(kind<1.5){
 c=mix(vec3(.03,.18,.94),vec3(.0,.68,1.),sat(.34-1.5*y));
 float loop=length((local.xy-vec2(-.183,.12))*vec2(3.42,7.2));
 float band1=band(y-(.30-.36*x*x),.119)*(1.-smoothstep(.42,.61,x));
 float band2=band(y+.1-.15*x-.27*x*x,.174)*(1.-smoothstep(.035,.26,x));
 c=mix(c,ink,max(band1,band2)*(smoothstep(.91,1.05,loop)));
 c=mix(c,vec3(1.,.76,.02),smoothstep(.57,.6,-x-abs(y)*1.48));
 }else if(kind<2.5){
 c=mix(vec3(1.,.48,.008),vec3(1.,.937,.018),sat(.74+y));c+=vec3(.03,.036,.107)*band(y-.05*x,.014);
 c+=.34*band(x+.489,.057)*band(y,.015);
 }else if(kind<3.5){
 c=mix(vec3(.93,.11,.32),vec3(1.,.62,.37),sat(y*1.3+.35));c+=vec3(.1,.28,.16)*band(y-.035*x,.017);
 }else if(kind<4.5){
 c=mix(vec3(.01,.54,.62),vec3(.37,1.,.75),sat(y*2.+.57));c=mix(c,ink,.6*band(x+.49,.05));
 }else if(kind<5.5){
 c=mix(vec3(.35,.60,.76),vec3(.96,1.,1.),sat(.84-y));c+=band(y-.16*x,.02)*vec3(.22,.28,.32);
 }else if(kind<6.5){
 c=mix(vec3(.16,.046,.29),vec3(.47,.19,.88),sat(.56+y));
 c+=vec3(.21,.68,.82)*band(y+.09,.018)*band(sin(24.*x),.45);
 }else{
 c=mix(vec3(.025,.39,.61),vec3(.34,.94,1.),sat(.6-y*4.));c+=.21*band(y,.04);
 c=mix(c,ink,band(length(local.xy-vec2(.53,.041)),.05));
 }
 float line=band(y+(.04+.068*step(.5,kind))-.29*(.79-x),.009)*smoothstep(.696,.76,x);
 c=mix(c,ink,.71*line);
 float scales=sin((x+y)*165.)*sin((x-y)*166.);
 c*=1.+(.033*scales+.032*sin(x*122.+.4*sin(y*87.)))*(1.-smoothstep(.12,.57,x))*(1.-smoothstep(.015,.052,fwidth(x)));
 }else if(abs(R.x-4.)<.4){
 float rad=sin(3.14159*v);
 c=mix(ink,vec3(.97,.62,.18),band(rad-.76,.114));
 c+=vec3(.14,.25,.41)*smoothstep(.34,.99,sin(6.283*u));
 gloss=1.;
 }else{
 c=kind<.5?orange:kind<1.5?vec3(.1,.38,.93):kind<2.5?vec3(1.,.79,.015):vec3(.058,.59,.8);
 if(kind>2.5&&kind<6.5){
 c=kind<3.5?vec3(1.,.22,.4):kind<4.5?vec3(.32,1.,.78):kind<5.5?vec3(.84,.98,1.):vec3(.55,.27,1.);
 c+=.17*smoothstep(.8,1.,v);
 }
 if(kind<.5){
 float end=min(v,1.-abs(2.*u-1.)*.17);
 c=mix(c,ink,smoothstep(.728,.775,end));
 c=mix(c,vec3(1.,.884,.63),smoothstep(.945,.994,end));
 }else if(kind<1.5){
 if(R.x<1.5||R.x>4.5)c=vec3(1.,.848,.046);
 c=mix(c,ink,band(v-.92,.066));
 }
 c*=.89+.12*sq(cos(42.*u))*v+.09*v;
 }
 float diff=dot(n,sun);
 float sss=.38+.62*smoothstep(-.8,.96,diff);
 float g=pow(sat(dot(normalize(sun+eye),n)),32.);
 vec3 light=pal(vec3(1.12,1.06,1.01),vec3(1.18,.79,.59),vec3(.52,.66,.89));
 vec3 col=c*sss*light+vec3(.027,.057,.125)*(1.-sss);
 col+=topLight()*(.24*g+.40*rim*(.5+.45*n.y)+.49*caustic(P)*sat(diff+.22)*(c+.12));
 col+=gloss*(.26*g+1.1*pow(sat(dot(n,normalize(eye+vec3(.24,.42,0.)))),88.));
 col+=night*vec3(.03,.37,.6)*(.6*rim+.29*step(1.7,R.x));
 gl_FragColor=vec4(foggy(col,P),1.);
}`;
let shapes=bodyProfiles.map((_,i)=>model(i));
let models=[shapes[0],shapes[1],shapes[2],shapes[0],shapes[0],shapes[1],shapes[2],shapes[3]];
function fish(kind,size,x,y,z,dir){
 let phase=rand(0,TAU);let mesh=put(new T.Mesh(models[kind],mat(fishVs,fishFs,{side:T.DoubleSide},{kind:{value:kind},speed:{value:rand(5,7)},phase:{value:phase}})));
 mesh.scale.setScalar(size);mesh.position.set(x,y,z);mesh.rotation.y=dir<0?PI:0;mesh.rotation.order='YXZ';
 if(kind===6){
 const stalk=new T.CatmullRomCurve3([V(.12,.48,0),V(.37,.81,0),V(.7,.8,0),V(.81,.63,0)]);
 mesh.add(new T.Mesh(new T.TubeGeometry(stalk,15,.018,7,false),new T.MeshBasicMaterial({color:0x8a66d6})));
 const lamp=new T.Mesh(new T.SphereGeometry(.094,13,10),new T.MeshBasicMaterial({color:0xecff96}));lamp.position.copy(stalk.getPoint(1));mesh.add(lamp);
 }
 packs.push({mesh,kind,phase,x,y,z,dir,size,heading:mesh.rotation.y,home:mesh.position.clone()});
}
const slots=[
 [1.07,-1.72,.17,1.98,1],[1.16,1.66,.84,.78,-1],[.79,2.36,-.55,1.25,-1],
 [.64,-2.83,-.69,1.45,1],[.54,-1.31,1.48,-1.36,1],
 [.54,.15,-1.39,-.52,-1],[.53,3.47,.21,-.86,-1],[.57,-3.54,1.24,-.63,1],
 [.49,3.25,1.87,-1.05,-1],[.42,.28,.24,-1.74,1],[.51,-1.63,-1.7,-1.2,1],[.39,1.05,2.05,-1.23,-1]
];
state.fish.forEach((kind,i)=>fish(kind,...slots[i]));
// Tiny silvery shoals are scenery, separate from the named aquarium inhabitants.
for(let i=0;i<21;i++){
 let x=rand(-.5,7.9);fish(7,rand(.19,.33),x,2.36+.057*x+rand(-.44,.56),rand(-7,-3.1),-1);
}
for(let i=0;i<15;i++)fish(7,rand(.18,.39),rand(-8,2),rand(-1.6,.6),rand(-14,-8.7),1);


let verts=[],measure=[];
for(let i=0;i<1060;i++){
 let bubble=i<61,x=rand(-9,9);
 if(bubble)x=pick([-3.61,3.25,-5.4,1.76])+rand(-.19,.19);
 verts.push(x,rand(0,8),bubble?rand(-1.98,1.8):rand(-8,6.14));
 measure.push(i,bubble?1:0,bubble?rand(.043,.135):.018+pow(rnd(),6)*.105)
}
const particles=new T.BufferGeometry();
particles.setAttribute('position',new T.Float32BufferAttribute(verts,3));
particles.setAttribute('param',new T.Float32BufferAttribute(measure,3));
put(new T.Points(particles,mat(`
uniform float time,pixel;attribute vec3 param;varying vec3 D;
void main(){vec3 p=position;
 float t=param.x+time*(.43+param.y);
 p.x+=.12*sin(t)+.25*cos(.61*t);
 p.y=mod(p.y+time*(.031+.43*param.y)*(.97+.29*sin(param.x)),8.)-2.6;
 vec4 vp=modelViewMatrix*vec4(p,1.);
 D=vec3(.54+.38*sin(t*1.32),param.y,clamp((6.-abs(vp.z))*.32,0.,1.));
 gl_PointSize=clamp(pixel*param.z/max(1.,-vp.z),1.4,26.);
 gl_Position=projectionMatrix*vp;
}`,`
varying vec3 D;void main(){
 vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;
 float q=pow(max(0.,1.-r*r),1.6)*.63;
 if(D.y>.5){q=.46*exp(-sq((r-.76)*7.))+.98*exp(-sq(length(p+vec2(.23,.53))*4.5))+.065;}
 else q=mix(q,.14*(1.-smoothstep(.24,.99,r)),D.z);
 gl_FragColor=vec4(topLight()+vec3(.15,.26,.12),q*D.x*(1.+night));
}`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))).frustumCulled=false;
const target=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
const screen=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,2);
let post=mat(`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,`
varying vec2 v; uniform sampler2D img;uniform vec2 px;
void main(){
 vec2 a=v*2.-1.;
 vec2 p=v+(texture2D(grain,vec2(v.x*.432,v.y*.82)+vec2(time*.004,-.011*time)).gb-.5)*.0019;
 p=clamp(p,px,1.-px);
 float vign=dot(a,a);
 vec3 col=texture2D(img,p).rgb;
 vec3 blur=texture2D(img,p,1.22).rgb;
 col=mix(col,blur,.16+.56*smoothstep(1.,2.,vign));
 vec3 glow=texture2D(img,p,4.4).rgb;
 vec3 wide=texture2D(img,p,6.1).rgb;
 col+=max(vec3(0.),glow-.57)*.29+max(vec3(0.),wide-.31)*.15;
 col+=night*glow*.18;
 col=max(vec3(0.),(col-.40)*1.048+.40);
 col*=1.-.165*vign;
 col+=.005*(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.23)))*43758.54)-.5);
 gl_FragColor=vec4(col,1.);
}`,{depthTest:false,depthWrite:false},{img:{value:target.texture},px:{value:new T.Vector2()}});
screen.add(new T.Mesh(new T.PlaneGeometry(2,2),post));
let t=0,paused=false,last=0,mode=0,rot=0,tilt=0,yaw=0,pitch=0,zoom=1,wanted=1,feedTime=-12,aim=V(),drag=null;
let crumbs=Array.from({length:22},(_,i)=>{
 let obj=put(new T.Mesh(new T.IcosahedronGeometry(rand(.018,.043),1),new T.MeshBasicMaterial({color:pick([0xffb949,0xff9442,0xffeb91])})));
 return {obj,x:rand(-.32,.32),y:rand(.3,.92),z:rand(-.27,.27),speed:rand(1,2.4)}
});
function camera(){
 let z=10*zoom;
 cam.position.set(z*sin(yaw),.33+pitch*z,z*cos(yaw));cam.lookAt(0,.23,0);
 cam.updateMatrixWorld()
}
function smoothNear(x,data,t){
 let yel=packs[2].mesh.position;
 return sat(1.45-abs(yel.x-x)*.68)
}
function fishUpdate(dt){
 let age=t-feedTime,active=age<6;
 crumbs.forEach(({obj,x,y,z,speed})=>{
 obj.visible=age<1.44+speed;
 if(obj.visible){obj.position.copy(aim).add(V(x+.12*sin(age*3+y*12),y+2.6*exp(-age*3)-age*.27,z));
 obj.scale.setScalar(sat((1.44+speed-age)*5))}
 });
 const swimming=[[3.19,.184,-.035,1.76],[3.57,.168,1.016,.43],[3.27,.176,-.94,.72],[3.14,.202,-.89,1.1],[3.98,.232,1.76,-1.73]];
 packs.forEach(({mesh,x,y,z,dir,phase,size},i)=>{
 let px,py,pz,angle,lean=.031*sin(t*2+phase);
 if(i<residents){
 let [w,f,h,d]=swimming[i]||[4.15,.133+.012*(i%5),y,z];
 if(cam.aspect<1.25)w*=.68+.32*cam.aspect/1.25;
 let u=t*f+Math.asin(sat(abs(x/w)*min(1,cam.aspect/1.09))*Math.sign(x))*dir;
 px=dir*w*sin(u);
 pz=d+.58*cos(u)+.199*sin(t*.74+phase);
 py=h+.134*sin(t*.88+phase)+.085*cos(u*2);
 angle=Math.atan2(.77*sin(u),dir*max(.001,w)*cos(u));
 if(i===3)py+=.64*smoothNear(px,swimming,t);let a=active?sat(age/(1.6+i*.13))*sat((6-age)/2.29):0;
 a=a*a*(3.-2.*a);
 if(a>0){
 let m=dir,l=[.1,.68,-.62,-.73,.82][i]??(i%4-1.5)*.59;
 let fx=aim.x-m*((i<5?.24:1.32)+.81*size+.121*sin(t*4.+phase));
 let fy=aim.y+l+.32-.22*min(3,age)+.131*sin(3*t+phase);
 if(age<3.6){
 let heading=Math.atan2(mesh.position.z-aim.z,aim.x-mesh.position.x);
 angle=heading;
 lean=max(-.6,min(.6,(fy-mesh.position.y)*.43))}
 px=blend(px,fx,a);py=blend(py,fy,a);pz=blend(pz,aim.z+.48*cos(3*i)+.12*cos(phase+t*2),a)
 }
 }else{
 let u=t*.15+Math.asin(x/10)*dir;
 px=dir*10*sin(u);py=y+.21*sin(t*1.2+phase);pz=z+.85*cos(u)+.42*cos(t+phase);angle=Math.atan2(sin(u),dir*5*cos(u))
 }
 let delta=angle-mesh.rotation.y;mesh.rotation.y+=Math.atan2(sin(delta),cos(delta))*(1.-exp(-dt*8));
 mesh.rotation.z=blend(mesh.rotation.z,lean,(1-exp(-dt*6)));mesh.rotation.x=.045*cos(t*2+phase);
 mesh.position.set(px,py,pz)
 })
}
let cap=lightMode?920000:2400000;
function resize(){
 let W=innerWidth,H=innerHeight,k=capture?1:min(2,devicePixelRatio*1.18,sqrt(cap/(W*H)));
 W=Math.round(W*k);H=Math.round(H*k);
 cam.aspect=W/H;cam.fov=43+min(25,max(0,1.32-cam.aspect)*27);
 cam.updateProjectionMatrix();gl.setSize(W,H,false);target.setSize(W,H);post.uniforms.px.value.set(1/W,1/H);
 uniforms.pixel.value=H
}
let needs=true,frames=0,since=0;
function loop(now){
 let raw=last?(now-last)/1000:0;last=now;
 let dt=min(.175,raw);
 let changing=abs(yaw-rot)+abs(tilt-pitch)+abs(zoom-wanted)+abs(uniforms.sunset.value-Number(mode===1))+abs(uniforms.night.value-Number(mode===2));
 if(paused&&!needs&&changing<.001){requestAnimationFrame(loop);return}
 needs=false;
 if(!paused)t+=dt;
 let follow=1-exp(-dt*7);
 pitch=blend(pitch,tilt,follow);yaw=blend(yaw,rot,follow);zoom=blend(zoom,wanted,follow);
 camera();uniforms.time.value=t;
 for(let [key,num] of [['sunset',1],['night',2]])uniforms[key].value=blend(uniforms[key].value,+(mode===num),1-exp(-min(.3,raw)*3.25));
 if(!paused)fishUpdate(dt);
 gl.setRenderTarget(target);gl.render(world,cam);gl.setRenderTarget(null);gl.render(screen,flat);
 if(!window.ready){window.ready=true;document.body.classList.add('loaded')}
 if(!paused&&raw<1.8&&!document.hidden){frames++;since+=raw;
 if(frames>=12||since>1.6){if(since>frames*.056&&cap>590000){cap=max(590000,cap*.7);resize()}frames=0;since=0}}
 requestAnimationFrame(loop)
}
function reset(){rot=tilt=0;wanted=1;needs=true}
function pause(){paused=!paused;$('#pause').setAttribute('aria-label',paused?'再生':'一時停止');document.body.classList.toggle('paused',paused);needs=true}
function lighting(i){mode=i;document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));needs=true}
function feed(e){
 let ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam);
 ray.ray.intersectPlane(new T.Plane(V(0,0,1),-1.36),aim);aim.clamp(V(-3.82,-1.12,1.36),V(3.82,2.19,1.36));
 if(paused)pause();feedTime=t;
 let ring=$('#ring');ring.style.left=e.clientX+'px';ring.style.top=e.clientY+'px';
 ring.animate([{opacity:1,transform:'translate(-50%,-50%) scale(.1)'},{opacity:0,transform:'translate(-50%,-50%) scale(1.45)'}],560)
}
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,rot,tilt,e.pointerId];canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'};
canvas.onpointermove=e=>{if(!drag||drag[4]!==e.pointerId)return;
 rot=max(-.49,min(.49,drag[2]-(e.clientX-drag[0])*1.1/innerWidth));tilt=max(-.112,min(.245,drag[3]+(e.clientY-drag[1])*.61/innerHeight));needs=true};
canvas.onpointerup=e=>{canvas.style.cursor='';if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6)feed(e);drag=null};
canvas.onpointercancel=()=>{drag=null;canvas.style.cursor=''};
canvas.onwheel=e=>{e.preventDefault();wanted=min(1.2,max(.72,wanted+e.deltaY*.00059));needs=true};
window.onresize=()=>{resize();needs=true};
$('#pause').onclick=pause;$('#home').onclick=reset;
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>lighting(i));
const hideUI=()=>document.body.classList.toggle('quiet');
$('#clear').onclick=hideUI;
document.onkeydown=e=>{
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();pause()}
 if(e.key==='h'||e.key==='H')hideUI();
 if(e.key==='Escape')document.body.classList.remove('quiet');
 if(e.key==='r')reset();
 if(['1','2','3'].includes(e.key))lighting(+e.key-1)
};
resize();lighting(0);
if(!capture){loop(0);return}
// Offline GIF uses the same models, shaders and lighting. Phase-locked motion loops cleanly.
camera();
window.reefFrame=(fraction)=>{
 const theta=fraction*TAU;
 uniforms.time.value=1.03*sin(theta)+.21*sin(2*theta);
 crumbs.forEach(({obj})=>obj.visible=false);
 packs.forEach(({mesh,home,dir,phase},i)=>{
   const far=i>=residents;
   const u=theta+.42*phase, drift=far?.95:.40;
   mesh.position.copy(home);
   mesh.position.x+=dir*drift*sin(u);
   mesh.position.y+=(far?.12:.15)*sin(2*theta+phase);
   mesh.position.z+=.19*cos(u);
   mesh.rotation.y=(dir<0?PI:0)+.21*sin(u);
   mesh.rotation.z=.075*cos(2*theta+phase);
   mesh.rotation.x=.04*sin(theta+phase);
   mesh.material.uniforms.phase.value=phase+theta*(far?8:6)-uniforms.time.value*mesh.material.uniforms.speed.value;
 });
 gl.setRenderTarget(target);gl.render(world,cam);gl.setRenderTarget(null);gl.render(screen,flat);
 return canvas.toDataURL('image/png').split(',')[1]
};
window.ready=true;
}
lagoon(JSON.parse(document.getElementById('state').textContent)).catch(e=>{console.error(e.message);document.querySelector('#load').textContent='WebGL 2 に対応したブラウザで開いてください。'})

