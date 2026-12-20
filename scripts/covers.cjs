const sharp=require("sharp"),fs=require("fs")
const ids=["billard","bowling","mini-golf","echecs","karting","tennis","poker","rallye","basket","bataille","flechettes","foot","dominos"]
async function crop(file,id,[left,top,width,height]){
let s=sharp(file).extract({left,top,width,height})
for(const ext of ["webp","avif"])await s.clone()[ext]({quality:90}).toFile("public/games/"+id+"."+ext)}
async function main(){
fs.mkdirSync("public/games",{recursive:true})
const scenes=[[45,144,412,247],[523,192,486,213],[1035,152,490,236],[16,604,480,328],[540,685,462,211],[1036,602,490,278],[15,164,366,168],[405,245,350,166],[785,263,350,210],[1160,165,362,319],[83,687,400,200],[517,686,481,189],[1040,686,477,133]]
for(let i=0;i<ids.length;i++){await crop(i<6?"reference/04-gameplay-01.png":"reference/03-gameplay-02.png",ids[i],scenes[i])}

}main()
