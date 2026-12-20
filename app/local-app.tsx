"use client";
import { useState } from "react";
import { ArrowLeft, Check, Eye, EyeOff, LogOut, UserRound } from "lucide-react";
import { Avatar } from "./pieces";
import "./local-app.css";

type Account = { email: string; username: string; salt: string; hash: string; name: string; avatar: number };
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
  const [account,setAccount]=useState<Account|null>(null);
  const [register,mode]=useState(false),[creator,make]=useState(false),[name,setName]=useState(""),[email,setEmail]=useState(""),[username,setUsername]=useState(""),[password,setPassword]=useState(""),[show,reveal]=useState(false),[avatar,choose]=useState(0),[tab,setTab]=useState("Cheveux"),[error,report]=useState(""),[busy,wait]=useState(false);
  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); report("");wait(true);
    try {
      const current=read(),mail=email.trim().toLowerCase(),user=username.trim();
      if(register) {
        if(current.some(a=>a.email===mail)) throw Error("Cette adresse existe déjà sur cet appareil. Connecte-toi.");
        if(current.some(a=>a.username.toLowerCase()===user.toLowerCase())) throw Error("Ce pseudo est déjà utilisé sur cet appareil.");
        const salt=crypto.randomUUID(),hash=await digest(password,salt);
        const next=[...current,{email:mail,username:user,salt,hash,name:"",avatar}];
        localStorage.setItem(storage,JSON.stringify(next));setAccounts(next);
        setName(user);setAccount(next[next.length-1]);make(true);
      } else {
        const a=current.find(x=>x.email===mail);
        if(!a||await digest(password,a.salt)!==a.hash) throw Error("E-mail ou mot de passe incorrect.");
        setAccounts(current);setAccount(a);setName(a.name||a.username);make(!a.name);
      }
    } catch(e) { report(e instanceof Error?e.message:"Impossible d’enregistrer ce compte sur cet appareil."); }
    finally {wait(false);}
  }
  function saveCharacter(e:React.FormEvent) {
    e.preventDefault();if(!account)return;
    const clean=name.trim(),next=read().map(a=>a.email===account.email?{...a,name:clean,avatar}:a);
    localStorage.setItem(storage,JSON.stringify(next));setAccounts(next);
    setAccount(next.find(a=>a.email===account.email)||account);make(false);
  }
  function signOut(){setAccount(null);make(false);mode(false);setEmail("");setPassword("");report("");}
  if(account&&creator) return <main className="local-home"><section className="character-card">
    <header><span/><h1>Mon avatar</h1><span/></header>
    <div className="character-stage"><div className="character-ring"/><Avatar n={avatar} size={160}/><strong>{name||account.username}</strong><small>@{account.username}</small></div>
    <div className="character-tabs">{["Cheveux","Visage","Tenue"].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
    <div className="character-options"><h2>{tab==="Cheveux"?"Couleur des cheveux":tab==="Visage"?"Style du visage":"Style de tenue"}</h2>
      <div className="swatches">{colors.map((c,i)=><button key={c} aria-label={"Couleur "+(i+1)} aria-pressed={avatar===i} style={{background:c}} onClick={()=>choose(i)}>{avatar===i&&<Check/>}</button>)}</div>
      <h2>Choisis ton style</h2><div className="character-styles">{styles.map((s,i)=><button key={s} aria-label={"Style "+s} aria-pressed={avatar===i} onClick={()=>choose(i)}><Avatar n={i} size={58}/><span>{s}</span></button>)}</div>
      <form onSubmit={saveCharacter}><label htmlFor="char-name">Nom du personnage</label><input id="char-name" required minLength={3} maxLength={20} pattern="[A-Za-z0-9_]{3,20}" value={name} onChange={e=>setName(e.target.value)}/><small>3 à 20 lettres, chiffres ou _</small><button className="save-character">Enregistrer</button></form>
    </div>
  </section></main>;
  if(account) return <main className="local-home"><header className="home-header"><div className="local-brand">✦ lumo</div><button onClick={signOut} aria-label="Se déconnecter"><LogOut/></button></header><section className="welcome-card"><Avatar n={account.avatar} size={88}/><h1>Salut, {account.name} !</h1><p>Ton personnage est prêt pour jouer.</p><button className="save-character" onClick={()=>{setName(account.name);choose(account.avatar);make(true);}}>Modifier mon personnage</button></section><section className="local-games"><h2>Jeux populaires</h2>{["Dés","Mini-golf","Bowling","Échecs"].map(x=><div key={x}>{x}</div>)}</section></main>;
  return <main className="local-access"><section className="local-card"><div className="local-scene"><div className="local-logo">✦ lumo</div></div><form onSubmit={submit}><h1>{register?"Créer ton compte":"Connexion"}</h1>{register&&<label><UserRound/><input required minLength={3} maxLength={20} pattern="[A-Za-z0-9_]{3,20}" placeholder="Pseudo" value={username} onChange={e=>setUsername(e.target.value)}/></label>}<label>@<input type="email" required maxLength={254} placeholder="E-mail" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>♙<input type={show?"text":"password"} required minLength={8} maxLength={128} placeholder="Mot de passe (8 caractères minimum)" value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className="reveal" aria-label={show?"Masquer le mot de passe":"Afficher le mot de passe"} onClick={()=>reveal(!show)}>{show?<EyeOff/>:<Eye/>}</button></label>{error&&<div role="alert">{error}</div>}<button className="save-character" disabled={busy}>{busy?"Un instant…":register?"Créer mon compte":"Se connecter"}</button><button type="button" className="mode-link" onClick={()=>{mode(!register);report("");}}>{register?"J’ai déjà un compte":"Créer un compte"}</button><small>Compte enregistré uniquement sur cet appareil. Aucun e-mail de validation.</small></form></section></main>;
}
