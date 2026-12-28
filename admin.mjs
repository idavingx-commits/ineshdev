const layout=(title,body)=>`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${title} | Inesh Dev</title>
<link rel="icon" href="/assets/favicon.png"><link rel="stylesheet" href="/inbox.css">
<script src="/inbox.js" defer></script></head><body>
<header><a href="/" aria-label="Inesh Dev home"><img src="/assets/inesh-dev.webp" alt="Inesh Dev" width="117" height="22"></a>
<span>Private inbox</span>${title==='Enquiries'?'<button id="logout">Sign out</button>':''}</header>
<main>${body}</main></body></html>`
export const loginPage=layout('Owner sign-in',`<section class="login">
<h1>Owner sign-in</h1><p>Use your private key to open the Inesh Dev inbox.</p>
<form method="post"><label>Sign-in key<input type="password" name="key" autocomplete="current-password" required maxlength="64"></label>
<button class="primary">Sign in</button><output role="status"></output></form></section>`)
export const inboxPage=layout('Enquiries',`<div class="tools"><h1>Enquiries</h1>
<label>Search<input type="search" maxlength="100" placeholder="Name, email or message"></label>
<label>Filter<select id="filter"><option value="all">All enquiries</option><option value="unread">Unread</option><option value="new">New</option><option value="active">In progress</option><option value="resolved">Resolved</option></select></label>
<button id="refresh">Refresh</button></div>
<output role="status"></output>
<div class="workspace"><section aria-label="Messages"><div id="list"></div>
<div class="pages"><button id="previous">Previous</button><span id="page"></span><button id="next">Next</button></div></section>
<section id="detail" tabindex="-1" aria-label="Enquiry details"><p>Select an enquiry to read the message.</p></section></div>`)
