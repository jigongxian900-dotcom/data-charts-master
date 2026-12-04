/* Original optional focus-state helper. No Lieflat source copied. */
(function(root){
  'use strict';
  function createChartFocus(ids){
    let valid=validate(ids),previews=new Map(),pinned=null;
    function validate(values){if(!Array.isArray(values)||Array.from(values).some(x=>typeof x!=='string'||!x.length)||new Set(values).size!==values.length)throw new TypeError('Unique nonempty string IDs required');return new Set(values);}
    function state(){const preview=Array.from(previews.values()).at(-1)||null;return Object.freeze({preview,pinned,active:pinned||preview});}
    function choose(id){if(id!==null&&!valid.has(id))throw new RangeError('Unknown focus ID');return id;}
    return Object.freeze({
      state,
      preview(id,source='default'){if(typeof source!=='string'||!source.length)throw new TypeError('Preview source must be a nonempty string');choose(id);previews.delete(source);if(id!==null)previews.set(source,id);return state();},
      toggle(id){choose(id);if(id===null)throw new TypeError('Pin requires ID');pinned=pinned===id?null:id;return state();},
      clear(){previews.clear();pinned=null;return state();},
      reconcile(ids){const next=validate(ids);valid=next;for(const [source,id] of previews)if(!valid.has(id))previews.delete(source);if(!valid.has(pinned))pinned=null;return state();},
      apply(elements,getIds,dimClass='dim'){
        if(typeof getIds!=='function')throw new TypeError('getIds function required');
        const active=state().active;
        const rows=Array.from(elements,el=>{const keys=getIds(el);if(!Array.isArray(keys)||Array.from(keys).some(k=>!valid.has(k)))throw new RangeError('Mark IDs must be declared');if(!el.classList||typeof el.classList.toggle!=='function')throw new TypeError('Element classList required');return [el,!!active&&!keys.includes(active)];});
        rows.forEach(([el,dim])=>el.classList.toggle(dimClass,dim));return state();
      }
    });
  }
  root.createChartFocus=createChartFocus;
  if(typeof module!=='undefined'&&module.exports)module.exports={createChartFocus};
})(typeof globalThis!=='undefined'?globalThis:this);

