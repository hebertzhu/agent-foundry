import{a as $}from"./engine-KWPVM4RK.js";var o=(t,a=document)=>a.querySelector(t),b=(t,a=document)=>[...a.querySelectorAll(t)],S=(t="")=>String(t).replace(/[<>&"']/g,a=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[a]),T=new URL(location.href).searchParams,f=T.get("lang")==="en",e=(t,a)=>f?a:t,w=t=>t+(f?"?lang=en":""),M=matchMedia("(prefers-reduced-motion: reduce)");document.documentElement.lang=e("zh-CN","en");function k(){let t=new URL(location.href);return t.searchParams.set("lang",e("en","zh")),`<a class="language" hreflang="${e("en","zh")}" aria-label="${e("English version","切换至中文")}" href="${S(t.search+t.hash)}">${e("EN","中文")}</a>`}var R={back:"M20 12H4m7 7-7-7 7-7",arrow:"M4 12h16m-7-7 7 7-7 7",diagonal:"M5 19 19 5M6 5h13v13",plus:"M12 4v16M4 12h16",minus:"M4 12h16",close:"M5 5l14 14M5 19 19 5",check:"m4 13 5 5L20 6",expand:"M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6",reset:"M4 10a8 8 0 1 1 2 7M4 4v6h6",layers:"m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5",inspect:"M20 20l-5-5m2-5a7 7 0 1 1-14 0 7 7 0 1 1 14 0M7 10h6m-3-3v6",previous:"m15 5-7 7 7 7",next:"m9 5 7 7-7 7",download:"M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",save:"M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z",heart:"M12 21C8 17 2 14 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 6-6 9-10 13Z",bag:"M4 8h16l1 13H3L4 8Zm4 1V6a4 4 0 1 1 8 0v3",bubble:"M5 18a9 9 0 1 1 4 2l-6 1 2-3Z",search:"M21 21l-5-5M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 1 1 15 0Z"};function d(t,a=20,n=!1){return`<svg aria-hidden="true" width="${a}" height="${a}" viewBox="0 0 24 24" fill="${n?"currentColor":"none"}" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${R[t]}"/></svg>`}function x(t,a){t.addEventListener("click",n=>{let u=n.target.closest("[data-do]");u&&!u.disabled&&a(u.dataset.do,u,n)})}var C=[["hero","#e4dfd2",e("砂岩白","Sandstone")],["kelp","#64837c",e("海松绿","Sea pine")],["ember","#f26039",e("落日橙","Tangerine")]],v=[["grille",e("蜂窝网罩","Honeycomb grille"),e("错列的金属开孔。转到斜侧面，可以看见孔壁和里面的防尘织物。","Turn it edge on to see the staggered bores and the acoustic fabric behind them.")],["dial",e("调频旋钮","Tuning dial"),e("旋钮边缘有 68 道细槽。拖动下方标尺，观察橙色指针跟随频率转动。","68 flutes around the rim. Slide the tuner below and watch the orange index move.")],["face",e("显示面板","Front panel"),e("深色窗片嵌入机身。网罩拆下后，扬声器开口和旋钮轴就露出来了。","A dark display sits in the front panel. Remove the grille and dial to expose the opening and encoder.")],["driver",e("扬声器单元","Loudspeaker"),e("音圈带动锥盆前后运动。外圈弹性悬边让它保持居中。","A voice coil moves the cone. The compliant outer ring keeps it centered.")],["board",e("接收电路板","Receiver board"),e("一面是接收与音频电路。转到背面，可以看到四枚电芯和电池座。","The receiver and audio circuit share the front. Rotate to the back to see the four cells and cradle.")],["shell",e("圆角机壳","Outer shell"),e("机身宽 188 毫米，沿顶端收起天线。翻转机身，寻找背板的四颗螺钉。","The antenna nests along the top of the 188 mm case. Find the four service plate screws on the back.")],["strap",e("编织挂带","Woven loop"),e("橙色织带从侧边的耳扣穿过，深色束套固定两端。","An orange woven loop connects to the side lug. A dark keeper brings the ends together.")]],L=[["hero",e("整机","Overview")],["front",e("正面","Front")],["rear",e("背面","Back")],["parts",e("拆解","Parts")]];document.title=e("VELA 01 · 便携收音机","VELA 01 · Portable receiver");var h=o("#app"),E=e("方向键旋转，+ 和 − 缩放，Home 复位","Arrows rotate, + and − zoom, Home resets");h.innerHTML=`<header>
<a class="back" href="${w("../")+"#radio"}">${d("back",18)}${e("作品集","All works")}</a>
<div class="logo"><svg viewBox="0 0 40 24" width="41" height="25" aria-hidden="true"><path d="M1 3h7l8 13.2L24 3h7L18 23h-4ZM32 3h7L26 23h-7Z" fill="currentColor"/></svg> VELA</div>
<div class="helpers">${k()}<a class="files" href="https://github.com/hebertzhu/arcbolt/tree/main/examples/radio" target="_blank" rel="noopener">${e("源码","Source")} ${d("diagonal",15)}</a></div>
</header>
<main>
<section class="intro" aria-label="${e("产品简介","Overview")}">
<div class="overline mono"><span></span>PORTABLE RADIO&nbsp; / &nbsp;FM</div>
<h1>VELA<sup>01</sup></h1>
<h2 id="part-title">${e("把海风装进收音机。","Take the coast with you.")}</h2>
<p id="copy">${e("转动机身，拆开看看里面的七个部件。","Turn it around, lift the grille and explore seven assemblies.")}</p>
<div class="actions">
<button class="primary" data-do="parts">${d("layers")}<span></span></button>
<button class="show-all" data-do="all" hidden>${e("全部部件","All parts")}</button>
</div>
</section>
<section class="stage" aria-label="${e("产品展示","Product viewer")}">
<div class="shadow"></div>
<div class="volume">
<img class="poster" src="assets/hero.webp" fetchpriority="high" alt="${e("砂岩色收音机，正面有圆形喇叭、右侧旋钮和橙色绑带。","Cream radio with a circular grille, tuning dial and orange strap.")}">
<div id="space" hidden>
<canvas tabindex="0" aria-label="${e("交互式三维收音机。","Interactive radio. ")}${E}"></canvas>
<div class="pins">${v.map(([t,a],n)=>`<button hidden data-do="part" data-key="${t}" aria-label="${a}" title="${a}">${n+1}</button>`).join("")}</div>
</div>
</div>
<div class="stage-tools">
<button data-do="minus" aria-label="${e("缩小","Zoom out")}">${d("minus",18)}</button>
<button data-do="plus" aria-label="${e("放大","Zoom in")}">${d("plus",18)}</button>
<button data-do="reset" aria-label="${e("恢复视角","Reset view")}" title="${e("恢复视角","Reset view")}">${d("reset",18)}</button>
</div>
<div class="hint"><span id="guide" role="status">${e("正在载入模型…","Loading model…")}</span></div>
</section>
<section class="rail" aria-label="${e("交互选项","Controls")}">
<div class="paint">
<p class="micro">${e("机身颜色","Finish")}<b id="color"></b></p>
<div class="swatches">${C.map(([t,a,n])=>`<button data-do="color" data-key="${t}" style="--tone:${a}" aria-label="${n}" title="${n}"></button>`).join("")}</div>
</div>
<div class="center">
<nav id="angles" class="angles" aria-label="${e("选择视角","Choose view")}"></nav>
<nav id="part-index" class="angles" hidden aria-label="${e("选择部件","Choose part")}">${v.map(([t,a],n)=>`<button data-do="part" data-key="${t}" title="${a}" aria-label="${a}">${n+1}</button>`).join("")}</nav>
<div id="caption" class="mono">188 × 116 × 68 MM</div>
</div>
<label class="tune"><span class="micro">${e("调频模拟","Tuning simulation")}<output id="station" for="radio"></output></span><input id="radio" aria-label="${e("调频模拟，兆赫","Simulated frequency in MHz")}" type="range" min="87.5" max="108" step=".1" value="98.6"></label>
</section></main>`;var s=null,r="hero",c="hero",i="",g=98.6,p=!0,H=t=>v.find(a=>a[0]===t),l=()=>r==="parts";function m(){let t=H(i);h.dataset.view=r,h.dataset.type=s?"live":p?"pending":"stills",h.classList.toggle("detail",!!t),o("#part-title").textContent=t?.[1]??(l()?e("七个部件，一层层看。","Seven assemblies."):e("把海风装进收音机。","Take the coast with you.")),o("#copy").textContent=t?.[2]??(l()?e("选一个编号，单独看它的构造。","Choose a number to inspect a part."):e("转动机身，拨动刻度。还可以把这台便携收音机一层层拆开。","Turn the case, tune the dial or pull the radio apart, layer by layer.")),o(".primary span").textContent=l()?e("重新装回","Reassemble"):e("展开内部结构","Explode view"),o(".show-all").hidden=!i,o(".stage-tools").hidden=!s,o(".poster").hidden=!!s,o("#space").hidden=!s,o("#color").textContent=C.find(a=>a[0]===c)[2],o("#angles").hidden=l()&&!!s,o("#part-index").hidden=!l();for(let a of b("[data-key]")){let n=a.dataset.do==="color"?c:a.dataset.do==="part"?i:r;a.setAttribute("aria-pressed",String(a.dataset.key===n))}o(".tune").hidden=!s&&!p,o(".paint").hidden=!s&&r!=="hero",p||(o("#guide").textContent=s?l()&&!i?e("点编号查看部件","Select a number to inspect"):e("拖动旋转 · 滚动缩放","Drag to rotate · Scroll to zoom"):e("静态视图 · 使用下方按钮切换角度","Still images · Choose an angle below")),o("#caption").textContent=t?"0"+(v.indexOf(t)+1)+" / 07   ·   "+i.toUpperCase():l()?"07   /   PARTS":"188 × 116 × 68 MM",s?s.set({mode:r,color:c,picked:i,frequency:g}):(o(".poster").src="assets/"+(r==="hero"?c:r)+".webp",o(".poster").alt=e("收音机","Radio")+" · "+(r==="hero"?o("#color").textContent:L.find(a=>a[0]===r)[1]))}o("#angles").innerHTML=L.map(([t,a])=>`<button data-do="angle" data-key="${t}">${a}</button>`).join("");x(h,(t,a)=>{let n=a.dataset.key;if(t==="color"&&(c=n),(t==="angle"||t==="parts")&&(r=t==="parts"?l()?"hero":"parts":n,i=""),t==="all"&&(i=""),t==="part"&&(i=n===i?"":n,a.closest(".pins")&&o('#part-index [data-key="'+n+'"]').focus({preventScroll:!0})),["minus","plus","reset"].includes(t))return s?.command(t);m(),t==="angle"&&s?.command("reset")});function A(t){let{channel:a}=$(t);g=a,o("#station").textContent=a.toFixed(1)+" MHz",o("#radio").value=String(a),s?.tune(a)}o("#radio").oninput=t=>A(Number(t.target.value));A(g);m();function y(){s?.destroy(),s=null,p=!1,m()}try{let{createViewer:t}=await import("./engine-ERZWKGA5.js");s=await t({canvas:o("canvas"),pins:b(".pins button"),fallback:y,reduced:M}),p=!1,m()}catch{y()}
