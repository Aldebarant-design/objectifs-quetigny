// Illustration originale de Quetigny. Le décor reste indépendant des données.
(()=>{
 const image=new URL('boutique.png',document.currentScript.src).href;
 const style=document.createElement('style');
 style.textContent=`
 body{isolation:isolate;background:#0d0c0e}
 body:before{background:center / cover no-repeat url("${image}");opacity:var(--ambiance,.36);transition:opacity .4s}
 .choose:before{display:none}
 .choose{background:#09090d55}
 .choose .cwrap{background:#111115e8}
 .top{background:#09090de8}
 #main{ text-shadow:0 1px 5px #000b }
 #main button{text-shadow:none}
 #decor-open,#decor-box button{font:600 13px system-ui;color:white;background:#141417e8;border:1px solid #ffffff47;padding:10px 15px;min-height:44px;border-radius:22px;cursor:pointer}
 #decor-open{margin-left:auto}
 #decor-box{padding:0;border:none;color:white;background:#0c0b0c;width:100%;height:100%;max-width:none;max-height:none;overflow:hidden}
 #decor-box[open]{display:grid;grid-template-rows:1fr auto}
 #decor-box figure{margin:auto;position:relative;width:min(100vw,calc((100dvh - 100px)*1.777));aspect-ratio:1672/941;background:center / contain no-repeat url("${image}")}
 #decor-box figure:after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 66.6% 44%,#ffb24c55,transparent 9%),radial-gradient(circle at 58.5% 47.8%,#ffbf6a55,transparent 7%);mix-blend-mode:screen}
 @media(prefers-reduced-motion:no-preference){#decor-box figure:after{animation:lampes 5s ease-in-out infinite alternate}}
 @keyframes lampes{from{opacity:.15}to{opacity:.9}}
 #decor-box footer,#decor-box label{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:12px}
 #decor-box footer{padding:12px 10px max(16px,env(safe-area-inset-bottom));font-size:14px}
 #decor-box input{accent-color:#e30613}
 `;
 document.head.append(style);
 const button=document.createElement('button'),panel=document.createElement('dialog');
 button.id='decor-open';button.type='button';button.textContent='Décor';button.setAttribute('aria-haspopup','dialog');
 panel.id='decor-box';panel.setAttribute('aria-label','Boutique Cigusto Quetigny');
 panel.innerHTML='<figure role="img" aria-label="Illustration de la boutique de Quetigny, comptoir en L, suspensions et rayonnages éclairés"></figure><footer><label>Intensité du fond<input type="range" min="0" max="60" step="5" value="35"></label><button type="button">Fermer</button></footer>';
 document.body.append(panel);document.querySelector('.brand').append(button);
 const range=panel.querySelector('input');
 function shade(){document.body.style.setProperty('--ambiance',range.value/100)}
 try{range.value=localStorage.getItem('quetigny-ambiance')??35}catch{}
 shade();
 range.oninput=()=>{shade();try{localStorage.setItem('quetigny-ambiance',range.value)}catch{}};
 button.onclick=()=>panel.showModal();
 panel.querySelector('button').onclick=()=>panel.close();
 panel.onkeydown=e=>e.stopPropagation();
})();
