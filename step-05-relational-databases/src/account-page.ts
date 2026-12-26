// The signed OAuth query travels back to Better Auth unchanged. The browser
// never constructs the client's redirect URL or handles its access token.
export function accountPage(path: string) {
  const nonce = crypto.randomUUID();
  const login = path === "/sign-in";
  const choose = path === "/company";
  const heading = login ? "Sign in to Stockroom" : choose ? "Choose a company" : "Connect to Stockroom?";
  const form = login ? `
    <label>Email<input name="email" type="email" autocomplete="email" required></label>
    <label>Password<input name="password" type="password" autocomplete="current-password" minlength="12" required></label>
    <label id="name" hidden>Your name<input name="name" maxlength="100" autocomplete="name"></label>
    <button id="submit">Sign in</button><button type="button" class="secondary" id="toggle">Create a demo account</button>
    <p>Use fictional details and a unique password with at least 12 characters.</p>` : choose ? `
    <label>Read sales from<select required name="organizationId" id="companies"></select></label>
    <button>Continue</button>` : `
    <p>Only allow a client you recognize. It can read sales reports and schema details in the selected company. Admins can also list company members.</p>
    <p>Client ID</p><code id="client"></code>
    <p>Redirect address</p><code id="destination"></code>
    <p>Requested scopes</p><code id="scopes"></code>
    <button name="decision" value="yes">Allow access</button><button class="secondary" name="decision" value="no">Cancel</button>`;
  return new Response(`<!doctype html><html lang="en"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${heading}</title>
  <style nonce="${nonce}">
    *{box-sizing:border-box}body{background:#eff4f1;color:#13392f;font:16px/1.5 system-ui;margin:0}
    main{width:min(92%,430px);margin:8vh auto;border:1px solid #cfdfd8;background:white;padding:28px;border-radius:15px}
    h1{font-size:25px;line-height:1.2;margin:.5em 0 1em}small{font-weight:bold;letter-spacing:2px;color:#196657}
    button,input,select{width:100%;font:inherit;padding:.7em;border:1px solid #99b4a5;border-radius:8px}
    input,select{margin:4px 0 16px}button{cursor:pointer;background:#075b4d;color:white;margin-top:12px}
    .secondary{color:#075b4d;background:white}code{overflow-wrap:anywhere}p{font-size:14px;color:#486358}
    [role=alert]{color:#9c2e1d}
  </style></head><body><main><small>STOCKROOM</small><h1>${heading}</h1>
  <form method="post">${form}</form><p role="alert"></p></main>
  <script nonce="${nonce}">
    const form=document.querySelector("form"), msg=document.querySelector("[role=alert]");
    const path=location.pathname, oauth_query=location.search.slice(1), params=new URLSearchParams(oauth_query);
    let signup=false;
    async function api(path,body) {
      const r=await fetch("/api/auth/"+path,{method:body?"POST":"GET",redirect:"error",
        headers:{Accept:"application/json",...(body?{"Content-Type":"application/json"}:{})},
        body:body?JSON.stringify(body):undefined});
      if(!r.ok) throw new Error("Request failed");
      return r.json();
    }
    if(path==="/sign-in"){
      document.getElementById("toggle").onclick=()=>{
        signup=!signup;
        document.getElementById("name").hidden=!signup;
        form.elements.namedItem("name").required=signup;
        form.elements.namedItem("password").autocomplete=signup?"new-password":"current-password";
        document.getElementById("submit").textContent=signup?"Create account":"Sign in";
        document.getElementById("toggle").textContent=signup?"Use an existing account":"Create a demo account";
      };
    } else if (path==="/company") {
      api("organization/list").then(rows=>{
        for(const r of rows) document.getElementById("companies").add(new Option(r.name,r.id));
        if(!rows.length) msg.textContent="No company available. Contact your admin.";
      }).catch(()=>msg.textContent="Sign in again from your connector.");
    } else {
      for(const [id,key] of [["client","client_id"],["destination","redirect_uri"],["scopes","scope"]]){
        document.getElementById(id).textContent=params.get(key)||"Not specified";
      }
    }
    form.onsubmit=async event=>{
      event.preventDefault();
      const data=Object.fromEntries(new FormData(form));
      const button=event.submitter;
      button.disabled=true;
      try{
        let result;
        if(path==="/sign-in"){
          if(!signup) delete data.name;
          result=await api(signup?"sign-up/email":"sign-in/email",{...data,oauth_query});
        }else if(path==="/company"){
          await api("organization/set-active",data);
          result=await api("oauth2/continue",{postLogin:true,oauth_query});
        }else{
          result=await api("oauth2/consent",{accept:button.value==="yes",oauth_query});
        }
        if(!result.url) throw new Error("Missing redirect");
        location.assign(result.url);
      }catch{msg.textContent="Could not continue. Check your details or reconnect from the app.";button.disabled=false;}
    };
  </script></body></html>`, { headers: {
    "Content-Type":"text/html; charset=utf-8", "Cache-Control":"no-store", "Referrer-Policy":"no-referrer",
    "Content-Security-Policy":`default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'`,
  } });
}
