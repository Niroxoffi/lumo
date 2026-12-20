"use client";
import { useEffect, useState } from "react";
import { Check, Eye, EyeOff, LogOut, LockKeyhole, Mail, UserRound } from "lucide-react";
import { Avatar, TileArt } from "./pieces";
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
  function saveCharacter(e:React.FormEvent) {
    e.preventDefault();if(!account)return;
    const clean=name.trim(),next=read().map(a=>a.email===account.email?{...a,name:clean,avatar,outfit}:a);
    localStorage.setItem(storage,JSON.stringify(next));setAccounts(next);
    setAccount(next.find(a=>a.email===account.email)||account);make(false);
  }
  function signOut(){localStorage.removeItem("lumo-local-session-v1");setAccount(null);setView("Accueil");make(false);mode(false);setEmail("");setPassword("");report("");}
  if(account&&creator) return <main className="local-home"><section className="character-card">
    <header><button aria-label="Retour à l’accueil" onClick={()=>make(false)}>‹</button><h1>Mon avatar</h1><button aria-label="Mon profil" onClick={()=>make(false)}>⌂</button></header>
    <div className="character-stage">{tab!=="Tenue"?<img className="studio-face" src={"/reference/avatar-"+avatar%8+".webp"} alt="Portrait"/>:<><div className="character-ring"/><img className="fullbody-preview" src={"/reference/outfit-"+outfit+".webp"} alt="Tenue sélectionnée"/><div className="portrait-bubble"><img src={"/reference/avatar-"+(avatar%8)+".webp"} alt="Visage du personnage"/></div></>}<strong>{name||account.username}</strong><small>@{account.username}</small></div>
    <div className="character-tabs">{["Cheveux","Visage","Tenue"].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
    <div className="character-options">
      <h2>{tab==="Cheveux"?"Coiffures et visages":tab==="Visage"?"Visage et teint":"Tenues et accessoires"}</h2>
      {tab==="Cheveux"&&<><div className="character-gallery">{Array.from({length:8},(_,i)=><button key={i} aria-label={"Coiffure "+(i+1)} aria-pressed={avatar===i} onClick={()=>choose(i)}><img src={"/reference/avatar-"+i+".webp"} alt=""/><span>{["Boucles","Ondulés","Frange","Boucles serrées","Tresses","Chignon","Queue de cheval","Carré"][i]}</span></button>)}</div><h2>Couleur des cheveux</h2><div className="swatches">{colors.map((c,i)=><button key={c} aria-label={"Couleur "+(i+1)} aria-pressed={avatar===i} style={{background:c}} onClick={()=>choose(i)}>{avatar===i&&<Check/>}</button>)}</div></>}
      {tab==="Visage"&&<><h2>Choisis ton visage</h2><div className="character-gallery face-gallery">{Array.from({length:8},(_,i)=><button key={i} aria-label={"Visage "+(i+1)} aria-pressed={avatar===i} onClick={()=>choose(i)}><img src={"/reference/avatar-"+i+".webp"} alt=""/><span>{["Visage 1","Visage 2","Visage 3","Visage 4","Visage 5","Visage 6","Visage 7","Visage 8"][i]}</span></button>)}</div><h2>Teint de peau</h2><div className="swatches">{colors.map((c,i)=><button key={c} aria-label={"Teint "+(i+1)} aria-pressed={avatar===i} style={{background:c}} onClick={()=>choose(i)}>{avatar===i&&<Check/>}</button>)}</div></>}
      {tab==="Tenue"&&<><h2>Choisis ta tenue</h2><div className="outfit-gallery">{Array.from({length:10},(_,i)=><button key={i} aria-label={"Tenue "+(i+1)} aria-pressed={outfit===i} onClick={()=>setOutfit(i)}><img src={"/reference/outfit-"+i+".webp"} alt=""/><span>{["Décontractée","Streetwear","Varsity","Techwear","Élégante","Sport","Estivale","Classique","Violet","Casual"][i]}</span></button>)}</div></>}
      <form onSubmit={saveCharacter}><label htmlFor="char-name">Nom du personnage</label><input id="char-name" required minLength={3} maxLength={20} pattern="[A-Za-zÀ-ÖØ-öø-ÿ0-9_]{3,20}" value={name} onChange={e=>setName(e.target.value)}/><small>3 à 20 lettres, chiffres ou _</small><button className="save-character">Enregistrer mon personnage</button></form>
    </div>
  </section></main>;
  if(account) return <main className="home-page">
    <header className="home-top"><div className="local-brand">✦ lumo</div><button className="home-user" onClick={()=>setView("Profil")} aria-label="Mon profil"><img className="home-avatar" src={"/reference/avatar-"+(account.avatar%8)+".webp"} alt=""/><strong>Bonjour, {account.name}</strong></button><button className="home-bell" aria-label="Notifications">♧</button></header>
    {view==="Accueil" && <>
      <button className="home-feature" onClick={()=>setView("Jeux")}><img className="feature-art" src="/reference/game-feature.webp" alt=""/><span><small>À LA UNE</small><strong>Billard</strong><b>▶ Jouer</b></span></button>
      <section className="home-section"><h2>Jeux populaires</h2><div className="popular-grid">{["Bowling","Mini-golf","Échecs","Karting","Tennis","Poker"].map((x,i)=><button key={x} onClick={()=>setView("Jeux")} aria-label={x}><img src={"/reference/game-"+i+".webp"} alt={x}/></button>)}</div></section>
      <section className="home-section"><h2>Encore plus de jeux</h2><div className="more-games">{["Rallye","Basket","Bataille navale","Fléchettes","Foot","Dominos"].map((x,i)=><button key={x} style={{backgroundImage:`url(/reference/more-${i}.webp)`}} onClick={()=>setView("Jeux")}>{x}</button>)}</div></section>
    </>}
    {view==="Profil"&&<section className="profile-local"><img className="home-avatar" style={{width:104,height:104}} src={"/reference/avatar-"+account.avatar%8+".webp"} alt="Mon avatar"/><h1>{account.name}</h1><p>@{account.username}</p><button onClick={()=>{setName(account.name);choose(account.avatar);make(true)}}>✎ Modifier mon personnage</button><button onClick={signOut}>Se déconnecter</button></section>}
    {view==="Jeux"&&<section className="profile-local"><h1>Jeux</h1><p>Choisis un jeu pour commencer.</p>{["Dés","Mini-golf","Bowling","Échecs"].map(x=><button key={x}>{x}</button>)}</section>}
    {view==="Amis"&&<section className="profile-local"><h1>Mes amis</h1><p>Les profils sont enregistrés sur cet appareil.</p></section>}
    <nav className="home-nav">{["Accueil","Amis","Jeux","Profil"].map(x=><button key={x} aria-current={view===x?"page":undefined} onClick={()=>setView(x)}>{x}</button>)}</nav>
  </main>;
  return <main className="access local-access-shell">
    <section aria-label="lumo">
      <div className={"entry " + (register ? "register" : "")}>
        <Scene reduced={false} success={false} signup={register}/>
        <div className="panels">
          <form onSubmit={submit}>
            <h1>{register ? "Inscription" : "Connexion"}</h1>
            {register && <label><span><UserRound/><input required minLength={3} maxLength={20} pattern="[A-Za-z0-9_]{3,20}" placeholder="Pseudo" value={username} onChange={e=>setUsername(e.target.value)}/></span></label>}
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

