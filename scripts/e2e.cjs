const {chromium}=require("playwright"),assert=require("node:assert/strict"),sharp=require("sharp"),fs=require("fs"),games=require("../content/games.json")
const out=".lumo/proofs/",url=process.env.LUMO_TEST_URL||"http://127.0.0.1:3088",stamp=Date.now().toString().slice(-7)
fs.mkdirSync(out,{recursive:true})
const click=(p,name)=>p.getByRole("button",{name,exact:true}).first().click()
async function shots(p,n){
for(let width of [390,768,1440,3840]){
await p.setViewportSize({width,height:width>1400?1080:844})
let file=out+"apres"+n+width+".png"
await p.screenshot({path:file,fullPage:true,animations:"disabled"})
let paths=[out+"ref"+["Avatar","Profil","Accueil","Salon"].indexOf(n)+".png",out+"avant"+n+width+".png",file].filter(x=>fs.existsSync(x))
let x=0,layers=[]
for(let f of paths){let {data,info}=await sharp(f).resize({height:720}).png().toBuffer({resolveWithObject:true});layers.push({input:data,left:x,top:0});x+=info.width+14}
await sharp({create:{width:x,height:720,channels:3,background:"#eee"}}).composite(layers).webp().toFile(out+n+width+".webp")}
await p.setViewportSize({width:390,height:844})}
;(async()=>{let b=await chromium.launch({channel:process.env.CHROME_CHANNEL||"chrome"}),errors=[]
try{
async function signup(name,proof){
let p=await b.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"})
p.setDefaultTimeout(12000);p.on("pageerror",e=>errors.push(e.message))
await p.goto(url,{waitUntil:"networkidle"});await click(p,"Créer un compte")
await p.getByPlaceholder("Pseudo").fill(name);await p.locator("[type=email]").fill(name+"@example.org");await p.locator("[type=password]").fill("TestLumo2026!")
await click(p,"Créer un compte")
for(let item of ["Neutre","peau 4","Rond","Double chignons","Jean","Montre"]){
await click(p,item);if(proof&&item==="Double chignons")await shots(p,"Avatar");await click(p,"Suivant")}
await click(p,"Enregistrer");await p.locator(".home-missing,.hero").waitFor();await p.reload({waitUntil:"networkidle"});await p.locator("header .doll").waitFor()
return p}
let a=await signup("Lea"+stamp,true),c=await signup("Tom"+stamp,false)
await shots(a,"Accueil");await click(a,"Profil");await shots(a,"Profil");await click(a,"Amis");await click(a,"Ajouter Tom"+stamp);await click(a,"Accueil")
for(let g of games){await click(a,g.nom);await click(a,"Ne plus afficher");for(let t of ["Contrôles","Classement","Mes stats","Règles"])await a.getByRole("tab",{name:t}).click()
await click(a,"Jouer");await a.keyboard.press("Escape");await click(a,"Retour")}
console.log("13 fiches OK")
await click(a,"Billard");await click(a,"Créer un salon privé");await click(a,"Créer le salon")
await click(a,"Inviter un ami");await click(a,"Inviter");await a.getByText("Invitation envoyée").click()
await click(c,"Notifications");await c.getByRole("button",{name:/Rejoindre [A-Z0-9]{6}/}).click()
await c.getByPlaceholder("Message").fill("<b>Salut</b>");await click(c,"Envoyer")
await a.getByText("<b>Salut</b>").waitFor();assert.equal(await a.locator(".messages .doll").count(),1)
await shots(a,"Salon");await click(a,"Retour");await c.getByText("Lancer la partie").waitFor()
await click(c,"Retour");await c.locator(".hero").waitFor();console.log("Invitation, chat et transfert OK")
for(let p of [a,c]){await click(p,"Bowling");if(p===c)await click(p,"Ne plus afficher");await click(p,"Jouer");await click(p,"Partie rapide en ligne")}
for(let p of [a,c])await p.getByText("Ce jeu arrive bientôt").waitFor()
assert.deepEqual(errors,[]);console.log("Matchmaking OK")
}finally{await b.close()}})()
