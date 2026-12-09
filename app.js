/* Fiches secouriste (hors de Claude) : mêmes fonctions que dans Claude pour l'enregistrement des fichiers, mode hors connexion, bouton Accueil. */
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
 /* 4. bandeau « Accueil » tout en haut des fiches (pas sur l'accueil) */
 addEventListener("DOMContentLoaded",function(){if(document.documentElement.hasAttribute("data-hub"))return;
  var s=document.createElement("style");s.textContent="@media print{.fs-home{display:none!important}}";document.head.appendChild(s);
  var a=document.createElement("a");a.href="./";a.className="fs-home";a.setAttribute("aria-label","Retour à l'accueil des fiches");a.textContent="‹ Accueil des fiches";
  a.style.cssText="display:block;background:#1a3366;color:#fff;font:600 14px/20px system-ui,-apple-system,sans-serif;padding:9px 14px;margin-bottom:8px;border-radius:10px;text-decoration:none";
  document.body.insertBefore(a,document.body.firstChild)});
})();
