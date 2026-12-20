"use client";
import Hub from "./hub"
import { useEffect, useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";

import dynamic from "next/dynamic";
const Scene=dynamic(()=>import("./scene"),{ssr:false,loading:()=> <div className="golf"/>});
import "./access.css";
import "./scene.css";
import "./local-app.css";

type Account = { email: string; username: string; salt: string; hash: string; name: string; photo?: string };
const storage = "lumo-local-accounts-v1";
async function digest(password: string, salt: string) {
  const material = await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({name:"PBKDF2",salt:new TextEncoder().encode(salt),iterations:150000,hash:"SHA-256"},material,256);
  return Array.from(new Uint8Array(bits),n=>n.toString(16).padStart(2,"0")).join("");
}
function read(): Account[] { try { const a=JSON.parse(localStorage.getItem(storage)||"[]"); return Array.isArray(a)?a:[]; } catch { return []; } }
export default function LocalApp() {
  const [ready,setReady]=useState(false);
const [account,setAccount]=useState<Account|null>(null);
  const [register,mode]=useState(false),[email,setEmail]=useState(""),[username,setUsername]=useState(""),[password,setPassword]=useState(""),[show,reveal]=useState(false),[error,report]=useState(""),[busy,wait]=useState(false);
  useEffect(()=>{
try {
setReady(true)
const accounts=read()
const cleaned=accounts.map(({email,username,salt,hash,name,photo})=>({email,username,salt,hash,name:name||username,photo}))
if(accounts.some(a=>"look" in a||"avatar" in a||"outfit" in a))localStorage.setItem(storage,JSON.stringify(cleaned))
for(const a of accounts)localStorage.removeItem("lumo-draft-"+a.salt)
const mail=localStorage.getItem("lumo-local-session-v1")
if(mail)setAccount(cleaned.find(a=>a.email===mail)||null)
}catch{report("Active le stockage du navigateur pour retrouver ton compte.")}
},[])
  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); report("");wait(true);
    try {
      const current=read(),mail=email.trim().toLowerCase(),user=username.trim();
      if(register) {
if(current.some(a=>a.name?.toLowerCase()===user.toLowerCase()))throw Error('Pseudo déjà utilisé sur cet appareil.');
        if(current.some(a=>a.email===mail)) throw Error("Cette adresse existe déjà sur cet appareil. Connecte-toi.");
        if(current.some(a=>a.username.toLowerCase()===user.toLowerCase())) throw Error("Ce pseudo est déjà utilisé sur cet appareil.");
        const salt=crypto.randomUUID(),hash=await digest(password,salt);
        const token=crypto.randomUUID()
const result=await fetch("/api/social",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token,action:"save",name:user})}).then(r=>r.json()).catch(()=>({offline:true}))
if(result.error)throw Error(result.error)
localStorage.setItem("lumo-device-"+salt,token)
const next=[...current,{email:mail,username:user,salt,hash,name:user}];
        localStorage.setItem(storage,JSON.stringify(next));localStorage.setItem("lumo-local-session-v1",mail);
        setAccount(next[next.length-1]);
      } else {
        const a=current.find(x=>x.email===mail);
        if(!a||await digest(password,a.salt)!==a.hash) throw Error("E-mail ou mot de passe incorrect.");
        localStorage.setItem("lumo-local-session-v1",mail);setAccount(a);
      }
    } catch(e) { report(e instanceof Error?e.message:"Impossible d’enregistrer ce compte sur cet appareil."); }
    finally {wait(false);}
  }
  function signOut(){localStorage.removeItem("lumo-local-session-v1");setAccount(null);mode(false);setEmail("");setPassword("");setUsername("");reveal(false);report("");}
  if(!ready)return <main className="shell-wait" aria-label="Chargement de Lumo" aria-busy="true"><div/><div/></main>;
  if(account)return <Hub key={account.salt} account={account} logout={signOut} update={p=>{const a={...account,...p,username:p.name};localStorage.setItem(storage,JSON.stringify(read().map(x=>x.email===a.email?a:x)));setAccount(a)}}/>
  return <main className="access local-access-shell">
    <section aria-label="lumo">
      <div className={"entry " + (register ? "register" : "")}>
        <Scene reduced={false} success={false} signup={register}/>
        <div className="panels">
          <form onSubmit={submit}>
            <h1>{register ? "Inscription" : "Connexion"}</h1>
            {register && <label><span><UserRound/><input required minLength={3} maxLength={20} pattern="[A-Za-zÀ-ÖØ-öø-ÿ0-9_]{3,20}" placeholder="Pseudo" value={username} onChange={e=>setUsername(e.target.value)}/></span></label>}
            <label><span><Mail/><input type="email" required maxLength={254} placeholder="E-mail" value={email} onChange={e=>setEmail(e.target.value)}/></span></label>
            <div className="secret"><span><LockKeyhole/><input type={show?"text":"password"} required minLength={8} maxLength={128} placeholder="Mot de passe" value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" aria-label={show?"Masquer le mot de passe":"Afficher le mot de passe"} onClick={()=>reveal(!show)}>{show?<EyeOff/>:<Eye/>}</button></span></div>
            {error&&<div role="alert">{error}</div>}
            <button className="primary" disabled={busy}>{busy?"Un instant…":register?"Créer un compte":"Se connecter"}</button>
            <button type="button" className="switch" onClick={()=>{mode(!register);report("");}}>{register?"Se connecter":"Créer un compte"}</button>
            <small className="local-note">Compte conservé sur cet appareil</small>
          </form>
        </div>
      </div>
    </section>
  </main>;
}



