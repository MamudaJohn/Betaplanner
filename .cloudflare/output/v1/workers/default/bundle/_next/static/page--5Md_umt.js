import{t as e}from"../../vinext-stage-runtime~0virtual_vinext-response-stage~0virtual_vinext-rsc-entry~page~page~pag~iz5ogfgs-BXMu6STA.js";import{A as t,D as n,k as r}from"../../vinext-stage-runtime~0virtual_vinext-response-stage-CToVULGQ.js";import{n as i}from"../../vinext-stage-runtime~0virtual_vinext-response-stage~0virtual_vinext-rsc-entry~route~page~pa~hbz2oodc-CJSo2rxO.js";import{t as a}from"./admin-sidebar-BjvueSrt.js";import{t as o}from"./flash-BrpFq0sy.js";import{n as s,r as c,t as l}from"../../vinext-stage-runtime~0virtual_vinext-response-stage~0virtual_vinext-rsc-entry~page~page~pag~cbcgce26-BIhIZP-9.js";import{a as u}from"./access-Dz-kMbsx.js";import{t as d}from"../../vinext-stage-runtime~0virtual_vinext-response-stage~0virtual_vinext-rsc-entry~page~page~pag~np7i2zmt-6wKvTXlQ.js";import{env as f}from"cloudflare:workers";var p=d(),m=`force-dynamic`,h={title:`Admin dashboard`,robots:{index:!1,follow:!1}};async function g({searchParams:d}){let m=await d,{user:h,can:g}=await u();if(!g(`properties.read`)||!g(`articles.read`)||!g(`enquiries.read`)||!g(`pricing.manage`))return(0,p.jsxs)(`section`,{className:`space-y-4`,children:[(0,p.jsxs)(`h1`,{className:`text-2xl font-semibold`,children:[`Welcome, `,h.name]}),(0,p.jsx)(`p`,{children:`Choose an authorised section from the menu.`})]});let _=`
    SELECT id, title, reference, city, postcode, availability
    FROM properties
  `,[v,y,b,x,S,C]=await f.DB.batch([f.DB.prepare(`
      SELECT
        (SELECT COUNT(*) FROM properties)
          AS totalProperties,

        (SELECT COUNT(*) FROM properties
          WHERE availability = 'published')
          AS publishedProperties,

        (SELECT COUNT(*) FROM properties
          WHERE availability = 'let')
          AS letProperties,

        (SELECT COUNT(*) FROM properties
          WHERE availability = 'draft')
          AS draftProperties,

        (SELECT COUNT(*) FROM enquiries
          WHERE status = 'new')
          AS newEnquiries,

        (SELECT COUNT(*) FROM enquiries)
          AS totalEnquiries,

        (SELECT COUNT(*) FROM articles
          WHERE status = 'published')
          AS publishedArticles,

        (SELECT COUNT(*) FROM articles
          WHERE status = 'draft')
          AS draftArticles,

        (SELECT COUNT(*) FROM packages
          WHERE is_active = 1)
          AS activePackages
    `),f.DB.prepare(`
      SELECT
        id,
        name,
        type,
        status,
        created_at AS createdAt
      FROM enquiries
      ORDER BY created_at DESC
      LIMIT 5
    `),f.DB.prepare(`
      SELECT
        a.id,
        a.title,
        a.category,
        a.status,
        u.name AS authorName
      FROM articles AS a
      LEFT JOIN users AS u ON u.id = a.author_id
      ORDER BY a.created_at DESC
      LIMIT 5
    `),f.DB.prepare(`
      ${_}
      ORDER BY created_at DESC
      LIMIT 5
    `),f.DB.prepare(`
      ${_}
      WHERE availability IN ('draft', 'withdrawn')
      ORDER BY updated_at DESC
      LIMIT 5
    `),f.DB.prepare(`
      ${_}
      WHERE availability = 'let'
      ORDER BY updated_at DESC
      LIMIT 5
    `)]),{totalProperties:w,publishedProperties:T,letProperties:E,draftProperties:D,newEnquiries:O,totalEnquiries:k,publishedArticles:A,draftArticles:j,activePackages:M}=v.results[0],N=y.results,P=b.results,F=x.results,I=S.results,L=C.results,R=[{label:`Total listings`,value:w,href:`/admin/properties`},{label:`Published (to let)`,value:T,href:`/admin/properties?availability=published`},{label:`Let agreed`,value:E,href:`/admin/properties?availability=let`},{label:`Drafts (on hold)`,value:D,href:`/admin/properties?availability=draft`},{label:`New enquiries`,value:O,href:`/admin/enquiries?status=new`},{label:`Total enquiries`,value:k,href:`/admin/enquiries`},{label:`Published articles`,value:A,href:`/admin/articles?status=published`},{label:`Draft articles`,value:j,href:`/admin/articles?status=draft`},{label:`Active packages`,value:M,href:`/admin/packages`}];return(0,p.jsxs)(p.Fragment,{children:[(0,p.jsx)(o,{searchParams:m}),(0,p.jsx)(a,{title:`Welcome back, ${h.name.split(` `)[0]}`,description:`An overview of rental listings, enquiries and content.`,actions:(0,p.jsxs)(p.Fragment,{children:[(0,p.jsx)(s,{href:`/admin/properties/new`,variant:`primary`,size:`sm`,children:`New property`}),(0,p.jsx)(s,{href:`/admin/articles/new`,variant:`outline`,size:`sm`,children:`New article`})]})}),(0,p.jsx)(`div`,{className:`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5`,children:R.map(t=>(0,p.jsx)(e,{href:t.href,className:`group`,children:(0,p.jsxs)(c,{className:`transition-all duration-150 group-hover:-translate-y-0.5 group-hover:shadow-lift`,children:[(0,p.jsx)(`p`,{className:`text-3xl font-semibold text-ink`,children:t.value}),(0,p.jsx)(`p`,{className:`mt-1 text-sm text-muted group-hover:text-ink`,children:t.label})]})},t.label))}),(0,p.jsx)(`div`,{className:`mt-10 grid w-full min-w-0 grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3`,children:[{title:`Newly uploaded`,description:`The latest rental listings added to the system`,items:F,href:`/admin/properties`,empty:`No listings yet.`},{title:`On hold`,description:`Drafts and withdrawn listings — not publicly visible`,items:I,href:`/admin/properties?availability=draft`,empty:`Nothing on hold.`},{title:`Let agreed`,description:`Properties currently agreed or let`,items:L,href:`/admin/properties?availability=let`,empty:`Nothing let yet.`}].map(t=>(0,p.jsxs)(c,{className:`w-full min-w-0 max-w-full p-4 sm:p-6`,children:[(0,p.jsxs)(`div`,{className:`flex flex-wrap items-center justify-between gap-2`,children:[(0,p.jsx)(`h2`,{className:`font-serif text-lg font-medium text-ink`,children:t.title}),(0,p.jsx)(e,{href:t.href,className:`text-sm font-medium text-brass-deep hover:underline`,children:`View all`})]}),(0,p.jsx)(`p`,{className:`mt-1 text-xs text-muted`,children:t.description}),t.items.length===0?(0,p.jsx)(`p`,{className:`mt-4 text-sm text-muted`,children:t.empty}):(0,p.jsx)(`ul`,{className:`mt-4 divide-y divide-line`,children:t.items.map(t=>(0,p.jsx)(`li`,{children:(0,p.jsxs)(e,{href:`/admin/properties/${t.id}`,className:`flex w-full min-w-0 items-center justify-between gap-2 py-3 hover:bg-stone-soft/60`,children:[(0,p.jsxs)(`div`,{className:`min-w-0 flex-1`,children:[(0,p.jsx)(`p`,{className:`truncate text-sm font-medium text-ink`,children:t.title}),(0,p.jsxs)(`p`,{className:`truncate text-xs text-muted`,children:[t.reference,` · `,t.city,` `,t.postcode]})]}),(0,p.jsx)(l,{className:`shrink-0 whitespace-nowrap`,tone:t.availability===`published`?`success`:t.availability===`let`?`info`:t.availability===`withdrawn`?`danger`:`brass`,children:n[t.availability]})]})},t.id))})]},t.title))}),(0,p.jsxs)(`div`,{className:`mt-10 grid w-full min-w-0 grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2`,children:[(0,p.jsxs)(c,{className:`w-full min-w-0 max-w-full p-4 sm:p-6`,children:[(0,p.jsxs)(`div`,{className:`flex items-center justify-between`,children:[(0,p.jsx)(`h2`,{className:`font-serif text-lg font-medium text-ink`,children:`Recent enquiries`}),(0,p.jsx)(e,{href:`/admin/enquiries`,className:`text-sm font-medium text-brass-deep hover:underline`,children:`View all`})]}),N.length===0?(0,p.jsx)(`p`,{className:`mt-4 text-sm text-muted`,children:`No enquiries yet.`}):(0,p.jsx)(`ul`,{className:`mt-4 divide-y divide-line`,children:N.map(n=>(0,p.jsx)(`li`,{children:(0,p.jsxs)(e,{href:`/admin/enquiries/${n.id}`,className:`flex items-center justify-between gap-4 py-3 hover:bg-stone-soft/60 -mx-2 px-2`,children:[(0,p.jsxs)(`div`,{className:`min-w-0`,children:[(0,p.jsx)(`p`,{className:`truncate text-sm font-medium text-ink`,children:n.name}),(0,p.jsxs)(`p`,{className:`truncate text-xs text-muted`,children:[t[n.type],` · `,i(new Date(n.createdAt))]})]}),(0,p.jsx)(l,{tone:n.status===`new`?`brass`:n.status===`responded`?`success`:n.status===`closed`?`stone`:`info`,children:r[n.status]})]})},n.id))})]}),(0,p.jsxs)(c,{className:`w-full min-w-0 max-w-full p-4 sm:p-6`,children:[(0,p.jsxs)(`div`,{className:`flex items-center justify-between`,children:[(0,p.jsx)(`h2`,{className:`font-serif text-lg font-medium text-ink`,children:`Latest articles`}),(0,p.jsx)(e,{href:`/admin/articles`,className:`text-sm font-medium text-brass-deep hover:underline`,children:`View all`})]}),P.length===0?(0,p.jsx)(`p`,{className:`mt-4 text-sm text-muted`,children:`No articles yet.`}):(0,p.jsx)(`ul`,{className:`mt-4 divide-y divide-line`,children:P.map(t=>(0,p.jsx)(`li`,{children:(0,p.jsxs)(e,{href:`/admin/articles/${t.id}`,className:`flex items-center justify-between gap-4 py-3 hover:bg-stone-soft/60 -mx-2 px-2`,children:[(0,p.jsxs)(`div`,{className:`min-w-0`,children:[(0,p.jsx)(`p`,{className:`truncate text-sm font-medium text-ink`,children:t.title}),(0,p.jsxs)(`p`,{className:`truncate text-xs text-muted`,children:[t.category,t.authorName?` · ${t.authorName}`:``]})]}),(0,p.jsx)(l,{tone:t.status===`published`?`success`:`stone`,children:t.status===`published`?`Published`:`Draft`})]})},t.id))})]})]}),(0,p.jsxs)(c,{className:`mt-6`,children:[(0,p.jsx)(`h2`,{className:`font-serif text-lg font-medium text-ink`,children:`Quick actions`}),(0,p.jsxs)(`div`,{className:`mt-4 flex flex-wrap gap-2`,children:[(0,p.jsx)(s,{href:`/admin/properties/new`,variant:`outline`,size:`sm`,children:`Add a property`}),(0,p.jsx)(s,{href:`/admin/packages`,variant:`outline`,size:`sm`,children:`Edit landlord packages`}),(0,p.jsx)(s,{href:`/admin/enquiries`,variant:`outline`,size:`sm`,children:`Review enquiries`}),(0,p.jsx)(s,{href:`/admin/articles/new`,variant:`outline`,size:`sm`,children:`Write an article`}),(0,p.jsx)(s,{href:`/`,variant:`ghost`,size:`sm`,children:`View public site`})]})]})]})}export{g as default,m as dynamic,h as metadata};