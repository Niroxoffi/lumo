import {Medal,Gamepad2,Crown,UsersRound,LockKeyhole,Trophy,ChevronRight,History,DoorOpen,UserRoundPlus, type LucideIcon} from "lucide-react"
import {Avatar,type Person} from "./avatar"
import games from "../content/games.json"
export type Player=Person&{id:string,online:boolean}
export type Social={id:string,people:Player[],friends:string[],invites:string[],offline?:boolean,results?:{id:string,game:number,score:number,won:boolean,at:number}[],openRooms?:{code:string,host:string,game:number}[]}
export type Go=(page:string)=>void
export function Heading({title,action="Tout voir",onClick}:{title:string,action?:string,onClick?:()=>void}){return <div className="block-heading"><h2>{title}</h2>{onClick&&<button onClick={onClick}>{action}<ChevronRight size={17} strokeWidth={3}/></button>}</div>}
export function Empty({icon:Icon,title,action,onClick}:{icon:LucideIcon,title:string,action:string,onClick:()=>void}){return <div className="empty"><div className="illustration"><Icon aria-hidden="true" size={32} strokeWidth={1.9}/></div><div><strong>{title}</strong><button onClick={onClick}>{action}<ChevronRight size={16}/></button></div></div>}
export function Friends({s,people,set,invite}:{s:Social,people:Player[],set:Go,invite:(id?:string)=>void}){
const online=people.filter(p=>p.online)
return <div className="online"><div className="block-heading"><h2>Amis en ligne</h2><button onClick={()=>invite()}><UserRoundPlus size={17}/> Inviter</button></div>
{!s.id&&!s.offline?<div className="loading" role="status" aria-label="Chargement des amis"/>:online.length?<div className="buddies">{online.map(p=><button key={p.id} onClick={()=>invite(p.id)} aria-label={"Inviter "+p.name}><Avatar p={p} online/><strong>{p.name}</strong></button>)}</div>:<Empty icon={UserRoundPlus} title={people.length?"Tes amis sont hors ligne":"Ajoute tes premiers amis"} action={people.length?"Voir mes amis":"Trouver des amis"} onClick={()=>set("Amis")}/>}
</div>}
export function Ranking({s,set,full=false}:{s:Social,set:Go,full?:boolean}){
const wins=new Map<string,number>()
for(const r of s.results||[])if(r.won)wins.set(r.id,(wins.get(r.id)||0)+1)
const ranked=s.people.filter(p=>wins.has(p.id)).sort((a,b)=>wins.get(b.id)!-wins.get(a.id)!)
const pos=ranked.findIndex(p=>p.id===s.id)
return <div className="ranking">{!full&&<Heading title="Mon classement" onClick={()=>set("Classement")}/>}
{ranked.length?<div className="panel"><p>Ma position · {pos<0?"Non classé":pos+1}</p>{ranked.slice(0,full?10:3).map((p,i)=><div className="person-row" key={p.id}>{i+1}<Avatar p={p} size="sm" online={p.online}/><strong>{p.name}</strong><b>{wins.get(p.id)} V</b></div>)}</div>:<Empty icon={Trophy} title="Sois le premier !" action="Découvrir les jeux" onClick={()=>set("Jeux")}/>}</div>}
export function Medals({s,set,full=false}:{s:Social,set:Go,full?:boolean}){
const mine=s.results?.filter(r=>r.id===s.id)||[]
const items:[LucideIcon,string,boolean][]=[[UsersRound,"Premier ami",s.friends.length>0],[Gamepad2,"Première partie",mine.length>0],[Crown,"Première victoire",mine.some(r=>r.won)],[Medal,"Dix victoires",mine.filter(r=>r.won).length>=10]]
return <div className="medals">{!full&&<Heading title="Mes trophées" onClick={()=>set("Trophées")}/>}<div className="panel awards">{items.map(([Icon,name,got])=><div key={name} className={got?"earned":""} aria-label={name+(got?" obtenu":" verrouillé")}><div><Icon size={28}/>{!got&&<LockKeyhole size={15}/>}</div>{name}</div>)}</div></div>}
export function Recent({s,set}:{s:Social,set:Go}){
const items=s.results?.filter(r=>r.id===s.id).sort((a,b)=>b.at-a.at).slice(0,5)||[]
return <div className="recent"><Heading title="Dernières parties"/>{items.length?<div className="panel">{items.map(r=><p key={r.at}>{games[r.game]?.nom} · {r.score} · {new Date(r.at).toLocaleDateString("fr")}</p>)}</div>:<Empty icon={History} title="Aucune partie jouée" action="Choisir un jeu" onClick={()=>set("Jeux")}/>}</div>}
export function Invitations({s,set,join}:{s:Social,set:Go,join:(c:string)=>void}){
const rooms=s.openRooms||[]
const codes=Array.from(new Set([...s.invites,...rooms.map(r=>r.code)]))
return <div className="invites"><Heading title="Salons et invitations"/>{codes.length?<div className="panel">{codes.map(c=>{let r=rooms.find(x=>x.code===c);return <div key={c} className="person-row"><DoorOpen/><strong>{r?games[r.game].nom+" · "+r.host:"Invitation"}</strong><button className="blue" onClick={()=>join(c)}>Rejoindre {c}</button></div>})}</div>:<Empty icon={DoorOpen} title="Crée ton premier salon" action="Créer un salon" onClick={()=>set("Créer")}/>}</div>}