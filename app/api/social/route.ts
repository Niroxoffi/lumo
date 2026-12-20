import {createHash,randomInt} from "node:crypto"
import type {Person} from "../../avatar"
type User=Person&{id:string,last:number,sent:number,invites:string[],friends:string[],queue?:number}
type Room={visible?:boolean,code:string,game:number,size:number,ids:string[],blocked:string[],messages:{id:string,name:string,text:string,at:number}[],started:boolean}
type Data={results?:{id:string,game:number,score:number,won:boolean,at:number}[],users:Record<string,User>,rooms:Record<string,Room>}
let memory:Data={users:{},rooms:{}}
const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY
async function db(version?:number,data?:Data){
if(!url||!key)throw Error("Synchronisation indisponible")
let r=await fetch(url+"/rest/v1/lumo_state?id=eq.1"+(data?"&version=eq."+version:""),{cache:"no-store",method:data?"PATCH":"GET",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",Prefer:"return=representation"},body:data?JSON.stringify({version:version!+1,data}):undefined})
if(!r.ok)throw Error("Base indisponible")
return (await r.json())[0]}
export async function POST(req:Request){
try{
const b=await req.json()
if(!/^[a-f0-9-]{36}$/.test(b.token))throw Error("Identité invalide")
const id=createHash("sha256").update(b.token).digest("hex"),action=b.action
const local=!url&&!key&&!process.env.VERCEL&&process.env.NODE_ENV==="development"
if(!local&&(!url||!key))return Response.json({offline:true})
for(let retry=0;retry<8;retry++){
const row=local?{data:structuredClone(memory)}:await db().catch(()=>null);if(!row)return Response.json({offline:true})
const data:Data=row.data,{users,rooms}=data,now=Date.now(),people=Object.values(users)
const name=String(b.name||"").trim(),available=!people.some(u=>u.id!==id&&u.name.toLowerCase()===name.toLowerCase())
if(action==="check")return Response.json({available})
if(action==="save"||!users[id]){
if(!available||!/^[_\p{L}0-9]{3,20}$/u.test(name))throw Error("Pseudo indisponible")
users[id]={friends:[],invites:[],sent:0,...(users[id]||{}),id,name,last:now}}
let me=users[id]
if(action==="save"&&b.photoChange){
if(local){
const src=b.photoChange.local
if(src!==null&&(typeof src!=="string"||src.length>1500000||!/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(src)))throw Error("Photo invalide")
me.photo=src||undefined
}else{
const identity=await fetch(url+"/auth/v1/user",{headers:{apikey:key!,Authorization:"Bearer "+b.photoChange.access},cache:"no-store"})
if(!identity.ok)throw Error("Session photo expirée")
const owner=(await identity.json()).id
me.photo=b.photoChange.remove?undefined:url+"/storage/v1/object/public/avatars/"+owner+"/photo.webp?v="+now
}
}
const online=(u:User)=>now-u.last<30000
for(const room of Object.values(rooms)){room.ids=room.ids.filter(x=>online(users[x]));if(!room.ids.length)delete rooms[room.code]}
if(!online(me))delete me.queue
me.last=now
let room=Object.values(rooms).find(r=>r.ids.includes(id))
const target=people.find(u=>u.id===b.target&&u.id!==id)
if(action==="friend"&&target&&!me.friends.includes(target.id))me.friends.push(target.id)
if(action==="leave"){delete me.queue;if(room){room.ids=room.ids.filter(x=>x!==id);if(!room.ids.length)delete rooms[room.code];room=undefined}}
if(action==="join"&&!room){
if(!/^[A-Z0-9]{6}$/.test(b.code))throw Error("Code invalide")
room=rooms[b.code];if(!room||room.started)throw Error("Salon fermé ou introuvable")
if(room.blocked.includes(id))throw Error("Accès refusé")
if(room.ids.length>=room.size)throw Error("Salon plein")
room.ids.push(id);delete me.queue}
if(!room&&["create","queue"].includes(action)){
if(!Number.isInteger(b.game)||b.game<0||b.game>12||![2,3,4].includes(b.size))throw Error("Choix invalide")
let rival=people.find(u=>online(u)&&u.id!==id&&u.queue===b.game)
if(action==="queue"&&!rival)me.queue=b.game
else{
let code;do{code=Array.from({length:6},()=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)]).join("")}while(rooms[code])
let ids=[id];if(action==="queue"&&rival){ids.unshift(rival.id);delete rival.queue}
delete me.queue
room=rooms[code]={code,visible:b.visible===true,game:b.game,size:b.size,ids,blocked:[],messages:[],started:ids.length===2}}}
if(room){
if(action==="invite"&&target&&!target.invites.includes(room.code))target.invites=[room.code,...target.invites].slice(0,20)
if(action==="kick"&&room.ids[0]===id&&target&&room.ids.includes(target.id)){room.ids=room.ids.filter(x=>x!==target.id);room.blocked.push(target.id)}
if(action==="start"&&room.ids[0]===id&&room.ids.length>=2)room.started=true
if(action==="chat"){let text=String(b.text||"").trim();if(!text||text.length>300)throw Error("1 à 300 caractères")
if(now-me.sent<1000)throw Error("Attends une seconde")
me.sent=now;room.messages=[...room.messages,{id,name:me.name,text,at:now}].slice(-50)}}
me.invites=me.invites.filter(c=>rooms[c]&&!rooms[c].started&&!rooms[c].ids.includes(id))
if(local)memory=data
else {const saved=await db(row.version,data).catch(()=>null);if(saved===null)return Response.json({offline:true});if(!saved)continue}
const openRooms=Object.values(rooms).filter(r=>r.visible&&!r.started&&r.ids.length<r.size&&!r.blocked.includes(id)&&!r.ids.includes(id)&&users[r.ids[0]].friends.includes(id)).map(r=>({code:r.code,host:users[r.ids[0]].name,game:r.game}))
return Response.json({id,openRooms,results:data.results||[],people:Object.values(users).map(({id,name,photo,last})=>({id,name,photo,online:now-last<30000})),friends:me.friends,invites:me.invites,room,queue:me.queue})}
throw Error("Réessaie dans un instant")
}catch(e){return Response.json({error:e instanceof Error?e.message:"Erreur de connexion"},{status:400})}}

