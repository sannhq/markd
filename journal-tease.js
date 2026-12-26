/* Markd Journal teaser: rak floating walnut di Library > Browse */
(function(){
var host=document.getElementById("lib-browse");if(!host)return;
var box=document.createElement("section");box.className="jt";
box.innerHTML='<button type="button" class="jt-btn" aria-label="Markd Journal, coming soon"><span class="jt-row"><img class="jt-spines" src="journal-spines.webp" alt=""><img class="jt-spines jt-front" src="journal-cover.webp" alt=""></span><span class="jt-plank"></span></button>';
var dlg=document.createElement("dialog");dlg.className="jt-dlg";dlg.setAttribute("aria-labelledby","jt-title");
dlg.innerHTML='<img src="journal-cover.webp" alt="A brown suede journal with an orchid charm"><h2 id="jt-title">Something\u2019s coming</h2><p>Markd Journal launches soon: your reading year, bound into one keepsake. Stay tuned!</p><button type="button">I\u2019ll be waiting</button>';
host.parentNode.insertBefore(box,host);document.body.appendChild(dlg);
box.firstChild.onclick=function(){dlg.showModal()};
dlg.querySelector("button").onclick=function(){dlg.close()};
dlg.onclick=function(e){if(e.target===dlg){var r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}};
function sync(){box.hidden=host.hidden}
new MutationObserver(sync).observe(host,{attributes:true,attributeFilter:["hidden"]});sync();
})();
