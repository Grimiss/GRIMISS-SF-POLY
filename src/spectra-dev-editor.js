/* SPECTRA-12 Development Edition · movable layout elements.
   Standalone editor: no production changes and no automated persistence. */
window.addEventListener("load",() => {
 "use strict";
 const instrument=document.querySelector("#instrument");
 if(!instrument)return;
 const styles=document.createElement("style");
 styles.textContent=`
 body.sf-dev-mode{cursor:crosshair}
 #sf-dev-toolbar{position:fixed;bottom:10px;right:10px;z-index:2147483640;
   width:270px;max-width:calc(100vw - 20px);padding:11px;box-sizing:border-box;
   background:#111b20;color:#e3e7e5;border:1px solid #56aee1;border-radius:8px;
   box-shadow:0 6px 20px #000b;font:12px/1.35 Arial,sans-serif}
 #sf-dev-toolbar strong{font:800 14px/1.2 Arial,sans-serif;color:#79cbf4}
 #sf-dev-toolbar .sf-dev-tools{display:flex;flex-wrap:wrap;gap:5px;margin:9px 0}
 #sf-dev-toolbar button,#sf-dev-toolbar select{border:1px solid #66818d;background:#23343d;
   color:#e7edf1;border-radius:4px;padding:5px 8px;cursor:pointer;font:12px Arial,sans-serif}
 #sf-dev-toolbar button:disabled{opacity:.45}
 #sf-dev-toolbar select{flex:1}
 #sf-dev-toolbar .sf-dev-tools button{flex:1 1 77px}
 #sf-dev-picker{display:block;width:100%;margin:5px 0 7px;max-width:100%}
 body.sf-dev-mode #instrument #brand .grimiss-brand-art,
 body.sf-dev-mode #instrument #brand .stripes,
 body.sf-dev-mode #instrument #brand .brand-mark{pointer-events:auto!important}
 #sf-dev-toolbar .sf-dev-tools button.active{background:#1c719e;border-color:#70caf6}
 #sf-dev-status{color:#bdc9cd;min-height:31px;overflow-wrap:anywhere}
 #sf-dev-selected{font:700 11px/1.2 monospace;color:#b6dfef;word-break:break-word}
 #sf-dev-outline{position:fixed;z-index:2147483630;box-sizing:border-box;
   border:2px solid #7de8ff;outline:1px dashed #041219;
   pointer-events:none;display:none;background:#5cd9ff16}
 #sf-dev-resize{position:fixed;z-index:2147483638;display:none;
   width:20px;height:20px;box-sizing:border-box;background:#10a9e3;
   border:2px solid #e6fbff;border-radius:4px;cursor:nwse-resize;touch-action:none}
 #sf-dev-toolbar small{display:block;color:#a8b7be}
 body.sf-dev-mode #instrument,body.sf-dev-mode #instrument *{cursor:crosshair!important}
 body.sf-dev-mode #sf-dev-resize{cursor:nwse-resize!important}
 body.sf-dev-mode #instrument *{touch-action:none}
 `;
 document.head.append(styles);
 document.body.classList.add("sf-dev-mode");
 const toolbar=document.createElement("aside");
 toolbar.id="sf-dev-toolbar";
 toolbar.innerHTML=`
 <strong>SPECTRA-12 · DEVELOPMENT</strong>
 <small>Click or select an element, drag to move, use the cyan corner to resize. Text stays its original size.</small>
 <div class="sf-dev-tools">
  <select id="sf-dev-mode" aria-label="Select type"><option value="all">Everything</option><option value="controls">Controls / screens</option><option value="sections">Panels / outlines</option><option value="rails">Blue dividing rails</option><option value="header">Header / logo</option></select><select id="sf-dev-picker" aria-label="Choose specific element" title="Select any element, including overlapping controls"><option value="">Select an element…</option></select>
  <button id="sf-dev-undo">Undo</button>
  <button id="sf-dev-export">Export JSON</button>
  <button id="sf-dev-import">Import JSON</button>
  <button id="sf-dev-reset">Reset</button>
 </div>
 <div id="sf-dev-selected">Nothing selected</div>
 <div id="sf-dev-status">Your layout is local until you export a JSON file.</div>
 <input id="sf-dev-file" type="file" accept=".json,application/json" hidden />
 `;
 document.body.append(toolbar);
 const outline=document.createElement("div");outline.id="sf-dev-outline";document.body.append(outline);
 const resize=document.createElement("div");resize.id="sf-dev-resize";document.body.append(resize);
 const $=id=>document.getElementById(id);
 const status=s=>{$("sf-dev-status").textContent=s};
 const selector=[
  "#instrument > .rail","#instrument .sf-wood-cheek","#instrument #brand",
  "#instrument #brand .grimiss-brand-art","#instrument #brand strong",
  "#instrument #brand .subtitle","#instrument #brand .stripes",
  "#instrument #brand .preset-launch","#instrument #brand .preset-header-nav",
  "#instrument #brand .preset-header-save",
  "#instrument #panel > .section",
  "#instrument .section .fader","#instrument .section .sf-rotary",
  "#instrument .section button","#instrument .section .track6-knob",
  "#instrument .section .hardware","#instrument .section .filter-choice",
  "#instrument .section .osc-wave-stack","#instrument .section .sf-octave-control",
  "#instrument .section .sf-lfo-display","#instrument .section .sf-auto-mini",
  "#instrument .section .arp-monitor","#instrument .section .voice-leds",
  "#instrument .section .sf-combined-voice-box",
  "#instrument .section .sf-combined-circuit-box",
  "#instrument .section .sf-circuit-lane","#instrument .section .sf-circuit-slide-wrap",
  "#instrument .section .sf-circuit-name","#instrument .section .sf-osc-label",
  "#instrument .section .track6-modes","#instrument .section .arp-panel-label",
  "#instrument .section h2","#instrument .wheel-panel","#instrument .wheel",
  "#instrument .octave-panel","#instrument .keyboard"
 ].join(",");
 const elements=[...document.querySelectorAll(selector)];
 const lookup=new Map();
 elements.forEach((element,i)=>{const id="e"+String(i).padStart(3,"0");element.dataset.devId=id;lookup.set(id,element)});
 // Append header motifs after the legacy selector sequence: old JSON eIDs stay stable.
 for(const el of document.querySelectorAll("#instrument #brand .brand-mark")){
  const id="e"+String(lookup.size).padStart(3,"0");el.dataset.devId=id;lookup.set(id,el);elements.push(el);
 }
 let selected=null,gesture=null,history=[];
 let changed=new Map();
 // User's first layout export, built into this edition as the editable baseline.
 // e061 was 2px wide in the export; preserve its x/y but restore a usable 44px fader.
 const originalEdits=[
  ["e014",7,63,38,155],["e019",55,80,235,145],
  ["e015",302,63,38,155],["e033",314,46,30,166],
  ["e032",263,46,30,166],["e027",130.23700233388453,40.18495345643217,99,16],
  ["e056",18,44,46,135.8439115806334],["e057",23,199,36,26],
  ["e060",69,46,44,166],["e061",31,46,44,166],
  ["e070",74,138,45,26],["e068",74,92,45,26],
  ["e069",16,138,45,26],["e067",15,92,45,26],
  ["e066",72,46,45,26],["e065",15,46,45,26],
  ["e064",69,0,45,26],["e063",15,0,45,26],
  ["e062",132,46,44,166],["e000",43,11,1853,61],
  ["e002",350,7,321,48],["e124",191,71.23697322738929,46,60]
 ];
 function mode(){return $("sf-dev-mode").value}
 function validFor(el){
  if(!el)return false;
  const m=mode();
  if(m==="all")return true;
  if(m==="sections")return el.matches(".section");
  if(m==="rails")return el.matches("#instrument > .rail");
  if(m==="header")return el.closest("#brand")!==null || el.matches(".sf-wood-cheek");
  return el.matches(".section .fader,.section .sf-rotary,.section button,.section .track6-knob,.section .hardware,.section .filter-choice,.section .osc-wave-stack,.section .sf-octave-control,.section .sf-lfo-display,.section .sf-auto-mini,.section .arp-monitor,.section .voice-leds,.section .sf-combined-voice-box,.section .sf-combined-circuit-box,.section .sf-circuit-lane,.section .sf-circuit-slide-wrap,.section .sf-circuit-name,.section .sf-osc-label,.section .track6-modes,.section .arp-panel-label,.section h2,.wheel-panel,.wheel,.octave-panel,.keyboard");
 }
 function pick(node){
  for(let n=node;n && n!==instrument;n=n.parentElement)
    if(n.dataset?.devId && validFor(n))return n;
  if(node===instrument && mode()==="all")return instrument;
  return null;
 }
 function label(el){
  if(el.dataset.section)return el.dataset.section+" panel";
  const sec=el.closest(".section");
  const kind=el.dataset.param || el.getAttribute("aria-label") || el.id || (el.matches("button")?el.textContent?.trim().slice(0,24):"") || el.className?.toString()?.split(" ").filter(Boolean).join(" ")||el.tagName;
  return (sec?sec.dataset.section+" / ":"")+String(kind);
 }
 const picker=$("sf-dev-picker");
 for(const [id,el] of lookup){
  const option=document.createElement("option");option.value=id;
  option.textContent=id+" · "+label(el);picker.append(option);
 }
 picker.onchange=()=>{
  const el=lookup.get(picker.value);
  if(!el)return;
  selected=el;refresh();status("Selected "+label(el)+"; drag it or use arrow keys.");
 };
 function refresh(){
  if(!selected || !document.contains(selected)){outline.style.display=resize.style.display="none";return}
  const r=selected.getBoundingClientRect();
  outline.style.display="block";outline.style.left=r.left+"px";outline.style.top=r.top+"px";
  outline.style.width=r.width+"px";outline.style.height=r.height+"px";
  resize.style.display="block";resize.style.left=(r.right-9)+"px";resize.style.top=(r.bottom-9)+"px";
  $("sf-dev-selected").textContent=label(selected)+" · "+Math.round(selected.offsetLeft)+","+Math.round(selected.offsetTop)+" · "+Math.round(selected.offsetWidth)+"×"+Math.round(selected.offsetHeight);
  picker.value=selected.dataset.devId||"";
 }
 function snapshot(el){
  const c=getComputedStyle(el);
  return {x:el.offsetLeft,y:el.offsetTop,w:el.offsetWidth,h:el.offsetHeight,position:c.position};
 }
 function apply(el,d){
  if(!el||!d)return;
  // Direct dimensions, not CSS transform: text and controls retain natural fonts.
  // A number of buttons previously lived in CSS grid cells; a layout JSON
  // x/y must refer to the parent directly rather than offset a grid cell.
  el.style.setProperty("position","absolute","important");
  for(const [k,v] of [["left",d.x],["top",d.y],["width",d.w],["height",d.h]]){
   if(Number.isFinite(v))el.style.setProperty(k,Math.max(k==="width"||k==="height"?2:-1000,Math.min(4000,v))+"px","important");
  }
  changed.set(el.dataset.devId,{x:d.x,y:d.y,w:d.w,h:d.h,position:d.position});
 }
 // The editor always starts with the submitted JSON, not the old layout.
 for(const [id,x,y,w,h] of originalEdits){
  const el=lookup.get(id);if(!el)continue;
  const old=snapshot(el);
  // Brand width is responsive and must not overflow narrower screens.
  const safeW=id==="e000"?Math.min(w,Math.max(300,instrument.offsetWidth-x-40)):w;
  apply(el,{x,y,w:safeW,h,position:"absolute"});
 }
 function start(el,kind,e){
  if(!el)return;
  selected=el;refresh();
  const origin=snapshot(el);
  const old=changed.has(el.dataset.devId)?{...changed.get(el.dataset.devId)}:null;
  history.push({id:el.dataset.devId,before:old});
  if(history.length>100)history.shift();
  const r=instrument.getBoundingClientRect();
  const zoom=Number.parseFloat(getComputedStyle(instrument).zoom)||r.width/instrument.offsetWidth||1;
  gesture={el,kind,x:e.clientX,y:e.clientY,origin,zoom};
  status(kind==="size"?"Resizing "+label(el):"Moving "+label(el));
  e.preventDefault();e.stopPropagation();
 }
 instrument.addEventListener("pointerdown",e=>{
  if(e.button!==0 && e.pointerType==="mouse")return;
  const el=pick(e.target);
  if(!el){selected=null;refresh();return}
  start(el,"move",e);
 },true);
 resize.addEventListener("pointerdown",e=>{if(selected)start(selected,"size",e)},true);
 document.addEventListener("pointermove",e=>{
  if(!gesture)return;
  e.preventDefault();
  const g=gesture,dx=(e.clientX-g.x)/g.zoom,dy=(e.clientY-g.y)/g.zoom;
  const result={...g.origin};
  if(g.kind==="size"){result.w=Math.max(16,g.origin.w+dx);result.h=Math.max(12,g.origin.h+dy)}
  else{result.x=g.origin.x+dx;result.y=g.origin.y+dy}
  apply(g.el,result);refresh();
 },true);
 for(const type of ["pointerup","pointercancel"])document.addEventListener(type,()=>{gesture=null},true);
 // The instrument's responsive layout can recalculate its panel locations on
 // orientation changes; reapply all user choices after that calculation.
 window.addEventListener("resize",()=>requestAnimationFrame(()=>{
  for(const [id,d] of [...changed]){
   const el=lookup.get(id);
   if(el)apply(el,d);
  }
  refresh();
 }));
 $("sf-dev-mode").onchange=()=>{selected=null;refresh();status("Selection mode: "+$("sf-dev-mode").selectedOptions[0].textContent)};
 $("sf-dev-undo").onclick=()=>{
  const entry=history.pop();if(!entry)return;
  const el=lookup.get(entry.id);if(!el)return;
  if(entry.before){apply(el,entry.before)}
  else{["left","top","width","height","position"].forEach(p=>el.style.removeProperty(p));changed.delete(entry.id)}
  selected=el;refresh();status("Undid last edit");
 };
 document.addEventListener("keydown",e=>{
  if(!selected || !["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;
  if(e.target.closest("#sf-dev-toolbar"))return;
  e.preventDefault();
  const d=snapshot(selected),step=e.shiftKey?10:1;
  d.x+=(e.key==="ArrowLeft"?-step:e.key==="ArrowRight"?step:0);
  d.y+=(e.key==="ArrowUp"?-step:e.key==="ArrowDown"?step:0);
  apply(selected,d);refresh();
 },true);
 $("sf-dev-export").onclick=()=>{
  const data={schema:"spectra12-layout-v1",model:"SPECTRA-12",
    coordinates:"logical pixels relative to element offset parent",created:new Date().toISOString(),
    elements:[...changed].map(([id,v])=>({id,name:label(lookup.get(id)),...v}))};
  const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");a.href=url;a.download="spectra-12-layout.json";document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
  status("Exported "+data.elements.length+" layout changes. Send this JSON back for final production layout.");
 };
 $("sf-dev-import").onclick=()=>$("sf-dev-file").click();
 $("sf-dev-file").onchange=async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{
   const data=JSON.parse(await file.text());
   if(data.schema!=="spectra12-layout-v1"||!Array.isArray(data.elements)||data.elements.length>600)throw Error("Invalid SPECTRA layout JSON");
   let n=0;
   for(const entry of data.elements){
    const el=lookup.get(entry.id);if(!el)continue;
    if(!["x","y","w","h"].every(k=>Number.isFinite(entry[k])&&Math.abs(entry[k])<5000))continue;
    apply(el,entry);n++;
   }
   refresh();status("Imported "+n+" layout changes. Export again when ready.");
  }catch(err){status("Import failed: "+err.message)}
  e.target.value="";
 };
 $("sf-dev-reset").onclick=()=>{
  if(confirm("Reset all unsaved layout changes and reload the Development Edition?"))location.reload();
 };
 status("Loaded your 22 layout changes · "+elements.length+" elements selectable. You can now select overlapping controls from the dropdown.");
},{once:true});
