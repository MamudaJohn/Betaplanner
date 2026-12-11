import{kn as e}from"../../vinext-stage-runtime~0virtual_vinext-response-stage~0virtual_vinext-request-stage-CfRgYRZr.js";import{env as t}from"cloudflare:workers";async function n(n,r,i,a,o={}){try{let s=(await e()).get(`x-forwarded-for`)?.split(`,`)[0]?.trim()??(await e()).get(`x-real-ip`)??null;await t.DB.prepare(`
      INSERT INTO audit_logs
        (id, user_id, user_email, action, entity, entity_id, details, ip_address, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(crypto.randomUUID(),n?.id??null,n?.email??null,r,i,a,JSON.stringify(o),s,Date.now()).run()}catch(e){console.error(`Failed to write audit log`,e)}}export{n as t};