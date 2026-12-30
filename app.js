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
 /* nom et logo de l'organisme, choisis sur l'accueil et gardés sur cet appareil (jamais envoyés) ; le logo est toujours une image PNG */
 window.fsOrganisme=function(){var v={nom:"",logo:""};try{var o=JSON.parse(localStorage.getItem("fs-organisme")||"null");if(!o||typeof o!=="object")return v;
  if(typeof o.nom==="string")v.nom=o.nom.replace(/\s+/g," ").trim().slice(0,120);
  if(typeof o.logo==="string"&&o.logo.length<800000&&/^data:image\/png;base64,[A-Za-z0-9+\/]+=*$/.test(o.logo))v.logo=o.logo}catch(e){}return v};
 /* icône d'onglet, sur toutes les pages (sinon le navigateur cherche un favicon.ico absent) */
 try{if(!document.querySelector('link[rel~="icon"]')){var ic=document.createElement("link");ic.rel="icon";ic.type="image/png";ic.sizes="192x192";ic.href="icon-192.png";document.head.appendChild(ic)}}catch(e){}
 /* 2. hors connexion */
 if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol))addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})});
 /* 3. demander que le navigateur ne vide pas les données des fiches */
 try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){})}catch(e){}
 /* 4. bandeau de retour tout en haut des fiches (pas sur l'accueil) */
 addEventListener("DOMContentLoaded",function(){if(document.documentElement.hasAttribute("data-hub"))return;
  var s=document.createElement("style");s.textContent="@media print{.fs-home{display:none!important}}";document.head.appendChild(s);
  var a=document.createElement("a");
  a.href="./";a.className="fs-home";a.setAttribute("aria-label","Retour à l'accueil des fiches");a.textContent="‹ Accueil des fiches";
  a.style.cssText="display:block;background:#1a3366;color:#fff;font:600 14px/20px system-ui,-apple-system,sans-serif;padding:9px 14px;margin-bottom:8px;border-radius:10px;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
  document.body.insertBefore(a,document.body.firstChild)});
 /* 5. mot de passe facultatif de chaque fiche, propre à cet appareil. On ne garde que des empreintes (PBKDF2 et sel aléatoire), jamais le mot de passe.
    Il empêche l'ouverture de la fiche ; les saisies ne sont pas chiffrées. */
 (function(){
  var D=document,H=D.documentElement,MIN=4,ITER=150000,KEY="fs-mdp",SES="fs-mdp-ok-";
  var P=window.FS_PAGE||(location.pathname.split("/").pop()||"index").replace(/\.html?$/,"");
  /* données de chaque fiche, pour pouvoir la vider si mot de passe et code de secours sont perdus */
  var DON={bilan:["fb"],refus:["fr"],trousses:["flc_vierge","flc_vierge_corrompu","flc_vierge_sauv","flc_vierge_sync"],formations:["fs_formations","fs_formations_corrompu"],evacuation:["fs_evacuation","fs_evacuation_corrompu"],controles:["fs_controles","fs_controles_corrompu"],materiel:["fs_materiel","fs_materiel_corrompu"]}[P]||[];if(DON.length)DON=DON.concat(["fs-ech-"+P]);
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
  /* une seule fois : les organismes n'existent plus ; leurs réglages, leur clé et les échéances de leurs fiches sont retirés de l'appareil (les saisies ne sont pas touchées) */
  if(ls("fs-org-raz")!=="1"){["fiches-organismes","fiches-organismes-sans-ccas","fs-ccas-cle","fs-ech-inventaire","fs-ech-formations-admin","fs-ech-evacuation-admin","fs-ech-controles-admin"].forEach(function(k){ls(k,null)});
   var o0=tous(),ch=false;["inventaire","formations-admin","evacuation-admin","controles-admin"].forEach(function(k){if(k in o0){delete o0[k];ch=true}});if(ch)ls(KEY,JSON.stringify(o0));
   try{Object.keys(sessionStorage).forEach(function(k){if(k==="fs-org"||/^fs-open-/.test(k))sessionStorage.removeItem(k)})}catch(e){}ls("fs-org-raz","1")}
  /* accueil : un cadenas sur les fiches qui ont un mot de passe sur cet appareil */
  if(H.hasAttribute("data-hub")){var marque=function(){var o=tous();[].forEach.call(D.querySelectorAll("a.card[href]"),function(a){var p=a.getAttribute("href").replace(/\.html?$/,""),ic=a.querySelector(".ic");
    if(!ic||/\?/.test(p))return;var i=ic.querySelector("i"),m=o[p]&&bon(o[p].p);if(m&&!i){i=D.createElement("i");i.setAttribute("aria-hidden","true");i.className="fs-cad";i.textContent="🔒";ic.appendChild(i)}else if(!m&&i&&i.className==="fs-cad")i.remove()})};
   addEventListener("DOMContentLoaded",marque);addEventListener("pageshow",marque);return}
  style("fs-mdp-css","html.fs-ferme body>*:not(.fs-mdp):not(.fs-home):not(.fs-nav){display:none!important}@media print{.fs-mdp{display:none!important}}");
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
   +"details,.b0{background:var(--card,#fff);border:1px solid var(--line,#cdd5e1);border-radius:12px;overflow:hidden}summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;min-height:44px;padding:10px 14px;background:var(--accbg,#1a3366);color:var(--sumink,#fff);border-left:4px solid var(--acc,#1a3366);font-weight:700;font-size:15px;letter-spacing:.02em}summary::-webkit-details-marker{display:none}summary:after{content:'▼';font-size:12px}details[open] summary:after{content:'▲'}"
   +".b{padding:12px}.b0{padding:18px 14px;margin-top:8px}p{margin:0 0 10px}.m{color:var(--mut,#5b6878);font-size:14px}h2{font-size:19px;margin:0 0 10px;color:var(--ink,#14202e)}label{display:block;font-size:14px;font-weight:600;color:var(--mut,#5b6878);margin:10px 0 4px}"
   +"input[type=text],input[type=password]{width:100%;min-height:46px;padding:10px 12px;font:inherit;font-size:16px;border:1px solid var(--line,#cdd5e1);border-radius:10px;background:var(--bg,#f4f6fa);color:inherit}label.v{display:flex;gap:10px;align-items:center;min-height:44px;margin:4px 0;font-size:15px;font-weight:400;color:inherit}label.v input{width:22px;height:22px;margin:0;accent-color:#1a3366}"
   +"button{display:block;width:100%;min-height:46px;margin:8px 0 0;padding:10px 12px;font:inherit;font-weight:600;border:1px solid var(--line,#cdd5e1);border-radius:10px;background:var(--card,#fff);color:inherit;cursor:pointer}button.p{background:var(--acc,#1a3366);border-color:var(--acc,#1a3366);color:var(--onink,#fff)}button.r{border-color:#c71414;color:var(--red,#c71414)}button:disabled{opacity:.55}:focus-visible{outline:3px solid #e0a21b;outline-offset:2px}"
   +"@media(prefers-color-scheme:dark){summary{background:var(--accbg,#6f93e0);color:var(--sumink,#0c1220);border-left-color:var(--acc,transparent)}button.p{background:var(--acc,#6f93e0);border-color:transparent;color:var(--onink,#0c1220)}}.e{color:var(--red,#c71414);font-weight:600;font-size:15px;margin:10px 0 0}.c{font:700 23px/1.3 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em;text-align:center;border:1px dashed var(--mut,#5b6878);border-radius:10px;padding:14px 6px;margin:10px 0;user-select:all;-webkit-user-select:all}";
  var hote,R,DET=false;
  function el(t,p,k){var e=D.createElement(t),n;for(n in p||{}){if(n==="t")e.textContent=p[n];else if(n==="c")e.className=p[n];else if(n==="f")e.onclick=p[n];else e.setAttribute(n,p[n])}(k||[]).forEach(function(x){x&&e.appendChild(x)});return e}
  function pose(porte,kids){if(!hote){hote=el("div",{c:"fs-mdp"});R=hote.attachShadow({mode:"open"});D.body.appendChild(hote)}R.textContent="";R.appendChild(el("style",{t:CSS}));
   if(porte)R.appendChild(el("div",{c:"b0"},kids));else{var d=el("details",{},[el("summary",{t:"MOT DE PASSE DE LA FICHE"}),el("div",{c:"b"},kids)]);d.open=DET;d.ontoggle=function(){DET=d.open};R.appendChild(d)}}
  function mk(e){if(window.fsMarque)fsMarque(e)}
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
  function mettre(){DET=true;var a=champ("nv","Nouveau mot de passe ("+MIN+" caractères minimum)"),e=err(),b=el("button",{c:"p",id:"okb",t:"Enregistrer"}),f=suite(b,e,function(non){if(a.i.value.length<MIN)return mk(a.i),non("Il faut au moins "+MIN+" caractères.");return garde(false,a.i.value,function(){bloc("Mot de passe enregistré.")},"Mot de passe enregistré.")});
   b.onclick=f;entree([a],f);pose(false,a.k.concat([voir([a]),e,b,retour()]));a.i.focus()}
  function changer(){DET=true;var v=champ("ac","Mot de passe actuel","current-password"),a=champ("nv","Nouveau mot de passe ("+MIN+" caractères minimum)"),e=err(),b=el("button",{c:"p",id:"okb",t:"Enregistrer"}),f=suite(b,e,function(non){if(!v.i.value)return mk(v.i),non("Saisissez le mot de passe actuel.");if(a.i.value.length<MIN)return mk(a.i),non("Il faut au moins "+MIN+" caractères.");return ok(lu(P).p,v.i.value).then(function(g){if(!g)return mk(v.i),non("Mot de passe actuel incorrect.");return garde(false,a.i.value,function(){bloc("Mot de passe changé.")},"Mot de passe changé, l'ancien code de secours ne fonctionne plus.")})});
   b.onclick=f;entree([v,a],f);pose(false,v.k.concat(a.k,[voir([v,a]),e,b,retour()]));v.i.focus()}
  function retirer(){DET=true;var v=champ("ac","Mot de passe actuel","current-password"),e=err(),b=el("button",{c:"p",id:"okb",t:"Retirer le mot de passe"}),f=suite(b,e,function(non){if(!v.i.value)return mk(v.i),non("Saisissez le mot de passe actuel.");return ok(lu(P).p,v.i.value).then(function(g){if(!g)return mk(v.i),non("Mot de passe actuel incorrect.");if(!ecrit(null))throw new Error("plein");ss(SES+P,null);bloc("Mot de passe retiré.")})});
   b.onclick=f;entree([v],f);pose(false,v.k.concat([voir([v]),e,b,retour()]));v.i.focus()}
  /* ---- fiche fermée ---- */
  function porte(msg){var v=champ("pw","Mot de passe","current-password"),e=err(),b=el("button",{c:"p",id:"okb",t:"Ouvrir"}),f=suite(b,e,function(non){if(!v.i.value)return mk(v.i),non("Saisissez le mot de passe.");return ok(lu(P).p,v.i.value).then(function(g){if(!g){v.i.value="";v.i.focus();mk(v.i);return non("Mot de passe incorrect.")}ss(SES+P,lu(P).p.h);ouvre()})});
   b.onclick=f;entree([v],f);pose(true,[el("h2",{t:"🔒 "+(D.title||"Cette fiche")}),el("p",{c:"m",t:"Cette fiche est protégée par un mot de passe sur cet appareil."})].concat(v.k,[e,b,el("button",{id:"oubli",t:"Mot de passe oublié ?",f:oubli})]));setTimeout(function(){v.i.focus()},30)}
  function oubli(){var m=lu(P),e=err(),b=el("button",{c:"p",id:"okb",t:"Enregistrer ce mot de passe"}),c=el("input",{type:"text",id:"sec",autocomplete:"off",autocapitalize:"characters",spellcheck:"false",placeholder:"XXXX-XXXX-XXXX"}),a=champ("nv","Nouveau mot de passe ("+MIN+" caractères minimum)"),
    f=suite(b,e,function(non){if(!norme(c.value))return mk(c),non("Saisissez le code de secours.");if(a.i.value.length<MIN)return mk(a.i),non("Il faut au moins "+MIN+" caractères.");return(bon(m.r)?ok(m.r,norme(c.value)):Promise.resolve(false)).then(function(g){if(!g)return mk(c),non("Code de secours incorrect.");return garde(true,a.i.value,ouvre,"Mot de passe changé, l'ancien code de secours ne fonctionne plus.")})});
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
 /* lecture (accueil) : une pastille de couleur sur la carte de chaque fiche qui a une échéance dépassée (rouge) ou proche (orange) ; grise si la fiche est verrouillée */
 var FIC=[["controles","Contrôles réglementaires","📋","controles.html"],["materiel","Matériel incendie","🧯","materiel.html"],["evacuation","Exercices d'évacuation","🚨","evacuation.html"],["formations","Suivi des formations","🎓","formations.html"],["trousses","Inventaire des trousses","⛑️","trousses.html"]];
 function bon(x){return !!x&&typeof x.s==="string"&&typeof x.h==="string"&&typeof x.i==="number"}
 var NOM={r:"Échéance dépassée",a:"Échéance proche",l:"Fiche verrouillée : des échéances sont à voir"};
 function css(){if(D.getElementById("fs-pt-css"))return;var s=D.createElement("style");s.id="fs-pt-css";
  s.textContent="a.card .ic{position:relative}span.fs-pt{position:absolute;top:-6px;right:-8px;width:16px;height:16px;border-radius:50%;background:#d97706;box-shadow:0 0 0 2px var(--card,#fff)}span.fs-pt.r{background:#c71414}span.fs-pt.l{background:#8a96a8}";D.head.appendChild(s)}
 /* état d'une fiche : null, "r" (en retard), "a" (bientôt) ou "l" (verrouillée, des échéances à voir) */
 function etat(f,t0){
  var L=js(K+f[0]),i,e,late=0,soon=0;
  if(!Array.isArray(L))return null;
  for(i=0;i<L.length;i++){e=L[i];if(!e||!pd(e.d)||!pd(e.a))continue;if(e.d<t0)late++;else if(e.a<=t0)soon++}
  if(!late&&!soon)return null;
  var m=js("fs-mdp"),o=m&&typeof m==="object"?m[f[0]]:null,ferme=!!o&&bon(o.p)&&ssr("fs-mdp-ok-"+f[0])!==o.p.h;
  return ferme?"l":late?"r":"a"}
 function pose(a,k){var ic=a.querySelector(".ic"),p=ic&&ic.querySelector(".fs-pt");if(!ic)return;
  if(!k){if(p)p.remove();return}
  if(!p){p=D.createElement("span");p.setAttribute("role","img");ic.appendChild(p)}
  p.className="fs-pt "+k;p.setAttribute("aria-label",NOM[k]);p.title=NOM[k]}
 function dessine(){try{
  var t0=iso(new Date()),i,E={},cartes=D.querySelectorAll("a.card[href]");
  for(i=0;i<FIC.length;i++)E[FIC[i][3]]=etat(FIC[i],t0);
  css();
  [].forEach.call(cartes,function(a){pose(a,E[a.getAttribute("href")]||null)})}catch(e){}}
 window.fsEtat=function(page){try{for(var i=0;i<FIC.length;i++)if(FIC[i][0]===page)return etat(FIC[i],iso(new Date()))}catch(e){}return null};
 var FAIT=false;
 window.fsAlertes=function(){dessine();if(FAIT)return;FAIT=true;
  addEventListener("pageshow",dessine);addEventListener("storage",dessine);D.addEventListener("visibilitychange",function(){if(!D.hidden)dessine()})};
 if(D.documentElement.hasAttribute("data-hub"))addEventListener("DOMContentLoaded",function(){window.fsAlertes()});
})();

/* 7. Animation d'ouverture : quand on ouvre l'appli (pas en passant d'une fiche à l'autre), l'icône s'affiche et ses trois coches se cochent une à une.
   Sur l'accueil, l'icône et le titre rejoignent ensuite leur place en haut de page, puis les rubriques apparaissent l'une après l'autre, avec l'icône de chaque fiche ; ailleurs, l'écran s'efface.
   Une fois par session, environ 2 s ; un appui la passe. Rien si le téléphone demande moins d'animations, ni à l'impression. */
(function(){
 var D=document,H=D.documentElement,FIN=null;
 var SVG='<svg viewBox="0 0 512 512" aria-hidden="true"><rect width="512" height="512" rx="96" fill="#1a3366"/><rect x="136" y="102" width="238" height="314" rx="18" fill="#fff"/><rect x="198" y="84" width="114" height="60" rx="16" fill="#c71414"/><circle cx="256" cy="111" r="11" fill="#fff"/>'
  +'<path d="M244 206.5h86M244 276.5h52M244 346.5h86" stroke="#b8c3d6" stroke-width="17" stroke-linecap="round" fill="none"/>'
  +'<g fill="none" stroke="#2e9e4f" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"><path d="M173 206l13 13 19-26"/><path d="M173 276l13 13 19-26"/><path d="M173 346l13 13 19-26"/></g></svg>';
 var CSS="html.fs-intro body>*:not(#fsIntro){opacity:0}html.fs-vol .fs-logo,html.fs-vol header h1>span{visibility:hidden}html.fs-vol :is(main>*:not(.col),main>.col>*:not(.grille),main .grille>*){opacity:0}"
  +"html.fs-sec :is(main>*:not(.col),main>.col>*:not(.grille),main .grille>*){animation:fsi-sec .45s ease-out both}html.fs-sec a.card>.ic{animation:fsi-ic .45s ease-out both}"
  +"#fsIntro{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background-color:var(--bg,#f4f6fa);color:var(--ink,#14202e);font:700 20px/1.2 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color .45s ease}"
  +"#fsIntro svg{display:block;width:112px;height:112px;animation:fsi-in .35s ease-out both}#fsIntro span{animation:fsi-in .35s .15s ease-out both}"
  +"#fsIntro g path{stroke-dasharray:52;stroke-dashoffset:52;animation:fsi-ck .22s ease-out forwards}"
  +"#fsIntro g path:nth-child(1){animation-delay:.4s}#fsIntro g path:nth-child(2){animation-delay:.6s}#fsIntro g path:nth-child(3){animation-delay:.8s}"
  +"#fsIntro.vol{background-color:transparent;pointer-events:none}#fsIntro.fin{animation:fsi-out .3s ease-in forwards}"
  +"@keyframes fsi-in{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}@keyframes fsi-ck{to{stroke-dashoffset:0}}@keyframes fsi-out{to{opacity:0}}"
  +"@keyframes fsi-sec{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}@keyframes fsi-ic{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}"
  +"@media print{#fsIntro{display:none}html.fs-intro body>*,html.fs-vol :is(main>*:not(.col),main>.col>*:not(.grille),main .grille>*){opacity:1!important}}";
 function ote(o){if(o&&o.parentNode)o.parentNode.removeChild(o)}
 /* fin simple (fiches, appui, imprévu) : l'écran s'efface */
 function fin(){var o=D.getElementById("fsIntro");clearTimeout(FIN);H.classList.remove("fs-intro");H.classList.remove("fs-vol");if(!o)return;o.className="fin";setTimeout(function(){ote(o)},320)}
 /* accueil : l'icône et le titre glissent jusqu'à leur place, le fond s'efface */
 function vol(){
  var o=D.getElementById("fsIntro"),lg=D.querySelector("header .fs-logo"),t=D.querySelector("header h1>span"),sv=o&&o.querySelector("svg"),sp=o&&o.querySelector("span");
  if(!sv||!sp||!lg||!t||!sv.animate||!lg.getBoundingClientRect().width){fin();return}
  clearTimeout(FIN);H.classList.add("fs-vol");H.classList.remove("fs-intro");
  sv.style.animation=sp.style.animation="none";sv.style.transformOrigin=sp.style.transformOrigin="0 0";
  var a=sv.getBoundingClientRect(),b=lg.getBoundingClientRect(),c=sp.getBoundingClientRect(),d=t.getBoundingClientRect(),
   k=(parseFloat(getComputedStyle(t).fontSize)||24)/(parseFloat(getComputedStyle(sp).fontSize)||20),
   op={duration:650,easing:"cubic-bezier(.25,.8,.25,1)",fill:"forwards"};
  sv.animate([{transform:"none"},{transform:"translate("+(b.left-a.left)+"px,"+(b.top-a.top)+"px) scale("+(b.width/a.width)+")"}],op);
  sp.animate([{transform:"none"},{transform:"translate("+(d.left-c.left)+"px,"+(d.top+d.height/2-c.height*k/2-c.top)+"px) scale("+k+")"}],op);
  o.className="vol";FIN=setTimeout(pose,680)}
 /* arrivée : la vraie icône prend le relais, les rubriques de l'accueil apparaissent l'une après l'autre (et l'icône de chaque fiche juste après sa carte) */
 function pose(){
  var L=[].filter.call(D.querySelectorAll("main>*:not(.col),main>.col>*:not(.grille),main .grille>*"),function(e){return e.getClientRects().length>0}),i,e,ic,n=Math.min(L.length,12);
  ote(D.getElementById("fsIntro"));
  for(i=0;i<L.length;i++){e=L[i];e.style.animationDelay=Math.min(i,12)*60+"ms";ic=e.querySelector(".ic");if(ic&&ic.parentNode===e)ic.style.animationDelay=Math.min(i,12)*60+140+"ms"}
  H.classList.add("fs-sec");H.classList.remove("fs-vol");
  FIN=setTimeout(function(){H.classList.remove("fs-sec");for(i=0;i<L.length;i++){L[i].style.animationDelay="";ic=L[i].querySelector(".ic");if(ic)ic.style.animationDelay=""}},n*60+700)}
 function joue(){
  if(!D.getElementById("fs-intro-css")){var s=D.createElement("style");s.id="fs-intro-css";s.textContent=CSS;(D.head||H).appendChild(s)}
  ote(D.getElementById("fsIntro"));H.classList.remove("fs-vol");H.classList.remove("fs-sec");H.classList.add("fs-intro");
  function montre(){if(!H.classList.contains("fs-intro")||D.getElementById("fsIntro"))return;
   var o=D.createElement("div");o.id="fsIntro";o.setAttribute("aria-hidden","true");o.innerHTML=SVG+"<span>Fiches pratiques</span>";
   o.addEventListener("click",fin);D.body.appendChild(o);clearTimeout(FIN);FIN=setTimeout(D.querySelector("header .fs-logo")?vol:fin,1250)}
  clearTimeout(FIN);FIN=setTimeout(fin,4000);/* au cas où la page tarderait : jamais plus de 4 s */
  if(D.body&&D.readyState!=="loading")montre();else D.addEventListener("DOMContentLoaded",montre)}
 window.fsIntro=joue;
 try{
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  var r=D.referrer;if(r&&new URL(r).origin===location.origin)return;
  if(sessionStorage.getItem("fs-intro"))return;sessionStorage.setItem("fs-intro","1");
 }catch(e){return}
 joue();
})();

/* 8. Ouverture d'une fiche depuis l'accueil : l'icône de la carte touchée grandit jusqu'au centre de l'écran, la fiche s'ouvre,
   puis l'icône se pose à côté du titre pendant que les rubriques apparaissent l'une après l'autre. Un peu plus d'une seconde ; un appui la passe.
   L'icône reste ensuite à côté du titre (à l'écran seulement, pas à l'impression).
   Pas d'animation en revenant en arrière, en rechargeant la page, ni si le téléphone demande moins d'animations. */
(function(){
 var D=document,H=D.documentElement,P=window.FS_PAGE||(location.pathname.split("/").pop()||"index").replace(/\.html?$/,""),
  IC={bilan:"🩺",refus:"📝",trousses:'<svg viewBox="2 2 60 60" aria-hidden="true"><path d="M23.5 17v-4a5 5 0 0 1 5-5h7a5 5 0 0 1 5 5v4" fill="none" stroke="#1e6b38" stroke-width="4.5"/><rect x="4" y="15" width="56" height="42" rx="9" fill="#2e9e4f"/><path d="M4 26.5h56" stroke="#237f3f" stroke-width="2.5"/><rect x="27.5" y="31" width="9" height="22" rx="1.8" fill="#fff"/><rect x="21" y="37.5" width="22" height="9" rx="1.8" fill="#fff"/></svg>',formations:"🎓",evacuation:"🚨",controles:"📋",materiel:"🧯"},E=IC[P],FIN=null,SUR=null,MAX=null,L=[],
  CALME=function(){try{return !!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)}catch(x){return false}};
 window.fsIC=IC;
 var CSS=".fs-fi{display:inline-block;margin-right:.35em;font-size:1.05em;line-height:1;vertical-align:-.06em}.fs-fi svg,#fsLance b svg,#fsVers b svg{display:block;width:1em;height:1em}.fs-fi.sv{vertical-align:-.16em}@media print{.fs-fi{display:none}}"
  +"html.fs-lance body>*:not(#fsLance){opacity:0}html.fs-lvol h1>.fs-fi{visibility:hidden}"
  +"#fsLance,#fsVers{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147482000;display:flex;align-items:center;justify-content:center;background-color:var(--bg,#f4f6fa);transition:background-color .35s ease;-webkit-tap-highlight-color:transparent}"
  +"#fsLance{cursor:pointer}#fsLance b,#fsVers b{display:block;font-size:76px;line-height:1;font-weight:400}#fsLance b{animation:fsl-in .25s ease-out both}#fsLance.suite b{animation:none}"
  +"#fsLance.vol{background-color:transparent;pointer-events:none}#fsVers{background-color:transparent}#fsVers.on{background-color:var(--bg,#f4f6fa)}"
  +"@keyframes fsl-in{from{opacity:0;transform:scale(.7)}to{opacity:1;transform:none}}@keyframes fsl-sec{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}@keyframes fsl-fondu{from{opacity:0}to{opacity:1}}"
  +"@media print{#fsLance,#fsVers{display:none}html.fs-lance body>*{opacity:1!important}}";
 (function(){var s=D.createElement("style");s.id="fs-lance-css";s.textContent=CSS;(D.head||H).appendChild(s)})();

 /* --- sur l'accueil : l'icône de la carte touchée grandit jusqu'au centre, puis la fiche s'ouvre --- */
 if(H.hasAttribute("data-hub")){
  var ICV=null;
  function range(){var o=D.getElementById("fsVers");if(o&&o.parentNode)o.parentNode.removeChild(o);if(ICV){ICV.style.visibility="";ICV=null}}
  D.addEventListener("click",function(ev){
   var a=ev.target&&ev.target.closest?ev.target.closest("a.card[href]"):null,u,ic,n,tn=null,o,b,r0,r1,rg,k;
   if(!a||ev.defaultPrevented||ev.button||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
   u=(a.getAttribute("href")||"").replace(/\.html?$/,"");ic=a.querySelector(".ic");
   if(!IC[u]||!ic||CALME()||H.classList.contains("fs-intro")||H.classList.contains("fs-vol")||D.getElementById("fsVers")||!H.animate)return;
   ev.preventDefault();
   o=D.createElement("div");o.id="fsVers";o.setAttribute("aria-hidden","true");o.innerHTML="<b>"+IC[u]+"</b>";D.body.appendChild(o);b=o.firstChild;
   for(n=ic.firstChild;n;n=n.nextSibling)if(n.nodeType===3&&n.data.trim()){tn=n;break}
   if(ic.querySelector("svg"))r0=ic.querySelector("svg").getBoundingClientRect();else if(tn){rg=D.createRange();rg.selectNodeContents(tn);r0=rg.getBoundingClientRect()}else r0=ic.getBoundingClientRect();
   r1=b.getBoundingClientRect();k=(parseFloat(getComputedStyle(ic).fontSize)||34)/76;
   ICV=ic;ic.style.visibility="hidden";b.style.transformOrigin="50% 50%";
   b.animate([{transform:"translate("+(r0.left+r0.width/2-r1.left-r1.width/2)+"px,"+(r0.top+r0.height/2-r1.top-r1.height/2)+"px) scale("+k+")"},{transform:"none"}],
    {duration:420,easing:"cubic-bezier(.4,0,.2,1)",fill:"forwards"});
   requestAnimationFrame(function(){requestAnimationFrame(function(){o.className="on"})});
   try{sessionStorage.setItem("fs-vers",u+"|"+Date.now())}catch(x){}
   setTimeout(function(){location.href=a.href},440);
   setTimeout(range,4000)});
  addEventListener("pageshow",range);/* retour en arrière : l'accueil revient tel quel */
  return}
 if(!E)return;

 /* --- sur la fiche : l'icône part du centre et se pose à côté du titre, les rubriques apparaissent --- */
 function icone(){var h=D.querySelector("h1"),s;if(!h)return null;s=h.querySelector(".fs-fi");if(s)return s;
  s=D.createElement("span");s.className="fs-fi"+(E.charAt(0)==="<"?" sv":"");s.setAttribute("aria-hidden","true");s.innerHTML=E;h.insertBefore(s,h.firstChild);return s}
 function ote(){var o=D.getElementById("fsLance");if(o&&o.parentNode)o.parentNode.removeChild(o)}
 function propre(){for(var i=0;i<L.length;i++)L[i].style.animation="";L=[]}
 /* les rubriques de la page, de haut en bas (le contenu de #app et #list compte rubrique par rubrique) */
 function blocs(){var r=[],c=D.body.children,i,j,k;
  for(i=0;i<c.length;i++){if(c[i].id==="fsLance"||!c[i].getClientRects().length)continue;
   if(c[i].id==="app"||c[i].id==="list"){k=c[i].children;for(j=0;j<k.length;j++)if(k[j].getClientRects().length)r.push(k[j])}else r.push(c[i])}
  return r}
 function fin(){clearTimeout(FIN);clearTimeout(SUR);clearTimeout(MAX);ote();propre();H.classList.remove("fs-lance");H.classList.remove("fs-lvol")}
 function pose(){clearTimeout(MAX);ote();H.classList.remove("fs-lvol");H.classList.remove("fs-lance")}
 function vol(){var o=D.getElementById("fsLance"),b=o&&o.querySelector("b"),t=D.querySelector("h1>.fs-fi"),i,a,c;clearTimeout(FIN);if(!o)return;
  H.classList.add("fs-lvol");propre();
  /* place d'arrivée mesurée avant que les rubriques ne bougent : l'icône se pose exactement à sa place, sans saut à la fin */
  if(b&&t&&b.animate&&t.getClientRects().length){a=b.getBoundingClientRect();c=t.getBoundingClientRect()}
  L=blocs();
  for(i=0;i<L.length;i++)L[i].style.animation=(L[i].tagName==="H1"||L[i].classList.contains("fs-nav")?"fsl-fondu .45s ease-out ":"fsl-sec .4s ease-out ")+Math.min(i,12)*45+"ms both";/* le titre ne bouge pas : il apparaît en fondu */
  H.classList.remove("fs-lance");o.className="vol";
  clearTimeout(SUR);SUR=setTimeout(propre,12*45+500);
  if(c){b.style.animation="none";b.style.transformOrigin="0 0";
   b.animate([{transform:"none"},{transform:"translate("+(c.left-a.left)+"px,"+(c.top-a.top)+"px) scale("+(c.height/a.height)+")"}],{duration:600,easing:"cubic-bezier(.25,.8,.25,1)",fill:"forwards"});
   FIN=setTimeout(pose,620)}
  else{if(b){b.style.transition="opacity .3s";b.style.opacity="0"}FIN=setTimeout(pose,320)}}
 var SUITE=false;/* l'accueil vient de faire grandir l'icône : elle est déjà au centre */
 try{var f=(sessionStorage.getItem("fs-vers")||"").split("|");sessionStorage.removeItem("fs-vers");SUITE=f[0]===P&&Date.now()-(+f[1]||0)<5000}catch(x){}
 function montre(){icone();if(!H.classList.contains("fs-lance")||D.getElementById("fsLance"))return;
  var o=D.createElement("div");o.id="fsLance";o.setAttribute("aria-hidden","true");if(SUITE)o.className="suite";o.innerHTML="<b>"+E+"</b>";o.addEventListener("click",fin);D.body.appendChild(o);
  clearTimeout(FIN);FIN=setTimeout(vol,SUITE?220:380)}
 function lance(){fin();H.classList.add("fs-lance");MAX=setTimeout(fin,3000);/* jamais plus de 3 s, quoi qu'il arrive */
  if(D.body&&D.readyState!=="loading")montre();else D.addEventListener("DOMContentLoaded",montre)}
 window.fsLance=function(s){SUITE=!!s;lance()};
 var ok=false;
 try{var r=D.referrer?new URL(D.referrer):null,n=performance.getEntriesByType&&performance.getEntriesByType("navigation")[0];
  ok=!!r&&r.origin===location.origin&&/\/(index\.html)?$/.test(r.pathname)&&(!n||n.type==="navigate")&&!H.classList.contains("fs-intro")&&!CALME()}catch(x){}
 if(ok)lance();else D.addEventListener("DOMContentLoaded",icone);
})();

/* 9. Rebond en bout de liste (téléphones et tablettes tactiles, sauf iPhone et iPad qui ont déjà le leur) :
   tirée au-delà du haut ou du bas, la page suit le doigt en résistant, puis revient en place avec un petit rebond ;
   un défilement lancé qui arrive en haut ou en bas rebondit aussi. Rien si le téléphone demande moins d'animations,
   ni sur une zone de signature, un champ qui défile ou une fenêtre ouverte. Les éléments fixes (messages, boutons flottants) ne bougent pas. */
(function(){
 var D=document,H=D.documentElement,N=navigator;
 try{
  if(/iP(hone|od|ad)/.test(N.userAgent)||(N.platform==="MacIntel"&&N.maxTouchPoints>1))return;
  if(!window.matchMedia||!matchMedia("(pointer: coarse)").matches||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 }catch(e){return}
 (function(){var s=D.createElement("style");s.textContent="html,body{overscroll-behavior-y:none}";(D.head||H).appendChild(s)})();
 var EL=[],x=0,v=0,raf=0,y0=null,py=0,base=null,sens=0,touche=false,finT=0,ly=null,lt=0,vs=0;
 function se(){return D.scrollingElement||H}
 function haut(){return se().scrollTop<=0}
 function bas(){var s=se();return s.scrollTop>=s.scrollHeight-s.clientHeight-1}
 function occupe(){return /\bfs-(intro|vol|lance|lvol)\b/.test(H.className)||!!D.querySelector("dialog[open]")}
 function cibles(){if(EL.length)return;EL=[].filter.call(D.body.children,function(e){if(/^(SCRIPT|STYLE|DIALOG|TEMPLATE)$/.test(e.tagName))return false;return getComputedStyle(e).position!=="fixed"})}
 function place(y){for(var i=0;i<EL.length;i++)EL[i].style.transform=y?"translate3d(0,"+y.toFixed(2)+"px,0)":""}
 function repos(){x=0;v=0;raf=0;place(0);EL=[]}
 /* ressort un peu souple : il dépasse légèrement sa place puis s'y pose */
 function ressort(){cancelAnimationFrame(raf);var last=performance.now();
  raf=requestAnimationFrame(function f(now){var dt=Math.min(32,now-last)/1000;last=now;v+=(-210*x-15*v)*dt;x+=v*dt;
   if(Math.abs(x)<.25&&Math.abs(v)<8){repos();return}place(x);raf=requestAnimationFrame(f)})}
 /* résistance du bord, comme sur iPhone */
 function freine(d){var h=innerHeight||700,a=Math.abs(d);return (d<0?-1:1)*(1-1/(a*.55/h+1))*h}
 function exclu(t){for(var e=t;e&&e!==D.body&&e.nodeType===1;e=e.parentNode){
   if(/^(CANVAS|TEXTAREA|SELECT|VIDEO)$/.test(e.tagName)||(e.tagName==="INPUT"&&e.type==="range"))return true;
   var c=getComputedStyle(e),ta=c.touchAction||"auto";
   if(ta!=="auto"&&ta!=="manipulation"&&ta.indexOf("pan-y")<0)return true;
   if(/(auto|scroll)/.test(c.overflowY)&&e.scrollHeight>e.clientHeight+1)return true}
  return false}
 addEventListener("touchstart",function(e){touche=true;y0=null;base=null;sens=0;
  if(e.touches.length!==1||occupe()||raf&&x||exclu(e.target))return;y0=py=e.touches[0].clientY},{passive:true});
 addEventListener("touchmove",function(e){if(y0===null)return;if(e.touches.length!==1){y0=null;if(sens){sens=0;ressort()}return}
  var cy=e.touches[0].clientY,d;
  if(!sens){if(cy>py&&haut()){sens=1;base=py;cibles();cancelAnimationFrame(raf)}else if(cy<py&&bas()){sens=-1;base=py;cibles();cancelAnimationFrame(raf)}}
  if(sens){d=cy-base;if(d*sens<=0){sens=0;repos()}else{x=freine(d);place(x)}}
  py=cy},{passive:true});
 function lache(){touche=false;finT=performance.now();if(sens){sens=0;v=0;ressort()}y0=null}
 addEventListener("touchend",lache,{passive:true});addEventListener("touchcancel",lache,{passive:true});
 /* défilement lancé du doigt qui arrive au bout : petit rebond, selon la vitesse */
 addEventListener("scroll",function(){var now=performance.now(),y=se().scrollTop;
  if(ly!==null&&now>lt)vs=vs*.4+(y-ly)/(now-lt)*1000*.6;
  if(!touche&&now-finT<2500&&!occupe()&&!sens&&Math.abs(vs)>250&&!(raf&&x)){
   if(y<=0&&ly>0&&vs<0){cibles();x=0;v=Math.min(-vs*.8,1300);ressort();vs=0}
   else if(y>=se().scrollHeight-se().clientHeight-1&&ly<y&&vs>0){cibles();x=0;v=-Math.min(vs*.8,1300);ressort();vs=0}}
  ly=y;lt=now},{passive:true});
})();

/* 10. Sur ordinateur (écran d'au moins 1024 points de large) : un bandeau fixe en haut donne accès à l'accueil et à toutes les fiches,
   la fiche ouverte y est soulignée et une pastille signale les échéances dépassées (rouge) ou proches (orange).
   La mise en page large est dans theme.css. Sur téléphone et tablette, le menu n'apparaît pas et rien ne change. */
(function(){
 var D=document,H=D.documentElement,P=window.FS_PAGE||(location.pathname.split("/").pop()||"index").replace(/\.html?$/,"");
 H.setAttribute("data-fs",P);
 if(H.hasAttribute("data-hub"))return;
 var F=[["bilan","Bilan secouriste","Bilan"],["refus","Refus de prise en charge","Refus"],["trousses","Inventaire des trousses","Trousses"],["formations","Suivi des formations","Formations"],["evacuation","Exercices d'évacuation","Évacuation"],["controles","Contrôles réglementaires","Contrôles"],["materiel","Matériel incendie","Matériel"]],
  MAI='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5V20h-5.5v-6h-5v6H4z"/></svg>',
  NOM={r:"Échéance dépassée",a:"Échéance proche",l:"Fiche verrouillée : des échéances sont à voir"};
 function lien(h,ic,n,cur,c){var a=D.createElement("a");a.href=h;a.setAttribute("data-c",c||n);a.title=n;a.innerHTML='<span class="fs-nav-ic">'+ic+'</span><span class="fs-nav-n"></span>';a.querySelector(".fs-nav-n").textContent=n;if(cur)a.setAttribute("aria-current","page");return a}
 function pastilles(){var N=D.querySelector("nav.fs-nav");if(!N||!window.fsEtat)return;
  [].forEach.call(N.querySelectorAll("a[data-p]"),function(a){var k=fsEtat(a.getAttribute("data-p")),p=a.querySelector(".fs-pt");
   if(!k){if(p)p.remove();return}
   if(!p){p=D.createElement("i");p.setAttribute("role","img");a.appendChild(p)}
   p.className="fs-pt "+k;p.setAttribute("aria-label",NOM[k]);p.title=NOM[k]})}
 function pose(){if(D.querySelector("nav.fs-nav"))return;
  var N=D.createElement("nav"),IC=window.fsIC||{},t=D.createElement("a"),i,a;
  N.className="fs-nav";N.setAttribute("aria-label","Toutes les fiches");
  t.href="./";t.className="fs-nav-t";t.innerHTML='<img src="icon-192.png" alt="" width="30" height="30"><span>Fiches pratiques</span>';N.appendChild(t);
  N.appendChild(lien("./",MAI,"Accueil",false,"Accueil"));
  for(i=0;i<F.length;i++){a=lien(F[i][0]+".html",IC[F[i][0]]||"",F[i][1],F[i][0]===P,F[i][2]);a.setAttribute("data-p",F[i][0]);N.appendChild(a)}
  var I=D.createElement("i");I.className="fs-nav-ind";I.setAttribute("aria-hidden","true");N.appendChild(I);
  D.body.insertBefore(N,D.body.firstChild);pastilles();trait(null,false)}
 /* trait sous l'onglet actif : posé sans mouvement, ou glissant d'un onglet à l'autre (anim) */
 function trait(a,anim){var N=D.querySelector("nav.fs-nav"),I=N&&N.querySelector(".fs-nav-ind");if(!I)return;
  a=a||N.querySelector("a[aria-current=page]");if(!a||!a.offsetWidth){I.style.opacity="0";return}
  I.classList.toggle("anim",!!anim);I.style.opacity="";I.style.width=a.offsetWidth+"px";I.style.transform="translateX("+a.offsetLeft+"px)";N.classList.add("ind")}
 window.fsTrait=trait;window.fsPose=pose;/* le carrousel pose le bandeau dès le début du glissement (section 11) */
 addEventListener("resize",function(){trait(null,false)});addEventListener("load",function(){trait(null,false)});
 if(D.body&&D.readyState!=="loading")pose();else D.addEventListener("DOMContentLoaded",pose);
 /* la pastille de la fiche ouverte suit ses changements ; celles des autres fiches, à chaque retour sur la page */
 var ech=window.fsEch;if(typeof ech==="function")window.fsEch=function(l){ech(l);pastilles()};
 addEventListener("pageshow",pastilles);addEventListener("storage",pastilles);
})();

/* 11. Sur ordinateur, passage d'une fiche à l'autre par le bandeau : la fiche quittée s'efface en fondu (le bandeau ne bouge pas),
   puis la nouvelle fiche apparaît rubrique après rubrique. Vers l'accueil, tout s'efface puis l'accueil apparaît de la même façon.
   Rien sur écran étroit, ni si l'appareil demande moins d'animations ; le retour en arrière du navigateur reste instantané. */
(function(){
 var D=document,H=D.documentElement,P=window.FS_PAGE||(location.pathname.split("/").pop()||"index").replace(/\.html?$/,""),FIN=0,K="fs-pass",DIR="",
  ORD=["index","bilan","refus","trousses","formations","evacuation","controles","materiel"];
 /* carrousel : quand le navigateur sait faire glisser une page vers la suivante (Chrome, Edge), l'ancienne et la nouvelle fiche glissent ensemble,
    dans le sens du bandeau ; sinon (Firefox…), le fondu ci-dessous reste tel quel */
 var VT=false;try{VT=("PageRevealEvent" in window)&&CSS.supports("view-transition-name:a")}catch(e){}
 function large(){try{return matchMedia("(min-width:1024px)").matches&&!matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){return false}}
 (function(){var s=D.createElement("style");s.id="fs-pass-css";
  s.textContent="html.fs-part body>*:not(.fs-nav){opacity:0!important;transition:opacity .16s ease-out}html.fs-part.fs-tout body>.fs-nav{opacity:0!important;transition:opacity .14s ease-out .09s}html.fs-arr body>*:not(.fs-nav){opacity:0}"
   +"@media print{html.fs-part body>*,html.fs-arr body>*{opacity:1!important}}"
   /* carrousel : seulement sur grand écran et sans « moins d'animations » ; le bandeau reste fixe (il s'efface vers l'accueil, qui n'en a pas) */
   +(VT?"@media screen and (min-width:1024px) and (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}.fs-nav{view-transition-name:fs-nav}"
   +"::view-transition-group(fs-nav){animation:none}::view-transition-old(fs-nav){animation:none;opacity:0}::view-transition-new(fs-nav){animation:none}::view-transition-old(fs-nav):only-child{opacity:1;animation:fsvt-f .25s ease-out both}"
   +":root:active-view-transition-type(fs-d)::view-transition-old(root){animation:fsvt-g .42s cubic-bezier(.45,0,.2,1) both}:root:active-view-transition-type(fs-d)::view-transition-new(root){animation:fsvt-dn .42s cubic-bezier(.45,0,.2,1) both}"
   +":root:active-view-transition-type(fs-g)::view-transition-old(root){animation:fsvt-d .42s cubic-bezier(.45,0,.2,1) both}:root:active-view-transition-type(fs-g)::view-transition-new(root){animation:fsvt-gn .42s cubic-bezier(.45,0,.2,1) both}"
   +"@keyframes fsvt-g{to{transform:translateX(-100%)}}@keyframes fsvt-d{to{transform:translateX(100%)}}@keyframes fsvt-dn{from{transform:translateX(100%)}}@keyframes fsvt-gn{from{transform:translateX(-100%)}}@keyframes fsvt-f{to{opacity:0}}":"");(D.head||H).appendChild(s)})();
 /* arrivée : la page précédente a laissé un repère de moins de 4 s pour cette page */
 var f=[];try{f=(sessionStorage.getItem(K)||"").split("|");sessionStorage.removeItem(K)}catch(e){}
 /* arrivée par le bandeau avec le carrousel : la page glisse dans le sens noté au départ ; toute autre navigation (retour, cartes, rechargement) ne glisse pas */
 if(VT){if(f[0]===P&&Date.now()-(+f[1]||0)<4000&&large()&&(f[2]==="fs-d"||f[2]==="fs-g"))DIR=f[2];
  addEventListener("pagereveal",function(e){var v=e.viewTransition;if(!v)return;
   v.ready.catch(function(){});/* un glissement annulé (retour, cartes, rechargement) n'est pas une erreur */
   /* le bandeau doit exister avant la première image de la nouvelle page, sinon il glisse avec la fiche */
   if(DIR){if(window.fsPose&&D.body)try{fsPose()}catch(x){}v.types.add(DIR)}else v.skipTransition()})}
 if(!DIR&&f[0]===P&&Date.now()-(+f[1]||0)<4000&&large()){
  H.classList.add("fs-arr");FIN=setTimeout(function(){H.classList.remove("fs-arr")},2500);/* jamais plus de 2,5 s cachée */
  var blocs=function(){var r=[],c,i,j,k;
   if(H.hasAttribute("data-hub")){c=D.querySelector("header");if(c)r.push(c);
    k=D.querySelectorAll("main>*:not(.col),main>.col>*:not(.grille),main .grille>*");for(i=0;i<k.length;i++)if(k[i].getClientRects().length)r.push(k[i]);return r}
   c=D.body.children;
   for(i=0;i<c.length;i++){if(c[i].classList.contains("fs-nav")||c[i].id==="fsLance"||!c[i].getClientRects().length)continue;
    if(c[i].id==="app"||c[i].id==="list"){k=c[i].children;for(j=0;j<k.length;j++)if(k[j].getClientRects().length)r.push(k[j])}else r.push(c[i])}
   return r};
  var montre=function(){requestAnimationFrame(function(){var L=blocs(),i;clearTimeout(FIN);
   for(i=0;i<L.length;i++)L[i].style.animation=(L[i].tagName==="H1"?"fsl-fondu .4s ease-out ":"fsl-sec .38s ease-out ")+Math.min(i,10)*40+"ms both";
   H.classList.remove("fs-arr");
   setTimeout(function(){for(i=0;i<L.length;i++)L[i].style.animation=""},10*40+500)})};
  if(D.readyState!=="loading")montre();else D.addEventListener("DOMContentLoaded",montre)}
 /* départ : un clic dans le bandeau */
 D.addEventListener("click",function(e){
  if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  var a=e.target.closest&&e.target.closest(".fs-nav a[href]");if(!a||!large())return;
  e.preventDefault();
  if(a.getAttribute("aria-current")==="page"){scrollTo({top:0,behavior:"smooth"});return}/* la fiche ouverte : retour en haut */
  var h=a.getAttribute("href"),c=h==="./"?"index":h.replace(/\.html?$/,"");
  try{sessionStorage.setItem(K,c+"|"+Date.now())}catch(x){}
  var v=a.parentNode.querySelector("a[aria-current=page]");if(v)v.removeAttribute("aria-current");a.setAttribute("aria-current","page");
  if(window.fsTrait)fsTrait(a,true);
  var ic=a.querySelector(".fs-nav-ic");if(ic&&ic.animate)ic.animate([{transform:"none"},{transform:"scale(1.18)"},{transform:"none"}],{duration:260,easing:"ease-out"});
  /* carrousel : départ immédiat, le navigateur garde l'ancienne fiche affichée jusqu'à ce que la nouvelle soit prête (pas de blanc) */
  if(VT){try{sessionStorage.setItem(K,c+"|"+Date.now()+"|"+(ORD.indexOf(c)>ORD.indexOf(P)?"fs-d":"fs-g"))}catch(x){}location.href=a.href;return}
  H.classList.add("fs-part");if(c==="index")H.classList.add("fs-tout");
  setTimeout(function(){location.href=a.href},230)});
 /* page retrouvée par le bouton retour : elle réapparaît telle quelle */
 addEventListener("pageshow",function(e){H.classList.remove("fs-part");H.classList.remove("fs-tout");
  if(e.persisted){var N=D.querySelector("nav.fs-nav"),c=N&&N.querySelector('a[data-p="'+P+'"]'),o=N&&N.querySelector("a[aria-current=page]");
   if(c&&o!==c){if(o)o.removeAttribute("aria-current");c.setAttribute("aria-current","page")}if(window.fsTrait)fsTrait(null,false)}});
})();

/* 12. Case à remplir : quand une fiche refuse parce qu'une case est vide ou fausse, fsMarque(case, …) la montre.
   Sur téléphone (moins de 1024 points) la case tremble une fois ; sur ordinateur un halo rouge clignote deux fois.
   Dans les deux cas : bord et fond rouges 2 s (ou jusqu'à ce que la case soit remplie), rubrique ouverte, page déroulée, curseur dans la case.
   « Limiter les animations » sur l'appareil : la case devient rouge, sans mouvement. Les cases « required » du navigateur sont marquées aussi. */
(function(){var D=document,R="var(--red,#c71414)",RM="(prefers-reduced-motion:reduce)",T=typeof WeakMap=="function"?new WeakMap():null;
 function style(r){var z=r&&r.host&&r.querySelector?r:null;if(z?z.querySelector("#fs-mq"):D.getElementById("fs-mq"))return;var s=D.createElement("style");s.id="fs-mq";
  s.textContent="@keyframes fsmq-s{0%,100%{transform:none}20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(3px)}}"
  +"@keyframes fsmq-h{0%{box-shadow:0 0 0 0 rgba(199,20,20,.7)}70%,100%{box-shadow:0 0 0 12px rgba(199,20,20,0)}}"
  +".fs-mq{border-color:"+R+"!important;background-color:var(--tint,#fde8e8)!important;transition:border-color .4s,background-color .4s}"
  +".fs-mq:not(input,select,textarea){border-radius:12px}"/* un groupe de boutons marqué : coins arrondis comme les cases */
  +".fs-mq:focus,.fs-mq:focus-visible{outline:2px solid "+R+"!important;outline-offset:1px}"
  +".fs-mq.fs-mq-s{animation:fsmq-s .34s ease-in-out}.fs-mq.fs-mq-h{animation:fsmq-h .6s ease-out 2}"
  +"@media "+RM+"{.fs-mq.fs-mq-s,.fs-mq.fs-mq-h{animation:none!important}}";if(z)z.appendChild(s);else(D.head||D.documentElement).appendChild(s)}
 function ote(e){if(T)clearTimeout(T.get(e));e.classList.remove("fs-mq","fs-mq-s","fs-mq-h")}
 /* remplie : une case de saisie qui a une valeur, ou tout autre élément (groupe de boutons) dès qu'on y touche */
 function suivie(e){if(e.__fsMq)return;e.__fsMq=1;var f=function(){if(!("value" in e)||e.value!=="")ote(e)};e.addEventListener("input",f);e.addEventListener("change",f)}
 window.fsMarque=function(){var L=[],i,e,d,grand=matchMedia("(min-width:1024px)").matches;
  for(i=0;i<arguments.length;i++){e=arguments[i];if(e&&e.nodeType===1&&e.isConnected&&L.indexOf(e)<0)L.push(e)}
  if(!L.length)return;style();
  for(i=0;i<L.length;i++){e=L[i];if(e.getRootNode)style(e.getRootNode());for(d=e.parentElement&&e.parentElement.closest("details");d;d=d.parentElement&&d.parentElement.closest("details"))d.open=true;
   ote(e);void e.offsetWidth;e.classList.add("fs-mq",grand?"fs-mq-h":"fs-mq-s");suivie(e);
   if(T)T.set(e,setTimeout(ote.bind(null,e),2000))}
  e=L[0];var r=e.getBoundingClientRect(),N=grand&&D.querySelector("nav.fs-nav"),h=N?N.getBoundingClientRect().bottom:0,dlg=e.closest("dialog");
  if(r.top<h+8||r.bottom>innerHeight-90||dlg)try{e.scrollIntoView({block:"center",behavior:matchMedia(RM).matches?"auto":"smooth"})}catch(x){e.scrollIntoView()}
  if(e.matches("input,select,textarea,button,[tabindex]"))try{e.focus({preventScroll:true})}catch(x){}};
 /* cases « required » : le navigateur signale chaque case fausse d'un formulaire ; elles sont marquées ensemble */
 var Q=[];D.addEventListener("invalid",function(e){if(!Q.length)setTimeout(function(){var l=Q;Q=[];window.fsMarque.apply(null,l)},0);Q.push(e.target)},true);
})();
