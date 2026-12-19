/* Fiches pratiques (hors de Claude) : mêmes fonctions que dans Claude pour l'enregistrement des fichiers, mode hors connexion, bouton Accueil, mot de passe par fiche. */
(function(){
 /* 1. « claude.use("downloads").save({filename,data}) » : les fiches l'utilisent pour exporter PDF et sauvegardes.
    Téléphone : feuille de partage (enregistrer dans Fichiers, envoyer…). Sinon : téléchargement normal. */
 if(!window.claude){
  var mime=function(f){return /\.pdf$/i.test(f)?"application/pdf":/\.json$/i.test(f)?"application/json":"text/plain;charset=utf-8"};
  var mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
  window.claude={use:async function(n){if(n!=="downloads")return null;
   return{save:async function(o){var name=o.filename,blob=new Blob([o.data],{type:mime(name)}),file=null;
    try{file=new File([blob],name,{type:blob.type})}catch(e){}
    if(mobile&&file&&navigator.canShare&&navigator.canShare({files:[file]})){
     try{await navigator.share({files:[file],title:name});return}
     catch(e){if(e&&e.name==="AbortError"){var x=new Error("declined");x.code="declined";throw x}}}
    var u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.style.display="none";document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},30000)}}}}
 }
 /* 2. hors connexion */
 if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol))addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})});
 /* 3. demander que le navigateur ne vide pas les données des fiches */
 try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){})}catch(e){}
 /* 4. bandeau de retour tout en haut des fiches (« Accueil », ou le nom de l'organisme d'où l'on vient ; ses fiches ramènent à « ccasrbx » ; pas sur l'accueil) */
 addEventListener("DOMContentLoaded",function(){if(document.documentElement.hasAttribute("data-hub"))return;
  var s=document.createElement("style");s.textContent="@media print{.fs-home{display:none!important}}";document.head.appendChild(s);
  var adm=/(inventaire|formations-admin|evacuation-admin|controles-admin)\.html$/.test(location.pathname),org=adm?{id:"ccasrbx",name:"ccasrbx"}:null,a=document.createElement("a");
  try{var oid=adm?"ccasrbx":sessionStorage.getItem("fs-org"),L=oid?JSON.parse(localStorage.getItem("fiches-organismes")||"[]"):[],f=null;
   for(var i=0;i<L.length;i++)if(L[i]&&L[i].id===oid&&typeof L[i].name==="string"){f=L[i];break}
   if(f)org=f;else if(adm&&localStorage.getItem("fiches-organismes-sans-ccas")==="1")org=null;else if(!adm)org=null}catch(e){}
  a.href=org?"organisme.html?o="+encodeURIComponent(org.id):"./";a.className="fs-home";a.setAttribute("aria-label",org?"Retour à l'organisme "+org.name:"Retour à l'accueil des fiches");a.textContent=org?"‹ "+org.name:"‹ Accueil des fiches";
  a.style.cssText="display:block;background:#1a3366;color:#fff;font:600 14px/20px system-ui,-apple-system,sans-serif;padding:9px 14px;margin-bottom:8px;border-radius:10px;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
  document.body.insertBefore(a,document.body.firstChild)});
 /* 5. mot de passe facultatif de chaque fiche, propre à cet appareil. On ne garde que des empreintes (PBKDF2 et sel aléatoire), jamais le mot de passe.
    Il empêche l'ouverture de la fiche ; les saisies ne sont pas chiffrées. */
 (function(){
  var D=document,H=D.documentElement,MIN=4,ITER=150000,KEY="fs-mdp",SES="fs-mdp-ok-";
  var P=window.FS_PAGE||(location.pathname.split("/").pop()||"index").replace(/\.html?$/,"");
  /* données de chaque fiche, pour pouvoir la vider si mot de passe et code de secours sont perdus */
  var DON={bilan:["fb"],refus:["fr"],trousses:["flc_vierge","flc_vierge_corrompu","flc_vierge_sauv","flc_vierge_sync"],formations:["fs_formations","fs_formations_corrompu"],evacuation:["fs_evacuation","fs_evacuation_corrompu"],controles:["fs_controles","fs_controles_corrompu"],inventaire:["flc","flc_corrompu","flc_sauv","flc_sync"],"formations-admin":["fs_formations_admin","fs_formations_admin_corrompu"],"evacuation-admin":["fs_evacuation_admin","fs_evacuation_admin_corrompu"],"controles-admin":["fs_controles_admin","fs_controles_admin_corrompu"]}[P]||[];if(DON.length)DON=DON.concat(["fs-ech-"+P]);
  function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);return true}catch(e){return v===undefined?null:false}}
  function ss(k,v){try{if(v===undefined)return sessionStorage.getItem(k);if(v===null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,v)}catch(e){return null}}
  function bon(x){return !!x&&typeof x.s==="string"&&typeof x.h==="string"&&typeof x.i==="number"}
  function tous(){try{var o=JSON.parse(ls(KEY)||"{}");return o&&typeof o==="object"&&!Array.isArray(o)?o:{}}catch(e){return {}}}
  function lu(p){var o=tous()[p];return o&&bon(o.p)?o:null}
  function ecrit(v){var o=tous();if(v)o[P]=v;else delete o[P];return ls(KEY,JSON.stringify(o))}
  function ouvert(){var m=lu(P);return !m||ss(SES+P)===m.p.h}
  function style(id,t){if(D.getElementById(id))return;var s=D.createElement("style");s.id=id;s.textContent=t;D.head.appendChild(s)}
  /* une seule fois : tous les anciens codes et mots de passe de fiches sont retirés de l'appareil */
  if(ls("fs-mdp-raz")!=="1"){[KEY,"inv_admin_k","form_admin_k","evac_admin_k","ctrl_admin_k"].forEach(function(k){ls(k,null)});ls("fs-mdp-raz","1")}
  /* accueil et organismes : un cadenas sur les fiches qui ont un mot de passe sur cet appareil */
  if(H.hasAttribute("data-hub")){var marque=function(){var o=tous();[].forEach.call(D.querySelectorAll("a.card[href]"),function(a){var p=a.getAttribute("href").replace(/\.html?$/,""),ic=a.querySelector(".ic");
    if(!ic||/\?/.test(p))return;var i=ic.querySelector("i"),m=o[p]&&bon(o[p].p);if(m&&!i){i=D.createElement("i");i.setAttribute("aria-hidden","true");i.className="fs-cad";i.textContent="🔒";ic.appendChild(i)}else if(!m&&i&&i.className==="fs-cad")i.remove()})};
   addEventListener("DOMContentLoaded",function(){marque();var l=D.getElementById("list");if(l&&window.MutationObserver)new MutationObserver(marque).observe(l,{childList:true})});addEventListener("pageshow",marque);return}
  style("fs-mdp-css","html.fs-ferme body>*:not(.fs-mdp):not(.fs-home){display:none!important}@media print{.fs-mdp{display:none!important}}");
  if(!ouvert())H.classList.add("fs-ferme");
  /* ---- empreintes ---- */
  function b64(u){var s="",i;for(i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)}
  function unb(s){var b=atob(s),u=new Uint8Array(b.length),i;for(i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
  function der(t,s,n){var c=window.crypto&&crypto.subtle;if(!c)return Promise.reject(new Error("nocrypto"));
   return c.importKey("raw",new TextEncoder().encode(t.normalize("NFKC")),"PBKDF2",false,["deriveBits"]).then(function(k){return c.deriveBits({name:"PBKDF2",salt:s,iterations:n,hash:"SHA-256"},k,256)}).then(function(b){return b64(new Uint8Array(b))})}
  function emp(t){var s=crypto.getRandomValues(new Uint8Array(16));return der(t,s,ITER).then(function(h){return{s:b64(s),h:h,i:ITER}})}
  function ok(x,t){return der(t,unb(x.s),x.i).then(function(h){return h===x.h})}
  var AL="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  function code(){var u=crypto.getRandomValues(new Uint8Array(12)),s="",i;for(i=0;i<12;i++){s+=AL.charAt(u[i]&31);if(i%4===3&&i<11)s+="-"}return s}
  function norme(c){return String(c).toUpperCase().replace(/[^A-Z0-9]/g,"")}
  /* ---- affichage, isolé du style de la fiche ---- */
  var CSS=":host{display:block;font:16px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:var(--ink,#14202e);margin:10px 0}*{box-sizing:border-box}"
   +"details,.b0{background:var(--card,#fff);border:1px solid var(--line,#cdd5e1);border-radius:12px;overflow:hidden}summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;min-height:44px;padding:10px 14px;background:#1a3366;color:#fff;font-weight:700;font-size:15px;letter-spacing:.02em}summary::-webkit-details-marker{display:none}summary:after{content:'▼';font-size:12px}details[open] summary:after{content:'▲'}"
   +".b{padding:12px}.b0{padding:18px 14px;margin-top:8px}p{margin:0 0 10px}.m{color:var(--mut,#5b6878);font-size:14px}h2{font-size:19px;margin:0 0 10px;color:var(--ink,#14202e)}label{display:block;font-size:14px;font-weight:600;color:var(--mut,#5b6878);margin:10px 0 4px}"
   +"input[type=text],input[type=password]{width:100%;min-height:46px;padding:10px 12px;font:inherit;font-size:16px;border:1px solid var(--line,#cdd5e1);border-radius:10px;background:var(--bg,#f4f6fa);color:inherit}label.v{display:flex;gap:10px;align-items:center;min-height:44px;margin:4px 0;font-size:15px;font-weight:400;color:inherit}label.v input{width:22px;height:22px;margin:0;accent-color:#1a3366}"
   +"button{display:block;width:100%;min-height:46px;margin:8px 0 0;padding:10px 12px;font:inherit;font-weight:600;border:1px solid var(--line,#cdd5e1);border-radius:10px;background:var(--card,#fff);color:inherit;cursor:pointer}button.p{background:#1a3366;border-color:#1a3366;color:#fff}button.r{border-color:#c71414;color:var(--red,#c71414)}button:disabled{opacity:.55}:focus-visible{outline:3px solid #e0a21b;outline-offset:2px}"
   +"@media(prefers-color-scheme:dark){summary,button.p{background:var(--navy,#6f93e0);border-color:transparent;color:#0c1220}}.e{color:var(--red,#c71414);font-weight:600;font-size:15px;margin:10px 0 0}.c{font:700 23px/1.3 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em;text-align:center;border:1px dashed var(--mut,#5b6878);border-radius:10px;padding:14px 6px;margin:10px 0;user-select:all;-webkit-user-select:all}";
  var hote,R,DET=false;
  function el(t,p,k){var e=D.createElement(t),n;for(n in p||{}){if(n==="t")e.textContent=p[n];else if(n==="c")e.className=p[n];else if(n==="f")e.onclick=p[n];else e.setAttribute(n,p[n])}(k||[]).forEach(function(x){x&&e.appendChild(x)});return e}
  function pose(porte,kids){if(!hote){hote=el("div",{c:"fs-mdp"});R=hote.attachShadow({mode:"open"});D.body.appendChild(hote)}R.textContent="";R.appendChild(el("style",{t:CSS}));
   if(porte)R.appendChild(el("div",{c:"b0"},kids));else{var d=el("details",{},[el("summary",{t:"MOT DE PASSE DE LA FICHE"}),el("div",{c:"b"},kids)]);d.open=DET;d.ontoggle=function(){DET=d.open};R.appendChild(d)}}
  function champ(id,l,ac){var i=el("input",{type:"password",id:id,maxlength:"64",autocomplete:ac||"new-password",autocapitalize:"off",spellcheck:"false"});return{i:i,k:[el("label",{"for":id,t:l}),i]}}
  function voir(a){var c=el("input",{type:"checkbox",id:"voir"});c.onchange=function(){a.forEach(function(x){x.i.type=c.checked?"text":"password"})};return el("label",{c:"v"},[c,el("span",{t:a.length>1?"Afficher les mots de passe":"Afficher le mot de passe"})])}
  function suite(b,er,f){/* un seul envoi à la fois, message en cas d'erreur */return function(){if(b.disabled)return;er.hidden=true;b.disabled=true;var non=function(m){er.textContent=m;er.hidden=false;b.disabled=false};
   try{var r=f(non);if(r&&r.then)r.then(null,function(e){non(e&&e.message==="nocrypto"?"Mot de passe indisponible : ouvrez la fiche par son adresse en https.":"Enregistrement impossible sur cet appareil.")})}catch(e){non("Enregistrement impossible sur cet appareil.")}}}
  function entree(a,f){a.forEach(function(x){(x.i||x).onkeydown=function(e){if(e.key==="Enter"){e.preventDefault();f()}}})}
  function err(){var e=el("p",{c:"e",role:"alert"});e.hidden=true;return e}
  function garde(porte,nv,apres,intro){var c=code();return Promise.all([emp(nv),emp(norme(c))]).then(function(v){if(!ecrit({p:v[0],r:v[1]}))throw new Error("plein");ss(SES+P,v[0].h);
   var cp=el("button",{t:"Copier le code",f:function(){try{navigator.clipboard.writeText(c).then(function(){cp.textContent="Code copié ✓"},function(){cp.textContent="Copie impossible : recopiez-le"})}catch(e){cp.textContent="Copie impossible : recopiez-le"}}});
   DET=true;pose(porte,[el("h2",{t:"🔑 Code de secours"}),el("p",{t:intro+" Notez ce code et gardez-le à part : il permet de choisir un nouveau mot de passe en cas d'oubli. Il ne sera plus affiché."}),el("div",{c:"c",id:"code",t:c}),cp,el("button",{c:"p",id:"note",t:"J'ai noté le code",f:apres})])})}
  function ouvre(){H.classList.remove("fs-ferme");if(hote){hote.remove();hote=null;DET=false}bloc();scrollTo(0,0)}
  /* ---- bloc en bas de la fiche ---- */
  function bloc(msg){var m=lu(P),K=[];if(msg)K.push(el("p",{role:"status",id:"dit",t:msg}));
   if(m)K.push(el("p",{t:"Un mot de passe est demandé à l'ouverture de cette fiche, sur cet appareil."}),el("button",{c:"p",id:"verr",t:"🔒 Verrouiller maintenant",f:function(){ss(SES+P,null);H.classList.add("fs-ferme");porte();scrollTo(0,0)}}),el("button",{id:"chg",t:"Changer le mot de passe",f:changer}),el("button",{c:"r",id:"ret",t:"Retirer le mot de passe",f:retirer}));
   else K.push(el("p",{t:"Cette fiche s'ouvre sans mot de passe."}),el("button",{c:"p",id:"met",t:"Mettre un mot de passe",f:mettre}));
   K.push(el("p",{c:"m",style:"margin-top:12px",t:"Ce réglage vaut pour cette fiche, sur cet appareil seulement. Le mot de passe empêche de l'ouvrir ; les saisies ne sont pas chiffrées."}));pose(false,K)}
  function retour(){return el("button",{id:"ann",t:"Annuler",f:function(){bloc()}})}
  function mettre(){DET=true;var a=champ("nv","Nouveau mot de passe ("+MIN+" caractères minimum)"),e=err(),b=el("button",{c:"p",id:"okb",t:"Enregistrer"}),f=suite(b,e,function(non){if(a.i.value.length<MIN)return non("Il faut au moins "+MIN+" caractères.");return garde(false,a.i.value,function(){bloc("Mot de passe enregistré.")},"Mot de passe enregistré.")});
   b.onclick=f;entree([a],f);pose(false,a.k.concat([voir([a]),e,b,retour()]));a.i.focus()}
  function changer(){DET=true;var v=champ("ac","Mot de passe actuel","current-password"),a=champ("nv","Nouveau mot de passe ("+MIN+" caractères minimum)"),e=err(),b=el("button",{c:"p",id:"okb",t:"Enregistrer"}),f=suite(b,e,function(non){if(!v.i.value)return non("Saisissez le mot de passe actuel.");if(a.i.value.length<MIN)return non("Il faut au moins "+MIN+" caractères.");return ok(lu(P).p,v.i.value).then(function(g){if(!g)return non("Mot de passe actuel incorrect.");return garde(false,a.i.value,function(){bloc("Mot de passe changé.")},"Mot de passe changé, l'ancien code de secours ne fonctionne plus.")})});
   b.onclick=f;entree([v,a],f);pose(false,v.k.concat(a.k,[voir([v,a]),e,b,retour()]));v.i.focus()}
  function retirer(){DET=true;var v=champ("ac","Mot de passe actuel","current-password"),e=err(),b=el("button",{c:"p",id:"okb",t:"Retirer le mot de passe"}),f=suite(b,e,function(non){if(!v.i.value)return non("Saisissez le mot de passe actuel.");return ok(lu(P).p,v.i.value).then(function(g){if(!g)return non("Mot de passe actuel incorrect.");if(!ecrit(null))throw new Error("plein");ss(SES+P,null);bloc("Mot de passe retiré.")})});
   b.onclick=f;entree([v],f);pose(false,v.k.concat([voir([v]),e,b,retour()]));v.i.focus()}
  /* ---- fiche fermée ---- */
  function porte(msg){var v=champ("pw","Mot de passe","current-password"),e=err(),b=el("button",{c:"p",id:"okb",t:"Ouvrir"}),f=suite(b,e,function(non){if(!v.i.value)return non("Saisissez le mot de passe.");return ok(lu(P).p,v.i.value).then(function(g){if(!g){v.i.value="";v.i.focus();return non("Mot de passe incorrect.")}ss(SES+P,lu(P).p.h);ouvre()})});
   b.onclick=f;entree([v],f);pose(true,[el("h2",{t:"🔒 "+(D.title||"Cette fiche")}),el("p",{c:"m",t:"Cette fiche est protégée par un mot de passe sur cet appareil."})].concat(v.k,[e,b,el("button",{id:"oubli",t:"Mot de passe oublié ?",f:oubli})]));setTimeout(function(){v.i.focus()},30)}
  function oubli(){var m=lu(P),e=err(),b=el("button",{c:"p",id:"okb",t:"Enregistrer ce mot de passe"}),c=el("input",{type:"text",id:"sec",autocomplete:"off",autocapitalize:"characters",spellcheck:"false",placeholder:"XXXX-XXXX-XXXX"}),a=champ("nv","Nouveau mot de passe ("+MIN+" caractères minimum)"),
    f=suite(b,e,function(non){if(!norme(c.value))return non("Saisissez le code de secours.");if(a.i.value.length<MIN)return non("Il faut au moins "+MIN+" caractères.");return(bon(m.r)?ok(m.r,norme(c.value)):Promise.resolve(false)).then(function(g){if(!g)return non("Code de secours incorrect.");return garde(true,a.i.value,ouvre,"Mot de passe changé, l'ancien code de secours ne fonctionne plus.")})});
   b.onclick=f;entree([c,a],f);
   pose(true,[el("h2",{t:"Mot de passe oublié"}),el("p",{t:"Saisissez le code de secours reçu avec le mot de passe, puis choisissez un nouveau mot de passe."}),el("label",{"for":"sec",t:"Code de secours"}),c].concat(a.k,[voir([a]),e,b,
    DON.length?el("button",{id:"perdu",t:"J'ai aussi perdu le code de secours",f:perdu}):null,el("button",{id:"ann",t:"Retour",f:function(){porte()}})]));c.focus()}
  function perdu(){var b=el("button",{c:"r",id:"vide",t:"Vider cette fiche et retirer le mot de passe"});b.onclick=function(){if(!b.dataset.ok){b.dataset.ok=1;b.textContent="Toucher encore pour tout effacer";return}DON.forEach(function(k){ls(k,null)});ecrit(null);ss(SES+P,null);location.reload()};
   pose(true,[el("h2",{t:"Code de secours perdu"}),el("p",{t:"Sans mot de passe ni code de secours, la fiche ne peut être rouverte que vide. Tout ce qui y est saisi sur cet appareil sera effacé, sans retour possible. Vos autres fiches ne sont pas touchées."}),el("p",{t:"Si vous avez exporté une sauvegarde, vous pourrez l'importer ensuite."}),b,el("button",{id:"ann",t:"Retour",f:oubli})])}
  /* ---- démarrage ---- */
  addEventListener("DOMContentLoaded",function(){
   if(!ouvert())porte();else bloc()});
 })();
})();

/* 6. Échéances : chaque fiche y note ses prochaines échéances (fsEch) et l'accueil les lit à l'ouverture (fsAlertes) pour signaler ce qui est en retard ou proche.
   On ne garde que des dates et des intitulés (jamais de noms d'agents) ; rien n'est envoyé nulle part. Une fiche protégée par mot de passe reste verrouillée sur l'accueil. */
(function(){
 var K="fs-ech-",D=document,P=window.FS_PAGE||(location.pathname.split("/").pop()||"index").replace(/\.html?$/,"");
 function iso(d){return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
 function pd(s){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof s==="string"?s:"");if(!m)return null;var d=new Date(+m[1],+m[2]-1,+m[3],12);return d.getFullYear()===+m[1]&&d.getMonth()===+m[2]-1?d:null}
 function moins(d,j,m){var x=new Date(d.getTime()),o=x.getDate();if(m){x.setDate(1);x.setMonth(x.getMonth()-m);x.setDate(Math.min(o,new Date(x.getFullYear(),x.getMonth()+1,0).getDate()))}if(j)x.setDate(x.getDate()-j);return x}
 function lsr(k){try{return localStorage.getItem(k)}catch(e){return null}}
 function ssr(k){try{return sessionStorage.getItem(k)}catch(e){return null}}
 function js(k){try{return JSON.parse(lsr(k)||"null")}catch(e){return null}}
 /* écriture (par chaque fiche) : list = [{d:"aaaa-mm-jj", l:jours d'avance, lm:mois d'avance, g:intitulé}] */
 window.fsEch=function(list){try{
  var L=[],i,e,d,a,g,s;if(!Array.isArray(list))return;
  for(i=0;i<list.length;i++){e=list[i]||{};d=pd(e.d);g=String(e.g==null?"":e.g).replace(/\s+/g," ").trim().slice(0,90);if(!d||!g)continue;a=moins(d,Math.max(0,+e.l||0),Math.max(0,+e.lm||0));L.push({d:iso(d),a:iso(a),g:g})}
  L.sort(function(x,y){return x.d<y.d?-1:x.d>y.d?1:x.g<y.g?-1:x.g>y.g?1:0});s=JSON.stringify(L.slice(0,400));
  if(lsr(K+P)!==s)localStorage.setItem(K+P,s)}catch(e){}};
 /* lecture (accueil) */
 var FIC=[["controles","Contrôles réglementaires","📋","controles.html",0],["evacuation","Exercices d'évacuation","🚨","evacuation.html",0],["formations","Suivi des formations","🎓","formations.html",0],["trousses","Inventaire des trousses","🧰","trousses.html",0],
  ["controles-admin","Contrôles","📋","controles-admin.html",1],["evacuation-admin","Évacuation","🚨","evacuation-admin.html",1],["formations-admin","Formation","🎓","formations-admin.html",1],["inventaire","Inventaire","🧰","inventaire.html",1]];
 function bon(x){return !!x&&typeof x.s==="string"&&typeof x.h==="string"&&typeof x.i==="number"}
 function pl(n,s){return n+" "+s+(n>1?"s":"")}
 function css(){if(D.getElementById("fs-al-css"))return;var s=D.createElement("style");s.id="fs-al-css";s.textContent=
  ".fsal-h{margin:4px 2px 10px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--mut,#5b6878)}"
  +"a.fsal{display:flex;gap:12px;align-items:flex-start;background:var(--card,#fff);border:1px solid var(--line,#cdd5e1);border-left:6px solid #d97706;border-radius:14px;padding:12px 14px;margin:0 0 10px;color:inherit;text-decoration:none}"
  +"a.fsal.r{border-left-color:#c71414}a.fsal.l{border-left-color:#8a96a8}a.fsal:active{background:#e9eef7}"
  +"a.fsal .ic{font-size:26px;line-height:1.2;flex:none;width:34px;text-align:center}a.fsal .tx{flex:1;min-width:0}"
  +"a.fsal b{display:block;font-size:17px;color:var(--navy,#1a3366)}a.fsal .s{display:block;font-size:14px;font-weight:600;margin-top:1px}a.fsal.r .s{color:#c71414}a.fsal.a .s{color:#b45309}a.fsal.l .s{color:var(--mut,#5b6878);font-weight:400}"
  +"a.fsal .li{display:block;font-size:14px;color:var(--mut,#5b6878);margin-top:4px;overflow-wrap:anywhere}a.fsal .go{margin-left:auto;font-size:26px;color:var(--navy,#1a3366);flex:none;align-self:center}"
  +".fsal-n{margin:0 2px 6px;font-size:13px;color:var(--mut,#5b6878)}";D.head.appendChild(s)}
 function ligne(g){var tot=g.late+g.soon;if(tot===1){var j=g.j;return g.g+" : "+(g.late?"en retard de "+pl(-j,"jour"):j===0?"aujourd'hui":"dans "+pl(j,"jour"))}
  var p=[];if(g.late)p.push(g.late+" en retard");if(g.soon)p.push(g.soon+" bientôt");return g.g+" : "+p.join(", ")}
 function une(f,box,org,gone,t0){
  var adm=f[4]===1,L=js(K+f[0]),i,e,k,r,G={},late=0,soon=0,gl=[];
  if(adm&&gone)return null;if(!Array.isArray(L))return null;
  for(i=0;i<L.length;i++){e=L[i];if(!e||!pd(e.d)||!pd(e.a)||typeof e.g!=="string")continue;
   if(e.d<t0){late++;k=0}else if(e.a<=t0){soon++;k=1}else continue;
   r=G[e.g]||(G[e.g]={g:e.g,late:0,soon:0,d:e.d,j:0});if(k)r.soon++;else r.late++;if(e.d<r.d)r.d=e.d}
  if(!late&&!soon)return null;
  var m=js("fs-mdp"),o=m&&typeof m==="object"?m[f[0]]:null,ferme=(!!o&&bon(o.p)&&ssr("fs-mdp-ok-"+f[0])!==o.p.h)||(adm&&org&&bon(org.pw)&&ssr("fs-open-"+org.id)!=="1");
  var titre=f[1]+(adm?" - "+(org?org.name:"ccasrbx"):""),a=D.createElement("a"),ic=D.createElement("span"),tx=D.createElement("span"),b=D.createElement("b"),s=D.createElement("span"),go=D.createElement("span");
  a.href=f[3];ic.className="ic";ic.textContent=ferme?"🔒":f[2];tx.className="tx";b.textContent=titre;s.className="s";go.className="go";go.textContent="›";
  if(ferme){a.className="fsal l";s.textContent="Fiche verrouillée : des échéances sont à voir.";tx.append(b,s)}
  else{a.className="fsal "+(late?"r":"a");s.textContent=[late?late+" en retard":"",soon?soon+" bientôt":""].filter(Boolean).join(" · ");tx.append(b,s);
   for(k in G){r=G[k];r.j=Math.round((pd(r.d)-pd(t0))/864e5);gl.push(r)}
   gl.sort(function(x,y){return(y.late>0)-(x.late>0)||(x.d<y.d?-1:x.d>y.d?1:0)});
   gl.slice(0,3).forEach(function(g){var l=D.createElement("span");l.className="li";l.textContent=ligne(g);tx.appendChild(l)});
   if(gl.length>3){var pl3=D.createElement("span");pl3.className="li";pl3.textContent="… et "+(gl.length-3)+" autre"+(gl.length>4?"s":"");tx.appendChild(pl3)}}
  a.append(ic,tx,go);return{a:a,late:late,r:ferme?2:late?0:1}}
 function dessine(box){try{
  var t0=iso(new Date()),orgs=js("fiches-organismes"),org=null,i,out=[],x;
  if(Array.isArray(orgs))for(i=0;i<orgs.length;i++)if(orgs[i]&&orgs[i].id==="ccasrbx"&&typeof orgs[i].name==="string"){org=orgs[i];break}
  var gone=lsr("fiches-organismes-sans-ccas")==="1"&&!org;
  for(i=0;i<FIC.length;i++){x=une(FIC[i],box,org,gone,t0);if(x)out.push(x)}
  box.textContent="";if(!out.length){box.hidden=true;return}
  out.sort(function(p,q){return p.r-q.r});css();
  var h=D.createElement("h2");h.className="fsal-h";h.textContent="À surveiller";box.appendChild(h);out.forEach(function(x){box.appendChild(x.a)});
  var n=D.createElement("p");n.className="fsal-n";n.textContent="Mis à jour chaque fois qu'une fiche est ouverte.";box.appendChild(n);box.hidden=false}catch(e){box.hidden=true}}
 window.fsAlertes=function(box){if(!box)return;dessine(box);if(box.dataset.fsal)return;box.dataset.fsal="1";
  var re=function(){dessine(box)};addEventListener("pageshow",re);addEventListener("storage",re);D.addEventListener("visibilitychange",function(){if(!D.hidden)re()})};
})();
