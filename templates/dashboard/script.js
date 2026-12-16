'use strict';
/* Dashboard demo: dati in localStorage, nessuna libreria. */
const KEY = 'rednixer-dashboard-demo-v1';
const STATI = { attesa:'In attesa', confermata:'Confermata', completata:'Completata', annullata:'Annullata', noshow:'No-show' };
const METODI = { contanti:'Contanti', carta:'Carta', bonifico:'Bonifico' };
const GIORNI = ['Dom','Lun','Mar','Mer','Gio','Ven','Sab'];
let state = null;
let view = 'panoramica';
let bookingMode = 'lista';        // lista | calendario
let bookingRange = 'settimana';   // giorno | settimana | mese (lista)
let calCursor = startOfMonth(new Date());
let selectedClient = null;
let filters = { q:'', stato:'', clientQ:'', payQ:'' };

function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,8); }
function pad(n){ return String(n).padStart(2,'0'); }
function iso(d){ return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
function todayIso(){ return iso(new Date()); }
function addDays(d,n){ const x=new Date(d); x.setDate(x.getDate()+n); return x; }
function startOfMonth(d){ return new Date(d.getFullYear(), d.getMonth(), 1); }
function parseIso(s){ const p=s.split('-').map(Number); return new Date(p[0],p[1]-1,p[2]); }
function fmtDate(s){ return parseIso(s).toLocaleDateString('it-IT',{weekday:'short',day:'numeric',month:'short'}); }
function fmtDateLong(s){ return parseIso(s).toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long',year:'numeric'}); }
function money(n){ return Number(n||0).toLocaleString('it-IT',{style:'currency',currency:'EUR'}); }
function esc(s){ return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function mins(t){ const p=String(t||'0:0').split(':').map(Number); return p[0]*60+(p[1]||0); }
function endTime(b){ const e=mins(b.ora)+Number(b.durata||0); return pad(Math.floor(e/60)%24)+':'+pad(e%60); }
function client(id){ return state.clients.find(c=>c.id===id); }
function service(id){ return state.services.find(s=>s.id===id); }
function clientName(id){ const c=client(id); return c?c.nome:'Cliente eliminato'; }
function serviceName(id){ const s=service(id); return s?s.nome:'Servizio eliminato'; }

function seed(){
  const t=new Date(); const D=n=>iso(addDays(t,n));
  const clients=[
    ['Giulia Romano','333 1234567','giulia.romano@esempio.it','Preferisce il pomeriggio. Allergia al nichel.'],
    ['Marco Bianchi','347 7654321','marco.bianchi@esempio.it','Cliente dal 2023, paga sempre con carta.'],
    ['Sara Conti','320 5558899','sara.conti@esempio.it',''],
    ['Luca Ferri','389 1112233','','Chiede sempre lo stesso operatore.'],
    ['Anna Moretti','340 9988776','anna.moretti@esempio.it','Compleanno a maggio: proporre pacchetto.'],
    ['Paolo Ricci','366 4445566','paolo.ricci@esempio.it',''],
    ['Elena Greco','328 7778899','elena.greco@esempio.it','Arriva in bici, lasciarle 5 minuti di margine.'],
    ['Davide Serra','351 2223344','','Nuovo cliente da Instagram.']
  ].map((c,i)=>({id:'c'+(i+1),nome:c[0],telefono:c[1],email:c[2],note:c[3]}));
  const services=[
    ['Taglio e piega',60,35],['Colore completo',120,65],['Trattamento viso',50,45],
    ['Manicure semipermanente',45,30],['Massaggio rilassante',60,50],['Consulenza gratuita',20,0]
  ].map((s,i)=>({id:'s'+(i+1),nome:s[0],durata:s[1],prezzo:s[2],attivo:true}));
  const B=(off,ora,ci,si,stato,note)=>({id:uid()+off+ora,clienteId:'c'+ci,servizioId:'s'+si,data:D(off),ora,durata:services[si-1].durata,stato,note:note||''});
  const bookings=[
    B(-6,'10:00',1,1,'completata'),B(-5,'11:30',2,3,'completata'),B(-4,'09:30',3,4,'completata'),
    B(-3,'15:00',5,2,'completata'),B(-2,'17:00',4,5,'noshow'),B(-1,'10:30',7,1,'completata'),
    B(0,'09:30',1,3,'confermata'),B(0,'11:00',6,1,'confermata'),B(0,'15:30',8,6,'attesa','Prima visita'),
    B(0,'17:00',3,4,'attesa'),B(1,'10:00',2,2,'confermata'),B(1,'16:00',5,5,'attesa'),
    B(2,'09:00',7,4,'confermata'),B(3,'12:00',4,1,'confermata'),B(5,'18:00',1,2,'attesa'),
    B(7,'10:30',6,3,'confermata'),B(9,'15:00',3,1,'attesa')
  ];
  const payFor=(b,metodo)=>({id:uid()+'p'+b.id,clienteId:b.clienteId,prenotazioneId:b.id,importo:servicePrice(services,b.servizioId),metodo,data:b.data,nota:serviceNameSeed(services,b.servizioId)});
  function servicePrice(sv,id){ const s=sv.find(x=>x.id===id); return s?s.prezzo:0; }
  function serviceNameSeed(sv,id){ const s=sv.find(x=>x.id===id); return s?s.nome:''; }
  const payments=bookings.filter(b=>b.stato==='completata').map((b,i)=>payFor(b,['carta','contanti','carta','bonifico','carta'][i%5]));
  payments.push({id:uid()+'px',clienteId:'c2',prenotazioneId:'',importo:20,metodo:'contanti',data:D(-2),nota:'Acconto pacchetto'});
  return {
    settings:{nome:'Centro Estetico Aurora',apertura:'09:00',chiusura:'19:00',giorniChiusi:[0],slot:30,anticipoOre:2},
    clients,services,bookings,payments
  };
}
function load(){
  try{ const raw=localStorage.getItem(KEY); if(raw){ state=JSON.parse(raw); return; } }catch(e){}
  state=seed(); save();
}
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(state)); }catch(e){} }
function toast(msg){ const el=document.getElementById('toast'); el.textContent=msg; el.hidden=false; clearTimeout(toast.t); toast.t=setTimeout(()=>{el.hidden=true;},2800); }
function sortedBookings(list){ return [...list].sort((a,b)=>(a.data+a.ora).localeCompare(b.data+b.ora)); }
function activeBookings(){ return state.bookings.filter(b=>b.stato!=='annullata'); }

/* ---------- Rendering ---------- */
function render(){
  document.getElementById('brand-name').textContent=state.settings.nome||'La mia attività';
  document.title=(state.settings.nome||'Dashboard')+' — Dashboard prenotazioni';
  const pending=state.bookings.filter(b=>b.stato==='attesa'&&b.data>=todayIso()).length;
  document.getElementById('nav-pending').textContent=pending?String(pending):'';
  document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
  const main=document.getElementById('main');
  if(view==='panoramica') main.innerHTML=viewPanoramica();
  else if(view==='prenotazioni') main.innerHTML=viewPrenotazioni();
  else if(view==='clienti') main.innerHTML=selectedClient?viewClienteDettaglio(selectedClient):viewClienti();
  else if(view==='servizi') main.innerHTML=viewServizi();
  else if(view==='pagamenti') main.innerHTML=viewPagamenti();
  else main.innerHTML=viewImpostazioni();
  bindView();
}

const ICONS={
  chat:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Zm0 16.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-2.7.7.7-2.6-.2-.3A7.2 7.2 0 1 1 12 19.2Zm3.9-5.4c-.2-.1-1.3-.6-1.5-.7-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.2-2.8c-.2-.4.2-.4.6-1.2a.5.5 0 0 0 0-.5L9.4 8c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.9.9-1.1 2.2-.2 3.9a11.4 11.4 0 0 0 4.4 3.9c1.6.7 2.3.8 3.1.6.5-.1 1.3-.5 1.5-1 .2-.6.2-1 .1-1.1 0-.1-.1-.2-.3-.3Z"/></svg>',
  mail:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm9 7.4L4.2 7h15.6L12 12.4Z"/></svg>',
  phone:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3h3l1.5 4.5-2 1.7a13.4 13.4 0 0 0 5.7 5.7l1.7-2L21 14.4v3A2.6 2.6 0 0 1 18.2 20 16.8 16.8 0 0 1 4 5.8 2.6 2.6 0 0 1 6.6 3Z"/></svg>',
  pencil:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4.5L20 8.5a2.1 2.1 0 0 0-3-3L5.5 17 4 20Zm2.2-1.6.8-2.2 8.7-8.7 1.4 1.4-8.7 8.7-2.2.8Z"/></svg>',
  trash:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 12H7L6 9Zm4 2v8h2v-8h-2Zm4 0v8h2v-8h-2Z"/></svg>',
  check:'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 16.2-4-4L4 13.7l5.5 5.5L20 8.7 18.5 7.2l-9 9Z"/></svg>'
};
function head(title,sub,actions){
  return '<div class="page-head"><div><h1>'+esc(title)+'</h1>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</div><div class="actions">'+(actions||'')+'</div></div>';
}
function reminderLinks(b){
  const c=client(b.clienteId); if(!c) return '';
  const testo='Ciao '+c.nome.split(' ')[0]+', ti ricordo l’appuntamento di '+fmtDate(b.data)+' alle '+b.ora+' per '+serviceName(b.servizioId)+' da '+state.settings.nome+'. A presto!';
  let out='';
  const tel=(c.telefono||'').replace(/[^0-9]/g,'');
  if(tel) out+='<a class="btn small ghost whatsapp" target="_blank" rel="noopener" href="https://wa.me/'+(tel.startsWith('39')?tel:'39'+tel)+'?text='+encodeURIComponent(testo)+'">'+ICONS.chat+'WhatsApp</a>';
  if(c.email) out+='<a class="btn small ghost" href="mailto:'+esc(c.email)+'?subject='+encodeURIComponent('Promemoria appuntamento')+'&body='+encodeURIComponent(testo)+'">'+ICONS.mail+'Email</a>';
  return out;
}
function bookingRow(b,showDate){
  const s=service(b.servizioId);
  return '<article class="booking"><div class="booking-time">'+esc(b.ora)+'<small>'+(showDate?esc(fmtDate(b.data)):'fino alle '+endTime(b))+'</small></div>'+
    '<div><h3>'+esc(clientName(b.clienteId))+'</h3><p>'+esc(serviceName(b.servizioId))+' · '+b.durata+' min'+(s?' · '+money(s.prezzo):'')+'</p>'+
    '<p class="status '+b.stato+'">'+STATI[b.stato]+'</p>'+(b.note?'<p>'+esc(b.note)+'</p>':'')+'</div>'+
    '<div class="row-actions">'+
      (b.stato==='attesa'?'<button class="btn small primary" data-act="stato" data-id="'+b.id+'" data-stato="confermata">'+ICONS.check+'Conferma</button>':'')+
      (b.stato==='confermata'?'<button class="btn small primary" data-act="stato" data-id="'+b.id+'" data-stato="completata">'+ICONS.check+'Completa</button>':'')+
      reminderLinks(b)+
      '<button class="btn small ghost edit" data-act="edit-booking" data-id="'+b.id+'">'+ICONS.pencil+'Modifica</button>'+
      '<button class="btn small delete" data-act="del-booking" data-id="'+b.id+'" aria-label="Elimina prenotazione">'+ICONS.trash+'Elimina</button>'+
    '</div></article>';
}
function viewPanoramica(){
  const today=todayIso(), month=today.slice(0,7);
  const oggi=sortedBookings(activeBookings().filter(b=>b.data===today&&b.stato!=='noshow'));
  const attesa=state.bookings.filter(b=>b.stato==='attesa'&&b.data>=today);
  const incassoMese=state.payments.filter(p=>p.data.startsWith(month)).reduce((a,p)=>a+Number(p.importo),0);
  const prossimi=sortedBookings(activeBookings().filter(b=>(b.data>today||(b.data===today))&&['attesa','confermata'].includes(b.stato))).slice(0,6);
  const days=[...Array(7)].map((_,i)=>addDays(new Date(),i-6));
  const sums=days.map(d=>state.payments.filter(p=>p.data===iso(d)).reduce((a,p)=>a+Number(p.importo),0));
  const counts=days.map(d=>activeBookings().filter(b=>b.data===iso(d)&&b.stato!=='noshow').length);
  const max=Math.max(...sums,1);
  const chart=days.map((d,i)=>'<div class="bar-col"><div class="bar-wrap"><div class="bar" style="height:'+Math.max(4,Math.round(sums[i]/max*130))+'px" title="'+money(sums[i])+'"></div></div><b>'+money(sums[i])+'</b><small>'+GIORNI[d.getDay()]+' '+d.getDate()+'<br>'+counts[i]+' app.</small></div>').join('');
  return head('Panoramica',fmtDateLong(today)+' · '+state.settings.nome,
      '<button class="btn primary" data-act="new-booking">+ Nuova prenotazione</button><button class="btn" data-act="new-client">+ Nuovo cliente</button>')+
    '<section class="grid-stats">'+
      '<div class="stat"><span>Appuntamenti oggi</span><strong>'+oggi.length+'</strong><small>'+oggi.filter(b=>b.stato==='completata').length+' completati</small></div>'+
      '<div class="stat"><span>In attesa di conferma</span><strong>'+attesa.length+'</strong><small>da oggi in poi</small></div>'+
      '<div class="stat"><span>Clienti totali</span><strong>'+state.clients.length+'</strong><small>schede in archivio</small></div>'+
      '<div class="stat"><span>Incasso del mese</span><strong>'+money(incassoMese)+'</strong><small>'+state.payments.filter(p=>p.data.startsWith(month)).length+' pagamenti</small></div>'+
    '</section>'+
    '<div class="two-col"><section class="panel"><h2>Prossimi appuntamenti</h2>'+
      (prossimi.length?'<div class="booking-list">'+prossimi.map(b=>bookingRow(b,true)).join('')+'</div>':'<p class="empty">Nessun appuntamento in programma.</p>')+
      '</section><div class="stack"><section class="panel"><h2>Incassi ultimi 7 giorni</h2><div class="chart">'+chart+'</div></section>'+
      '<section class="panel"><h2>Azioni rapide</h2><div class="actions">'+
      '<button class="btn" data-act="goto" data-view="prenotazioni">Vedi calendario</button>'+
      '<button class="btn" data-act="new-payment">Registra pagamento</button>'+
      '<button class="btn" data-act="export-csv">Esporta pagamenti CSV</button></div></section></div></div>';
}
function rangeBookings(){
  const today=new Date(), t=iso(today);
  let list=activeBookings().concat(state.bookings.filter(b=>b.stato==='annullata'));
  if(bookingRange==='giorno') list=list.filter(b=>b.data===t);
  else if(bookingRange==='settimana') list=list.filter(b=>b.data>=t&&b.data<=iso(addDays(today,6)));
  else list=list.filter(b=>b.data.startsWith(t.slice(0,7)));
  if(filters.stato) list=list.filter(b=>b.stato===filters.stato);
  if(filters.q){ const q=filters.q.toLowerCase(); list=list.filter(b=>(clientName(b.clienteId)+' '+serviceName(b.servizioId)).toLowerCase().includes(q)); }
  return sortedBookings(list);
}
function viewPrenotazioni(){
  let body='';
  if(bookingMode==='calendario'){
    const y=calCursor.getFullYear(), m=calCursor.getMonth();
    const first=new Date(y,m,1); const start=addDays(first,-((first.getDay()+6)%7));
    let cells=['Lun','Mar','Mer','Gio','Ven','Sab','Dom'].map(d=>'<div class="cal-dow">'+d+'</div>').join('');
    for(let i=0;i<42;i++){
      const d=addDays(start,i), ds=iso(d);
      const items=sortedBookings(activeBookings().filter(b=>b.data===ds&&b.stato!=='noshow'));
      cells+='<button type="button" class="cal-day'+(d.getMonth()!==m?' out':'')+(ds===todayIso()?' today':'')+'" data-act="cal-day" data-date="'+ds+'"><b>'+d.getDate()+'</b>'+
        items.slice(0,3).map(b=>'<span class="cal-item">'+esc(b.ora)+' '+esc(clientName(b.clienteId).split(' ')[0])+'</span>').join('')+
        (items.length>3?'<span class="cal-more">+'+(items.length-3)+' altri</span>':'')+'</button>';
    }
    body='<section class="panel"><div class="cal-head"><button class="btn small" data-act="cal-prev" aria-label="Mese precedente">←</button><h2>'+
      esc(calCursor.toLocaleDateString('it-IT',{month:'long',year:'numeric'}))+'</h2><button class="btn small" data-act="cal-next" aria-label="Mese successivo">→</button></div>'+
      '<div class="calendar">'+cells+'</div><p class="muted">Tocca un giorno per creare una prenotazione in quella data.</p></section>';
  }else{
    const list=rangeBookings();
    body='<div class="toolbar"><input type="search" id="f-q" placeholder="Cerca cliente o servizio…" value="'+esc(filters.q)+'">'+
      '<select id="f-stato"><option value="">Tutti gli stati</option>'+Object.entries(STATI).map(([k,v])=>'<option value="'+k+'"'+(filters.stato===k?' selected':'')+'>'+v+'</option>').join('')+'</select></div>'+
      '<section class="panel">'+(list.length?'<div class="booking-list">'+list.map(b=>bookingRow(b,true)).join('')+'</div>':'<p class="empty">Nessuna prenotazione in questo periodo.</p>')+'</section>';
  }
  return head('Prenotazioni','Gestisci appuntamenti, conferme e promemoria.',
    '<button class="btn primary" data-act="new-booking">+ Nuova prenotazione</button>')+
    '<div class="toolbar"><span class="seg"><button data-act="mode" data-mode="lista" class="'+(bookingMode==='lista'?'active':'')+'">Elenco</button><button data-act="mode" data-mode="calendario" class="'+(bookingMode==='calendario'?'active':'')+'">Calendario</button></span>'+
    (bookingMode==='lista'?'<span class="seg">'+['giorno','settimana','mese'].map(r=>'<button data-act="range" data-range="'+r+'" class="'+(bookingRange===r?'active':'')+'">'+r[0].toUpperCase()+r.slice(1)+'</button>').join('')+'</span>':'')+'</div>'+body;
}

function clientStats(id){
  const bs=state.bookings.filter(b=>b.clienteId===id);
  const visite=bs.filter(b=>b.stato==='completata').length;
  const spesa=state.payments.filter(p=>p.clienteId===id).reduce((a,p)=>a+Number(p.importo),0);
  const prossima=sortedBookings(bs.filter(b=>b.data>=todayIso()&&['attesa','confermata'].includes(b.stato)))[0];
  return {visite,spesa,prossima,storico:sortedBookings(bs).reverse()};
}
function viewClienti(){
  const q=filters.clientQ.toLowerCase();
  const list=state.clients.filter(c=>(c.nome+' '+c.telefono+' '+c.email).toLowerCase().includes(q))
    .sort((a,b)=>a.nome.localeCompare(b.nome,'it'));
  const rows=list.map(c=>{ const st=clientStats(c.id);
    return '<tr><td data-label="Cliente"><button class="name-btn" data-act="open-client" data-id="'+c.id+'">'+esc(c.nome)+'</button></td>'+
    '<td data-label="Telefono">'+esc(c.telefono||'—')+'</td><td data-label="Visite">'+st.visite+'</td><td data-label="Spesa totale">'+money(st.spesa)+'</td>'+
    '<td data-label="Prossimo appuntamento">'+(st.prossima?esc(fmtDate(st.prossima.data))+' '+esc(st.prossima.ora):'—')+'</td>'+
    '<td class="no-label"><div class="row-actions"><button class="btn small ghost edit" data-act="edit-client" data-id="'+c.id+'">'+ICONS.pencil+'Modifica</button><button class="btn small delete" data-act="del-client" data-id="'+c.id+'" aria-label="Elimina cliente">'+ICONS.trash+'Elimina</button></div></td></tr>';
  }).join('');
  return head('Clienti',state.clients.length+' schede in archivio.','<button class="btn primary" data-act="new-client">+ Nuovo cliente</button>')+
    '<div class="toolbar"><input type="search" id="f-client" placeholder="Cerca per nome, telefono o email…" value="'+esc(filters.clientQ)+'"></div>'+
    '<section class="panel">'+(list.length?'<table><thead><tr><th>Cliente</th><th>Telefono</th><th>Visite</th><th>Spesa</th><th>Prossimo</th><th></th></tr></thead><tbody>'+rows+'</tbody></table>':'<p class="empty">Nessun cliente trovato.</p>')+'</section>';
}
function viewClienteDettaglio(id){
  const c=client(id); if(!c){ selectedClient=null; return viewClienti(); }
  const st=clientStats(id);
  const tel=(c.telefono||'').replace(/[^0-9]/g,'');
  return head(c.nome,'Scheda cliente','<button class="btn" data-act="back-clients">← Tutti i clienti</button><button class="btn primary" data-act="new-booking-client" data-id="'+c.id+'">+ Prenotazione</button>')+
    '<section class="panel"><div class="detail-head"><div>'+
      '<p><strong>Telefono:</strong> '+esc(c.telefono||'—')+'<br><strong>Email:</strong> '+esc(c.email||'—')+'</p>'+
      (c.note?'<p><strong>Note:</strong> '+esc(c.note)+'</p>':'')+
      '<div class="contact-links">'+
        (c.telefono?'<a class="btn small ghost" href="tel:'+esc(c.telefono.replace(/\s/g,''))+'">'+ICONS.phone+'Chiama</a>':'')+
        (tel?'<a class="btn small ghost whatsapp" target="_blank" rel="noopener" href="https://wa.me/'+(tel.startsWith('39')?tel:'39'+tel)+'">'+ICONS.chat+'WhatsApp</a>':'')+
        (c.email?'<a class="btn small ghost" href="mailto:'+esc(c.email)+'">'+ICONS.mail+'Email</a>':'')+
      '</div></div><div class="row-actions"><button class="btn ghost edit" data-act="edit-client" data-id="'+c.id+'">'+ICONS.pencil+'Modifica</button><button class="btn delete" data-act="del-client" data-id="'+c.id+'">'+ICONS.trash+'Elimina</button></div></div>'+
      '<div class="kv"><div><span>Visite completate</span><strong>'+st.visite+'</strong></div><div><span>Spesa totale</span><strong>'+money(st.spesa)+'</strong></div><div><span>Prenotazioni</span><strong>'+st.storico.length+'</strong></div></div>'+
      '<h2>Storico prenotazioni</h2>'+(st.storico.length?'<div class="booking-list">'+st.storico.map(b=>bookingRow(b,true)).join('')+'</div>':'<p class="empty">Nessuna prenotazione per questo cliente.</p>')+
    '</section>';
}
function viewServizi(){
  const rows=state.services.map(s=>{
    const n=state.bookings.filter(b=>b.servizioId===s.id).length;
    return '<tr><td data-label="Servizio"><strong>'+esc(s.nome)+'</strong></td><td data-label="Durata">'+s.durata+' min</td><td data-label="Prezzo">'+money(s.prezzo)+'</td>'+
    '<td data-label="Stato">'+(s.attivo?'<span class="status completata">Attivo</span>':'<span class="status annullata">Disattivato</span>')+'</td><td data-label="Prenotazioni">'+n+'</td>'+
    '<td class="no-label"><div class="row-actions"><button class="btn small ghost edit" data-act="edit-service" data-id="'+s.id+'">'+ICONS.pencil+'Modifica</button><button class="btn small delete" data-act="del-service" data-id="'+s.id+'" aria-label="Elimina servizio">'+ICONS.trash+'Elimina</button></div></td></tr>';
  }).join('');
  return head('Servizi','Listino usato nelle prenotazioni e nei pagamenti.','<button class="btn primary" data-act="new-service">+ Nuovo servizio</button>')+
    '<section class="panel"><table><thead><tr><th>Servizio</th><th>Durata</th><th>Prezzo</th><th>Stato</th><th>Prenotazioni</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></section>';
}
function viewPagamenti(){
  const today=todayIso(), month=today.slice(0,7);
  const q=filters.payQ.toLowerCase();
  const list=[...state.payments].sort((a,b)=>(b.data).localeCompare(a.data))
    .filter(p=>(clientName(p.clienteId)+' '+p.nota+' '+METODI[p.metodo]).toLowerCase().includes(q));
  const totOggi=state.payments.filter(p=>p.data===today).reduce((a,p)=>a+Number(p.importo),0);
  const totMese=state.payments.filter(p=>p.data.startsWith(month)).reduce((a,p)=>a+Number(p.importo),0);
  const rows=list.map(p=>'<tr><td data-label="Data">'+esc(fmtDate(p.data))+'</td><td data-label="Cliente">'+esc(clientName(p.clienteId))+'</td>'+
    '<td data-label="Nota">'+esc(p.nota||'—')+'</td><td data-label="Metodo">'+METODI[p.metodo]+'</td><td data-label="Importo"><strong>'+money(p.importo)+'</strong></td>'+
    '<td class="no-label"><div class="row-actions"><button class="btn small delete" data-act="del-payment" data-id="'+p.id+'" aria-label="Elimina pagamento">'+ICONS.trash+'Elimina</button></div></td></tr>').join('');
  return head('Pagamenti','Incassi registrati e export per la contabilità.',
    '<button class="btn" data-act="export-csv">Esporta CSV</button><button class="btn primary" data-act="new-payment">+ Registra pagamento</button>')+
    '<section class="grid-stats"><div class="stat"><span>Incasso oggi</span><strong>'+money(totOggi)+'</strong></div>'+
    '<div class="stat"><span>Incasso del mese</span><strong>'+money(totMese)+'</strong></div>'+
    '<div class="stat"><span>Pagamenti totali</span><strong>'+state.payments.length+'</strong></div>'+
    '<div class="stat"><span>Media pagamento</span><strong>'+money(state.payments.length?state.payments.reduce((a,p)=>a+Number(p.importo),0)/state.payments.length:0)+'</strong></div></section>'+
    '<div class="toolbar"><input type="search" id="f-pay" placeholder="Cerca cliente, nota o metodo…" value="'+esc(filters.payQ)+'"></div>'+
    '<section class="panel">'+(list.length?'<table><thead><tr><th>Data</th><th>Cliente</th><th>Nota</th><th>Metodo</th><th>Importo</th><th></th></tr></thead><tbody>'+rows+'</tbody></table>':'<p class="empty">Nessun pagamento trovato.</p>')+'</section>';
}
function viewImpostazioni(){
  const s=state.settings;
  const days=[1,2,3,4,5,6,0].map(d=>'<label class="day-check">'+GIORNI[d]+'<input type="checkbox" name="chiuso" value="'+d+'"'+(s.giorniChiusi.includes(d)?' checked':'')+'></label>').join('');
  return head('Impostazioni','Regole dell’attività usate per controllare le prenotazioni.','')+
    '<section class="panel"><form id="settings-form"><div class="form-grid">'+
      '<label class="full">Nome attività<input name="nome" required value="'+esc(s.nome)+'"></label>'+
      '<label>Apertura<input type="time" name="apertura" required value="'+esc(s.apertura)+'"></label>'+
      '<label>Chiusura<input type="time" name="chiusura" required value="'+esc(s.chiusura)+'"></label>'+
      '<label>Durata slot (minuti)<input type="number" name="slot" min="5" step="5" required value="'+s.slot+'"></label>'+
      '<label>Anticipo minimo (ore)<input type="number" name="anticipoOre" min="0" step="1" required value="'+s.anticipoOre+'"><small>Avviso se si prenota più vicino di così.</small></label>'+
      '<div class="full"><label>Giorni chiusi</label><div class="days">'+days+'</div></div>'+
    '</div><div class="form-actions"><button class="btn primary" type="submit">Salva impostazioni</button></div></form></section>'+
    '<section class="panel"><h2>Dati demo</h2><p>In questa demo i dati restano salvati <strong>solo in questo browser</strong>: se cambi telefono o cancelli i dati del browser, spariscono. Per l’uso vero con più persone serve un database online e un login per l’attività.</p>'+
    '<div class="actions"><button class="btn danger-ghost" data-act="reset-demo">'+ICONS.trash+'Ripristina dati demo</button></div></section>';
}

/* ---------- Modali e form ---------- */
function openModal(title,html){
  document.getElementById('modal-title').textContent=title;
  document.getElementById('modal-body').innerHTML=html;
  document.getElementById('modal-backdrop').hidden=false;
  const first=document.querySelector('#modal-body input,#modal-body select,#modal-body textarea');
  if(first) first.focus();
}
function closeModal(){ document.getElementById('modal-backdrop').hidden=true; document.getElementById('modal-body').innerHTML=''; }
function options(list,sel,labelFn){ return list.map(x=>'<option value="'+x.id+'"'+(x.id===sel?' selected':'')+'>'+esc(labelFn(x))+'</option>').join(''); }

function bookingForm(b,prefill){
  const isNew=!b; b=b||Object.assign({clienteId:state.clients[0]?.id||'',servizioId:state.services.find(s=>s.attivo)?.id||'',data:todayIso(),ora:'10:00',stato:'attesa',note:''},prefill||{});
  const activeServices=state.services.filter(s=>s.attivo||s.id===b.servizioId);
  openModal(isNew?'Nuova prenotazione':'Modifica prenotazione',
    '<form id="booking-form" data-id="'+(b.id||'')+'"><div class="form-grid">'+
    '<label>Cliente<select name="clienteId" required>'+options(state.clients,b.clienteId,c=>c.nome)+'</select></label>'+
    '<label>Servizio<select name="servizioId" required>'+options(activeServices,b.servizioId,s=>s.nome+' · '+s.durata+' min · '+money(s.prezzo))+'</select></label>'+
    '<label>Data<input type="date" name="data" required value="'+esc(b.data)+'"></label>'+
    '<label>Ora<input type="time" name="ora" required step="'+(state.settings.slot*60)+'" value="'+esc(b.ora)+'"></label>'+
    '<label>Stato<select name="stato">'+Object.entries(STATI).map(([k,v])=>'<option value="'+k+'"'+(b.stato===k?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
    '<label>Note<input name="note" value="'+esc(b.note||'')+'" placeholder="Es. prima visita"></label>'+
    '</div><div id="booking-warn"></div>'+
    '<div class="form-actions"><button type="button" class="btn" data-act="close-modal">Annulla</button><button class="btn primary" type="submit">Salva prenotazione</button></div></form>');
  document.getElementById('booking-form').addEventListener('submit',e=>{
    e.preventDefault();
    const f=new FormData(e.target);
    const svc=service(f.get('servizioId'));
    const data={clienteId:f.get('clienteId'),servizioId:f.get('servizioId'),data:f.get('data'),ora:f.get('ora'),stato:f.get('stato'),note:String(f.get('note')||'').trim(),durata:svc?svc.durata:30};
    if(!data.clienteId||!data.servizioId||!data.data||!data.ora){ showWarn('Compila cliente, servizio, data e ora.'); return; }
    const warnings=bookingWarnings(data,e.target.dataset.id);
    if(warnings.length&&!e.target.dataset.force){
      showWarn(warnings.join('<br>')+'<br><br><button type="button" class="btn small primary" id="force-save">Salva comunque</button>');
      document.getElementById('force-save').addEventListener('click',()=>{ e.target.dataset.force='1'; e.target.requestSubmit(); });
      return;
    }
    if(e.target.dataset.id){ Object.assign(state.bookings.find(x=>x.id===e.target.dataset.id),data); toast('Prenotazione aggiornata.'); }
    else{ state.bookings.push(Object.assign({id:uid()},data)); toast('Prenotazione creata.'); }
    save(); closeModal(); render();
  });
  function showWarn(html){ document.getElementById('booking-warn').innerHTML='<div class="alert" role="alert">'+html+'</div>'; }
}
function bookingWarnings(data,excludeId){
  const w=[]; const s=state.settings; const d=parseIso(data.data);
  if(s.giorniChiusi.includes(d.getDay())) w.push('Attenzione: '+fmtDateLong(data.data)+' è un giorno di chiusura.');
  if(mins(data.ora)<mins(s.apertura)||mins(data.ora)+data.durata>mins(s.chiusura))
    w.push('Attenzione: fuori orario di apertura ('+s.apertura+'–'+s.chiusura+').');
  const when=new Date(data.data+'T'+data.ora);
  if(when-new Date()<s.anticipoOre*3600*1000&&when>new Date())
    w.push('Attenzione: manca meno dell’anticipo minimo di '+s.anticipoOre+' ore.');
  if(when<new Date()&&data.stato!=='completata') w.push('Attenzione: data e ora sono nel passato.');
  const clash=state.bookings.find(b=>b.id!==excludeId&&b.data===data.data&&!['annullata','noshow'].includes(b.stato)&&
    mins(data.ora)<mins(b.ora)+Number(b.durata)&&mins(b.ora)<mins(data.ora)+data.durata);
  if(clash) w.push('Conflitto: alle '+clash.ora+' c’è già '+esc(clientName(clash.clienteId))+' ('+esc(serviceName(clash.servizioId))+', fino alle '+endTime(clash)+').');
  return w;
}
function clientForm(c){
  const isNew=!c; c=c||{nome:'',telefono:'',email:'',note:''};
  openModal(isNew?'Nuovo cliente':'Modifica cliente',
    '<form id="client-form" data-id="'+(c.id||'')+'"><div class="form-grid">'+
    '<label class="full">Nome e cognome<input name="nome" required value="'+esc(c.nome)+'" placeholder="Es. Giulia Romano"></label>'+
    '<label>Telefono<input name="telefono" type="tel" value="'+esc(c.telefono)+'" placeholder="333 1234567"></label>'+
    '<label>Email<input name="email" type="email" value="'+esc(c.email)+'" placeholder="nome@esempio.it"></label>'+
    '<label class="full">Note<textarea name="note" placeholder="Preferenze, allergie, promemoria…">'+esc(c.note)+'</textarea></label>'+
    '</div><div class="form-actions"><button type="button" class="btn" data-act="close-modal">Annulla</button><button class="btn primary" type="submit">Salva cliente</button></div></form>');
  document.getElementById('client-form').addEventListener('submit',e=>{
    e.preventDefault(); const f=new FormData(e.target);
    const data={nome:String(f.get('nome')).trim(),telefono:String(f.get('telefono')).trim(),email:String(f.get('email')).trim(),note:String(f.get('note')).trim()};
    if(data.nome.length<2){ alert('Inserisci il nome del cliente.'); return; }
    if(e.target.dataset.id){ Object.assign(client(e.target.dataset.id),data); toast('Cliente aggiornato.'); }
    else{ state.clients.push(Object.assign({id:uid()},data)); toast('Cliente aggiunto.'); }
    save(); closeModal(); render();
  });
}
function serviceForm(s){
  const isNew=!s; s=s||{nome:'',durata:60,prezzo:30,attivo:true};
  openModal(isNew?'Nuovo servizio':'Modifica servizio',
    '<form id="service-form" data-id="'+(s.id||'')+'"><div class="form-grid">'+
    '<label class="full">Nome servizio<input name="nome" required value="'+esc(s.nome)+'"></label>'+
    '<label>Durata (minuti)<input type="number" name="durata" min="5" step="5" required value="'+s.durata+'"></label>'+
    '<label>Prezzo (€)<input type="number" name="prezzo" min="0" step="0.50" required value="'+s.prezzo+'"></label>'+
    '<label class="check full"><input type="checkbox" name="attivo"'+(s.attivo?' checked':'')+'> Servizio attivo (prenotabile)</label>'+
    '</div><div class="form-actions"><button type="button" class="btn" data-act="close-modal">Annulla</button><button class="btn primary" type="submit">Salva servizio</button></div></form>');
  document.getElementById('service-form').addEventListener('submit',e=>{
    e.preventDefault(); const f=new FormData(e.target);
    const data={nome:String(f.get('nome')).trim(),durata:Number(f.get('durata')),prezzo:Number(f.get('prezzo')),attivo:!!f.get('attivo')};
    if(!data.nome||data.durata<5||data.prezzo<0){ alert('Controlla nome, durata e prezzo.'); return; }
    if(e.target.dataset.id){ Object.assign(service(e.target.dataset.id),data); toast('Servizio aggiornato.'); }
    else{ state.services.push(Object.assign({id:uid()},data)); toast('Servizio aggiunto.'); }
    save(); closeModal(); render();
  });
}
function paymentForm(){
  const completed=sortedBookings(state.bookings.filter(b=>b.stato==='completata')).reverse();
  openModal('Registra pagamento',
    '<form id="payment-form"><div class="form-grid">'+
    '<label>Cliente<select name="clienteId" required>'+options(state.clients,'',c=>c.nome)+'</select></label>'+
    '<label>Importo (€)<input type="number" name="importo" min="0.01" step="0.01" required placeholder="35"></label>'+
    '<label>Metodo<select name="metodo">'+Object.entries(METODI).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label>'+
    '<label>Data<input type="date" name="data" required value="'+todayIso()+'"></label>'+
    '<label class="full">Collega a prenotazione completata (facoltativo)<select name="prenotazioneId"><option value="">Nessuna</option>'+
      completed.map(b=>'<option value="'+b.id+'">'+esc(fmtDate(b.data))+' · '+esc(clientName(b.clienteId))+' · '+esc(serviceName(b.servizioId))+'</option>').join('')+'</select></label>'+
    '<label class="full">Nota<input name="nota" placeholder="Es. Taglio e piega"></label>'+
    '</div><div class="form-actions"><button type="button" class="btn" data-act="close-modal">Annulla</button><button class="btn primary" type="submit">Registra</button></div></form>');
  const form=document.getElementById('payment-form');
  form.prenotazioneId.addEventListener('change',()=>{
    const b=state.bookings.find(x=>x.id===form.prenotazioneId.value); if(!b) return;
    form.clienteId.value=b.clienteId; const s=service(b.servizioId);
    if(s){ form.importo.value=s.prezzo; form.nota.value=s.nome; }
  });
  form.addEventListener('submit',e=>{
    e.preventDefault(); const f=new FormData(e.target);
    const data={clienteId:f.get('clienteId'),importo:Number(f.get('importo')),metodo:f.get('metodo'),data:f.get('data'),prenotazioneId:f.get('prenotazioneId')||'',nota:String(f.get('nota')||'').trim()};
    if(!data.clienteId||!(data.importo>0)||!data.data){ alert('Compila cliente, importo maggiore di zero e data.'); return; }
    state.payments.push(Object.assign({id:uid()},data)); save(); closeModal(); toast('Pagamento registrato.'); render();
  });
}
function exportCsv(){
  const rows=[['Data','Cliente','Nota','Metodo','Importo']].concat(
    [...state.payments].sort((a,b)=>a.data.localeCompare(b.data))
      .map(p=>[p.data,clientName(p.clienteId),p.nota||'',METODI[p.metodo],String(p.importo).replace('.',',')]));
  const csv='﻿'+rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(';')).join('\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  a.download='pagamenti-'+todayIso()+'.csv'; a.click(); URL.revokeObjectURL(a.href);
  toast('CSV scaricato.');
}

/* ---------- Azioni ---------- */
function bindView(){
  const q=document.getElementById('f-q'), st=document.getElementById('f-stato');
  if(q) q.addEventListener('input',()=>{ filters.q=q.value; const pos=q.selectionStart; render(); const n=document.getElementById('f-q'); n.focus(); n.setSelectionRange(pos,pos); });
  if(st) st.addEventListener('change',()=>{ filters.stato=st.value; render(); });
  const cq=document.getElementById('f-client');
  if(cq) cq.addEventListener('input',()=>{ filters.clientQ=cq.value; const pos=cq.selectionStart; render(); const n=document.getElementById('f-client'); n.focus(); n.setSelectionRange(pos,pos); });
  const pq=document.getElementById('f-pay');
  if(pq) pq.addEventListener('input',()=>{ filters.payQ=pq.value; const pos=pq.selectionStart; render(); const n=document.getElementById('f-pay'); n.focus(); n.setSelectionRange(pos,pos); });
  const sf=document.getElementById('settings-form');
  if(sf) sf.addEventListener('submit',e=>{
    e.preventDefault(); const f=new FormData(sf);
    if(mins(f.get('chiusura'))<=mins(f.get('apertura'))){ alert('L’orario di chiusura deve essere dopo l’apertura.'); return; }
    state.settings={nome:String(f.get('nome')).trim()||'La mia attività',apertura:f.get('apertura'),chiusura:f.get('chiusura'),
      slot:Math.max(5,Number(f.get('slot'))||30),anticipoOre:Math.max(0,Number(f.get('anticipoOre'))||0),
      giorniChiusi:f.getAll('chiuso').map(Number)};
    save(); toast('Impostazioni salvate.'); render();
  });
}
document.addEventListener('click',e=>{
  const nav=e.target.closest('.nav-btn');
  if(nav){ view=nav.dataset.view; if(view!=='clienti') selectedClient=null; render(); window.scrollTo({top:0}); return; }
  const btn=e.target.closest('[data-act]'); if(!btn) return;
  const act=btn.dataset.act, id=btn.dataset.id;
  if(act==='close-modal') closeModal();
  else if(act==='goto'){ view=btn.dataset.view; render(); }
  else if(act==='new-booking') bookingForm(null);
  else if(act==='new-booking-client') bookingForm(null,{clienteId:id});
  else if(act==='edit-booking') bookingForm(state.bookings.find(b=>b.id===id));
  else if(act==='del-booking'){ if(confirm('Eliminare questa prenotazione?')){ state.bookings=state.bookings.filter(b=>b.id!==id); save(); toast('Prenotazione eliminata.'); render(); } }
  else if(act==='stato'){ const b=state.bookings.find(x=>x.id===id); b.stato=btn.dataset.stato; save(); toast('Stato aggiornato: '+STATI[b.stato]+'.'); render(); }
  else if(act==='mode'){ bookingMode=btn.dataset.mode; render(); }
  else if(act==='range'){ bookingRange=btn.dataset.range; render(); }
  else if(act==='cal-prev'){ calCursor=new Date(calCursor.getFullYear(),calCursor.getMonth()-1,1); render(); }
  else if(act==='cal-next'){ calCursor=new Date(calCursor.getFullYear(),calCursor.getMonth()+1,1); render(); }
  else if(act==='cal-day') bookingForm(null,{data:btn.dataset.date});
  else if(act==='new-client') clientForm(null);
  else if(act==='edit-client') clientForm(client(id));
  else if(act==='open-client'){ selectedClient=id; render(); window.scrollTo({top:0}); }
  else if(act==='back-clients'){ selectedClient=null; render(); }
  else if(act==='del-client'){
    const n=state.bookings.filter(b=>b.clienteId===id).length;
    if(confirm('Eliminare '+clientName(id)+'?'+(n?' Ha '+n+' prenotazioni: resteranno senza nome cliente.':''))){
      state.clients=state.clients.filter(c=>c.id!==id); if(selectedClient===id) selectedClient=null; save(); toast('Cliente eliminato.'); render(); } }
  else if(act==='new-service') serviceForm(null);
  else if(act==='edit-service') serviceForm(service(id));
  else if(act==='del-service'){ if(confirm('Eliminare il servizio '+serviceName(id)+'?')){ state.services=state.services.filter(s=>s.id!==id); save(); toast('Servizio eliminato.'); render(); } }
  else if(act==='new-payment') paymentForm();
  else if(act==='del-payment'){ if(confirm('Eliminare questo pagamento?')){ state.payments=state.payments.filter(p=>p.id!==id); save(); toast('Pagamento eliminato.'); render(); } }
  else if(act==='export-csv') exportCsv();
  else if(act==='reset-demo'){ if(confirm('Ripristinare i dati demo? Le modifiche fatte in questa demo andranno perse.')){ state=seed(); save(); selectedClient=null; view='panoramica'; toast('Dati demo ripristinati.'); render(); } }
});
document.getElementById('modal-close').addEventListener('click',closeModal);
document.getElementById('modal-backdrop').addEventListener('click',e=>{ if(e.target.id==='modal-backdrop') closeModal(); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeModal(); });

load();
render();
