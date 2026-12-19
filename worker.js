const origin='https://jtjustinktaylor-lgtm.github.io'
export default {async fetch(req,env){
 const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Authorization, Content-Type, If-Match','Access-Control-Allow-Methods':'GET, PUT, OPTIONS','Cache-Control':'no-store'}
 const reply=(status,msg)=>new Response(msg,{status,headers})
 if(req.headers.get('origin')!==origin)return reply(403,'Forbidden')
 if(req.method==='OPTIONS')return reply(204,null)
 if(!env.FAMILY_KEY||env.FAMILY_KEY.length<32)return reply(503,'Set FAMILY_KEY')
 if(req.headers.get('Authorization')!=='Bearer '+env.FAMILY_KEY)return reply(401,'Unauthorized')
 if(!['GET','PUT'].includes(req.method))return reply(405,'')
 let r=await env.SHELF.get(env.SHELF.idFromName('binder')).fetch(req)
 return reply(r.status,r.body)
}}
export class Shelf{
 constructor(ctx){this.sql=ctx.storage.sql;this.sql.exec('CREATE TABLE IF NOT EXISTS history (rev INTEGER PRIMARY KEY, body TEXT NOT NULL)')}
 async fetch(req){
 let data
 if(req.method==='PUT'){
 data=await req.text()
 if(new TextEncoder().encode(data).length>1500000)return new Response('',{status:413})
 try{let x=JSON.parse(data);if(!Array.isArray(x.items)||!Array.isArray(x.wish))throw Error()}catch{return new Response('',{status:400})}
 }
 let last=this.sql.exec('SELECT * FROM history ORDER BY rev DESC LIMIT 1').toArray()[0],rev=last?.rev||0
 if(req.method==='GET')return Response.json({rev,db:last?JSON.parse(last.body):null})
 if(req.headers.get('If-Match')!==String(rev))return new Response('',{status:409})
 this.sql.exec('INSERT INTO history VALUES(?,?)',rev+1,data)
 this.sql.exec('DELETE FROM history WHERE rev<=?',rev-9)
 return Response.json({rev:rev+1})
 }
}
