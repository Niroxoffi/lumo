import {useEffect,useRef,useState} from "react"
import {ChevronLeft,Copy,Plus,Crown,Send,X,UserPlus} from "lucide-react"
import {base,Look} from "./doll"
import Studio,{Person} from "./studio"
import {Lobby,Nav,Cover,Face} from "./home"
import games from "../content/games.json"
import "./lumo.css"
import "./room.css"
import Detail from "./detail"
type Player=Person&{id:string,online:boolean}
type State={results?:{id:string,game:number,score:number,won:boolean,at:number}[],id:string,people:Player[],friends:string[],invites:string[],queue?:number,offline?:boolean,room?:{ids:string[],game:number,code:string,size:number,started:boolean,messages:{id:string,name:string,text:string,at:number}[]}}
type Account={name:string,username:string,email:string,salt:string,look?:Look}
export default function Hub({account,logout,update}:{account:Account,logout:()=>void,update:(p:Person)=>void}){
const uid=account.salt,k="lumo-device-"+uid
const [token]=useState(()=>{let value=localStorage.getItem(k)||crypto.randomUUID();localStorage.setItem(k,value);return value})
const [page,set]=useState(account.look?"Accueil":"Studio"),[game,pick]=useState(0),[size,seats]=useState(2),[code,type]=useState(""),[text,write]=useState(""),[notice,tell]=useState(""),[invite,show]=useState(false)
const [s,sync]=useState<State>({id:"",people:[],friends:[],invites:[]})
const me={name:account.name||account.username,look:account.look||base},room=s.room,host=room?.ids[0]===s.id,players=room?.ids.map(id=>s.people.find(p=>p.id===id)!)||[],friends=s.people.filter(p=>s.friends.includes(p.id)),messages=useRef<HTMLDivElement>(null)
useEffect(()=>{if(!notice)return;let t=setTimeout(()=>tell(''),3000);return()=>clearTimeout(t)},[notice]);const seq=useRef(0),pending=useRef(false)
async function request(action:string,extra={}){
let r=await fetch("/api/social",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token,action,...extra})})
let data=await r.json();if(data.error)throw Error(data.error);return data}
async function run(action:string,extra={}){
if(action==="poll"&&pending.current)return; if(action!=="poll")pending.current=true;let n=++seq.current
try{if(action!=="poll")tell("")
let data:State=await request(action,extra)
if(n!==seq.current)return
if(data.offline&&action!=="save"&&action!=="poll")throw Error("Salons en ligne indisponibles")
if(data.offline){sync({...s,offline:true});return}
sync(data)
if(data.room){pick(data.room.game);set(data.room.started?"Partie":"Salon")}
else if(data.queue!==undefined)set("File")
else if(room||action==="leave"){set("Accueil");show(false);if(action!=="leave")tell("Tu as quitté le salon.")}
return true
}catch(e){tell((e as Error).message);return false}finally{if(action!=="poll")pending.current=false}}
useEffect(()=>{if(!account.look||s.offline)return
let active=true,t:number;async function poll(){await run("poll");if(active)t=window.setTimeout(poll,room||page==="File"?900:3500)}
t=window.setTimeout(poll,100);return()=>{active=false;clearTimeout(t)}},[account.look,page,room?.code,s.offline])
useEffect(()=>{if(!account.look)return;let c=new URLSearchParams(location.search).get("salon");if(c){history.replaceState(null,"",location.pathname);void run("join",{code:c.toUpperCase()})}},[account.look])
useEffect(()=>{if(messages.current)messages.current.scrollTop=messages.current.scrollHeight},[room?.messages.at(-1)?.at])
function open(i:number){pick(i);set("Jeu");window.scrollTo(0,0)}
function back(title:string,fn=()=>set("Accueil")){return <header><button aria-label="Retour" onClick={fn}><ChevronLeft/></button><h1>{title}</h1></header>}
function list(ps:Player[]){return ps.filter(p=>p.id!==s.id).map(p=><div key={p.id} className="row"><Face p={p} online={p.online}/>{p.name}{room?<button onClick={async()=>{if(await run("invite",{target:p.id}))tell("Invitation envoyée")}}>Inviter</button>:!s.friends.includes(p.id)&&<button aria-label={"Ajouter "+p.name} onClick={()=>run("friend",{target:p.id})}><UserPlus/></button>}</div>)}
let local=(name:string)=>!JSON.parse(localStorage.getItem("lumo-local-accounts-v1")||"[]").some((x:Account)=>x.email!==account.email&&[x.name,x.username].some(v=>v.toLowerCase()===name.toLowerCase()))
return <main className="lumo">{notice&&<button className="toast" role="alert" onClick={()=>tell("")}>{notice} <X size={14}/></button>}
{page==="Studio"&&<Studio initial={me} uid={uid} cancel={account.look?()=>set("Profil"):undefined} check={async name=>local(name)&&(await request("check",{name})).available!==false} save={async p=>{let result=await request("save",p);if(!result.offline)sync(result);else {sync({...s,offline:true});tell("Sauvegardé sur cet appareil uniquement")};update(p);set("Accueil")}}/>}
{["Accueil","Jeux"].includes(page)&&<Lobby me={me} count={s.invites.length} open={open} set={set} all={page==="Jeux"}/>}
{page==="Profil"&&<section className="narrow">{back("Mon profil")}<div className="profile"><Face p={me} size={160}/><h1>{me.name}</h1>@{me.name}<p><button onClick={()=>set("Studio")}>Modifier l’avatar</button></p></div><h2>Mes amis</h2>{list(friends)}<button onClick={logout}>Se déconnecter</button></section>}
{["Amis","Notifications"].includes(page)&&<section className="narrow">{back(page)}{s.offline&&<p>Salons et invitations hors ligne</p>}<h2>Invitations</h2>{s.invites.map(c=><button key={c} onClick={()=>run("join",{code:c})}>Rejoindre {c}</button>)}{!s.invites.length&&<p>Aucune invitation</p>}<form className="row" onSubmit={e=>{e.preventDefault();run("join",{code})}}><input aria-label="Code" placeholder="Code du salon" maxLength={6} value={code} onChange={e=>type(e.target.value.toUpperCase())}/><button className="blue">Rejoindre</button></form><h2>Mes amis</h2>{list(friends)}<h2>Joueurs</h2>{list(s.people.filter(p=>!s.friends.includes(p.id)))}</section>}
{page==="Jeu"&&<Detail results={s.results?.filter(x=>x.game===game)} people={s.people} myId={s.id} i={game} uid={uid} set={set} queue={()=>run("queue",{game,size:2})} invite={()=>{show(true);set("Créer")}}>{friends.some(p=>p.online)?friends.filter(p=>p.online).map(p=><div key={p.id} className="row"><Face p={p}/>{p.name}<button onClick={async()=>{if(await run("create",{game,size}))await run("invite",{target:p.id})}}>Inviter</button></div>):<p>Aucun ami connecté</p>}</Detail>}
{page==="File"&&<section>{back("Recherche d’un adversaire",()=>void run("leave"))}{games[game].nom}<button onClick={()=>run("leave")}>Annuler</button></section>}
{page==="Créer"&&<section className="narrow">{back("Salon privé",()=>set("Jeu"))}<select aria-label="Jeu" value={game} onChange={e=>pick(+e.target.value)}>{games.map((g,i)=><option key={i} value={i}>{g.nom}</option>)}</select><select aria-label="Places" value={size} onChange={e=>seats(+e.target.value)}>{[2,3,4].map(n=><option key={n} value={n}>{n} places</option>)}</select><button className="blue" onClick={()=>run("create",{game,size})}>Créer le salon</button></section>}
{page==="Salon"&&room&&<section className="room">{back("Salon privé",()=>void run("leave"))}<div className="cover"><Cover i={room.game}/></div><div className="versus">{[0,1].map(i=><span key={i}>{players[i]?<Face p={players[i]} size={90}/>:<button aria-label="Afficher les invitations" onClick={()=>show(true)}><Plus/></button>}</span>)}</div>
<div className="row"><h2>Joueurs</h2><button aria-label="Copier le lien" onClick={async()=>{let link=location.origin+"/?salon="+room.code;try{await navigator.clipboard.writeText(link);tell("Lien copié")}catch{tell(link)}}}><Copy/> <code>{room.code}</code></button></div>
<div className="row">{players.map((p,i)=><div key={p.id}><Face p={p}/>{!i?<Crown size={18}/>:host&&<button aria-label={"Exclure "+p.name} onClick={()=>run("kick",{target:p.id})}><X size={14}/></button>}<small>{p.name}</small></div>)}{players.length<room.size&&<button aria-label="Inviter un ami" className="add" onClick={()=>show(!invite)}><Plus/></button>}</div>
{invite&&<div>{friends.length?list(friends):"Copie le lien pour inviter un ami."}</div>}
<div ref={messages} className="messages" role="log">{room.messages.map(m=><div key={m.id+m.at} className={m.id===s.id?"mine":""}><Face size={34} p={s.people.find(p=>p.id===m.id)||me} online={room.ids.includes(m.id)}/><span>{m.text}</span></div>)}</div>
<form className="row" onSubmit={async e=>{e.preventDefault();if(await run("chat",{text}))write("")}}><input placeholder="Message" aria-label="Message" maxLength={300} value={text} onChange={e=>write(e.target.value)}/><button aria-label="Envoyer" className="blue"><Send/></button></form>
{host?<button className="blue launch" disabled={players.length<2} onClick={()=>run("start")}>Lancer la partie</button>:<p>En attente de l’hôte</p>}</section>}
{page==="Partie"&&<section>{back(games[game].nom,()=>room?void run("leave"):set("Jeu"))}<div className="cover"><Cover i={game}/><div className="caption"><Face p={me}/>{me.name} · 0 – 0 · {players.find(p=>p.id!==s.id)?.name||"Bot"}</div></div><h1>Ce jeu arrive bientôt</h1>{games[game].controles.map(x=><button key={x} disabled>{x}</button>)}<button onClick={()=>room?run("leave"):set("Jeu")}>Retour</button>{null}</section>}
{["Accueil","Jeux","Profil","Amis","Notifications"].includes(page)&&<Nav page={page} set={set}/>}</main>}

