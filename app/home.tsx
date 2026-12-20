import {useEffect,useRef,useState} from "react"
import {Bell,Play,Home,Users,Gamepad2,User,Search,MessageCircle,ChevronRight,UserPlus,Trophy,Medal,Plus,Hash,Share2,X,Pause} from "lucide-react"
import games from "../content/games.json"
import {Avatar,type Person} from "./avatar"
import {Friends,Recent,Ranking,Medals,Invitations,type Go,type Social,type Player} from "./social-cards"
import "./dashboard.css"
function Logo(){return <div className="lumo-logo"><svg viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" d="M27 5Q32-4 37 5L45 19L59 27Q68 32 59 37L45 45L37 59Q32 68 27 59L19 45L5 37Q-4 32 5 27L19 19Z"/><path d="M16 31q4-7 8 0m16 0q4-7 8 0M26 36q6 8 12 0" fill="none" stroke="white" strokeWidth="3.3" strokeLinecap="round"/></svg>lumo</div>}
export function Cover({i,card=false,hero=false}:{i:number,card?:boolean,hero?:boolean}){
const path="/games/"+(card?"card-":"")+games[i].id
return <picture>{card&&i<=4&&<source media={i===0?"(max-width: 490px)":"(max-width: 430px)"} srcSet={path+"-sm.avif"} type="image/avif"/>}<source type="image/avif" srcSet={path+".avif"}/>{card&&i<=4&&<source media="(max-width: 430px)" srcSet={path+"-sm.webp"}/>}<img src={path+".webp"} alt="" fetchPriority={hero?"high":"auto"} loading={i>4&&card?"lazy":"eager"}/></picture>}
export function Nav({page,set}:{page:string,set:Go}){return <nav aria-label="Navigation principale"><Logo/>{[Home,Gamepad2,Users,User].map((Icon,i)=>{let n=["Accueil","Jeux","Amis","Profil"][i];return <button key={n} onClick={()=>set(n)} aria-current={page===n?"page":undefined}><Icon strokeWidth={1.8} fill={!i&&page===n?"currentColor":"none"}/>{n}</button>})}</nav>}
const slides=[0,4,2]
function Spotlight({open}:{open:(i:number)=>void}){
const [slide,show]=useState(0),[paused,pause]=useState(false),[hover,hold]=useState(false)
const touch=useRef<number|null>(null)
const i=slides[slide]
useEffect(()=>{const reduced=matchMedia("(prefers-reduced-motion: reduce)")
if(paused||hover||reduced.matches)return
const t=setInterval(()=>{if(!document.hidden&&!reduced.matches)show(n=>(n+1)%slides.length)},7500)
return()=>clearInterval(t)},[paused,hover])
return <div className="spot" aria-label="À la une" aria-roledescription="carrousel" role="region" onMouseEnter={()=>hold(true)} onMouseLeave={()=>hold(false)} onFocus={e=>{if(e.target.matches(":focus-visible"))hold(true)}} onBlur={()=>hold(false)} onTouchStart={e=>{if((e.target as HTMLElement).closest(".indicators"))return;touch.current=e.touches[0].clientX;pause(true)}} onTouchEnd={e=>{if(touch.current===null)return;const d=e.changedTouches[0].clientX-touch.current;if(Math.abs(d)>35)show((slide+(d>0?2:1))%3);touch.current=null}}>
<button className="hero" aria-label={games[i].nom} onClick={()=>open(i)}><Cover key={i} i={i} card hero/>
<span className="spot-copy"><small>{["À la une","Populaire","Nouveau"][slide]}</small><strong>{games[i].nom}</strong><span>Bientôt</span></span><b><Play size={16} fill="currentColor"/>Jouer</b></button>
<div className="indicators">{slides.map((id,j)=><button key={id} aria-label={"Afficher "+games[id].nom} aria-current={slide===j?"true":undefined} onClick={()=>{pause(true);show(j)}}/>)}<button className="autoplay" aria-label={paused?"Relancer le carrousel":"Suspendre le carrousel"} onClick={()=>{hold(false);pause(!paused)}}>{paused?<Play size={12}/>:<Pause size={12}/>}</button></div></div>}
const normalize=(x:string)=>x.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[- ]/g,"")
export function Lobby({me,s,open,set,all,friends,invite,join,share}:{me:Person,s:Social,open:(i:number)=>void,set:Go,all:boolean,friends:Player[],invite:(id?:string)=>void,join:(c:string)=>void,share:()=>void}){
const [search,toggle]=useState(false),[query,type]=useState(""),[category,filter]=useState("Tous")
const input=useRef<HTMLInputElement>(null)
useEffect(()=>{if(search)input.current?.focus()},[search])
const filtered=games.flatMap((g,i)=>(category==="Tous"||category===g.categorie)&&normalize(g.nom).includes(normalize(query))?[i]:[])
function card(i:number,j:number){let g=games[i];return <button key={g.id} aria-label={g.nom} className="game-card" style={{animationDelay:j*36+"ms"}} onClick={()=>open(i)}><Cover i={i} card/><span>Bientôt</span><strong>{g.nom}</strong></button>}
return <section className="dashboard">
<header className="mast"><Logo/><div className="tools"><button aria-expanded={search} aria-label="Rechercher" onClick={()=>{toggle(!search);filter("Tous");type("");if(all)input.current?.focus()}}><Search/></button><button aria-label="Messages et invitations" onClick={()=>set("Amis")}><MessageCircle/></button><button aria-label="Notifications" onClick={()=>set("Notifications")}><Bell/>{s.invites.length>0&&<sup key={s.invites.length}>{s.invites.length}</sup>}</button></div></header>
<div className="greeting"><button aria-label="Mon profil" onClick={()=>set("Profil")}><Avatar p={me} size="lg" online={!s.offline}/></button><h1>{all?"Jeux":"Salut, "+me.name+" !"}</h1></div>
{(search||all)&&<div className="finder"><div><Search size={20}/><input ref={input} type="search" aria-label="Rechercher un jeu" placeholder="Rechercher un jeu" value={query} onChange={e=>type(e.target.value)}/><button aria-label="Fermer la recherche" onClick={()=>{type("");filter("Tous");toggle(false);if(all)set("Accueil")}}><X size={20}/></button></div>
<div className="filters">{["Tous","Sport","Cartes","Plateau","Course","Adresse"].map(c=><button key={c} aria-pressed={category===c} onClick={()=>filter(c)}>{c}</button>)}</div></div>}
{(all||search)?<div className="game-grid" key={query+category}>{filtered.length?filtered.map(card):<p role="status">Aucun jeu trouvé. Essaie un autre nom ou filtre.</p>}</div>:<div className="home-layout">
<Spotlight open={open}/>
<Friends s={s} people={friends} set={set} invite={invite}/>
<div className="popular"><div className="block-heading"><h2>Jeux populaires</h2><button onClick={()=>set("Jeux")}>Tout voir <ChevronRight size={17} strokeWidth={3}/></button></div><div className="game-grid">{[2,4,1,3,5,6].map(card)}</div></div>
<div className="shortcuts">{[Plus,Hash,UserPlus,Trophy,Medal].map((Icon,i)=><button key={i} onClick={()=>i===2?invite():set(["Créer","Code","","Classement","Trophées"][i])}><span><Icon/></span>{["Créer un salon","Rejoindre par code","Inviter un ami","Classement","Trophées"][i]}</button>)}</div>
<Invitations s={s} set={set} join={join}/>
<div className="more"><div className="block-heading"><h2>Encore plus de jeux</h2></div><div className="rail">{[7,8,9,10,11,12].map(card)}</div></div>
<Ranking s={s} set={set}/><Medals s={s} set={set}/><Recent s={s} set={set}/>
<div className="share-banner"><Users size={32}/><strong>Invite tes amis</strong><button onClick={share}><Share2 size={17}/> Partager</button></div>
</div>}</section>}