"use strict";
document.querySelectorAll(".map-section").forEach(section=>{
  const readout=section.querySelector(".selection");
  const buttons=[...section.querySelectorAll("[data-country]")];
  const marks=[...section.querySelectorAll(".map-viewport [data-region]")];
  const buttonByRegion=new Map(buttons.map(button=>[button.dataset.country,button]));
  function select(region){
    const selected=buttonByRegion.get(region);
    if(!selected)return;
    readout.querySelector("[data-country-name]").textContent=selected.textContent;
    readout.querySelector("[data-country-value]").textContent=selected.dataset.value;
    readout.querySelector("[data-country-detail]").textContent=selected.dataset.detail;
    buttons.forEach(button=>{
      const active=button===selected;
      button.setAttribute("aria-pressed",String(active));
      button.closest("tr").classList.toggle("selected",active);
    });
    marks.forEach(mark=>mark.classList.toggle("selected",mark.dataset.region===region));
  }
  buttons.forEach(button=>button.addEventListener("click",()=>select(button.dataset.country)));
  section.querySelector(".map-viewport").addEventListener("click",event=>{
    const mark=event.target.closest("[data-region]");
    if(mark)select(mark.dataset.region);
  });
  select(buttons[0].dataset.country);
});

document.getElementById("source-download").addEventListener("click",()=>{
  const source=JSON.parse(document.getElementById("source-records").textContent);
  const url=URL.createObjectURL(new Blob([JSON.stringify(source,null,2)],{type:"application/json"}));
  const link=document.createElement("a");
  link.href=url; link.download="jee-five-country-maps.json"; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
});
