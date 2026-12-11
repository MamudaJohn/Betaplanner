import{a as e}from"./auth-CEXxc_mq.js";import{i as t,n}from"./storage-B7FJi67Z.js";import{n as r}from"./access-Dz-kMbsx.js";import{t as i}from"./admin-gate-wmg9YSY7.js";import{env as a}from"cloudflare:workers";var o=`force-dynamic`;function s(){return new Response(`Not found`,{status:404,headers:{"Cache-Control":`private, no-store`}})}async function c(o,{params:c}){let{path:l}=await c;if(l.length!==2)return s();let[u,d]=l;if(u!==`properties`&&u!==`articles`||!t(d))return s();let f=`/api/uploads/${u}/${d}`;try{let t=u===`properties`?await a.DB.prepare(`SELECT MAX(
               CASE WHEN p.availability IN ('published', 'let')
               THEN 1 ELSE 0 END
             ) AS visible
             FROM property_images i
             INNER JOIN properties p ON p.id = i.property_id
             WHERE i.url = ?
             HAVING COUNT(*) > 0`).bind(f).first():await a.DB.prepare(`SELECT MAX(
               CASE WHEN status = 'published'
               THEN 1 ELSE 0 END
             ) AS visible
             FROM articles
             WHERE featured_image = ?
             HAVING COUNT(*) > 0`).bind(f).first();if(!t)return s();let o=t.visible===1;if(!o){let t=await i();if(!t)return s();let n=await e();if(!n||t.email&&t.email!==n.email.trim().toLowerCase())return s();let{valid:a,can:o}=await r(n);if(!a||!o(u===`properties`?`properties.read`:`articles.read`))return s()}let c=await n(u,d);return c?new Response(c.body,{headers:{"Content-Type":c.httpMetadata?.contentType??`application/octet-stream`,"Content-Length":String(c.size),"X-Content-Type-Options":`nosniff`,"Cache-Control":o?`public, no-cache, must-revalidate`:`private, no-store`,ETag:c.httpEtag}}):s()}catch(e){return console.error(`[media] Image retrieval failed`,e),new Response(`Image temporarily unavailable`,{status:503,headers:{"Cache-Control":`no-store`}})}}export{c as GET,o as dynamic};