import{env as e}from"cloudflare:workers";var t=`force-dynamic`,n=[`articles`,`audit_logs`,`enquiries`,`form_rate_limits`,`packages`,`password_reset_tokens`,`properties`,`property_images`,`sessions`,`settings`,`users`];async function r(){try{let{results:t}=await e.DB.prepare(`
      SELECT name
      FROM sqlite_schema
      WHERE type = 'table'
    `).all(),r=new Set(t.map(e=>e.name)),i=n.every(e=>r.has(e));return Response.json({ready:i},{status:i?200:503})}catch{return Response.json({ready:!1},{status:503})}}export{r as GET,t as dynamic};