import {useEffect,useRef,useState} from "react"
import {ChevronLeft,Copy,Plus,Crown,Send,X,UserPlus,Pencil,LogOut} from "lucide-react"
import {Avatar,type Person} from "./avatar"
import {Lobby,Nav,Cover} from "./home"
import games from "../content/games.json"
import "./lumo.css"
import "./room.css"
import EditProfile from "./edit-profile"
import Detail from "./detail"
import {Ranking,Medals,Empty,type Social,type Player} from "./social-cards"
type State=Social&{queue?:number,room?:{ids:string[],game:number,code:string,size:number,started:boolean,messages:{id:string,name:string,text:string,at:number}[]}}
type Account={name:string,username:string,email:string,salt:string,photo?:string}
export default function Hub({account,logout,update}:{account:Account,logout:()=>void,update:(p:Person)=>void}){
const uid=account.salt,k="lumo-device-"+uid
const [token]=useState(()=>{let value=localStorage.getItem(k)||crypto.randomUUID();localStorage.setItem(k,value);return value})
const [page,switchPage]=useState("Accueil"),[game,pick]=useState(0),[size,seats]=useState(2),[code,type]=useState(""),[text,write]=useState(""),[notice,tell]=useState(""),[invite,show]=useState(false)
const [visible,allow]=useState(false),[recipient,selectFriend]=useState("")
function set(next:string){if(next!==page){switchPage(next);window.scrollTo(0,0)}}
const [s,sync]=useState<State>({id:"",people:[],friends:[],invites:[]})
const me={name:account.name||account.username,photo:account.photo||s.people.find(p=>p.id===s.id)?.photo},room=s.room,host=room?.ids[0]===s.id,players=room?.ids.map(id=>s.people.find(p=>p.id===id)!)||[],friends=s.people.filter(p=>s.friends.includes(p.id)),messages=useRef<HTMLDivElement>(null)
useEffect(()=>{if(!notice)return;let t=setTimeout(()=>tell(''),3000);return()=>clearTimeout(t)},[notice]);const seq=useRef(0),pending=useRef(false)
async function request(action:string,extra={}){
let r=await fetch("/api/social",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token,action,name:me.name,...extra})})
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
else if(room||action==="leave"){set("Accueil");show(false);selectFriend("");allow(false);if(action!=="leave")tell("Tu as quitté le salon.")}
return true
}catch(e){tell((e as Error).message);return false}finally{if(action!=="poll")pending.current=false}}
useEffect(()=>{if(s.offline||page==="Modifier")return
let active=true,t:number;async function poll(){await run("poll");if(active)t=window.setTimeout(poll,room||page==="File"?900:3500)}
t=window.setTimeout(poll,100);return()=>{active=false;clearTimeout(t)}},[account.name,page,room?.code,s.offline])
useEffect(()=>{let c=new URLSearchParams(location.search).get("salon");if(c){history.replaceState(null,"",location.pathname);void run("join",{code:c.toUpperCase()})}},[account.name])
useEffect(()=>{if(messages.current)messages.current.scrollTop=messages.current.scrollHeight},[room?.messages.at(-1)?.at])
async function share(){
const url=location.origin+"/"
try{if(navigator.share){await navigator.share({title:"Lumo",text:"On joue ensemble sur Lumo ?",url});return}}catch(e){if((e as Error).name==="AbortError")return}
try{await navigator.clipboard.writeText(url);tell("Lien copié")}catch{window.prompt("Copie ce lien pour inviter tes amis",url)}
}
function open(i:number){selectFriend("");allow(false);pick(i);set("Jeu");window.scrollTo(0,0)}
function back(title:string,fn=()=>set("Accueil")){return <header><button aria-label="Retour" onClick={fn}><ChevronLeft/></button><h1>{title}</h1></header>}
const played=(s.results||[]).filter(r=>r.id===s.id)
function list(ps:Player[]){return ps.filter(p=>p.id!==s.id).map(p=><div key={p.id} className="person-row"><Avatar p={p} online={p.online}/><strong>{p.name}</strong>{room?<button onClick={async()=>{if(await run("invite",{target:p.id}))tell("Invitation envoyée")}}>Inviter</button>:!s.friends.includes(p.id)&&<button aria-label={"Ajouter "+p.name} onClick={()=>run("friend",{target:p.id})}><UserPlus/></button>}</div>)}
const availableLocally=(name:string)=>!JSON.parse(localStorage.getItem("lumo-local-accounts-v1")||"[]").some((x:Account)=>x.email!==account.email&&[x.name,x.username].some(v=>v.toLowerCase()===name.toLowerCase()))
async function checkName(name:string){
if(!availableLocally(name))return "Pseudo déjà utilisé"
const data=await request("check",{name})
return data.offline?"Disponible sur cet appareil":data.available?"Disponible":"Pseudo déjà utilisé"
}
async function saveProfile(p:Person){
if(!(await checkName(p.name)).startsWith("Disponible"))throw Error("Pseudo déjà utilisé")
let photoChange
if(p.photo!==me.photo&&!s.offline){
const {uploadPhoto}=await import("./photo-storage")
photoChange=await uploadPhoto(uid,p.photo)
if(!photoChange&&process.env.NODE_ENV==="development")photoChange={local:p.photo||null}
}
if(p.photo!==me.photo&&me.photo?.startsWith("https:")&&!photoChange)throw Error("Reconnecte-toi pour modifier la photo distante.")
const result:State=await request("save",{name:p.name,photoChange})
if(!result.offline){sync(result);if(photoChange)p.photo=result.people.find(u=>u.id===result.id)?.photo}
if(result.offline||(!photoChange&&p.photo?.startsWith("data:")))tell("Profil enregistré sur cet appareil")
try{update(p)}catch{throw Error("Espace de stockage insuffisant sur cet appareil.")}
set("Profil")
}
return <main className="lumo">
{page==="Modifier"&&<EditProfile me={me} check={checkName} save={saveProfile} back={()=>set("Profil")}/>}
{notice&&<button className="toast" role="alert" onClick={()=>tell("")}>{notice} <X size={14}/></button>}
{["Accueil","Jeux"].includes(page)&&<Lobby me={me} s={s} friends={friends} join={code=>run("join",{code})} invite={id=>{if(id){selectFriend(id);set("Créer")}else set("Inviter")}} share={share} open={open} set={set} all={page==="Jeux"}/>}
{page==="Trophées"&&<section className="narrow">{back("Mes trophées")}<Medals s={s} set={set} full/></section>}
{page==="Classement"&&<section className="narrow">{back("Classement")}<Ranking s={s} set={set} full/></section>}
{page==="Inviter"&&<section className="narrow">{back("Inviter un ami")}<p>Choisis un ami pour créer un salon ou partage Lumo.</p>{friends.map(p=><div key={p.id} className="person-row"><Avatar p={p} online={p.online}/><strong>{p.name}</strong><button onClick={()=>{selectFriend(p.id);set("Créer")}}>Inviter</button></div>)}<button className="blue launch" onClick={share}>Partager le lien</button></section>}
{page==="Profil"&&<section className="narrow user-profile">{back("Mon profil")}<div className="profile"><Avatar p={me} size="xl" online={!s.offline}/><h1>{me.name}</h1><button onClick={()=>set("Modifier")}><Pencil size={16}/> Modifier le profil</button></div>
<div className="stats">{[[played.length,"Parties"],[played.filter(r=>r.won).length,"Victoires"],[friends.length,"Amis"]].map(([value,label])=><div key={label}><strong>{value}</strong>{label}</div>)}</div>
<Medals s={s} set={set}/><h2>Mes amis</h2>{friends.length?list(friends):<Empty title="Ajoute tes premiers amis" action="Trouver des amis" icon={UserPlus} onClick={()=>set("Amis")}/>}<button className="logout" onClick={logout}><LogOut size={18}/> Se déconnecter</button></section>}
{["Amis","Notifications","Code"].includes(page)&&<section className="narrow">{back(page==="Code"?"Rejoindre par code":page)}{s.offline&&<p>Salons et invitations hors ligne</p>}<h2>Invitations</h2>{s.invites.map(c=><button key={c} onClick={()=>run("join",{code:c})}>Rejoindre {c}</button>)}{!s.invites.length&&<p>Aucune invitation</p>}<form className="row" onSubmit={e=>{e.preventDefault();run("join",{code})}}><input autoFocus={page==="Code"} aria-label="Code" placeholder="Code du salon" maxLength={6} value={code} onChange={e=>type(e.target.value.toUpperCase())}/><button className="blue">Rejoindre</button></form><h2>Mes amis</h2>{list(friends)}<h2>Joueurs</h2>{list(s.people.filter(p=>!s.friends.includes(p.id)))}{!s.people.some(p=>p.id!==s.id&&!s.friends.includes(p.id))&&<Empty title="Retrouve tes amis sur Lumo" action="Partager le lien" onClick={share} icon={UserPlus}/>}</section>}
{page==="Jeu"&&<Detail results={s.results?.filter(x=>x.game===game)} people={s.people} myId={s.id} i={game} uid={uid} set={set} queue={()=>run("queue",{game,size:2})} invite={()=>{show(true);set("Créer")}}>{friends.some(p=>p.online)?friends.filter(p=>p.online).map(p=><div key={p.id} className="row"><Avatar p={p} online/>{p.name}<button onClick={async()=>{if(await run("create",{game,size}))await run("invite",{target:p.id})}}>Inviter</button></div>):<p>Aucun ami connecté</p>}</Detail>}
{page==="File"&&<section>{back("Recherche d’un adversaire",()=>void run("leave"))}{games[game].nom}<button onClick={()=>run("leave")}>Annuler</button></section>}
{page==="Créer"&&<section className="narrow">{back("Salon privé",()=>{selectFriend("");set("Accueil")})}<select aria-label="Jeu" value={game} onChange={e=>pick(+e.target.value)}>{games.map((g,i)=><option key={i} value={i}>{g.nom}</option>)}</select><select aria-label="Places" value={size} onChange={e=>seats(+e.target.value)}>{[2,3,4].map(n=><option key={n} value={n}>{n} places</option>)}</select><label className="row">Ouvrir à mes amis<input type="checkbox" checked={visible} onChange={e=>allow(e.target.checked)}/></label>{recipient&&<p>Invitation pour {friends.find(p=>p.id===recipient)?.name}</p>}<button className="blue launch" onClick={async()=>{if(await run("create",{game,size,visible})&&recipient){if(await run("invite",{target:recipient}))tell("Invitation envoyée");selectFriend("")}}}>Créer le salon</button></section>}
{page==="Salon"&&room&&<section className="room">{back("Salon privé",()=>void run("leave"))}<div className="cover"><Cover i={room.game}/></div><div className="versus">{[0,1].map(i=><span key={i}>{players[i]?<Avatar p={players[i]} size={90} online/>:<button aria-label="Afficher les invitations" onClick={()=>show(true)}><Plus/></button>}</span>)}</div>
<div className="row"><h2>Joueurs</h2><button aria-label="Copier le lien" onClick={async()=>{let link=location.origin+"/?salon="+room.code;try{await navigator.clipboard.writeText(link);tell("Lien copié")}catch{tell(link)}}}><Copy/> <code>{room.code}</code></button></div>
<div className="row">{players.map((p,i)=><div key={p.id}><Avatar p={p}/>{!i?<Crown size={18}/>:host&&<button aria-label={"Exclure "+p.name} onClick={()=>run("kick",{target:p.id})}><X size={14}/></button>}<small>{p.name}</small></div>)}{players.length<room.size&&<button aria-label="Inviter un ami" className="add" onClick={()=>show(!invite)}><Plus/></button>}</div>
{invite&&<div>{friends.length?list(friends):"Copie le lien pour inviter un ami."}</div>}
<div ref={messages} className="messages" role="log">{room.messages.map(m=><div key={m.id+m.at} className={m.id===s.id?"mine":""}><Avatar size="xs" p={s.people.find(p=>p.id===m.id)||me} online={room.ids.includes(m.id)}/><span>{m.text}</span></div>)}</div>
<form className="row" onSubmit={async e=>{e.preventDefault();if(await run("chat",{text}))write("")}}><input placeholder="Message" aria-label="Message" maxLength={300} value={text} onChange={e=>write(e.target.value)}/><button aria-label="Envoyer" className="blue"><Send/></button></form>
{host?<button className="blue launch" disabled={players.length<2} onClick={()=>run("start")}>Lancer la partie</button>:<p>En attente de l’hôte</p>}</section>}
{page==="Partie"&&<section>{back(games[game].nom,()=>room?void run("leave"):set("Jeu"))}<div className="cover"><Cover i={game}/><div className="caption"><Avatar p={me}/>{me.name} · 0 – 0 · {players.find(p=>p.id!==s.id)?.name||"Bot"}</div></div><h1>Ce jeu arrive bientôt</h1>{games[game].controles.map(x=><button key={x} disabled>{x}</button>)}<button onClick={()=>room?run("leave"):set("Jeu")}>Retour</button>{null}</section>}
{["Accueil","Jeux","Profil","Amis","Notifications"].includes(page)&&<Nav page={page} set={set}/>}</main>}

