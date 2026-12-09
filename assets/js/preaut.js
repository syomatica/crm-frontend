// CS-280 / PC-284: moduli disabilitati per il tenant corrente (config backend
// crm.tenant.disabled-modules.<company>, es. Schindler: scadenzario,settori).
// crmDisabledModules(cb) invoca cb(arrayDiNomi) leggendo la cache di sessione oppure il backend.
// Riusabile dalle singole pagine per nascondere parti di UI non pertinenti al tenant
// (es. tab "Settori" della scheda cliente), oltre che dal menu.
function crmDisabledModules(cb){
    function toList(csv){
        return (csv||'').split(',').map(function(m){ return (m||'').trim(); }).filter(Boolean);
    }
    try {
        // PC-284: la copia in sessionStorage si usa subito (niente attesa per menu e tab), ma l'elenco
        // si RILEGGE SEMPRE dal backend: una sessione aperta prima di un rilascio teneva in cache un
        // elenco vecchio (es. solo "scadenzario") e i moduli disabilitati dopo (es. "settori") restavano
        // visibili fino a un nuovo login. Se l'elenco aggiornato e' diverso, il callback viene richiamato.
        var dm = sessionStorage.getItem('disabledModules');
        if (dm) { cb(toList(dm)); }
        // PC-282: la variabile globale `server` e' definita da ../server.js, incluso in FONDO alle
        // pagine via document.write. Il callback di $.get("menu.mst") puo' scattare PRIMA che
        // server.js sia stato eseguito (su localhost quasi sempre, in prod a intermittenza): in quel
        // caso `server` e' undefined e la chiamata saltava in silenzio. Rinviando a DOM ready tutti
        // gli script sincroni della pagina sono stati eseguiti e `server` esiste.
        $(function(){
            if (typeof server === 'undefined') return;
            $.get(server + 'secure/crm/features').done(function(r){
                var arr = (r && r.disabledModules) ? r.disabledModules : [];
                var csv = arr.join(',');
                sessionStorage.setItem('disabledModules', csv);
                if (!dm || csv !== dm) cb(arr);
            });
        });
    } catch(e){}
}

// PC-309: funzioni facoltative attive per il tenant (crm.tenant.features.<company>, es. Schindler:
// tag1-pme-project). Stesso schema di crmDisabledModules: copia di sessione subito, poi sempre
// riletta dal backend e callback richiamato se cambiata. Il callback deve essere idempotente.
function crmFeatures(cb){
    function toList(csv){
        return (csv||'').split(',').map(function(m){ return (m||'').trim(); }).filter(Boolean);
    }
    try {
        var ft = sessionStorage.getItem('crmFeatures');
        if (ft) { cb(toList(ft)); }
        $(function(){
            if (typeof server === 'undefined') return;
            $.get(server + 'secure/crm/features').done(function(r){
                var arr = (r && r.features) ? r.features : [];
                var csv = arr.join(',');
                sessionStorage.setItem('crmFeatures', csv);
                if (!ft || csv !== ft) cb(arr);
            });
        });
    } catch(e){}
}

function eventMenu(){

    // CS-280 (PC-152): nasconde le voci di menu dei moduli disabilitati per il tenant corrente.
    crmDisabledModules(function(list){
        list.forEach(function(m){
            $('#themenu a[href*="'+m+'"]').closest('li').hide();
        });
    });

   
   
    var objs = $(".treeview a");

    $.each(objs, function(index, value) {
        if ($(objs[index]).attr("href").match("#")) {
            var a=objs[index];
            var b=this;
          
 var slide=true;
            var aa=0;
    var c=$(this),d=c.next();
           $(objs[index]).click (
              
               function(){
  
               
                    if(slide){
                        setTimeout(menuTendina,50);
                        function menuTendina() {
                        var e=c.parents("ul").first(),f=e.find("ul:visible");
                     
                            var g=c.parent("li");
                          d.slideDown("normal",function(){d.addClass("menu-open"),e.find("li.active").removeClass("active")});
                       slide=false;
                        aa=1;
                        }
                    }else{
                   
                        
                            d.slideUp("normal",function(){d.removeClass("menu-open")}),d.parent("li").removeClass("active");
                        
                        
                   slide=true;
                       
                        return;
                    }
                            
                    
                }
            );
        }
    });	
}



// PC-282: la progress bar (Pace + blockUI) e' opzionale. Le pagine che non la caricano
// (es. commessepme) devono comunque poter includere preaut.js per usare eventMenu(),
// altrimenti il filtro dei moduli disabilitati per tenant (CS-280) non viene applicato.
if (typeof Pace !== 'undefined' && typeof $.blockUI === 'function') {
    Pace.on('start', function(){
        $.blockUI({
            message: '<h1>Caricamento...</h1>',
            css: {
                border: 'none',
                padding: '15px',
                backgroundColor: '#000',
                '-webkit-border-radius': '10px',
                '-moz-border-radius': '10px',
                opacity: .5,
                color: '#fff'
            } });
    });
    Pace.on('restart', function(){
        $.blockUI({
            message: '<h1>Caricamento...</h1>',
            css: {
                border: 'none',
                padding: '15px',
                backgroundColor: '#000',
                '-webkit-border-radius': '10px',
                '-moz-border-radius': '10px',
                opacity: .5,
                color: '#fff'
            } });
    });
    Pace.on('done', function(){
        $.unblockUI();
    });
}

// PC-154: anteprima del codice offerta nei popup "Nuova offerta" / "Duplica".
// Il backend (/secure/preventivi/progressivo) restituisce "modello" solo per i tenant con
// numerazione codificata (es. Schindler "4-MAC-26.{nnn}"); per gli altri tenant nessuna anteprima.
// Il codice definitivo lo assegna comunque il server.
function crmCodiceOfferta(modello, n){
    var s = String(n == null ? '' : n).trim();
    if (!/^\d+$/.test(s) || parseInt(s, 10) < 1) return '\u2014';
    s = String(parseInt(s, 10));
    while (s.length < 3) s = '0' + s;
    return modello.replace('{nnn}', s);
}
function crmTestoPopupCodice(testo, resp){
    if (!resp || !resp.modello) return testo;
    return testo.replace(/\n/g, '<br>') + '<br><br>Codice offerta: <b id="crmAnteprimaCodice"></b>';
}
function crmBindAnteprimaCodice(resp){
    if (!resp || !resp.modello) return;
    var $i = $('.sweet-alert input');
    var upd = function(){ $('#crmAnteprimaCodice').text(crmCodiceOfferta(resp.modello, $i.val())); };
    $i.off('input.pc154').on('input.pc154', upd);
    upd();
}
