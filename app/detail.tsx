import {useState,useEffect,useRef} from "react"
import {ChevronLeft,Heart,Play,X,Target,Gamepad2,Trophy,MousePointer2} from "lucide-react"
import games from "../content/games.json"
import {Avatar} from "./avatar"
import {Cover} from "./home"
import "./details.css"
export default function Detail({results,people,myId,i,uid,set,queue,children,invite}:{results?:{id:string,score:number,won:boolean,at:number}[],people:{name:string,id:string,photo?:string,online?:boolean}[],myId:string,i:number,uid:string,set:(s:string)=>void,queue:()=>void,children:React.ReactNode,invite:()=>void}){

const mine=(results||[]).filter(x=>x.id===myId).sort((a,b)=>b.at-a.at)
const ranking=people.map(p=>({...p,wins:results?.filter(x=>x.id===p.id&&x.won).length||0})).filter(p=>p.wins).sort((a,b)=>b.wins-a.wins)
const pos=ranking.findIndex(x=>x.id===myId)+1
const g=games[i],r=g.regles,k=uid+g.id
const [tab,select]=useState(0),[fav,like]=useState(!!localStorage.getItem(k+"fav")),[modal,show]=useState(localStorage.getItem(k)?"":"guide"),[slide,turn]=useState(0)
const dialog=useRef<HTMLDialogElement>(null),touch=useRef(0)
useEffect(()=>{if(modal)dialog.current?.showModal();else dialog.current?.close()},[modal])
let tips=[...r.etapes,r.gain],Icon=[Target,Gamepad2,Trophy][slide]
return <section className="detail"><div className="intro"><div className="cover"><div className="row"><button aria-label="Retour" onClick={()=>set("Accueil")}><ChevronLeft/></button><button aria-label="Favori" aria-pressed={fav} onClick={()=>{if(fav)localStorage.removeItem(k+"fav");else localStorage.setItem(k+"fav","1");like(!fav)}}><Heart fill={fav?"currentColor":"none"}/></button></div><Cover i={i}/><div className="title"><h1>{g.nom}</h1>{g.tagline}</div></div>
<div><div className="chips">{[g.statut,(g.min===g.max?g.min:g.min+"–"+g.max)+" joueurs",g.duree+" min",g.difficulte,g.categorie].map(x=><b key={x}>{x}</b>)}</div>
<div className="actions"><button className="blue launch" onClick={()=>show("modes")}><Play/> Jouer</button><button onClick={()=>set("Créer")}>Créer un salon privé</button><button onClick={invite}>Inviter un ami</button></div></div></div>
<div role="tablist">{["Règles","Contrôles","Classement","Mes stats"].map((x,j)=><button role="tab" aria-selected={tab===j} tabIndex={tab===j?0:-1} key={x} onClick={()=>select(j)} onKeyDown={e=>{if(["ArrowLeft","ArrowRight"].includes(e.key)){let n=(j+(e.key==="ArrowLeft"?3:1))%4;select(n);(e.currentTarget.parentElement!.children[n] as HTMLElement).focus()}}}>{x}</button>)}</div>
<article key={tab} role="tabpanel">{[<div key="r"><ol>{r.etapes.map(x=><li key={x}>{x}</li>)}</ol><h3>Comment gagner</h3>{r.gain}<h3>Fautes et pénalités</h3>{r.fautes}<details><summary>Règles détaillées</summary>{r.details}</details></div>,<div key="c">{g.controles.map((x,j)=><p key={x}><Gamepad2/> {x} · {j?"Touche le bouton":"Glisse ou touche la cible"} <MousePointer2/> {j?"Clic ou touche "+j:"Souris ou flèches"}</p>)}</div>,<div key="l">{!results?"Classement indisponible":!ranking.length?"Sois le premier !":ranking.slice(0,10).map((p,i)=><p key={p.id}>{i+1}. <Avatar p={p} online={p.online} size="xs"/> {p.name} · {p.wins} victoires</p>)}<p>Ma position {pos||"—"}</p></div>,<p key="s">{mine.length} parties · {mine.filter(x=>x.won).length} victoires · Meilleur score {mine.length?Math.max(...mine.map(x=>x.score)):"—"} · Série {mine.findIndex(x=>!x.won)===-1?mine.length:mine.findIndex(x=>!x.won)}</p>][tab]}</article>
<h2>Amis qui y jouent</h2>{children}<h2>Dernières parties</h2>{mine.length?mine.slice(0,10).map(x=><p key={x.at}>{new Date(x.at).toLocaleDateString("fr")} · {x.score}</p>):<p>Aucune partie jouée</p>}<button onClick={()=>{turn(0);show("guide")}}>Voir le tutoriel</button>
<dialog className="sheet" ref={dialog} onCancel={()=>show("")}><button aria-label="Fermer" onClick={()=>show("")}><X/></button>{modal==="guide"?<div onTouchStart={e=>touch.current=e.touches[0].clientX} onTouchEnd={e=>{let dx=e.changedTouches[0].clientX-touch.current;if(Math.abs(dx)>40)turn(Math.max(0,Math.min(2,slide-Math.sign(dx))))}}><Icon size={64}/><h2>{g.nom} · {slide+1}/3</h2><p>{tips[slide]}</p><button onClick={()=>{localStorage.setItem(k,"vu");show("")}}>Ne plus afficher</button><button className="blue" onClick={()=>slide===2?show(""):turn(slide+1)}>{slide===2?"Terminer":"Suivant"}</button></div>:<><h2>Jouer</h2><button onClick={()=>set("Partie")}>Solo contre un bot</button><button onClick={()=>{show("");queue()}}>Partie rapide en ligne</button><button onClick={()=>set("Créer")}>Salon privé avec des amis</button></>}</dialog></section>}

