var form=document.getElementById('cform');
if(form)form.addEventListener('submit',function(e){
  e.preventDefault();
  var f=e.target,n=f.nombre.value.trim(),c=f.correo.value.trim(),m=f.mensaje.value.trim();
  var body=m+'\n\nNombre: '+n+'\nCorreo: '+c;
  location.href='mailto:iach.elbuenpastor@gmail.com?subject='+encodeURIComponent('Consulta desde la web de la iglesia')+'&body='+encodeURIComponent(body);
});
document.getElementById('anio').textContent=new Date().getFullYear();
var copiar=document.getElementById('copiar');
if(copiar)copiar.addEventListener('click',function(){
  var d='iach.elbuenpastor@gmail.com',o=document.getElementById('estado');
  function no(){o.textContent='No se pudo copiar. La dirección es '+d;}
  if(!navigator.clipboard)return no();
  navigator.clipboard.writeText(d).then(function(){o.textContent='Dirección copiada: '+d;},no);
});

(function(){
  // Próxima reunión según la hora de Chile. 0 = domingo, 6 = sábado.
  var horario=[{dia:6,h:18,m:30,n:'Reunión de jóvenes',d:'sábado'},{dia:0,h:10,m:0,n:'Culto general',d:'domingo'}];
  try{
    var p={};
    new Intl.DateTimeFormat('en-US',{timeZone:'America/Santiago',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
      .formatToParts(new Date()).forEach(function(x){p[x.type]=x.value;});
    var hoy=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday),ahora=hoy*1440+ +p.hour*60+ +p.minute;
    var sig=horario.map(function(r){return {r:r,f:(r.dia*1440+r.h*60+r.m-ahora+10080)%10080};}).sort(function(a,b){return a.f-b.f;})[0].r;
    var falta=(sig.dia-hoy+7)%7,cuando=falta===0?'hoy':falta===1?'mañana':'el '+sig.d;
    var el=document.getElementById('proxima');
    if(!el)return;
    el.textContent=sig.n+' '+cuando+' a las '+sig.h+':'+(sig.m<10?'0':'')+sig.m;
    el.hidden=false;
  }catch(e){}
})();

(function(){
  var b=document.getElementById('menu'),n=document.getElementById('nav');
  function poner(abierto){n.classList.toggle('open',abierto);b.setAttribute('aria-expanded',abierto);b.textContent=abierto?'Cerrar':'Menú';}
  b.addEventListener('click',function(){poner(!n.classList.contains('open'));});
  n.addEventListener('click',function(e){if(e.target.tagName==='A')poner(false);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')poner(false);});
  var c=document.getElementById('compartir');
  if(c&&navigator.share){
    c.hidden=false;
    c.addEventListener('click',function(){
      var d={title:document.title,text:'Te invito a la Iglesia Anglicana El Buen Pastor, en Temuco. Culto general los domingos a las 10:00.'};
      if(location.protocol.indexOf('http')===0)d.url=location.href;
      navigator.share(d).catch(function(){});
    });
  }
})();

(function(){
  if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  var els=document.querySelectorAll('section h1,section h2,section .lead,.time,#nosotros p,.stmt,.faith .wrap>p:not(.stmt),.trin div,.sola,.creed,.mins>div,.contact .grid>div');
  var io=new IntersectionObserver(function(es){
    var n=0;
    es.forEach(function(e){
      if(!e.isIntersecting)return;
      e.target.style.setProperty('--espera',(n++*0.1)+'s');
      e.target.classList.add('visto');
      io.unobserve(e.target);
    });
  });
  els.forEach(function(x){x.classList.add('ver');io.observe(x);});
})();

(function(){
  var barra=document.getElementById('avance');
  function avanzar(){
    var total=document.documentElement.scrollHeight-innerHeight;
    barra.style.transform='scaleX('+(total>0?Math.min(1,scrollY/total):0)+')';
  }
  addEventListener('scroll',avanzar,{passive:true});addEventListener('resize',avanzar);avanzar();
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  var caja=document.getElementById('luces');
  if(!caja)return;
  for(var k=0;k<18;k++){
    var i=document.createElement('i');
    i.style.left=(Math.random()*100)+'%';
    i.style.setProperty('--t',(7+Math.random()*8)+'s');
    i.style.setProperty('--d',(-Math.random()*12)+'s');
    caja.appendChild(i);
  }
})();
// Onda al tocar botones y tarjetas
document.addEventListener('pointerdown',function(e){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  var t=e.target.closest('.btn,.dock a,.time');if(!t)return;
  var r=t.getBoundingClientRect(),d=Math.max(r.width,r.height)*2,o=document.createElement('span');
  o.className='onda';
  o.style.width=o.style.height=d+'px';
  o.style.left=(e.clientX-r.left-d/2)+'px';
  o.style.top=(e.clientY-r.top-d/2)+'px';
  t.appendChild(o);
  setTimeout(function(){o.remove();},650);
});
