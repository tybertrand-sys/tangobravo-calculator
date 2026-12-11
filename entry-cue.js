(()=>{
const fields='.app input:not([type=hidden]),.app select';
const selected=new WeakSet();
function refresh(){
  document.querySelectorAll(fields).forEach(field=>{
    const filled=field.tagName==='SELECT'?selected.has(field)&&field.value!=='':
      field.type==='number'?field.validity.valid&&Number.isFinite(field.valueAsNumber)&&field.valueAsNumber>0:
      field.value.trim()!==''&&field.validity.valid&&(!field.hasAttribute('data-name')||!/^Compound [1-9][0-9]*$/.test(field.value.trim()));
    field.classList.toggle('is-entered',filled);
  });
}
function fieldChange(e){
  if(e.target.tagName==='SELECT') selected.add(e.target);
  refresh();
}
document.addEventListener('input',fieldChange);
document.addEventListener('change',fieldChange);
document.addEventListener('click',e=>{
  if(e.target.closest('#reset')) document.querySelectorAll('.app select').forEach(s=>selected.delete(s));
  if(e.target.closest('#reset,[data-water],#singleBtn,#blendBtn,#addCompound,[data-remove]')) refresh();
});
new MutationObserver(refresh).observe(document.querySelector('#compoundList'),{childList:true});
refresh();
})();