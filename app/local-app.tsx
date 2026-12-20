"use client";
import Hub from "./hub"
import { useEffect, useState } from "react";
import { Check, Eye, EyeOff, LogOut, LockKeyhole, Mail, UserRound } from "lucide-react";

import Scene from "./scene";
import "./access.css";
import "./scene.css";
import "./local-app.css";

type Account = { email: string; username: string; salt: string; hash: string; name: string; avatar: number; outfit?: number };
const storage = "lumo-local-accounts-v1";
const colors = ["#3b241d","#8d5532","#bf8957","#f0c27b","#a74431","#25232a"];
const styles = ["Lunettes","Casque","Couronne","Cœur","Étoile","Énergie"];
async function digest(password: string, salt: string) {
  const material = await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({name:"PBKDF2",salt:new TextEncoder().encode(salt),iterations:150000,hash:"SHA-256"},material,256);
  return Array.from(new Uint8Array(bits),n=>n.toString(16).padStart(2,"0")).join("");
}
function read(): Account[] { try { const a=JSON.parse(localStorage.getItem(storage)||"[]"); return Array.isArray(a)?a:[]; } catch { return []; } }
export default function LocalApp() {
  const [accounts,setAccounts]=useState<Account[]>([]);
  const [outfit,setOutfit]=useState(0);
  const [view,setView]=useState("Accueil");
  const [account,setAccount]=useState<Account|null>(null);
  const [register,mode]=useState(false),[creator,make]=useState(false),[name,setName]=useState(""),[email,setEmail]=useState(""),[username,setUsername]=useState(""),[password,setPassword]=useState(""),[show,reveal]=useState(false),[avatar,choose]=useState(0),[tab,setTab]=useState("Cheveux"),[error,report]=useState(""),[busy,wait]=useState(false);
  useEffect(()=>{const mail=localStorage.getItem("lumo-local-session-v1");if(!mail)return;const found=read().find(a=>a.email===mail);if(found){setAccount(found);choose(found.avatar);setName(found.name||found.username);setOutfit(found.outfit||0);make(!found.name);}else localStorage.removeItem("lumo-local-session-v1");},[]);
  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); report("");wait(true);
    try {
      const current=read(),mail=email.trim().toLowerCase(),user=username.trim();
      if(register) {
        if(current.some(a=>a.email===mail)) throw Error("Cette adresse existe déjà sur cet appareil. Connecte-toi.");
        if(current.some(a=>a.username.toLowerCase()===user.toLowerCase())) throw Error("Ce pseudo est déjà utilisé sur cet appareil.");
        const salt=crypto.randomUUID(),hash=await digest(password,salt);
        const next=[...current,{email:mail,username:user,salt,hash,name:"",avatar:0}];
        localStorage.setItem(storage,JSON.stringify(next));localStorage.setItem("lumo-local-session-v1",mail);setAccounts(next);
        choose(0);setOutfit(0);setName(user);setAccount(next[next.length-1]);make(true);
      } else {
        const a=current.find(x=>x.email===mail);
        if(!a||await digest(password,a.salt)!==a.hash) throw Error("E-mail ou mot de passe incorrect.");
        setAccounts(current);localStorage.setItem("lumo-local-session-v1",mail);setAccount(a);choose(a.avatar);setName(a.name||a.username);setOutfit(a.outfit||0);setView("Accueil");make(!a.name);
      }
    } catch(e) { report(e instanceof Error?e.message:"Impossible d’enregistrer ce compte sur cet appareil."); }
    finally {wait(false);}
  }
  function signOut(){localStorage.removeItem("lumo-local-session-v1");setAccount(null);setView("Accueil");make(false);mode(false);setEmail("");setPassword("");report("");}
  if(account)return <Hub account={account} logout={signOut} update={p=>{const a={...account,...p,username:p.name};localStorage.setItem(storage,JSON.stringify(read().map(x=>x.email===a.email?a:x)));setAccount(a)}}/>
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



