/* converted from inline on* handlers (CSP) */
(function(){
var H=[
  ["click",function(event){event.preventDefault(); var n = this.closest('header') ? this.closest('header').nextElementSibling : null; while (n && !n.offsetHeight) n = n.nextElementSibling; (n || document.getElementById('save')).scrollIntoView({ behavior: 'smooth' });
}],
  ["click",function(event){event.stopPropagation()
}],
];
function bind(){H.forEach(function(h,i){document.querySelectorAll("[data-occ-h"+i+"]").forEach(function(el){el.addEventListener(h[0],function(event){return h[1].call(el,event);});});});}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",bind);else bind();
})();
