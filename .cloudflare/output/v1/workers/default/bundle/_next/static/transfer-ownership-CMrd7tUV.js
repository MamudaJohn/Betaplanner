import{M as e}from"../../vinext-stage-runtime~0virtual_vinext-response-stage~0virtual_vinext-request-stage-CfRgYRZr.js";import"../../vinext-stage-runtime~0virtual_vinext-response-stage~0virtual_vinext-rsc-entry~cache-callabl~ox1qgo5g-BCXw3_PG.js";import{o as t}from"../../vinext-stage-runtime~0virtual_vinext-response-stage~0virtual_vinext-rsc-entry~cache-callabl~ikgvxmq0-qfe4qWYz.js";import"../../vinext-stage-runtime~0virtual_vinext-response-stage-CToVULGQ.js";import{a as n}from"./access-Dz-kMbsx.js";import{l as r}from"./auth-CEXxc_mq.js";import{t as i}from"./audit-QsLEpEI4.js";import{env as a}from"cloudflare:workers";function o(t){e(`/admin/staff?msg=`+encodeURIComponent(t))}async function s(t){let{user:s,level:c}=await n();c!==`owner`&&e(`/admin?error=forbidden`);let l=String(t.get(`successor`)??``),u=String(t.get(`currentPassword`)??``);l&&l!==s.id&&t.get(`confirmed`)===`yes`||o(`Choose another staff member and confirm the transfer.`);let d=a.DB,f=await d.prepare(`SELECT password_hash FROM users WHERE id = ?`).bind(s.id).first();f&&u&&await r(u,f.password_hash)||o(`Your current password could not be confirmed.`);let p=(e,...t)=>d.prepare(e).bind(...t);try{await d.batch([p(`INSERT INTO staff_change_guard (authorized)
         SELECT EXISTS (
           SELECT 1
           FROM staff_access a
           JOIN users u ON u.id = a.user_id
           WHERE a.user_id = ?
             AND a.level = 'owner'
             AND a.enabled = 1
             AND u.role = 'admin'
             AND u.password_hash = ?
         ) AND EXISTS (
           SELECT 1
           FROM staff_access a
           JOIN users u ON u.id = a.user_id
           WHERE a.user_id = ?
             AND a.enabled = 1
             AND a.level IN (
               'admin', 'listing_staff', 'enquiries_staff', 'content_editor'
             )
         )`,s.id,f.password_hash,l),p(`UPDATE staff_access SET level = 'admin' WHERE user_id = ?`,s.id),p(`UPDATE users SET role = 'admin', updated_at = ? WHERE id = ?`,Date.now(),l),p(`UPDATE staff_access SET level = 'owner' WHERE user_id = ?`,l),p(`DELETE FROM sessions WHERE user_id IN (?, ?)`,s.id,l),p(`DELETE FROM password_reset_tokens WHERE user_id IN (?, ?)`,s.id,l),d.prepare(`DELETE FROM staff_change_guard`)])}catch{o(`Transfer could not be completed. Refresh the staff list and try again.`)}await i(s,`staff.ownership_transferred`,`user`,l,{previousOwnerId:s.id,newOwnerId:l}),e(`/admin/login`)}t(s,`ddf8d4e40ca7`,`transferOwnership`);export{s as transferOwnership};