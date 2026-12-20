// Une session de stockage distincte par compte local, sans adresse e-mail.
export async function uploadPhoto(uid:string,src:string|undefined){
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,publicKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
if(!url||!publicKey)return null
const {createClient}=await import("@supabase/supabase-js")
const client=createClient(url,publicKey,{auth:{storageKey:"lumo-photo-"+uid,autoRefreshToken:false,detectSessionInUrl:false}})
let session=(await client.auth.getSession()).data.session
if(!session)session=(await client.auth.signInAnonymously()).data.session
if(!session)throw Error("Stockage photo indisponible. Réessaie dans un instant.")
const path=session.user.id+"/photo.webp"
const bucket=client.storage.from("avatars")
if(src){
const blob=await (await fetch(src)).blob()
const {error}=await bucket.upload(path,blob,{contentType:"image/webp",cacheControl:"60",upsert:true})
if(error)throw Error("Impossible d’envoyer la photo.")
}else{
const {error}=await bucket.remove([path])
if(error)throw Error("Impossible de supprimer la photo.")
}
return {access:session.access_token,remove:!src}
}