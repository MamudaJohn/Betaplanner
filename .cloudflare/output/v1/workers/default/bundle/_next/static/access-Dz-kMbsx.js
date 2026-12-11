import{M as e}from"../../vinext-stage-runtime~0virtual_vinext-response-stage~0virtual_vinext-request-stage-CfRgYRZr.js";import"../../vinext-stage-runtime~0virtual_vinext-response-stage-CToVULGQ.js";import{c as t}from"./auth-CEXxc_mq.js";import{n}from"./admin-gate-wmg9YSY7.js";import{env as r}from"cloudflare:workers";var i={"properties.read":[`admin`,`editor`,`viewer`,`listing_staff`],"properties.write":[`admin`,`editor`,`listing_staff`],"properties.publish":[`admin`,`listing_staff`],"properties.delete":[`admin`],"articles.read":[`admin`,`editor`,`viewer`,`content_editor`],"articles.write":[`admin`,`editor`,`content_editor`],"articles.publish":[`admin`,`content_editor`],"articles.delete":[`admin`],"enquiries.read":[`admin`,`enquiries_staff`],"enquiries.write":[`admin`,`enquiries_staff`],"pricing.manage":[`admin`],"audit.read":[`admin`],"media.cleanup":[],"staff.manage":[],"settings.read":[],"settings.manage":[]};async function a(e){let{results:t}=await r.DB.prepare(`
    SELECT
      a.level,
      p.permission,
      p.allowed
    FROM staff_access a
    LEFT JOIN staff_permissions p
      ON p.user_id = a.user_id
    WHERE a.user_id = ?
      AND a.enabled = 1
  `).bind(e.id).all(),n=t[0]?.level,a=[`admin`,`editor`,`viewer`,`listing_staff`,`enquiries_staff`,`content_editor`].includes(n)||n===`owner`&&e.role===`admin`;function o(e){if(!a||!Object.hasOwn(i,e))return!1;if(n===`owner`)return!0;if(e===`settings.read`)return n===`admin`;if(e===`settings.manage`)return!1;if(n===`admin`)return!0;if(e===`staff.manage`||e===`media.cleanup`)return!1;let r=i[e].includes(n);if(n!==`editor`&&n!==`viewer`&&!r)return!1;let o=t.find(t=>t.permission===e);return o?o.allowed===1:r}return{valid:a,can:o,level:n}}async function o(){await n();let r=await t();await n(r.email);let i=await a(r);return i.valid||e(`/`),{user:r,can:i.can,level:i.level}}async function s(...t){let{user:n,can:r}=await o();return t.length&&t.every(r)||e(`/admin?error=forbidden`),n}async function c(t){let{user:n,can:i}=await o();i(`properties.read`)&&i(`properties.write`)||e(`/admin?error=forbidden`);let a=await r.DB.prepare(`
    SELECT availability
    FROM properties
    WHERE id = ?
  `).bind(t).first();return(!a||a.availability!==`draft`&&!i(`properties.publish`))&&e(`/admin?error=forbidden`),n}var l=Object.keys(i).filter(e=>i[e].length>0);export{o as a,c as i,a as n,s as r,l as t};