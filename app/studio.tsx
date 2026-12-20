import {useEffect,useState} from "react"
import {Shuffle,Undo2,Scan,Check,ChevronLeft} from "lucide-react"
import Doll,{base,Look} from "./doll"
import cat from "./catalog.json"
type K=keyof Look
const steps:K[][]=[["genre","silhouette"],["peau"],["visage","yeux","iris","sourcils","sourire","joues","rousseurs"],["coiffure","cheveux"],["haut","bas","chaussures"],["accessoires"],[]]
export type Person={name:string,look:Look}
export default function Studio({initial,uid,check,save,cancel}:{initial:Person,uid:string,check:(name:string)=>Promise<boolean>,save:(p:Person)=>Promise<void>,cancel?:()=>void}){
const key="lumo-draft-"+uid
const [draft,change]=useState<Person>(()=>JSON.parse(localStorage.getItem(key)||"null")||initial)
const {look:a,name}=draft
const [history,remember]=useState<Person[]>([]),[step,go]=useState(0),[filter,set]=useState(0),[full,zoom]=useState(true),[valid,mark]=useState(""),[busy,wait]=useState(false)
function edit(p:Partial<Look>,n=name){remember([...history.slice(-39),draft]);change({name:n,look:{...a,...p}})}
useEffect(()=>localStorage.setItem(key,JSON.stringify(draft)),[draft,key])
useEffect(()=>{let alive=true;mark("");if(step!==6)return
if(!/^[\p{L}0-9_]{3,20}$/u.test(name)){mark("3 à 20 lettres, chiffres ou _");return}
let t=setTimeout(()=>check(name).then(ok=>{if(alive)mark(ok?"Disponible":"Pseudo déjà pris")}).catch(()=>{if(alive)mark("Vérification indisponible")}),280)
return()=>{alive=false;clearTimeout(t)}},[name,step])
function move(i:number){go(i);zoom([0,4,5].includes(i));window.scrollTo(0,0)}
return <section className="studio"><header>{cancel&&<button aria-label="Retour" onClick={cancel}><ChevronLeft/></button>}<h1>Mon avatar</h1><b>{step+1} / 7</b></header><progress max="7" value={step+1}/>
<div className="preview"><Doll key={JSON.stringify(a)} a={a} frame={full?"full":"portrait"}/><aside><button aria-label="Aléatoire" onClick={()=>edit(Object.fromEntries(Object.entries(cat).map(([k,v])=>[k,Math.floor(Math.random()*v.length)])))}><Shuffle/></button><button aria-label="Annuler le dernier changement" disabled={!history.length} onClick={()=>{change(history.at(-1)!);remember(history.slice(0,-1))}}><Undo2/></button><button aria-label="Cadrage" onClick={()=>zoom(!full)}><Scan/></button></aside></div>
<h2>{["Ta base","Teint de peau","Ton visage","Ta coiffure","Ta tenue","Accessoires","Ton pseudo"][step]}</h2>
{step===3&&<div className="row">{["Tous","Homme","Femme"].map((x,i)=><button key={x} aria-pressed={i===filter} onClick={()=>set(i)}>{x}</button>)}</div>}
{step===4&&<><h3>Looks complets</h3>{cat.haut.map((x,i)=><button key={x} onClick={()=>edit({haut:i,bas:i,chaussures:i})}>{x}</button>)}</>}
{steps[step].map(k=><fieldset key={k}><legend>{k}</legend>{cat[k].map((x,i)=>{
if(k==="coiffure"&&filter&&filter!==1+Math.floor(i/16))return null
let acc=k==="accessoires",selected=acc?!!(a[k]&1<<i):a[k]===i
let value=acc?(a[k]&~([0,1].includes(i)?3:[2,3,9].includes(i)?524:0))^(selected&&[0,1,2,3,9].includes(i)?0:1<<i):i
return <button key={x} aria-label={x.startsWith("#")?k+" "+(i+1):x} aria-pressed={selected} onClick={()=>edit({[k]:value,...(k==="genre"?{coiffure:[3,17,16][i]}:{})})} style={x.startsWith("#")?{background:x,borderRadius:"100%",width:44,height:44}:undefined}>{x.startsWith("#")?selected&&<Check/>:<>{k==="coiffure"&&<Doll a={{...a,coiffure:i}}/>}{x}</>}</button>})}</fieldset>)}
{step===6&&<><input aria-label="Pseudo" value={name} onChange={e=>edit({},e.target.value)} maxLength={20}/><p role="status">{valid||"Vérification…"}</p><p>{cat.genre[a.genre]} · {cat.coiffure[a.coiffure]} · {cat.haut[a.haut]} · {cat.bas[a.bas]} · {cat.chaussures[a.chaussures]}</p></>}
<footer><button disabled={!step||busy} onClick={()=>move(step-1)}>Précédent</button><button className="blue" disabled={busy||step===6&&valid!=="Disponible"} onClick={async()=>{if(step<6)return move(step+1);wait(true);try{await save(draft);localStorage.removeItem(key)}catch(e){mark(String(e));wait(false)}}}>{step===6?"Enregistrer":"Suivant"}</button></footer></section>}
