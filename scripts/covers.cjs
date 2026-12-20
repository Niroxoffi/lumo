const sharp=require("sharp"),fs=require("fs")
const ids=["billard","bowling","mini-golf","echecs","karting","tennis","poker","rallye","basket","bataille","flechettes","foot","dominos"]
async function crop(file,id,[left,top,width,height]){
let s=sharp(file).extract({left,top,width,height})
for(const ext of ["webp","avif"])await s.clone()[ext]({quality:90}).toFile("public/games/"+id+"."+ext)}
async function main(){
fs.mkdirSync("public/games",{recursive:true})
const scenes=[[45,144,412,247],[523,192,486,213],[1035,152,490,236],[16,604,480,328],[540,685,462,211],[1036,602,490,278],[15,164,366,168],[405,245,350,166],[785,263,350,210],[1160,165,362,319],[83,687,400,200],[517,686,481,189],[1040,686,477,133]]
const cards=[[929,160,276,130],[931,392,130,73],[1072,392,131,73],[931,502,130,66],[1072,502,131,66],[931,606,130,65],[1072,606,131,65],...[17,276,530,777,1025,1277].map(x=>[x,858,234,108])]
for(let i=0;i<ids.length;i++){await crop(i<6?"reference/04-gameplay-01.png":"reference/03-gameplay-02.png",ids[i],scenes[i]);await crop("reference/06-planche-complete.png","card-"+ids[i],cards[i])}
for(let i=0;i<4;i++)await sharp("reference/05-ecrans-app.png").extract({left:[10,310,610,911][i],top:74,width:290,height:719}).toFile(".lumo/proofs/ref"+i+".png")
}main()
