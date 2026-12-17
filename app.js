/* Fiches pratiques (hors de Claude) : mêmes fonctions que dans Claude pour l'enregistrement des fichiers, mode hors connexion, bouton Accueil. */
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
 /* 4. bandeau de retour tout en haut des fiches (« Accueil », ou le nom de l'organisme d'où l'on vient ; les fiches protégées ramènent à « ccasrbx » ; pas sur l'accueil) */
 addEventListener("DOMContentLoaded",function(){if(document.documentElement.hasAttribute("data-hub"))return;
  var s=document.createElement("style");s.textContent="@media print{.fs-home{display:none!important}}";document.head.appendChild(s);
  var adm=/(inventaire|formations-admin|evacuation-admin|controles-admin)\.html$/.test(location.pathname),org=adm?{id:"ccasrbx",name:"ccasrbx"}:null,a=document.createElement("a");
  try{var oid=adm?"ccasrbx":sessionStorage.getItem("fs-org"),L=oid?JSON.parse(localStorage.getItem("fiches-organismes")||"[]"):[],f=null;
   for(var i=0;i<L.length;i++)if(L[i]&&L[i].id===oid&&typeof L[i].name==="string"){f=L[i];break}
   if(f)org=f;else if(adm&&localStorage.getItem("fiches-organismes-sans-ccas")==="1")org=null;else if(!adm)org=null}catch(e){}
  a.href=org?"organisme.html?o="+encodeURIComponent(org.id):"./";a.className="fs-home";a.setAttribute("aria-label",org?"Retour à l'organisme "+org.name:"Retour à l'accueil des fiches");a.textContent=org?"‹ "+org.name:"‹ Accueil des fiches";
  a.style.cssText="display:block;background:#1a3366;color:#fff;font:600 14px/20px system-ui,-apple-system,sans-serif;padding:9px 14px;margin-bottom:8px;border-radius:10px;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
  document.body.insertBefore(a,document.body.firstChild)});
})();
