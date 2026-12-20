import {Bell,Play,Home,Users,Gamepad2,User} from "lucide-react"
import games from "../content/games.json"
import Doll from "./doll"
import type {Person} from "./studio"
export function Face({p,size=52,online=true}:{p:Person,size?:number,online?:boolean}){return <span className="face" title={p.name} style={{width:size,height:size}}><Doll frame={size<50?"round":"bust"} a={p.look}/>{online&&<i aria-label="En ligne"/>}</span>}
export function Cover({i,card=false}:{i:number,card?:boolean}){let url="/games/"+(card?"card-":"")+games[i].id;return <picture><source srcSet={url+".avif"} type="image/avif"/><img src={url+".webp"} alt=""/></picture>}
export function Nav({page,set}:{page:string,set:(s:string)=>void}){return <nav>{[Home,Users,Gamepad2,User].map((Icon,i)=>{let n=["Accueil","Amis","Jeux","Profil"][i];return <button key={n} onClick={()=>set(n)} aria-current={page===n?"page":undefined}><Icon/>{n}</button>})}</nav>}
export function Lobby({me,count,open,set,all}:{me:Person,count:number,open:(i:number)=>void,set:(s:string)=>void,all:boolean}){
function card(i:number){let g=games[i];return <button key={g.id} aria-label={g.nom} className={"card "+(!all&&!i?"hero":"")} style={{animationDelay:i*35+"ms"}} onClick={()=>open(i)}><Cover i={i} card/><span className="badge">{g.statut}</span><span className="caption">{g.nom}{!i&&!all&&<b><Play size={16} fill="currentColor"/> Jouer</b>}</span></button>}
return <section><header><button aria-label="Mon profil" onClick={()=>set("Profil")}><Face p={me}/></button><h1>{all?"Jeux":"Bonjour, "+me.name}</h1><button aria-label="Notifications" onClick={()=>set("Notifications")}><Bell/><sup>{count}</sup></button></header>{all?<div className="cards">{games.map((_,i)=>card(i))}</div>:<>{card(0)}<h2>Jeux populaires</h2><div className="cards">{games.slice(1,7).map((_,i)=>card(i+1))}</div><h2>Encore plus de jeux</h2><div className="rail">{games.slice(7).map((_,i)=>card(i+7))}</div></>}</section>}
