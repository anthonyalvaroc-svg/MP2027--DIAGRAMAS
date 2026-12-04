(function(){
    if(document.getElementById('panel-autollenado-f9')) return;
    let cancelar = false;
    const esperar = (ms) => new Promise(res => setTimeout(res, ms));
    const DATOS_ACTIVOS = window.FORMATOS_F9_CUSTOM || FORMATOS_F9;

    document.addEventListener('keydown', (e) => {
        if(e.key === 'Escape'){ cancelar = true; alert('Proceso cancelado.'); }
    });

    const panel = document.createElement('div');
    panel.id = 'panel-autollenado-f9';
    panel.style.cssText = 'position:fixed;top:20px;right:20px;width:280px;background:#fff;border:2px solid #0056b3;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.3);z-index:999999;padding:15px;font-family:Segoe UI,sans-serif;text-align:center;';
    panel.innerHTML = `
        <div style="font-weight:bold;font-size:14px;margin-bottom:8px;color:#333;">Autollenado F9 (Web)</div>
        <div style="font-size:12px;margin-bottom:12px;color:#555;">1. Haz clic dentro del desplegable <b>1.1</b><br>2. Selecciona el formato:</div>
        <button id="btn-monopolo" style="width:100%;padding:8px;margin-bottom:8px;cursor:pointer;background:#007bff;color:white;border:none;border-radius:4px;font-weight:bold;">Sitio Público - Monopolo</button>
        <button id="btn-formato2" style="width:100%;padding:8px;margin-bottom:8px;cursor:pointer;background:#28a745;color:white;border:none;border-radius:4px;font-weight:bold;">Torre Greenfield</button>
        <button id="btn-rooftop" style="width:100%;padding:8px;margin-bottom:10px;cursor:pointer;background:#17a2b8;color:white;border:none;border-radius:4px;font-weight:bold;">Formato Rooftop</button>
        <div style="font-size:11px;color:gray;margin-bottom:8px;">Presiona [ESC] para detener</div>
        <button id="btn-cerrar" style="font-size:11px;padding:3px 10px;cursor:pointer;">Cerrar Panel</button>
    `;
    document.body.appendChild(panel);
    document.getElementById('btn-cerrar').onclick = () => panel.remove();

    let campoInicial = null;
    document.addEventListener('focusin', (e) => {
        if(!panel.contains(e.target) && ['SELECT','INPUT','TEXTAREA'].includes(e.target.tagName)){
            campoInicial = e.target;
        }
    });

    function disparar(el){
        el.dispatchEvent(new Event('change', {bubbles:true}));
        el.dispatchEvent(new Event('input', {bubbles:true}));
        el.dispatchEvent(new Event('blur', {bubbles:true}));
    }

    function seleccionar(el, idx){
        if(el && el.tagName === 'SELECT' && el.options.length > idx){
            el.selectedIndex = idx;
            disparar(el);
        }
    }

    function escribir(el, txt){
        if(el){ el.focus(); el.value = txt; disparar(el); }
    }

    async function ejecutar(nombre, pasos){
        if(!campoInicial) return alert('⚠️ Primero haz clic en el desplegable 1.1.');
        if(!confirm('FORMATO ' + nombre + ':\n¿Iniciar autollenado desde el campo seleccionado?')) return;
        
        cancelar = false;
        const campos = Array.from(document.querySelectorAll('select,input:not([type="hidden"]),textarea')).filter(el => !el.disabled && el.offsetParent !== null);
        let idx = campos.indexOf(campoInicial);
        if(idx === -1) return alert('Vuelve a hacer clic en el ítem 1.1.');

        const mapa = {'OK':1, 'NOK':2, 'NA':3};
        for(const p of pasos){
            if(cancelar) return;
            if(p.t === 'F'){ seleccionar(campos[idx], mapa[p.o]); await esperar(150); escribir(campos[idx+1], p.c); idx += 2; }
            else if(p.t === 'O'){ seleccionar(campos[idx], mapa[p.o]); idx += 2; }
            else if(p.t === 'S4'){ seleccionar(campos[idx], p.p); await esperar(150); escribir(campos[idx+1], p.v); idx += 2; }
            else if(p.t === 'X'){ idx += 2; }
            await esperar(100);
        }
        alert('¡Autollenado ' + nombre + ' completado!');
    }

    document.getElementById('btn-monopolo').onclick = () => ejecutar('SITIO PÚBLICO (MONOPOLO)', DATOS_ACTIVOS.monopolo);
    document.getElementById('btn-formato2').onclick = () => ejecutar('TORRE GREENFIELD', DATOS_ACTIVOS.formato2);
    document.getElementById('btn-rooftop').onclick  = () => ejecutar('ROOFTOP', DATOS_ACTIVOS.rooftop);
})();
