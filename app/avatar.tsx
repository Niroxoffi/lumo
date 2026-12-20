import {useState} from "react"
export type Person={name:string,photo?:string}
const palette=[["#ded6ff","#513096"],["#ffe0ca","#963910"],["#c9edff","#054779"],["#ffd9ea","#983160"],["#cbf3e7","#10634e"],["#fff0bd","#794609"]]
const sizes={xs:32,sm:42,md:56,lg:68,xl:128}
export function Avatar({p,size="md",online=false}:{p:Person,size?:number|keyof typeof sizes,online?:boolean}){
const [failed,setFailed]=useState("")
const key=p.name.normalize("NFC").toLowerCase()
const hash=Array.from(key).reduce((a,c)=>(a*31+c.codePointAt(0)!)>>>0,0)
const [background,color]=palette[hash%palette.length]
const px=typeof size==="number"?size:sizes[size]
return <span className="face" role="img" aria-label={p.name+(online?" en ligne":"")} title={p.name} style={{width:px,height:px,background,color,fontSize:px*.44}}>
{p.photo&&failed!==p.photo?<img alt="" src={p.photo} draggable={false} onError={()=>setFailed(p.photo!)}/>:Array.from(p.name)[0]?.toLocaleUpperCase("fr")}
{online&&<i aria-hidden="true"/>}</span>}
