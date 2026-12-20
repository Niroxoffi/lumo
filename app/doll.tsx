import {useId,useEffect,useState} from "react"
import catalog from "./catalog.json"
export type Look=Record<keyof typeof catalog,number>
export const base:Look={genre:1,silhouette:1,peau:2,visage:0,yeux:4,iris:0,sourcils:0,sourire:0,joues:0,rousseurs:0,coiffure:8,cheveux:0,haut:0,bas:0,chaussures:0,accessoires:32}
const fabric=["#aa75eb","#f5dec7","#6034ae","#363044","#fcdabe","#1555de","#ffae23","#242230","#8435ca","#fffbfa"]
const sides=[-1,1]
function Hair({n,back}:{n:number,back:boolean}){
const braid=[5,9,14,20,25,30,31].includes(n),long=[5,10,13,14,17,18,19,20,22,24,26,27,28,29,30,31].includes(n)
if(back)return <>{[8,21,22,25,31].includes(n)&&<ellipse cx="70" cy="55" rx="43" ry="40"/>}{n===21&&<circle cx="185" cy="55" r="36"/>}<ellipse cx="128" cy="119" rx={n===7||n===29?119:91} ry={n===23?112:87}/>{long&&sides.map(d=><g key={d} transform={'translate(128 0) scale('+d+' 1)'}>{Array.from({length:braid?4:7},(_,i)=><path key={i} d={'M60 75 q'+(25+i*3)+' 36 15 85 t'+(i*4)+' '+(n===19?43:125)} stroke="currentColor" strokeDasharray={braid?"5 6":undefined} strokeWidth={braid?12:26} strokeLinecap="round" fill="none" transform={'translate('+(i*6-18)+' 0)'}/>)}</g>)}</>
return <><path d="M43 139Q14 23 125 23Q228 20 212 144L186 99Q167 61 125 75Q74 91 43 139"/>
{n!==0&&Array.from({length:13},(_,i)=>{let x=49+i*13,y=68+Math.pow(i-6,2)*.94,curly=[2,4,7,13,19,29].includes(n)
return <g key={i} transform={'translate('+x+' '+y+') rotate('+(n===18?0:(i-6)*6+Math.sin(n+i)*13)+')'}>{curly?<circle r={17+n%9}/>:<path d={n===18?"M-10 -25Q-26 8 -8 42L10 41Q14 1 5 -33":'M-15 17 Q-33 -20 12 -'+(23+n%6*6)+' Q-3 -10 19 9Q4 29 -15 17'}/>}<path d="M-10 5Q-14 -7 0 -15" fill="none" stroke="#fff" opacity=".21" strokeWidth="3" strokeLinecap="round"/></g>})}</>}
function Eye({a}:{a:Look}){return <><g className="blink"><g transform={'rotate('+[0,0,-6,3,-3,0,-12,5][a.yeux]+') scale(1 '+[.81,1,.75,.54,1.1,.68,.85,.58][a.yeux]+')'}><path fill="#fffafa" d="M-22 4 Q0 -32 23 -4Q12 17 -13 10Z"/><circle r="13" fill={catalog.iris[a.iris]} stroke="#311922" strokeWidth="2"/><circle r="8" fill="#180e20"/><circle cx="-4" cy="-6" r="4" fill="white"/><circle cx="6" cy="4" r="2" fill="white"/><path d="M-23 5Q-8 -20 17 -11L28 -16L22 -8L29 -10L22 -2Q1 -22 -23 5" fill="#260e1d"/></g></g><path d={'M-23 -24Q0 -'+(a.sourcils===2?49:38)+' 24 -26'} stroke="currentColor" strokeWidth={a.sourcils===1?4:8} strokeLinecap="round" fill="none"/></>}
function Smile({n}:{n:number}){return <g className="smile"><g transform={'translate(128 181) scale('+(n===2?1.18:1)+' '+(n===1?.4:1)+')'}><path fill="#651529" d="M-39 -8Q0 3 39 -8C32 37 -30 37 -39 -8"/><path fill="white" d="M-36 -6Q0 4 36 -6L30 3Q0 16 -30 3"/><path fill="#ff7984" d="M-19 18Q0 6 19 18Q0 30 -19 18"/></g></g>}
export default function Doll({a=base,frame="portrait",joy=false}:{a?:Look,frame?:"portrait"|"full"|"bust"|"round",joy?:boolean}){
const id=useId(),paint=(s:string)=>"url(#"+id+s+")",has=(n:number)=>!!(a.accessoires&1<<n)
const [blink,set]=useState(false)
useEffect(()=>{if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;let t:number;function next(){t=window.setTimeout(()=>{set(true);t=window.setTimeout(()=>{set(false);next()},150)},2300+Math.random()*4000)}next();return()=>clearTimeout(t)},[])
const skin=paint("skin"),hair=paint("hair"),gold="#ffbd36",short=[5,6].includes(a.bas)
return <svg className={"doll "+(blink?"shut ":"")+(joy?"joy":"")} viewBox={{full:"0 0 256 527",portrait:"0 0 256 277",round:"8 16 240 240",bust:"-26 0 308 308"}[frame]} role="img" aria-label="Avatar">
<defs>{Object.entries({skin:catalog.peau[a.peau],hair:catalog.cheveux[a.cheveux],top:fabric[a.haut],leg:a.bas?fabric[a.bas]:"#6686bc",shoe:fabric[a.chaussures],bg:"#dfd7ff"}).map(([k,c])=><radialGradient key={k} id={id+k} cx=".38" cy=".29" r=".78"><stop stopColor={c}/><stop offset=".13" stopColor={c}/><stop offset=".50" stopColor={c}/><stop offset="1" stopColor={k==="skin"?"#8b3929":"#261532"}/></radialGradient>)}</defs>
<rect x="-40" y="-10" width="340" height="550" fill={paint("bg")}/>
<g color={catalog.cheveux[a.cheveux]} className="breath">
<g fill={hair}><Hair n={a.coiffure} back/></g>
<rect x="98" y="185" width="60" height="103" rx="26" fill={skin}/>
<g className="head"><g transform={'translate(128 143) scale('+[1,1.08,.94][a.visage]+' 1) translate(-128 -143)'}>
<path d="M46 124C46 24 210 24 210 124Q210 211 128 224Q46 214 46 124" fill={skin}/>
{sides.map(d=><g key={d} transform={'translate(128 0) scale('+d+' 1)'}><ellipse cx="49" cy="158" rx="22" ry="12" opacity={a.joues?.06:.28} fill="#ef4e48"/>{!a.rousseurs&&[28,35,42,49,56].map(x=><circle key={x} cx={x} cy={155+5*Math.sin(x*3)} r="1.7" fill="#993c23" opacity=".56"/>)}</g>)}
<Smile n={a.sourire}/><path d="M118 160Q124 139 137 156Q139 167 118 160" fill={skin}/>
{sides.map(d=><g key={d} transform={'translate('+(128+d*39)+' 133) scale('+d+' 1)'}><Eye a={a}/></g>)}
<g fill={hair}><Hair n={a.coiffure} back={false}/></g>
{sides.map(d=><g key={d}><ellipse cx={128+81*d} cy="152" rx="12" ry="19" fill={skin}/>{has(5)&&<ellipse cx={128+81*d} cy="180" rx="13" ry="17" stroke={gold} strokeWidth="5" fill="none"/>}</g>)}</g>
{(has(0)||has(1))&&<g stroke="#402749" strokeWidth="5" fill={has(1)?"#221c35":"#cfc8ff33"}><path d="M118 132h20"/>{[89,167].map(x=><rect key={x} x={x-30} y="113" width="60" height="43" rx="18"/>)}</g>}
{(has(2)||has(3)||has(9))&&<g fill={paint("top")}><path d="M33 87Q42 -18 152 9Q207 14 223 87Z"/><rect x={has(9)?9:32} y="69" width={has(3)||has(9)?231:192} height="23" rx="11"/></g>}
{has(4)&&<g stroke="#965bdd" strokeWidth="12" fill="none"><path d="M25 147C5 -24 250 -24 231 147"/>{[30,226].map(x=><rect key={x} x={x-12} y="122" width="24" height="55" rx="10" fill="#daceff"/>)}</g>}</g>
<g transform={'translate(128 0) scale('+([.86,1,1.13][a.silhouette]+[.025,-.025,0][a.genre])+' 1) translate(-128 0)'}>
{sides.map(d=><g key={d} transform={'translate(128 0) scale('+d+' 1)'}><rect x="8" y="352" width="44" height="146" rx="19" fill={skin}/><path d={'M0 335H60L53 '+(short?405:487)+'H6Z'} fill={paint("leg")}/><path d="M4 486Q51 473 61 494Q85 498 78 514H4Z" fill={paint("shoe")} stroke="white" strokeWidth="3"/><rect x="63" y="288" width="30" height="97" rx="15" fill={skin}/></g>)}
<path d="M96 228Q128 263 160 228Q224 234 224 324L188 332L181 299L190 363H66L75 299L68 332L32 324Q32 234 96 228" fill={paint("top")}/>
<path d="M91 232Q128 274 165 232" fill="none" stroke={has(6)?gold:"#ffffff80"} strokeWidth="6"/>
{[1,2,3,4,8,9].includes(a.haut)&&<path d="M99 243L128 279L157 243M128 279V361" stroke="white" opacity=".75" strokeWidth="4" fill="none"/>}
{has(7)&&<g stroke="#643728" strokeWidth="10"><path d="M71 246L199 354"/><rect x="159" y="329" width="61" height="45" rx="12" fill="#db9756"/></g>}{has(8)&&<circle cx="49" cy="355" r="13" fill="#29233a" stroke={gold} strokeWidth="5"/>}</g></g></svg>}
