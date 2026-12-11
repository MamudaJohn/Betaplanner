import{env as e}from"cloudflare:workers";var t=/^(properties|articles)\/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.(jpg|png|webp|gif|avif)$/,n=6048e5;async function r(t){let n=await e.DB.prepare(`
    SELECT j.value AS key
    FROM json_each(?) j

    WHERE EXISTS (
      SELECT 1 FROM property_images
      WHERE instr(url, j.value)
    )

    OR EXISTS (
      SELECT 1 FROM articles
      WHERE instr(featured_image, j.value)
         OR instr(body, j.value)
    )

    OR EXISTS (
      SELECT 1 FROM settings
      WHERE instr(logo_url, j.value)
    )

    OR EXISTS (
      SELECT 1 FROM properties
      WHERE instr(description, j.value)
    )
  `).bind(JSON.stringify(t)).all();return new Set(n.results.map(e=>e.key))}async function i(i){let a=await e.MEDIA.list({limit:50,cursor:i}),o=a.objects.filter(e=>t.test(e.key)),s=await r(o.map(e=>e.key)),c=o.filter(e=>!s.has(e.key));return{deletionCutoff:Date.now()-n,scanned:o.length,bytes:o.reduce((e,t)=>e+t.size,0),unusedBytes:c.reduce((e,t)=>e+t.size,0),unused:c,next:a.truncated?a.cursor:null}}async function a(i,a){if(!t.test(i))return!1;let o=await e.MEDIA.head(i);return!o||o.version!==a||Date.now()-o.uploaded.getTime()<n||(await r([i])).has(i)?!1:(await e.MEDIA.delete(i),!0)}export{a as n,i as r,r as t};