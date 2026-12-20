import {useEffect,useRef,useState} from "react"
import {ChevronLeft,Camera,Images,Trash2,ZoomIn} from "lucide-react"
import {Avatar,type Person} from "./avatar"
import "./profile.css"
type Point={x:number,y:number}
const center={x:0,y:0}
const clamp=(v:number,limit:number)=>Math.max(-limit,Math.min(limit,v))
export default function EditProfile({me,check,save,back}:{me:Person,check:(name:string)=>Promise<string>,save:(p:Person)=>Promise<void>,back:()=>void}){
const [name,rename]=useState(me.name),[status,mark]=useState(""),[error,report]=useState(""),[photo,setPhoto]=useState(me.photo),[image,load]=useState<HTMLImageElement>(),[zoom,scale]=useState(1),[pos,move]=useState(center),[busy,wait]=useState(false)
const canvas=useRef<HTMLCanvasElement>(null),drag=useRef<Point|null>(null),filePicker=useRef<HTMLInputElement>(null),camera=useRef<HTMLInputElement>(null)
const valid=status.startsWith("Disponible")
useEffect(()=>{let active=true
if(!/^[\p{L}0-9_]{3,20}$/u.test(name)){mark("3 à 20 lettres, chiffres ou _");return}
mark("Vérification…")
let timer=setTimeout(()=>check(name).then(msg=>{if(active)mark(msg)}).catch(()=>{if(active)mark("Connexion interrompue, réessaie.")}),250)
return()=>{active=false;clearTimeout(timer)}},[name])
const ratio=image?512*zoom/Math.min(image.naturalHeight,image.naturalWidth):1
const width=(image?.naturalWidth||0)*ratio,height=(image?.naturalHeight||0)*ratio
const x=clamp(pos.x,(width-512)/2),y=clamp(pos.y,(height-512)/2)
useEffect(()=>{
let ctx=canvas.current?.getContext("2d")
if(!ctx||!image)return
ctx.fillStyle="#fff";ctx.fillRect(0,0,512,512)
ctx.imageSmoothingQuality="high"
ctx.drawImage(image,(512-width)/2+x,(512-height)/2+y,width,height)
},[image,x,y,width,height])
async function choose(input:HTMLInputElement){
const file=input.files?.[0];input.value="";if(!file)return
report("")
if(!["image/jpeg","image/png","image/webp"].includes(file.type)){report("Choisis un fichier JPG, PNG ou WebP.");return}
if(file.size>5*1024*1024){report("Cette photo dépasse 5 Mo.");return}
const url=URL.createObjectURL(file)
wait(true)
try{const img=new Image();img.src=url;await img.decode();load(img);scale(1);move(center)}
catch{report("Photo illisible. Essaie une autre image.")}
finally{URL.revokeObjectURL(url);wait(false)}
}
return <section className="narrow editing"><header><button aria-label="Retour" onClick={back}><ChevronLeft/></button><h1>Modifier le profil</h1></header>
{image?<><canvas ref={canvas} width="512" height="512" tabIndex={0} aria-label="Déplace la photo au doigt ou avec les flèches" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY}}} onPointerMove={e=>{if(!drag.current)return;let r=512/e.currentTarget.clientWidth;move({x:x+(e.clientX-drag.current.x)*r,y:y+(e.clientY-drag.current.y)*r});drag.current={x:e.clientX,y:e.clientY}}} onLostPointerCapture={()=>drag.current=null} onKeyDown={e=>{let i=["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].indexOf(e.key);if(i<0)return;e.preventDefault();move({x:x+[-12,12,0,0][i],y:y+[0,0,-12,12][i]})}}/>
<p>Fais glisser ta photo pour la centrer.</p><label className="row"><ZoomIn/> Zoom<input type="range" min="1" max="4" step=".01" value={zoom} onChange={e=>{let z=+e.target.value;move({x:x*z/zoom,y:y*z/zoom});scale(z)}}/></label></>:<Avatar p={{name:name||me.name,photo}} size="xl"/>}
<input hidden type="file" aria-label="Fichier photo" ref={filePicker} accept="image/jpeg,image/png,image/webp" onChange={e=>choose(e.currentTarget)}/>
<input hidden type="file" aria-label="Appareil photo" ref={camera} capture="user" accept="image/jpeg,image/png,image/webp" onChange={e=>choose(e.currentTarget)}/>
<div className="photo-actions"><button disabled={busy} onClick={()=>filePicker.current?.click()}><Images/> Galerie</button><button disabled={busy} onClick={()=>camera.current?.click()}><Camera/> Photo</button></div>
{(photo||image)&&<button disabled={busy} className="delete" onClick={()=>{load(undefined);setPhoto(undefined);report("")}}><Trash2 size={17}/> Supprimer la photo</button>}
<form onSubmit={async e=>{e.preventDefault();if(!valid||busy)return;wait(true);report("")
try{let src=image?canvas.current!.toDataURL("image/webp",.84):photo
if(image&&!src?.startsWith("data:image/webp;")){const {default:encode}=await import("@jsquash/webp/encode");const pixels=canvas.current!.getContext("2d")!.getImageData(0,0,512,512);const bytes=new Uint8Array(await encode(pixels,{quality:84}));let binary="";for(const byte of bytes)binary+=String.fromCharCode(byte);src="data:image/webp;base64,"+btoa(binary)}
await save({name,photo:src})
}catch(e){report(e instanceof Error?e.message:"Enregistrement impossible.")}finally{wait(false)}}}>
<label>Pseudo<input value={name} onChange={e=>{rename(e.target.value.normalize("NFC"));report("")}} maxLength={20} autoComplete="nickname" required/></label><p role="status">{status}</p>
{error&&<p role="alert">{error}</p>}<button disabled={busy||!valid} className="blue">{busy?"Un instant…":"Enregistrer"}</button></form></section>}
