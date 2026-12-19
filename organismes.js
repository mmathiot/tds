/* Fiches pratiques : organismes. Un organisme = un nom + les fiches choisies (+ un mot de passe facultatif) ; « ccasrbx » en est un aussi (ses fiches sont celles
   du CCAS), modifiable et supprimable comme les autres (et rétablissable) ; il est gardé sur ce téléphone
   et ouvre son propre sous-menu. Le mot de passe protège l'ouverture de ce sous-menu : seule une empreinte est gardée (jamais le mot de passe),
   les saisies des fiches ne sont pas chiffrées et restent communes (un organisme n'est qu'un regroupement).
   Oubli : un code de secours (donné une fois, lui aussi gardé sous forme d'empreinte) permet de choisir un nouveau mot de passe. */
(function(){
 var KEY="fiches-organismes",SES="fs-org",OPEN="fs-open-",ITER=150000;
 /* fiches proposées dans un organisme (la fiche bilan et la fiche refus restent seulement sur l'accueil) */
 var FICHES=[
  {id:"trousses",href:"trousses.html",ic:"🧰",t:"Inventaire des trousses",d:"Créer ses trousses et contrôler leur contenu"},
  {id:"formations",href:"formations.html",ic:"🎓",t:"Suivi des formations",d:"Programmer des formations et suivre leur validité"},
  {id:"evacuation",href:"evacuation.html",ic:"🚨",t:"Exercices d'évacuation",d:"Chronométrer un exercice et faire son rapport"},
  {id:"controles",href:"controles.html",ic:"📋",t:"Contrôles réglementaires",d:"Suivre les vérifications périodiques et leurs échéances"},
  {id:"materiel",href:"materiel.html",ic:"🧯",t:"Matériel incendie",d:"Vérifier chaque équipement et suivre ses échéances"}];
 /* organisme « ccasrbx » : il a ses propres fiches, séparées des fiches vierges ; les mots de passe et cadenas des fiches sont gérés par app.js.
    Leurs fichiers sont chiffrés avec le code de l'organisme, demandé une première fois sur chaque appareil ; ensuite son mot de passe se change ou se retire comme pour un autre organisme. */
 var CLE="fs-ccas-cle",TEM={"s":"OSPKSUnYNcvm9KajEvrBCw==","i":600000,"n":"LK+ypUzg9vAZ5CCL","c":"UqvfqXdx+8J5U68BqfdMJB6cetkI7Fs="};
 var BUILTIN="ccasrbx",GONE="fiches-organismes-sans-ccas",MINPW=4;
 var PROT=[
  {id:"inventaire",href:"inventaire.html",ic:"🧰",t:"Inventaire - ccasrbx",d:"Contrôler les trousses et les défibrillateurs"},
  {id:"formations",href:"formations-admin.html",ic:"🎓",t:"Formation - ccasrbx",d:"Suivi des formations et attestations"},
  {id:"evacuation",href:"evacuation-admin.html",ic:"🚨",t:"Évacuation - ccasrbx",d:"Exercices d'évacuation et rapports"},
  {id:"controles",href:"controles-admin.html",ic:"📋",t:"Contrôles - ccasrbx",d:"Contrôles réglementaires et échéances"}];
 function isBuiltin(o){return !!o&&o.id===BUILTIN}
 function cat(o){return isBuiltin(o)?PROT:FICHES}
 function known(o,id){return cat(o).some(function(f){return f.id===id})}
 function cle(){try{return localStorage.getItem(CLE)}catch(e){return null}}
 /* le code de l'organisme déchiffre-t-il ses fiches ? si oui, l'appareil garde la clé */
 function codeOrg(t){var c=window.crypto&&window.crypto.subtle;if(!c)return Promise.reject(new Error("nocrypto"));
  return c.importKey("raw",new TextEncoder().encode(t.normalize("NFKC")),"PBKDF2",false,["deriveKey"]).then(function(k){return c.deriveKey({name:"PBKDF2",salt:unb64(TEM.s),iterations:TEM.i,hash:"SHA-256"},k,{name:"AES-GCM",length:256},true,["decrypt"])}).then(function(k){
   return c.decrypt({name:"AES-GCM",iv:unb64(TEM.n)},k,unb64(TEM.c)).then(function(){return c.exportKey("raw",k).then(function(r){localStorage.setItem(CLE,b64(new Uint8Array(r)));return true})},function(){return false})})}
 function maj(t){return codeOrg(t).then(function(r){var u=t.trim().toUpperCase();return r||(u!==t?codeOrg(u):false)})}
 function gone(){try{return localStorage.getItem(GONE)==="1"}catch(e){return false}}
 function pwOk(p){return p&&typeof p.s==="string"&&typeof p.h==="string"&&typeof p.i==="number"}
 function stored(){try{var a=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(a)?a:[]}catch(e){return []}}
 function load(){
  var a=stored().filter(function(o){return o&&typeof o.id==="string"&&typeof o.name==="string"&&Array.isArray(o.fiches)}).map(function(o){
   var r={id:o.id,name:o.name,fiches:o.fiches.filter(function(x){return known(o,x)})};
   if(pwOk(o.pw)){r.pw={s:o.pw.s,h:o.pw.h,i:o.pw.i};if(pwOk(o.rec))r.rec={s:o.rec.s,h:o.rec.h,i:o.rec.i}}return r});
  if(!gone()&&!a.some(isBuiltin)){var nm=BUILTIN;while(a.some(function(o){return o.name.toLowerCase()===nm}))nm+=" 2";a.unshift({id:BUILTIN,name:nm,fiches:PROT.map(function(f){return f.id})})}
  return a}
 function save(a){try{localStorage.setItem(KEY,JSON.stringify(a));return true}catch(e){return false}}
 function get(id){var a=load();for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i];return null}
 function el(t,p,k){var e=document.createElement(t),n;for(n in p||{}){if(n==="text")e.textContent=p[n];else if(n==="cls")e.className=p[n];else e.setAttribute(n,p[n])}(k||[]).forEach(function(c){e.appendChild(c)});return e}
 function count(o){var n=o.fiches.length;return n+" fiche"+(n>1?"s":"")}
 /* mot de passe : PBKDF2-SHA256 (Web Crypto), sel aléatoire ; on ne garde que sel + empreinte */
 function b64(u){var s="",i;for(i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)}
 function unb64(s){var b=atob(s),u=new Uint8Array(b.length),i;for(i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
 function derive(pw,salt,iter){var c=window.crypto&&window.crypto.subtle;if(!c)return Promise.reject(new Error("nocrypto"));
  return c.importKey("raw",new TextEncoder().encode(pw.normalize("NFKC")),"PBKDF2",false,["deriveBits"]).then(function(k){return c.deriveBits({name:"PBKDF2",salt:salt,iterations:iter,hash:"SHA-256"},k,256)}).then(function(b){return new Uint8Array(b)})}
 function makePw(pw){var salt=crypto.getRandomValues(new Uint8Array(16));return derive(pw,salt,ITER).then(function(h){return{s:b64(salt),h:b64(h),i:ITER}})}
 function checkPw(o,pw){return derive(pw,unb64(o.pw.s),o.pw.i).then(function(h){return b64(h)===o.pw.h})}
 /* code de secours : 12 caractères sans ambiguïté (ni 0/O ni 1/I), présenté XXXX-XXXX-XXXX */
 var ALPHA="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
 function genCode(){var u=crypto.getRandomValues(new Uint8Array(12)),s="",i;for(i=0;i<12;i++){s+=ALPHA.charAt(u[i]&31);if(i%4===3&&i<11)s+="-"}return s}
 function normCode(c){return String(c).toUpperCase().replace(/[^A-Z0-9]/g,"")}
 function checkRec(o,code){return derive(normCode(code),unb64(o.rec.s),o.rec.i).then(function(h){return b64(h)===o.rec.h})}
 function isOpen(id){try{return sessionStorage.getItem(OPEN+id)==="1"}catch(e){return false}}
 function setOpen(id,v){try{if(v)sessionStorage.setItem(OPEN+id,"1");else sessionStorage.removeItem(OPEN+id)}catch(e){}}
 var NOCRYPTO="Chiffrement indisponible sur ce navigateur : ouvrez les fiches en https (adresse du site) pour utiliser un mot de passe.";
 function card(href,ic,t,d,lock){
  var i=el("span",{cls:"ic",text:ic});if(lock)i.appendChild(el("i",{"aria-hidden":"true",text:"🔒"}));
  return el("a",{cls:"card",href:href},[i,el("span",{},[el("b",{text:t}),el("span",{cls:"d",text:d})]),el("span",{cls:"go",text:"›"})])}
 function orgCard(o){var d=[count(o)];var f=!!o.pw||(isBuiltin(o)&&!cle());if(f)d.push("protégé par mot de passe");return card("organisme.html?o="+encodeURIComponent(o.id),"🏢",o.name,d.join(" · "),f)}
 function ficheCard(orgId,f){var a=card(f.href,f.ic,f.t,f.d);a.addEventListener("click",function(){try{sessionStorage.setItem(SES,orgId)}catch(e){}});return a}
 function css(){if(document.getElementById("fo-css"))return;var s=el("style",{id:"fo-css"});
  s.textContent="button.add{background:transparent;color:var(--navy);border:2px dashed var(--navy);margin:4px 0 0;padding:14px 16px;min-height:52px}button.add:active{background:#e9eef7}"
  +"button.ghost{background:#e9eef7;color:var(--navy)}button.danger{background:#b42318}button:disabled{opacity:.6}"
  +".orgform{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px;margin:0 0 12px}"
  +".orgform label.l,.orgform .l{display:block;font-weight:700;color:var(--navy);margin:0 0 6px}.orgform .l+.l{margin-top:12px}.orgform .l2{margin-top:14px}"
  +".orgform input[type=text],.orgform input[type=password]{width:100%;font:inherit;font-size:16px;padding:12px;border:1px solid var(--line);border-radius:10px;background:#fff;color:var(--ink)}"
  +".orgform .chk{display:flex;gap:12px;align-items:center;min-height:46px;padding:4px 2px;border-top:1px solid var(--line);font-size:16px}.orgform .chk.first{border-top:0}"
  +".orgform .chk input{width:24px;height:24px;flex:none;accent-color:var(--navy)}"
  +".orgform .hint{color:var(--mut);font-size:13px;margin:6px 0 0}"
  +".orgform .err{color:#b42318;font-weight:600;margin:10px 0 0;font-size:14px}.orgform .row{display:flex;gap:10px;margin-top:12px}.orgform .row button{margin:0}"
  +".code{font:700 24px/1.3 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.08em;text-align:center;background:#f4f6fa;border:1px dashed var(--navy);border-radius:10px;padding:14px 8px;margin:10px 0;user-select:all;-webkit-user-select:all;color:var(--navy)}"
  +".orgform p{margin:6px 0}"
  +".conf{background:#fff4f2;border:1px solid #f0c4be;border-radius:12px;padding:12px 14px;margin:12px 0 0;color:var(--ink)}";
  document.head.appendChild(s)}
 /* panneau « code de secours » : affiché une seule fois */
 function showCode(box,code,after,intro){
  box.textContent="";
  var copy=el("button",{type:"button",cls:"ghost",id:"rec-copy",text:"Copier le code"}),go=el("button",{type:"button",cls:"pri",id:"rec-ok",text:"J'ai noté le code"}),
      w=box.classList.contains("orgform")?box:box.appendChild(el("div",{cls:"orgform"}));
  [el("div",{cls:"l",text:"🔑 Code de secours"}),
   el("p",{text:intro||"Notez ce code et gardez-le à part (papier, gestionnaire de mots de passe). Si vous oubliez le mot de passe, il permet d'en choisir un nouveau. Il ne sera plus affiché."}),
   el("div",{cls:"code",id:"rec-code",text:code}),el("div",{cls:"row"},[copy,go])].forEach(function(c){w.appendChild(c)});
  copy.onclick=function(){try{navigator.clipboard.writeText(code).then(function(){copy.textContent="Code copié"},function(){copy.textContent="Copie impossible : recopiez-le"})}catch(e){copy.textContent="Copie impossible : recopiez-le"}};
  go.onclick=after}
 /* formulaire de création / modification */
 function form(o,done,cancel){
  css();var f=el("div",{cls:"orgform"}),inp=el("input",{type:"text",id:"fo-name",maxlength:"40",autocomplete:"off",autocapitalize:"sentences",placeholder:"Ex. : Mon entreprise"}),boxes=[];
  if(o)inp.value=o.name;
  f.appendChild(el("label",{cls:"l","for":"fo-name",text:"Nom de l'organisme"}));f.appendChild(inp);
  f.appendChild(el("div",{cls:"l l2",text:"Fiches de cet organisme"}));
  var C=cat(o);
  C.forEach(function(x,i){var cb=el("input",{type:"checkbox",value:x.id});cb.checked=o?o.fiches.indexOf(x.id)>=0:true;boxes.push(cb);
   f.appendChild(el("label",{cls:"chk"+(i?"":" first")},[cb,el("span",{text:x.ic+" "+x.t})]))});
  /* mot de passe facultatif */
  f.appendChild(el("label",{cls:"l l2","for":"fo-pw",text:o&&o.pw?"Nouveau mot de passe (vide = garder l'actuel)":"Mot de passe (facultatif)"}));
  var pw=el("input",{type:"password",id:"fo-pw",maxlength:"64",autocomplete:"new-password",autocapitalize:"off",placeholder:o&&o.pw?"Laisser vide pour ne rien changer":"Laisser vide pour ne pas protéger"});
  f.appendChild(pw);
  var see=el("input",{type:"checkbox",id:"fo-see"});see.addEventListener("change",function(){pw.type=see.checked?"text":"password"});
  f.appendChild(el("label",{cls:"chk first"},[see,el("span",{text:"Afficher le mot de passe"})]));
  var rm=null;
  var rg=null;
  if(o&&o.pw){rm=el("input",{type:"checkbox",id:"fo-rm"});f.appendChild(el("label",{cls:"chk first"},[rm,el("span",{text:"Retirer le mot de passe"})]));
   rg=el("input",{type:"checkbox",id:"fo-rg"});f.appendChild(el("label",{cls:"chk first"},[rg,el("span",{text:"Générer un nouveau code de secours"})]))}
  f.appendChild(el("p",{cls:"hint",text:"Demandé à l'ouverture de l'organisme ("+MINPW+" caractères minimum). Il protège le menu de l'organisme sur ce téléphone ; les saisies des fiches ne sont pas chiffrées. Un code de secours vous sera donné pour en choisir un nouveau en cas d'oubli."}));
  var err=el("p",{cls:"err",role:"alert",hidden:"hidden"}),ok=el("button",{type:"button",cls:"pri",text:o?"Enregistrer":"Créer"}),no=el("button",{type:"button",cls:"ghost",text:"Annuler"});
  f.appendChild(err);f.appendChild(el("div",{cls:"row"},[ok,no]));
  function bad(m){err.textContent=m;err.hidden=false;ok.disabled=false}
  no.addEventListener("click",cancel);
  function submit(){
   if(ok.disabled)return;
   var name=inp.value.replace(/\s+/g," ").trim(),sel=C.filter(function(x,i){return boxes[i].checked}).map(function(x){return x.id}),a=load(),low=name.toLowerCase(),p=pw.value;
   if(!name)return bad("Donnez un nom à l'organisme.");
   if(!sel.length)return bad("Cochez au moins une fiche.");
   if(a.some(function(x){return x.name.toLowerCase()===low&&(!o||x.id!==o.id)}))return bad("Un organisme porte déjà ce nom.");
   if(p&&p.length<MINPW)return bad("Le mot de passe doit faire au moins "+MINPW+" caractères.");
   if(p&&rm&&rm.checked)return bad("Choisissez : un nouveau mot de passe, ou retirer l'actuel.");
   var removing=!!(rm&&rm.checked),regen=!!(rg&&rg.checked),keepPw=!!(o&&o.pw&&!removing&&!p),hasPw=!!p||keepPw,
       code=hasPw&&(regen||!(o&&o.rec))?genCode():null;
   ok.disabled=true;err.hidden=true;
   var pwP=p?makePw(p):Promise.resolve(keepPw?o.pw:null),recP=!hasPw?Promise.resolve(null):code?makePw(normCode(code)):Promise.resolve(o&&o.rec||null);
   Promise.all([pwP,recP]).then(function(v){
    var r={id:o?o.id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:name,fiches:sel};if(v[0]){r.pw=v[0];if(v[1])r.rec=v[1]}
    if(o)a=a.map(function(x){return x.id===o.id?r:x});else a.push(r);
    if(!save(a))return bad("Impossible d'enregistrer sur ce téléphone (stockage du navigateur indisponible).");
    setOpen(r.id,!!r.pw);   /* on vient de le saisir : ouvert pour cette session */
    if(code)showCode(f,code,function(){done(r)});else done(r)},function(){bad(NOCRYPTO)})}
  ok.addEventListener("click",submit);
  [inp,pw].forEach(function(i){i.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();submit()}})});
  setTimeout(function(){inp.focus()},30);
  return f}
 function remove(id){setOpen(id,false);
  if(id===BUILTIN){try{localStorage.setItem(GONE,"1");localStorage.removeItem(CLE)}catch(e){return false}}
  return save(load().filter(function(x){return x.id!==id}))}
 function restore(){try{localStorage.removeItem(GONE)}catch(e){}}
 /* page d'un organisme : cadenas, liste des fiches, modification, suppression. Éléments attendus : t s list edit conf acts gate lock mod del */
 function mountOrg(id,gone){
  css();var $=function(i){return document.getElementById(i)};
  function title(t,s){document.title=t+" – Fiches pratiques";$("t").textContent=t;$("s").textContent=s}
  function confirmDel(o){$("acts").hidden=true;var c=$("conf");c.textContent="";
   c.appendChild(el("div",{cls:"conf"},[el("p",{text:isBuiltin(o)?"Supprimer « "+o.name+" » du menu ? Les fiches et leurs données ne sont pas touchées ; vous pourrez le rétablir en bas de l'accueil, avec son code d'origine.":"Supprimer l'organisme « "+o.name+" » ? Les fiches et leurs saisies ne sont pas touchées : seul ce regroupement disparaît."}),
    el("button",{type:"button",cls:"danger",id:"del-ok",text:"Oui, supprimer"}),el("button",{type:"button",cls:"ghost",id:"del-no",text:"Annuler"})]));
   $("del-no").onclick=draw;
   $("del-ok").onclick=function(){if(remove(id))gone();else c.textContent="Impossible de supprimer (stockage du navigateur indisponible)."}}
  function forgot(o){var g=$("gate");g.textContent="";
   var kids=[el("div",{cls:"l",text:"Mot de passe oublié"})],err=el("p",{cls:"err",role:"alert",hidden:"hidden"}),rok=null,code=null,np=null;
   if(o.rec&&!(isBuiltin(o)&&!cle())){
    code=el("input",{type:"text",id:"rcode",autocomplete:"off",autocapitalize:"characters",spellcheck:"false",placeholder:"XXXX-XXXX-XXXX"});
    np=el("input",{type:"password",id:"rnew",maxlength:"64",autocomplete:"new-password",autocapitalize:"off",placeholder:MINPW+" caractères minimum"});
    var see=el("input",{type:"checkbox",id:"rsee"});see.onchange=function(){np.type=see.checked?"text":"password"};
    rok=el("button",{type:"button",cls:"pri",id:"rok",text:"Choisir ce nouveau mot de passe"});
    kids.push(el("p",{text:"Saisissez le code de secours donné à la création, puis choisissez un nouveau mot de passe."+(isBuiltin(o)?" Le code d'origine de l'organisme fonctionne aussi, sur l'écran précédent.":"")}),
     el("label",{cls:"l","for":"rcode",text:"Code de secours"}),code,el("label",{cls:"l l2","for":"rnew",text:"Nouveau mot de passe"}),np,
     el("label",{cls:"chk first"},[see,el("span",{text:"Afficher le mot de passe"})]),err,el("div",{cls:"row"},[rok]))}
   else if(isBuiltin(o))kids.push(el("p",{text:"Le code d'origine de l'organisme l'ouvre toujours, même si vous avez choisi un autre mot de passe ensuite."}));
   else kids.push(el("p",{text:"Cet organisme n'a pas de code de secours : son mot de passe ne peut pas être réinitialisé. Vous pouvez supprimer l'organisme (les saisies des fiches ne sont pas touchées) et le recréer."}));
   var del=el("button",{type:"button",cls:"ghost",id:"rdel",text:"Supprimer l'organisme"}),back=el("button",{type:"button",cls:"ghost",id:"rback",text:"Retour"});
   kids.push(el("div",{cls:"row l2"},[del,back]));
   g.appendChild(el("div",{cls:"orgform"},kids));
   back.onclick=draw;del.onclick=function(){g.textContent="";confirmDel(o)};
   function bad(m){err.textContent=m;err.hidden=false;if(rok)rok.disabled=false}
   function go(){if(!rok||rok.disabled)return;
    if(!normCode(code.value))return bad("Saisissez le code de secours.");
    if(np.value.length<MINPW)return bad("Le nouveau mot de passe doit faire au moins "+MINPW+" caractères.");
    rok.disabled=true;err.hidden=true;
    checkRec(o,code.value).then(function(good){
     if(!good)return bad("Code de secours incorrect.");
     var nc=genCode();
     return Promise.all([makePw(np.value),makePw(normCode(nc))]).then(function(v){
      var a=load().map(function(x){return x.id===id?{id:x.id,name:x.name,fiches:x.fiches,pw:v[0],rec:v[1]}:x});
      if(!save(a))return bad("Impossible d'enregistrer sur ce téléphone (stockage du navigateur indisponible).");
      setOpen(id,true);
      showCode(g,nc,draw,"Mot de passe changé. Voici votre nouveau code de secours : l'ancien ne fonctionne plus. Notez-le et gardez-le à part. Il ne sera plus affiché.")})
    }).catch(function(){bad(NOCRYPTO)})}
   if(rok){rok.onclick=go;[code,np].forEach(function(i){i.onkeydown=function(e){if(e.key==="Enter"){e.preventDefault();go()}}});setTimeout(function(){code.focus()},30)}}
  function gate(o){var g=$("gate");g.textContent="";
   var inp=el("input",{type:"password",id:"gpw",autocomplete:"current-password",autocapitalize:"off",placeholder:"Mot de passe"}),err=el("p",{cls:"err",role:"alert",hidden:"hidden"}),ok=el("button",{type:"button",cls:"pri",id:"gok",text:"Ouvrir"}),fg=el("button",{type:"button",cls:"ghost",id:"gforgot",text:"Mot de passe oublié ?"});
   g.appendChild(el("div",{cls:"orgform"},[el("label",{cls:"l","for":"gpw",text:isBuiltin(o)&&!cle()?"🔒 Code de l'organisme (première ouverture sur cet appareil)":"🔒 Cet organisme est protégé"}),inp,err,el("div",{cls:"row"},[ok]),el("div",{cls:"row"},[fg])]));
   function go(){if(ok.disabled)return;if(!inp.value){err.textContent="Saisissez le mot de passe.";err.hidden=false;return}
    ok.disabled=true;err.hidden=true;
    var t=inp.value,neuf=isBuiltin(o)&&!cle();
    (neuf?maj(t):checkPw(o,t).then(function(r){return r||(isBuiltin(o)?maj(t):false)})).then(function(r){
     /* première ouverture sur cet appareil : le code devient le mot de passe de l'organisme, à changer ou à retirer ensuite */
     if(!r||!neuf||o.pw)return r;return makePw(t).then(function(p){var a=load().map(function(x){return x.id===id?{id:x.id,name:x.name,fiches:x.fiches,pw:p}:x});save(a);return true})}).then(function(r){if(r){setOpen(id,true);
     var f=new URLSearchParams(location.search).get("f"),c=f&&get(id).fiches.indexOf(f)>=0&&cat(o).filter(function(x){return x.id===f})[0];
     if(c){try{sessionStorage.setItem(SES,id)}catch(e){}location.replace(c.href)}else draw()}else{err.textContent="Mot de passe incorrect.";err.hidden=false;inp.value="";ok.disabled=false;inp.focus()}},function(){err.textContent=NOCRYPTO;err.hidden=false;ok.disabled=false})}
   ok.onclick=go;inp.onkeydown=function(e){if(e.key==="Enter"){e.preventDefault();go()}};
   fg.onclick=function(){forgot(o)};
   setTimeout(function(){inp.focus()},30)}
  function draw(){var o=get(id),l=$("list");l.textContent="";$("edit").textContent="";$("conf").textContent="";$("gate").textContent="";
   if(!o){title("Organisme introuvable","Il a peut-être été supprimé sur ce téléphone.");$("acts").hidden=true;return}
   if((o.pw&&!isOpen(id))||(isBuiltin(o)&&!cle())){title(o.name,"Protégé par mot de passe");$("acts").hidden=true;gate(o);return}
   title(o.name,count(o)+" · fiches de l'organisme");$("acts").hidden=false;$("lock").hidden=!o.pw;$("mod").textContent=o.pw?"Modifier l'organisme, changer ou retirer son mot de passe":"Modifier l'organisme ou mettre un mot de passe";
   o.fiches.forEach(function(fid){cat(o).forEach(function(f){if(f.id===fid)l.appendChild(ficheCard(id,f))})})}
  $("lock").onclick=function(){setOpen(id,false);draw()};
  $("mod").onclick=function(){var o=get(id);if(!o)return;$("acts").hidden=true;$("conf").textContent="";$("edit").appendChild(form(o,draw,draw))};
  $("del").onclick=function(){var o=get(id);if(o)confirmDel(o)};
  draw()}
 window.FO={FICHES:FICHES,PROT:PROT,css:css,gone:gone,restore:restore,isBuiltin:isBuiltin,load:load,get:get,el:el,count:count,orgCard:orgCard,ficheCard:ficheCard,form:form,remove:remove,mountOrg:mountOrg,isOpen:isOpen,
  clearOrigin:function(){try{sessionStorage.removeItem(SES)}catch(e){}}};
})();
