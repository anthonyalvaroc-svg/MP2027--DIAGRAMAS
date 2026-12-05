const FONT_SIZE_RELLENO = 16;
const STORAGE_KEY = "esquemas_tecnicos_estado_v4";

function setFuenteRelleno(ctx, color = "#111827", align = "center", baseline = "middle", size = FONT_SIZE_RELLENO) {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px Arial, Helvetica, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
}

function drawTextWithHalo(ctx, texto, x, y, options = {}) {
  const {
    color = "#111827",
    align = "left",
    baseline = "middle",
    size = FONT_SIZE_RELLENO,
    padX = 4,
    padY = 2,
    bgColor = "rgba(255, 255, 255, 0.90)"
  } = options;

  ctx.save();
  setFuenteRelleno(ctx, color, align, baseline, size);
  const metrics = ctx.measureText(texto);
  const textW = metrics.width;
  const textH = size * 1.15;

  let boxX = x - padX;
  if (align === "center") boxX = x - textW / 2 - padX;
  else if (align === "right") boxX = x - textW - padX;

  let boxY = y - textH / 2 - padY;
  if (baseline === "top") boxY = y - padY;
  else if (baseline === "bottom") boxY = y - textH - padY;

  ctx.fillStyle = bgColor;
  ctx.fillRect(boxX, boxY, textW + padX * 2, textH + padY * 2);

  ctx.fillStyle = color;
  ctx.fillText(texto, x, y);
  ctx.restore();
}

function activarTab(targetId, btnEl) {
  const tabButtons = document.querySelectorAll("nav.tabs .tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");

  tabButtons.forEach((b) => {
    b.classList.remove("active");
    b.setAttribute("aria-selected", "false");
    b.setAttribute("tabindex", "-1");
  });
  tabPanels.forEach((p) => {
    p.classList.remove("active");
    p.hidden = true;
  });

  if (btnEl) {
    btnEl.classList.add("active");
    btnEl.setAttribute("aria-selected", "true");
    btnEl.setAttribute("tabindex", "0");
  }
  const panel = document.getElementById(targetId);
  if (panel) {
    panel.classList.add("active");
    panel.hidden = false;
  }

  dibujarTabActiva(targetId);
}

window.activarTab = activarTab;

function getSitio() {
  const input = document.getElementById("sitio");
  const val = input ? input.value : "";
  return val.trim().toUpperCase() || "SITIO";
}

function getSitioSlug() {
  return getSitio().replace(/[^A-Z0-9_-]+/g, "_") || "SITIO";
}

function parsePositiveNum(val, fallback = 0) {
  const num = parseFloat(val);
  if (isNaN(num) || !isFinite(num)) return fallback;
  return Math.max(0, num);
}

function formatNum(val, dec = 2, fallback = 0) {
  return parsePositiveNum(val, fallback).toFixed(dec);
}

function decimalAGMS(lat, lon) {
  const formatPart = (val, posHem, negHem) => {
    const abs = Math.abs(val);
    const deg = Math.floor(abs);
    const minFloat = (abs - deg) * 60;
    const min = Math.floor(minFloat);
    const sec = ((minFloat - min) * 60).toFixed(2);
    const hem = val >= 0 ? posHem : negHem;
    return `${String(deg).padStart(2, "0")}°${String(min).padStart(2, "0")}'${String(sec).padStart(5, "0")}"${hem}`;
  };
  return `${formatPart(lat, "N", "S")} ${formatPart(lon, "E", "W")}`;
}

function parsearCoordenadaUniversal(raw) {
  if (!raw) return null;
  const clean = raw.trim();

  const decMatch = clean.match(/^(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)$/);
  if (decMatch) {
    return {
      lat: parseFloat(decMatch[1]),
      lon: parseFloat(decMatch[2])
    };
  }

  const dmsRegex = /(\d{1,3})[°º]\s*(\d{1,2})['’]\s*(\d{1,2}(?:[.,]\d+)?)["”]?\s*([NSns])\s*[,;\s]*(\d{1,3})[°º]\s*(\d{1,2})['’]\s*(\d{1,2}(?:[.,]\d+)?)["”]?\s*([WOEwoe])/;
  const m = clean.match(dmsRegex);
  if (m) {
    let lat = parseFloat(m[1]) + parseFloat(m[2]) / 60 + parseFloat(m[3].replace(",", ".")) / 3600;
    if (m[4].toUpperCase() === "S") lat = -lat;
    let lon = parseFloat(m[5]) + parseFloat(m[6]) / 60 + parseFloat(m[7].replace(",", ".")) / 3600;
    if (m[8].toUpperCase() === "W" || m[8].toUpperCase() === "O") lon = -lon;
    return { lat, lon };
  }

  return null;
}

function formatearCoordenadaSegunModo(raw) {
  if (!raw) return "";
  const modo = document.getElementById("perFormatoCoord")?.value || "gms";
  const parsed = parsearCoordenadaUniversal(raw);
  if (!parsed) return raw.replace(/\s+/g, " ").trim();

  if (modo === "gms") {
    return decimalAGMS(parsed.lat, parsed.lon);
  }
  return `${parsed.lat.toFixed(6)}, ${parsed.lon.toFixed(6)}`;
}

function setAviso(elementId, mensaje, tipo = "error") {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.classList.toggle("warning", tipo === "warning");
  if (mensaje) {
    el.textContent = mensaje;
    el.hidden = false;
  } else {
    el.textContent = "";
    el.hidden = true;
  }
}

function descargarCanvas(canvasId, prefijo) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  descargarCanvasElement(canvas, `${prefijo}_${getSitioSlug()}.png`);
}

function descargarCanvasElement(canvas, filename) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
function dibujarSimboloTorre(ctx, tipo, cx, cy, sizeMultiplier = 1) {
  ctx.save();
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 3.5;

  let textOffsetY = 0;

  if (tipo === "auto_cuadrado") {
    const s = 148 * sizeMultiplier;
    ctx.strokeRect(cx - s / 2, cy - s / 2, s, s);
  } else if (tipo === "auto_triangulo") {
    const r = 82 * sizeMultiplier;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx - r * 0.9, cy + r * 0.72);
    ctx.lineTo(cx + r * 0.9, cy + r * 0.72);
    ctx.closePath();
    ctx.stroke();
    textOffsetY = 14 * sizeMultiplier;
  } else if (tipo === "monopolo") {
    const rad = 64 * sizeMultiplier;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
  } else if (tipo === "ventada") {
    const s = 86 * sizeMultiplier;
    ctx.strokeRect(cx - s / 2, cy - s / 2, s, s);
  } else if (tipo === "arriostrada") {
    const rad = 40 * sizeMultiplier;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
  }

  setFuenteRelleno(ctx, "#111827", "center", "middle");
  ctx.fillText("TORRE", cx, cy + textOffsetY);
  ctx.restore();
}

function dibujarPozo(ctx, x, y, label) {
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 2.5;
  ctx.fillRect(x - 14, y - 18, 28, 36);
  ctx.strokeRect(x - 14, y - 18, 28, 36);

  ctx.beginPath();
  ctx.moveTo(x, y - 12);
  ctx.lineTo(x, y);
  ctx.moveTo(x - 9, y);
  ctx.lineTo(x + 9, y);
  ctx.moveTo(x - 6, y + 6);
  ctx.lineTo(x + 6, y + 6);
  ctx.moveTo(x - 3, y + 12);
  ctx.lineTo(x + 3, y + 12);
  ctx.stroke();

  setFuenteRelleno(ctx, "#111827", "center", "bottom");
  ctx.fillText(label, x, y - 22);
  ctx.restore();
}

function dibujarPuertaDobleHorizontal(ctx, x, y, anchoTotal, dirY = 1) {
  const half = anchoTotal / 2;
  ctx.save();

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x - 2, y - 6, anchoTotal + 4, 12);

  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - 6);
  ctx.lineTo(x, y + 6);
  ctx.moveTo(x + anchoTotal, y - 6);
  ctx.lineTo(x + anchoTotal, y + 6);
  ctx.stroke();

  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + dirY * half);
  ctx.moveTo(x + anchoTotal, y);
  ctx.lineTo(x + anchoTotal, y + dirY * half);
  ctx.stroke();

  ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  if (dirY > 0) {
    ctx.arc(x, y, half, 0, Math.PI / 2, false);
    ctx.arc(x + anchoTotal, y, half, Math.PI / 2, Math.PI, false);
  } else {
    ctx.arc(x, y, half, -Math.PI / 2, 0, false);
    ctx.arc(x + anchoTotal, y, half, -Math.PI, -Math.PI / 2, false);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function dibujarSpat() {
  const canvas = document.getElementById("canvasSpat");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const sitio = getSitio();
  const tipoTorre = document.getElementById("spatTipoTorre").value;
  const cantPozos = Math.min(6, Math.max(1, parseInt(document.getElementById("cantidadPozos").value, 10) || 3));
  const raw50 = parseFloat(document.getElementById("val50").value);
  const raw60 = parseFloat(document.getElementById("val60").value);
  const raw70 = parseFloat(document.getElementById("val70").value);

  const v50 = formatNum(raw50, 2);
  const v60 = formatNum(raw60, 2);
  const v70 = formatNum(raw70, 2);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const boxX = 65;
  const boxY = 55;
  const boxW = 380;
  const boxH = 400;

  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 5;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  const centerX = boxX + boxW / 2;
  ctx.save();
  setFuenteRelleno(ctx, "#dc2626", "center", "middle", 32);
  ctx.fillText(sitio, centerX, boxY + 34);
  ctx.restore();

  dibujarSimboloTorre(ctx, tipoTorre, centerX, boxY + boxH / 2 + 25, 1);

  const posicionesPozos = [
    { x: boxX + 275, y: boxY + 325 },
    { x: boxX + 275, y: boxY + 125 },
    { x: boxX + 190, y: boxY + 100 },
    { x: boxX + 95,  y: boxY + 125 },
    { x: boxX + 95,  y: boxY + 325 },
    { x: boxX + 185, y: boxY + 350 }
  ];

  if (cantPozos > 1) {
    ctx.save();
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < cantPozos; i++) {
      const p = posicionesPozos[i];
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < cantPozos; i++) {
    dibujarPozo(ctx, posicionesPozos[i].x, posicionesPozos[i].y, `PT0${i + 1}`);
  }

  const pt01 = posicionesPozos[0];
  const doorWidth = 76;
  const doorX = pt01.x - 28;
  const doorY = boxY + boxH;
  dibujarPuertaDobleHorizontal(ctx, doorX, doorY, doorWidth, 1);

  const telX = 435;
  const telY = 545;
  const telW = 30;
  const telH = 78;

  ctx.save();
  ctx.strokeStyle = "#16a34a";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(pt01.x, pt01.y + 18);
  ctx.lineTo(pt01.x, doorY + 62);
  ctx.lineTo(telX + 10, telY + 18);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 3;
  ctx.fillRect(telX, telY, telW, telH);
  ctx.strokeRect(telX, telY, telW, telH);

  setFuenteRelleno(ctx, "#111827", "left", "middle");
  ctx.fillText("TELUROMETRO", telX + 38, telY + 24);
  ctx.restore();

  const endBlueX = 595;
  const endBlueY = 825;
  ctx.save();
  ctx.strokeStyle = "#0284c7";
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(telX + 8, telY + telH);
  ctx.lineTo(endBlueX, endBlueY);
  ctx.stroke();

  const endRedX = 720;
  const endRedY = 935;
  ctx.strokeStyle = "#dc2626";
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(telX + 22, telY + telH);
  ctx.lineTo(endRedX, endRedY);
  ctx.stroke();
  ctx.restore();

  const lecturas = [
    { pct: "50%-15MTS=", ohm: `${v50} OHMS`, x: 565, y: 635 },
    { pct: "60%-18MTS=", ohm: `${v60} OHMS`, x: 645, y: 745 },
    { pct: "70%-21MTS=", ohm: `${v70} OHMS`, x: 725, y: 855 }
  ];

  lecturas.forEach((item) => {
    ctx.save();
    setFuenteRelleno(ctx, "#111827", "left", "top", 24);
    ctx.fillText(item.pct, item.x, item.y);

    setFuenteRelleno(ctx, "#dc2626", "left", "top", 48);
    ctx.fillText(item.ohm, item.x, item.y + 30);
    ctx.restore();
  });

  ctx.save();
  setFuenteRelleno(ctx, "#111827", "center", "top");
  ctx.fillText("30 MTS", endRedX, endRedY + 12);
  ctx.restore();

  if ([raw50, raw60, raw70].some((n) => isNaN(n) || n <= 0)) {
    setAviso("avisoSpat", "Verifica las mediciones de resistencia: hay valores en 0.00 OHMS o vacíos.", "warning");
  } else if (Math.max(raw50, raw60, raw70) > 25) {
    setAviso("avisoSpat", "Aviso técnico: una o más lecturas superan los 25 OHMS referenciales.", "warning");
  } else {
    setAviso("avisoSpat", "");
  }
}
function dibujarCoordInclinada(ctx, x, y, titulo, coordTexto, angleRad) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);

  drawTextWithHalo(ctx, titulo, 0, -13, { align: "center", baseline: "middle", size: 15 });
  drawTextWithHalo(ctx, coordTexto || "-", 0, 13, { align: "center", baseline: "middle", size: 15 });
  ctx.restore();
}

function sincronizarDestinoDesdePerimetro(forzar = false) {
  const cA = (document.getElementById("coordA")?.value || "").trim();
  const cB = (document.getElementById("coordB")?.value || "").trim();
  const cC = (document.getElementById("coordC")?.value || "").trim();
  const cD = (document.getElementById("coordD")?.value || "").trim();
  const coordValida = cA || cB || cC || cD;
  const destInput = document.getElementById("rutaDestino");
  if (destInput && coordValida && (forzar || !destInput.dataset.manualEdit)) {
    destInput.value = coordValida;
  }
}

function dibujarPerimetro() {
  const canvas = document.getElementById("canvasPerimetro");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const sitio = getSitio();
  const rawAncho = parseFloat(document.getElementById("perAncho").value);
  const rawLargo = parseFloat(document.getElementById("perLargo").value);
  const invalidoDim = isNaN(rawAncho) || isNaN(rawLargo) || rawAncho <= 0 || rawLargo <= 0;

  const numAncho = rawAncho > 0 ? rawAncho : 8.1;
  const numLargo = rawLargo > 0 ? rawLargo : 10.0;
  const ancho = numAncho.toFixed(2);
  const largo = numLargo.toFixed(2);

  const tipoTorre = document.getElementById("perTipoTorre").value;
  const coordA = formatearCoordenadaSegunModo(document.getElementById("coordA").value);
  const coordB = formatearCoordenadaSegunModo(document.getElementById("coordB").value);
  const coordC = formatearCoordenadaSegunModo(document.getElementById("coordC").value);
  const coordD = formatearCoordenadaSegunModo(document.getElementById("coordD").value);

  sincronizarDestinoDesdePerimetro(false);

  const faltanCoords = !coordA || !coordB || !coordC || !coordD;

  if (invalidoDim) {
    setAviso("avisoPerimetro", "Ingresa valores mayores a 0 en Ancho y Largo para calcular la proporción exacta.", "error");
  } else if (faltanCoords) {
    setAviso("avisoPerimetro", "Faltan una o más coordenadas de vértice (A, B, C o D).", "warning");
  } else {
    setAviso("avisoPerimetro", "");
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const ratio = numAncho / numLargo;
  const maxW = 640;
  const maxH = 520;
  const minSide = 310;
  let rectW = maxW;
  let rectH = maxH;

  if (ratio >= 1) {
    rectW = maxW;
    rectH = Math.max(minSide, Math.min(maxH, maxW / ratio));
  } else {
    rectH = maxH;
    rectW = Math.max(minSide, Math.min(maxW, maxH * ratio));
  }

  const rectX = (canvas.width - rectW) / 2;
  const rectY = 145;

  const doorW = 84;
  const doorX = rectX + 24;
  const doorY = rectY;
  dibujarPuertaDobleHorizontal(ctx, doorX, doorY, doorW, -1);

  ctx.save();
  const calloutX = rectX - 24;
  const calloutY = rectY - 84;
  const calloutW = 190;
  const calloutH = 42;
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = 1.5;
  ctx.fillRect(calloutX, calloutY, calloutW, calloutH);
  ctx.strokeRect(calloutX, calloutY, calloutW, calloutH);

  ctx.beginPath();
  ctx.moveTo(calloutX + calloutW * 0.55, calloutY + calloutH);
  ctx.lineTo(doorX + doorW * 0.5, doorY - 40);
  ctx.stroke();

  setFuenteRelleno(ctx, "#111827", "center", "middle");
  ctx.fillText("PUERTA DE ACCESO", calloutX + calloutW / 2, calloutY + calloutH / 2);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 4;
  ctx.strokeRect(rectX, rectY, rectW, rectH);
  ctx.restore();

  const centerRectX = rectX + rectW / 2;
  const centerRectY = rectY + rectH / 2;

  [rectY - 24, rectY + rectH + 26].forEach((by) => {
    ctx.save();
    setFuenteRelleno(ctx, "#111827", "center", "middle");
    ctx.fillText(`${ancho} MTS`, centerRectX, by);
    ctx.restore();
  });

  [rectX - 28, rectX + rectW + 28].forEach((bx) => {
    ctx.save();
    ctx.translate(bx, centerRectY);
    ctx.rotate(-Math.PI / 2);
    setFuenteRelleno(ctx, "#111827", "center", "middle");
    ctx.fillText(`${largo} MTS`, 0, 0);
    ctx.restore();
  });

  const sizeMult = Math.max(0.55, Math.min(0.85, Math.min(rectW, rectH) / 480));
  drawTextWithHalo(ctx, sitio, centerRectX, centerRectY - 82 * sizeMult, {
    color: "#dc2626",
    align: "center",
    baseline: "middle",
    size: 32
  });

  dibujarSimboloTorre(ctx, tipoTorre, centerRectX, centerRectY + 12 * sizeMult, sizeMult);

  const diagOffsetX = Math.min(135, rectW * 0.25);
  const diagOffsetY = Math.min(82, rectH * 0.23);

  dibujarCoordInclinada(ctx, rectX + diagOffsetX, rectY + diagOffsetY, "COORDENADA A:", coordA, -Math.PI / 4);
  dibujarCoordInclinada(ctx, rectX + rectW - diagOffsetX, rectY + diagOffsetY, "COORDENADA B:", coordB, Math.PI / 4);
  dibujarCoordInclinada(ctx, rectX + rectW - diagOffsetX, rectY + rectH - diagOffsetY, "COORDENADA C:", coordC, -Math.PI / 4);
  dibujarCoordInclinada(ctx, rectX + diagOffsetX, rectY + rectH - diagOffsetY, "COORDENADA D:", coordD, Math.PI / 4);
}

function obtenerSimboloDesdeModelo(modelo) {
  if (
    modelo === "arbol" ||
    modelo === "monopolo" ||
    modelo === "monopolo_1_roldana" ||
    modelo === "monopolo_2_roldanas" ||
    modelo === "monoposte"
  ) {
    return "monopolo";
  }
  if (modelo === "ventada_edificio" || modelo === "ventada_piso") {
    return "ventada";
  }
  if (modelo === "arriostrada_escalera_gato" || modelo === "arriostrada_edificio_normal") {
    return "arriostrada";
  }
  return "auto_cuadrado";
}

function sincronizarModeloTorreGlobal(modelo, origen = "") {
  const globalSel = document.getElementById("globalTipoTorre");
  const torreSel = document.getElementById("torreTipo");
  const spatSel = document.getElementById("spatTipoTorre");
  const perSel = document.getElementById("perTipoTorre");

  if (globalSel && origen !== "globalTipoTorre") globalSel.value = modelo;
  if (torreSel && origen !== "torreTipo") torreSel.value = modelo;

  const simbolo = obtenerSimboloDesdeModelo(modelo);
  if (spatSel) spatSel.value = simbolo;
  if (perSel) perSel.value = simbolo;
}

function sincronizarSimboloDesdePestana1o2(simbolo, origen) {
  const spatSel = document.getElementById("spatTipoTorre");
  const perSel = document.getElementById("perTipoTorre");
  if (spatSel && origen !== "spatTipoTorre") spatSel.value = simbolo;
  if (perSel && origen !== "perTipoTorre") perSel.value = simbolo;
}

function sincronizarAlturaGlobal(nuevaAltura, origen = "") {
  const val = parseFloat(nuevaAltura);
  if (isNaN(val) || val <= 0) return;
  const formatted = val.toFixed(2);

  const gAlt = document.getElementById("globalAlturaTorre");
  const tAlt = document.getElementById("alturaTorre");

  if (gAlt && origen !== "globalAlturaTorre") gAlt.value = formatted;
  if (tAlt && origen !== "alturaTorre") tAlt.value = formatted;
}
const MODELOS_TORRE = {
  arbol: {
    nombre: "Torre público tipo árbol",
    src: "img/1_torre_arbol.png",
    sitioPos: { xRatio: 0.74, yRatio: 0.13 },
    cotas: (v) => [
      { texto: `${v.alturaTotal} m`, xRatio: 0.052, yRatio: 0.485, size: 22 },
      { texto: `${v.alturaBase} m`,  xRatio: 0.892, yRatio: 0.928, size: 22 }
    ]
  },
  monopolo: {
    nombre: "Torre monopolo (3 roldanas)",
    src: "img/2_torre_monopolo.png",
    sitioPos: { xRatio: 0.14, yRatio: 0.15 },
    cotas: (v) => [
      { texto: `${v.alturaTotal} m`, xRatio: 0.062, yRatio: 0.450, size: 23 },
      { texto: `${v.alturaBase} m`,  xRatio: 0.785, yRatio: 0.956, size: 21 },
      { texto: `${v.rol1Sup} m`,     xRatio: 0.742, yRatio: 0.066, size: 15 },
      { texto: `${v.rol1Inf} m`,     xRatio: 0.742, yRatio: 0.128, size: 15 },
      { texto: `${v.rol2Sup} m`,     xRatio: 0.736, yRatio: 0.189, size: 15 },
      { texto: `${v.rol2Inf} m`,     xRatio: 0.745, yRatio: 0.251, size: 15 },
      { texto: `${v.rol3Sup} m`,     xRatio: 0.778, yRatio: 0.312, size: 15 },
      { texto: `${v.rol3Inf} m`,     xRatio: 0.758, yRatio: 0.371, size: 15 }
    ]
  },
  autosoportada_normal: {
    nombre: "Torre autosoportada (roldana normal)",
    src: "img/3_torre_autosoportada_normal.png",
    sitioPos: { xRatio: 0.15, yRatio: 0.13 },
    cotas: (v) => [
      { texto: `${v.roldanaSup} m`,  xRatio: 0.042, yRatio: 0.618, size: 22 },
      { texto: `${v.roldanaInf} m`,  xRatio: 0.654, yRatio: 0.658, size: 18 },
      { texto: `${v.alturaTotal} m`, xRatio: 0.808, yRatio: 0.545, size: 22 },
      { texto: `${v.alturaBase} m`,  xRatio: 0.422, yRatio: 0.962, size: 20 }
    ]
  },
  arriostrada_escalera_gato: {
    nombre: "Torre arriostrada con escalera gato",
    src: "img/4_torre_arriostrada_escalera.png",
    sitioPos: { xRatio: 0.16, yRatio: 0.14 },
    cotas: (v) => [
      { texto: `${v.alturaBase} m`,     xRatio: 0.200, yRatio: 0.436, size: 19 },
      { texto: `${v.alturaTotal} m`,    xRatio: 0.576, yRatio: 0.280, size: 21 },
      { texto: `${v.alturaEscalera} m`, xRatio: 0.674, yRatio: 0.520, size: 18 },
      { texto: `${v.alturaEdificio} m`, xRatio: 0.882, yRatio: 0.776, size: 21 }
    ]
  },
  ventada_edificio: {
    nombre: "Torre ventada con edificio",
    src: "img/5_torre_ventada_edificio.png",
    sitioPos: { xRatio: 0.16, yRatio: 0.13 },
    cotas: (v) => [
      { texto: `${v.alturaTotal} m`,    xRatio: 0.700, yRatio: 0.320, size: 22 },
      { texto: `${v.alturaBase} m`,     xRatio: 0.440, yRatio: 0.516, size: 19 },
      { texto: `${v.alturaEdificio} m`, xRatio: 0.885, yRatio: 0.794, size: 22 }
    ]
  },
  ventada_piso: {
    nombre: "Torre ventada de piso",
    src: "img/6_torre_ventada_piso.png",
    sitioPos: { xRatio: 0.15, yRatio: 0.16 },
    cotas: (v) => [
      { texto: `${v.alturaTotal} m`, xRatio: 0.695, yRatio: 0.590, size: 22 },
      { texto: `${v.alturaBase} m`,  xRatio: 0.460, yRatio: 0.976, size: 19 }
    ]
  },
  autosoportada_encima: {
    nombre: "Torre autosoportada (roldana encima)",
    src: "img/7_torre_autosoportada_encima.png",
    sitioPos: { xRatio: 0.16, yRatio: 0.13 },
    cotas: (v) => [
      { texto: `${v.roldanaSup} m`,  xRatio: 0.044, yRatio: 0.588, size: 18 },
      { texto: `${v.roldanaInf} m`,  xRatio: 0.662, yRatio: 0.602, size: 18 },
      { texto: `${v.alturaTotal} m`, xRatio: 0.828, yRatio: 0.514, size: 20 },
      { texto: `${v.alturaBase} m`,  xRatio: 0.418, yRatio: 0.960, size: 20 }
    ]
  },
  arriostrada_edificio_normal: {
    nombre: "Torre arriostrada con edificio normal",
    src: "img/8_torre_arriostrada_edificio.png",
    sitioPos: { xRatio: 0.16, yRatio: 0.13 },
    cotas: (v) => [
      { texto: `${v.alturaBase} m`,     xRatio: 0.304, yRatio: 0.528, size: 19 },
      { texto: `${v.alturaTotal} m`,    xRatio: 0.676, yRatio: 0.318, size: 21 },
      { texto: `${v.alturaEdificio} m`, xRatio: 0.720, yRatio: 0.810, size: 21 }
    ]
  },
  autosoportada_sin_roldana: {
    nombre: "Torre autosoportada sin roldana",
    src: "img/9_torre_autosoportada_sin_roldana.png",
    sitioPos: { xRatio: 0.16, yRatio: 0.12 },
    cotas: (v) => [
      { texto: `${v.alturaTotal} m`, xRatio: 0.610, yRatio: 0.530, size: 22 },
      { texto: `${v.alturaBase} m`,  xRatio: 0.445, yRatio: 0.965, size: 20 }
    ]
  },
  estructura_especial: {
    nombre: "Torre estructura especial",
    src: "img/10_torre_estructura_especial.png",
    sitioPos: { xRatio: 0.25, yRatio: 0.09 },
    cotas: (v) => [
      { texto: `${v.alturaTotal} m`,    xRatio: 0.770, yRatio: 0.215, size: 22 },
      { texto: `${v.alturaBase} m`,     xRatio: 0.590, yRatio: 0.382, size: 19 },
      { texto: `${v.alturaEscalera} m`, xRatio: 0.785, yRatio: 0.495, size: 19 },
      { texto: `${v.alturaEdificio} m`, xRatio: 0.825, yRatio: 0.765, size: 21 }
    ]
  },
  autosoportada_rooftop: {
    nombre: "Torre autosoportada rooftop",
    src: "img/11_torre_autosoportada_rooftop.png",
    sitioPos: { xRatio: 0.26, yRatio: 0.08 },
    cotas: (v) => [
      { texto: `${v.alturaTotal} m`,    xRatio: 0.555, yRatio: 0.215, size: 22 },
      { texto: `${v.alturaBase} m`,     xRatio: 0.065, yRatio: 0.390, size: 19 },
      { texto: `${v.alturaEscalera} m`, xRatio: 0.635, yRatio: 0.485, size: 19 },
      { texto: `${v.alturaEdificio} m`, xRatio: 0.830, yRatio: 0.700, size: 21 }
    ]
  },
  monopolo_1_roldana: {
    nombre: "Torre monopolo 1 roldana",
    src: "img/12_torre_monopolo_1_roldana.png",
    sitioPos: { xRatio: 0.25, yRatio: 0.08 },
    cotas: (v) => [
      { texto: `${v.roldanaSup} m`,  xRatio: 0.635, yRatio: 0.090, size: 17 },
      { texto: `${v.roldanaInf} m`,  xRatio: 0.635, yRatio: 0.145, size: 17 },
      { texto: `${v.alturaTotal} m`, xRatio: 0.055, yRatio: 0.395, size: 21 },
      { texto: `${v.alturaBase} m`,  xRatio: 0.755, yRatio: 0.915, size: 20 }
    ]
  },
  monopolo_2_roldanas: {
    nombre: "Torre monopolo 2 roldanas",
    src: "img/13_torre_monopolo_2_roldanas.png",
    sitioPos: { xRatio: 0.25, yRatio: 0.08 },
    cotas: (v) => [
      { texto: `${v.rol1Sup} m`,     xRatio: 0.635, yRatio: 0.090, size: 16 },
      { texto: `${v.rol1Inf} m`,     xRatio: 0.635, yRatio: 0.145, size: 16 },
      { texto: `${v.rol2Sup} m`,     xRatio: 0.655, yRatio: 0.210, size: 16 },
      { texto: `${v.rol2Inf} m`,     xRatio: 0.655, yRatio: 0.265, size: 16 },
      { texto: `${v.alturaTotal} m`, xRatio: 0.055, yRatio: 0.395, size: 21 },
      { texto: `${v.alturaBase} m`,  xRatio: 0.755, yRatio: 0.915, size: 20 }
    ]
  },
  monoposte: {
    nombre: "Torre monoposte",
    src: "img/14_torre_monoposte.png",
    sitioPos: { xRatio: 0.22, yRatio: 0.08 },
    cotas: (v) => [
      { texto: `${v.alturaTotal} m`, xRatio: 0.060, yRatio: 0.415, size: 22 },
      { texto: `${v.alturaBase} m`,  xRatio: 0.680, yRatio: 0.940, size: 21 }
    ]
  }
};

const cacheImagenesTorre = {};
const customTorreCargada = {};

function obtenerImagenTorre(tipo, callback) {
  if (cacheImagenesTorre[tipo] && cacheImagenesTorre[tipo].complete && cacheImagenesTorre[tipo].naturalWidth > 0) {
    callback(cacheImagenesTorre[tipo], true);
    return;
  }

  const modelo = MODELOS_TORRE[tipo];
  if (!modelo) {
    callback(null, false);
    return;
  }

  const img = new Image();
  img.onload = () => {
    cacheImagenesTorre[tipo] = img;
    callback(img, true);
  };
  img.onerror = () => {
    callback(null, false);
  };
  img.src = modelo.src;
}

function actualizarCamposTorre() {
  const tipo = document.getElementById("torreTipo").value;
  const isMonopolo3 = tipo === "monopolo";
  const isMonopolo2 = tipo === "monopolo_2_roldanas";
  const isStdRoldana =
    tipo === "autosoportada_normal" ||
    tipo === "autosoportada_encima" ||
    tipo === "monopolo_1_roldana";

  const hasEscalera =
    tipo === "arriostrada_escalera_gato" ||
    tipo === "estructura_especial" ||
    tipo === "autosoportada_rooftop";

  const hasEdificio =
    tipo === "ventada_edificio" ||
    tipo === "arriostrada_edificio_normal" ||
    tipo === "arriostrada_escalera_gato" ||
    tipo === "estructura_especial" ||
    tipo === "autosoportada_rooftop";

  document.querySelectorAll(".grp-monopolo").forEach((el) => {
    const esRol3 = el.querySelector("#rol3Sup, #rol3Inf");
    if (esRol3) {
      el.hidden = !isMonopolo3;
    } else {
      el.hidden = !(isMonopolo3 || isMonopolo2);
    }
  });

  document.querySelectorAll(".grp-roldana-std").forEach((el) => (el.hidden = !isStdRoldana));
  document.querySelectorAll(".grp-edificio").forEach((el) => (el.hidden = !hasEdificio));
  document.querySelectorAll(".grp-escalera").forEach((el) => (el.hidden = !hasEscalera));

  const btnRestaurar = document.getElementById("btnRestaurarImgTorre");
  if (btnRestaurar) {
    btnRestaurar.hidden = !customTorreCargada[tipo];
  }
}

function dibujarTorreElevacion() {
  const canvas = document.getElementById("canvasTorre");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  actualizarCamposTorre();

  const sitio = getSitio();
  const tipoTorre = document.getElementById("torreTipo").value;
  const modelo = MODELOS_TORRE[tipoTorre];

  const rawAlturaTotal = parseFloat(document.getElementById("alturaTorre").value);
  const rawAlturaBase = parseFloat(document.getElementById("alturaBase").value);
  const rawRoldanaSup = parseFloat(document.getElementById("roldanaSup").value);
  const rawRoldanaInf = parseFloat(document.getElementById("roldanaInf").value);

  const valores = {
    alturaTotal: formatNum(rawAlturaTotal, 2, 30),
    alturaBase: formatNum(rawAlturaBase, 2, 1.2),
    roldanaSup: formatNum(rawRoldanaSup, 2, 28.5),
    roldanaInf: formatNum(rawRoldanaInf, 2, 27.3),
    rol1Sup: formatNum(document.getElementById("rol1Sup").value, 2, 29.0),
    rol1Inf: formatNum(document.getElementById("rol1Inf").value, 2, 27.8),
    rol2Sup: formatNum(document.getElementById("rol2Sup").value, 2, 26.0),
    rol2Inf: formatNum(document.getElementById("rol2Inf").value, 2, 24.8),
    rol3Sup: formatNum(document.getElementById("rol3Sup").value, 2, 23.0),
    rol3Inf: formatNum(document.getElementById("rol3Inf").value, 2, 21.8),
    alturaEdificio: formatNum(document.getElementById("alturaEdificio").value, 2, 12.0),
    alturaEscalera: formatNum(document.getElementById("alturaEscaleraGato").value, 2, 2.4)
  };

  const avisos = [];
  if (rawAlturaTotal <= 0 || isNaN(rawAlturaTotal)) {
    avisos.push("La altura total debe ser mayor a 0 m.");
  }
  if (!isNaN(rawAlturaBase) && !isNaN(rawAlturaTotal) && rawAlturaBase > rawAlturaTotal) {
    avisos.push("La altura de base/pedestal supera la altura total ingresada.");
  }

  obtenerImagenTorre(tipoTorre, (img, cargada) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!cargada || !img) {
      avisos.push(
        `No se encontró "${modelo.src}". Guarda la imagen en img/ o cárgala con el botón "Imagen base de este modelo".`
      );
      setAviso("avisoTorre", avisos.join(" "), "error");

      ctx.save();
      ctx.strokeStyle = "#94a3b8";
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);
      ctx.setLineDash([]);

      setFuenteRelleno(ctx, "#dc2626", "center", "middle", 20);
      ctx.fillText(modelo.nombre.toUpperCase(), canvas.width / 2, canvas.height / 2 - 40);

      setFuenteRelleno(ctx, "#334155", "center", "middle", 15);
      ctx.fillText(`Ruta esperada: ${modelo.src}`, canvas.width / 2, canvas.height / 2);
      ctx.fillText("Sube la imagen a la carpeta img/ de tu repositorio o selecciónala arriba.", canvas.width / 2, canvas.height / 2 + 30);
      ctx.restore();
      return;
    }

    setAviso("avisoTorre", avisos.join(" "), avisos.length ? "warning" : "error");

    const pad = 20;
    const maxW = canvas.width - pad * 2;
    const maxH = canvas.height - pad * 2;
    const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const drawX = (canvas.width - drawW) / 2;
    const drawY = (canvas.height - drawH) / 2;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    const sPos = modelo.sitioPos || { xRatio: 0.24, yRatio: 0.22 };
    drawTextWithHalo(ctx, sitio, drawX + drawW * sPos.xRatio, drawY + drawH * sPos.yRatio, {
      color: "#dc2626",
      align: "center",
      baseline: "middle",
      size: 28,
      padX: 6,
      padY: 3
    });

    const etiquetas = modelo.cotas(valores);
    etiquetas.forEach((item) => {
      const tx = drawX + drawW * item.xRatio;
      const ty = drawY + drawH * item.yRatio;
      const fontSize = item.size || 20;

      drawTextWithHalo(ctx, item.texto, tx, ty, {
        color: "#111827",
        align: "left",
        baseline: "middle",
        size: fontSize,
        padX: 4,
        padY: 2
      });
    });
  });
}

document.getElementById("customTorreImg")?.addEventListener("change", (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const tipo = document.getElementById("torreTipo").value;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      cacheImagenesTorre[tipo] = img;
      customTorreCargada[tipo] = true;
      dibujarTorreElevacion();
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

document.getElementById("btnRestaurarImgTorre")?.addEventListener("click", () => {
  const tipo = document.getElementById("torreTipo").value;
  delete cacheImagenesTorre[tipo];
  delete customTorreCargada[tipo];
  const inputFile = document.getElementById("customTorreImg");
  if (inputFile) inputFile.value = "";
  dibujarTorreElevacion();
});
/* =========================================================
   PESTAÑA 5: DIAGRAMA RUTA AL SITIO (MAPA + CUADRO ROJO)
   ========================================================= */
let mapaRuta = null;
let capaRutaLinea = null;
let marcadorCustodio = null;
let marcadorEstacion = null;
let imagenMapaBase = null;

const estadoCuadroRuta = {
  boxX: 0.44,
  boxY: 0.08,
  boxW: 0.52,
  boxH: 0.78,
  targetX: 0.12,
  targetY: 0.75
};

async function resolverUbicacionRuta(texto) {
  const coords = parsearCoordenadaUniversal(texto);
  if (coords) {
    return { ...coords, nombreCorto: texto };
  }

  const baseNom = "https://" + "nominatim.openstreetmap.org/search?format=json&limit=1&q=";
  const url = baseNom + encodeURIComponent(texto);
  const resp = await fetch(url, {
    headers: { Accept: "application/json" }
  });
  if (!resp.ok) return null;
  const data = await resp.json();
  if (Array.isArray(data) && data.length > 0) {
    return {
      lat: parseFloat(data[0].lat),
      lon: parseFloat(data[0].lon),
      nombreCorto: texto.toUpperCase()
    };
  }

  return null;
}

async function calcularYTrazarRuta() {
  const origRaw = document.getElementById("rutaOrigen")?.value.trim() || "";
  const destRaw = document.getElementById("rutaDestino")?.value.trim() || "";
  const detalleInput = document.getElementById("rutaDetalleTexto");

  if (!origRaw || !destRaw) {
    setAviso("avisoRuta", "Ingresa tanto el punto de origen (custodio/referencia) como el destino (sitio).", "error");
    return;
  }

  setAviso("avisoRuta", "Calculando ruta y geocodificando puntos...", "warning");
  inicializarMapaRuta();

  try {
    const [origGeo, destGeo] = await Promise.all([
      resolverUbicacionRuta(origRaw),
      resolverUbicacionRuta(destRaw)
    ]);

    if (!origGeo || !destGeo) {
      setAviso("avisoRuta", "No se pudo ubicar uno de los puntos. Verifica las coordenadas o el nombre del lugar.", "error");
      return;
    }

    if (capaRutaLinea) { mapaRuta.removeLayer(capaRutaLinea); capaRutaLinea = null; }
    if (marcadorCustodio) { mapaRuta.removeLayer(marcadorCustodio); marcadorCustodio = null; }
    if (marcadorEstacion) { mapaRuta.removeLayer(marcadorEstacion); marcadorEstacion = null; }

    marcadorCustodio = L.circleMarker([origGeo.lat, origGeo.lon], {
      radius: 8, color: "#1d4ed8", fillColor: "#3b82f6", fillOpacity: 0.95, weight: 2
    }).addTo(mapaRuta).bindPopup("Origen: " + origGeo.nombreCorto);

    marcadorEstacion = L.circleMarker([destGeo.lat, destGeo.lon], {
      radius: 9, color: "#b91c1c", fillColor: "#ef4444", fillOpacity: 0.95, weight: 2
    }).addTo(mapaRuta).bindPopup("Destino: " + destGeo.nombreCorto);

    let coordsRuta = [[origGeo.lat, origGeo.lon], [destGeo.lat, destGeo.lon]];
    let distanciaKm = null;
    let duracionMin = null;
    let pasosTexto = "";
    let giroLlegada = "";

    try {
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${origGeo.lon},${origGeo.lat};${destGeo.lon},${destGeo.lat}?overview=full&geometries=geojson&steps=true`;
      const respOsrm = await fetch(osrmUrl);
      if (respOsrm.ok) {
        const jsonOsrm = await respOsrm.json();
        if (jsonOsrm.routes && jsonOsrm.routes.length > 0) {
          const r0 = jsonOsrm.routes[0];
          coordsRuta = r0.geometry.coordinates.map((c) => [c[1], c[0]]);
          distanciaKm = (r0.distance / 1000).toFixed(1);
          duracionMin = Math.round(r0.duration / 60);

          if (r0.legs && r0.legs[0] && r0.legs[0].steps) {
            const tramosAgrupados = [];

            r0.legs[0].steps.forEach((step) => {
              const nombre = (step.name || "").trim().toUpperCase();
              if (!nombre) return;
              const ultimo = tramosAgrupados[tramosAgrupados.length - 1];
              if (ultimo && ultimo.nombre === nombre) {
                ultimo.duracion += step.duration || 0;
                ultimo.distancia += step.distance || 0;
              } else {
                tramosAgrupados.push({
                  nombre,
                  duracion: step.duration || 0,
                  distancia: step.distance || 0
                });
              }
            });

            const principales = tramosAgrupados.filter((t) => {
              const esViaImportante = /^(AV\.|AVENIDA|CARRETERA|PANAMERICANA|VÍA|VIA|AUTOPISTA|ÓVALO|OVALO|PLAZA|PARQUE|PUENTE|PASEO|MALECÓN|MALECON)/i.test(t.nombre);
              return esViaImportante || t.duracion >= 60 || t.distancia >= 400;
            });

            let clave = [];
            if (principales.length <= 3) {
              clave = principales;
            } else {
              clave = [
                principales[0],
                principales[Math.floor(principales.length / 2)],
                principales[principales.length - 1]
              ];
            }

            const frasesTramos = clave.map((t, idx) => {
              const mins = Math.max(1, Math.round(t.duracion / 60));
              if (idx === 0) {
                return `TOMAR ${t.nombre} (UNOS ${mins} MIN)`;
              } else if (idx === 1) {
                return `LUEGO CONTINUAR POR ${t.nombre} DURANTE APROX. ${mins} MIN`;
              } else {
                return `Y SEGUIR POR ${t.nombre} (${mins} MIN MÁS)`;
              }
            });

            if (frasesTramos.length > 0) {
              pasosTexto = ` Y ${frasesTramos.join(", ")}`;
            }

            const pasos = r0.legs[0].steps;
            for (let i = pasos.length - 1; i >= Math.max(0, pasos.length - 3); i--) {
              const mod = pasos[i].maneuver?.modifier || "";
              if (mod.includes("right")) {
                giroLlegada = " GIRANDO HACIA LA DERECHA";
                break;
              } else if (mod.includes("left")) {
                giroLlegada = " GIRANDO HACIA LA IZQUIERDA";
                break;
              }
            }
          }
        }
      }
    } catch (_) {}

    let refCercana = "";
    try {
      const revUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${destGeo.lat}&lon=${destGeo.lon}&zoom=17&addressdetails=1`;
      const respRev = await fetch(revUrl, { headers: { "Accept-Language": "es" } });
      if (respRev.ok) {
        const jsonRev = await respRev.json();
        const addr = jsonRev.address || {};
        const ref = addr.amenity || addr.suburb || addr.neighbourhood || addr.quarter || "";
        if (ref) {
          refCercana = ` (CERCA A ${ref.toUpperCase()})`;
        }
      }
    } catch (_) {}

    if (detalleInput && (!detalleInput.value.trim() || detalleInput.value.includes("SACAR LLAVES EN") || detalleInput.value.includes("RECOGER LLAVES EN") || detalleInput.value.includes("TIEMPO TOTAL"))) {
      let textoTiempoTotal = "";
      if (duracionMin !== null) {
        const totalConTolerancia = duracionMin + 20;
        const hrs = Math.floor(totalConTolerancia / 60);
        const mins = totalConTolerancia % 60;

        let parteTiempo = "";
        if (hrs > 0 && mins > 0) {
          parteTiempo = `${hrs} ${hrs === 1 ? "HORA" : "HORAS"} Y ${mins} MINUTOS`;
        } else if (hrs > 0) {
          parteTiempo = `${hrs} ${hrs === 1 ? "HORA" : "HORAS"}`;
        } else {
          parteTiempo = `${mins} MINUTOS`;
        }

        textoTiempoTotal = ` TIEMPO TOTAL ${parteTiempo} DEL CUSTODIO HASTA LA ESTACIÓN.`;
      }
      detalleInput.value = `RECOGER LLAVES EN ${origGeo.nombreCorto.toUpperCase()}${pasosTexto}${giroLlegada} HASTA LLEGAR A ESTACIÓN ${getSitio()}${refCercana}.${textoTiempoTotal}`;
    }

    capaRutaLinea = L.polyline(coordsRuta, {
      color: "#2563eb",
      weight: 6,
      opacity: 0.88,
      lineJoin: "round"
    }).addTo(mapaRuta);

    const bounds = capaRutaLinea.getBounds().pad(0.25);


       

    mapaRuta.fitBounds(bounds);

    setAviso("avisoRuta", "", "error");
    setTimeout(() => {
      if (mapaRuta) mapaRuta.invalidateSize();
      capturarMapaParaCanvasRuta();
    }, 650);
  } catch (err) {
    console.error(err);
    setAviso("avisoRuta", "Error al calcular la ruta. Verifica tu conexión a internet.", "error");
  }
}

function inicializarMapaRuta() {
  if (mapaRuta) return;
  if (typeof L === "undefined") {
    setTimeout(inicializarMapaRuta, 200);
    return;
  }
  const el = document.getElementById("mapaRutaLeaflet");
  if (!el) return;

  mapaRuta = L.map("mapaRutaLeaflet", {
    preferCanvas: true,
    fadeAnimation: false,
    zoomAnimation: false
  }).setView([-12.06, -77.04], 12);

  // Servidor rápido con soporte CORS nativo
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    crossOrigin: true,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(mapaRuta);

  mapaRuta.on("moveend zoomend", () => {
    setTimeout(capturarMapaParaCanvasRuta, 400);
  });

  setTimeout(() => {
    if (mapaRuta) mapaRuta.invalidateSize();
  }, 150);
}

async function capturarMapaParaCanvasRuta() {
  const mapEl = document.getElementById("mapaRutaLeaflet");
  if (!mapEl) return;

  // Método 1: Duplicación exacta del contenedor Leaflet con dom-to-image-more
  if (typeof domtoimage !== "undefined") {
    try {
      const dataUrl = await domtoimage.toPng(mapEl, {
        width: mapEl.clientWidth,
        height: mapEl.clientHeight,
        cacheBust: false
      });
      const img = new Image();
      img.onload = () => {
        imagenMapaBase = img;
        dibujarCanvasRutaFinal();
      };
      img.src = dataUrl;
      return;
    } catch (e) {
      console.warn("Respaldo vectorial activado:", e);
    }
  }

  // Método 2 (Respaldo automático si algún navegador bloquea CORS):
  // Proyecta el mapa directamente desde las teselas en caché de Leaflet
  const targetCanvas = document.getElementById("canvasRutaFinal");
  if (!targetCanvas || !mapaRuta) return;

  const w = targetCanvas.width;
  const h = targetCanvas.height;
  const offCanvas = document.createElement("canvas");
  offCanvas.width = w;
  offCanvas.height = h;
  const octx = offCanvas.getContext("2d");

  octx.fillStyle = "#f1f5f9";
  octx.fillRect(0, 0, w, h);

  const zoom = Math.round(mapaRuta.getZoom());
  const center = mapaRuta.getCenter();
  const centerPx = mapaRuta.project(center, zoom);
  const topLeftPx = L.point(centerPx.x - w / 2, centerPx.y - h / 2);

  const tileSize = 256;
  const minTileX = Math.floor(topLeftPx.x / tileSize);
  const maxTileX = Math.floor((topLeftPx.x + w) / tileSize);
  const minTileY = Math.floor(topLeftPx.y / tileSize);
  const maxTileY = Math.floor((topLeftPx.y + h) / tileSize);
  const maxIndex = Math.pow(2, zoom);
  const hostTile = "https://tile.openstreetmap.org/";
  const promesas = [];

  for (let tx = minTileX; tx <= maxTileX; tx++) {
    for (let ty = minTileY; ty <= maxTileY; ty++) {
      if (ty < 0 || ty >= maxIndex) continue;
      const normX = ((tx % maxIndex) + maxIndex) % maxIndex;
      const drawX = Math.round(tx * tileSize - topLeftPx.x);
      const drawY = Math.round(ty * tileSize - topLeftPx.y);

      promesas.push(
        new Promise((resolve) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => {
            octx.drawImage(img, drawX, drawY, tileSize, tileSize);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = hostTile + zoom + "/" + normX + "/" + ty + ".png";
        })
      );
    }
  }

  await Promise.all(promesas);

  if (capaRutaLinea) {
    const latlngs = capaRutaLinea.getLatLngs();
    if (latlngs.length > 1) {
      octx.save();
      octx.strokeStyle = "#2563eb";
      octx.lineWidth = 6;
      octx.lineJoin = "round";
      octx.lineCap = "round";
      octx.beginPath();
      latlngs.forEach((ll, idx) => {
        const pt = mapaRuta.project(ll, zoom).subtract(topLeftPx);
        if (idx === 0) octx.moveTo(pt.x, pt.y);
        else octx.lineTo(pt.x, pt.y);
      });
      octx.stroke();
      octx.restore();
    }
  }

  imagenMapaBase = offCanvas;
  dibujarCanvasRutaFinal();
}

function envolverTextoCanvas(ctx, texto, maxWidth) {
  const palabras = texto.split(/\s+/);
  const lineas = [];
  let lineaActual = "";

  palabras.forEach((palabra) => {
    const prueba = lineaActual ? `${lineaActual} ${palabra}` : palabra;
    if (ctx.measureText(prueba).width <= maxWidth) {
      lineaActual = prueba;
    } else {
      if (lineaActual) lineas.push(lineaActual);
      lineaActual = palabra;
    }
  });
  if (lineaActual) lineas.push(lineaActual);
  return lineas;
}

function dibujarCanvasRutaFinal() {
  const canvas = document.getElementById("canvasRutaFinal");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (imagenMapaBase) {
    ctx.drawImage(imagenMapaBase, 0, 0, canvas.width, canvas.height);
  } else {
    ctx.fillStyle = "#64748b";
    ctx.font = "bold 18px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Presiona 'Trazar Ruta y Generar Texto' para cargar el mapa", canvas.width / 2, canvas.height / 2);
  }
  const bx = estadoCuadroRuta.boxX * canvas.width;
  const by = estadoCuadroRuta.boxY * canvas.height;
  const bw = estadoCuadroRuta.boxW * canvas.width;
  const tx = estadoCuadroRuta.targetX * canvas.width;
  const ty = estadoCuadroRuta.targetY * canvas.height;

  const textoDetalle = (document.getElementById("rutaDetalleTexto")?.value || "SACAR LLAVES EN...").toUpperCase();
  const padInterno = 20;
  const maxTextW = bw - padInterno * 2;
  const fontSize = 20;
  const lineHeight = 26;

  ctx.save();
  ctx.font = `bold ${fontSize}px Arial, Helvetica, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  const lineas = envolverTextoCanvas(ctx, textoDetalle, maxTextW);
  const altoCalculado = Math.max(85, lineas.length * lineHeight + padInterno * 2 - 4);
  const bh = Math.min(altoCalculado, canvas.height - by - 16);

  estadoCuadroRuta.boxH = bh / canvas.height;

  ctx.strokeStyle = "#ef1d1d";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(bx + 12, by + Math.min(24, bh * 0.25));
  ctx.lineTo(tx, ty - 6);
  ctx.moveTo(bx + 12, by + bh - Math.min(24, bh * 0.25));
  ctx.lineTo(tx, ty + 6);
  ctx.stroke();

  const radio = 22;
  ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, radio);
  ctx.fill();

  ctx.strokeStyle = "rgba(239, 29, 29, 0.85)";
  ctx.lineWidth = 4;
  ctx.stroke();

  let curY = by + padInterno;
  lineas.forEach((linea) => {
    if (curY + lineHeight > by + bh - 8) return;
    ctx.lineJoin = "round";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.strokeText(linea, bx + padInterno, curY);

    ctx.fillStyle = "rgba(220, 20, 20, 0.95)";
    ctx.fillText(linea, bx + padInterno, curY);
    curY += lineHeight;
  });

  ctx.restore();

}

(function habilitarArrastreCuadroRuta() {
  const canvas = document.getElementById("canvasRutaFinal");
  if (!canvas) return;
  let modoArrastre = null;
  let offsetX = 0;
  let offsetY = 0;

  const getCoords = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      nx: (e.clientX - r.left) / r.width,
      ny: (e.clientY - r.top) / r.height
    };
  };

  canvas.addEventListener("pointerdown", (e) => {
    const { nx, ny } = getCoords(e);
    const distTarget = Math.hypot(nx - estadoCuadroRuta.targetX, ny - estadoCuadroRuta.targetY);
    if (distTarget < 0.06) {
      modoArrastre = "target";
      canvas.setPointerCapture(e.pointerId);
      return;
    }
    if (
      nx >= estadoCuadroRuta.boxX &&
      nx <= estadoCuadroRuta.boxX + estadoCuadroRuta.boxW &&
      ny >= estadoCuadroRuta.boxY &&
      ny <= estadoCuadroRuta.boxY + estadoCuadroRuta.boxH
    ) {
      modoArrastre = "box";
      offsetX = nx - estadoCuadroRuta.boxX;
      offsetY = ny - estadoCuadroRuta.boxY;
      canvas.setPointerCapture(e.pointerId);
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!modoArrastre) return;
    const { nx, ny } = getCoords(e);
    if (modoArrastre === "target") {
      estadoCuadroRuta.targetX = Math.max(0.02, Math.min(0.95, nx));
      estadoCuadroRuta.targetY = Math.max(0.02, Math.min(0.95, ny));
    } else if (modoArrastre === "box") {
      estadoCuadroRuta.boxX = Math.max(0.02, Math.min(1 - estadoCuadroRuta.boxW - 0.02, nx - offsetX));
      estadoCuadroRuta.boxY = Math.max(0.02, Math.min(1 - estadoCuadroRuta.boxH - 0.02, ny - offsetY));
    }
    dibujarCanvasRutaFinal();
  });

  canvas.addEventListener("pointerup", () => {
    modoArrastre = null;
  });
})();
function dibujarTabActiva(tabId) {
  if (tabId === "tabSpat") dibujarSpat();
  else if (tabId === "tabPerimetro") dibujarPerimetro();
  else if (tabId === "tabTorre") dibujarTorreElevacion();
  else if (tabId === "tabRuta") {
    inicializarMapaRuta();
    setTimeout(() => {
      if (mapaRuta) mapaRuta.invalidateSize();
      dibujarCanvasRutaFinal();
    }, 150);
  } else if (tabId === "tabDiagramaTablero" && typeof window.draw === "function") {
    window.draw();
  }
}

function dibujarTodo() {
  dibujarSpat();
  dibujarPerimetro();
  dibujarTorreElevacion();
  dibujarCanvasRutaFinal();
}

const tabBtns = Array.from(document.querySelectorAll("nav.tabs .tab-btn"));
tabBtns.forEach((btn, idx) => {
  btn.addEventListener("click", () => {
    const targetId = btn.getAttribute("data-tab");
    if (targetId) activarTab(targetId, btn);
  });

  btn.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const dir = e.key === "ArrowRight" ? 1 : -1;
      const nextIdx = (idx + dir + tabBtns.length) % tabBtns.length;
      const nextBtn = tabBtns[nextIdx];
      nextBtn.focus();
      const targetId = nextBtn.getAttribute("data-tab");
      if (targetId) activarTab(targetId, nextBtn);
    }
  });
});

const allInputs = new Array(
  "sitio", "globalTipoTorre", "globalAlturaTorre",
  "spatTipoTorre", "cantidadPozos", "val50", "val60", "val70",
  "perAncho", "perLargo", "perTipoTorre", "perFormatoCoord",
  "coordA", "coordB", "coordC", "coordD",
  "torreTipo", "alturaTorre", "alturaBase", "roldanaSup", "roldanaInf",
  "rol1Sup", "rol1Inf", "rol2Sup", "rol2Inf", "rol3Sup", "rol3Inf",
  "alturaEdificio", "alturaEscaleraGato",
  "rutaOrigen", "rutaDestino", "rutaDetalleTexto"
);

function guardarEstadoLocal() {
  try {
    const data = { inputs: {} };
    allInputs.forEach((id) => {
      const el = document.getElementById(id);
      if (el) data.inputs[id] = el.value;
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (_) {}
}

function restaurarEstadoLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data.inputs) {
      allInputs.forEach((id) => {
        const el = document.getElementById(id);
        if (el && typeof data.inputs[id] === "string") {
          el.value = data.inputs[id];
        }
      });
    }
  } catch (_) {}
}

document.getElementById("rutaDestino")?.addEventListener("input", (e) => {
  if (e.currentTarget.value.trim()) {
    e.currentTarget.dataset.manualEdit = "1";
  } else {
    delete e.currentTarget.dataset.manualEdit;
  }
});

allInputs.forEach((id) => {
  const el = document.getElementById(id);
  if (!el) return;

  const onChangeHandler = () => {
    guardarEstadoLocal();

    if (id === "sitio") {
      const inpTab7 = document.querySelector("#tabDiagramaTablero #siteNameTablero");
      if (inpTab7) {
        inpTab7.value = getSitio();
        if (typeof window.draw === "function") window.draw();
      }
      dibujarTodo();
    } else if (id === "torreTipo" || id === "globalTipoTorre") {
      sincronizarModeloTorreGlobal(el.value, id);
      dibujarTodo();
    } else if (id === "spatTipoTorre" || id === "perTipoTorre") {
      sincronizarSimboloDesdePestana1o2(el.value, id);
      dibujarSpat();
      dibujarPerimetro();
    } else if (id === "alturaTorre" || id === "globalAlturaTorre") {
      sincronizarAlturaGlobal(el.value, id);
      dibujarTorreElevacion();
    } else if (id === "rutaDetalleTexto") {
      dibujarCanvasRutaFinal();
    } else {
      dibujarTodo();
    }
  };

  el.addEventListener("input", onChangeHandler);
  el.addEventListener("change", onChangeHandler);
});

document.addEventListener("keydown", (e) => {
  if (e.key === "F10") {
    e.preventDefault();
    document.getElementById("btnDescargarTodoLote")?.click();
  } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    const activePanel = document.querySelector(".tab-panel.active");
    if (!activePanel) return;
    if (activePanel.id === "tabSpat") document.getElementById("btnDescargarSpat")?.click();
    else if (activePanel.id === "tabPerimetro") document.getElementById("btnDescargarPer")?.click();
    else if (activePanel.id === "tabTorre") document.getElementById("btnDescargarTorre")?.click();
    else if (activePanel.id === "tabEquipos" && typeof window.descargarDiagramaEquiposNuevo === "function") window.descargarDiagramaEquiposNuevo();
    else if (activePanel.id === "tabRuta") document.getElementById("btnDescargarRuta")?.click();
    else if (activePanel.id === "tabPanoramico360" && typeof window.descargarPanoramicos360 === "function") window.descargarPanoramicos360();
    else if (activePanel.id === "tabDiagramaTablero" && typeof window.downloadPNG === "function") window.downloadPNG();
  }
});

document.getElementById("btnConvertirCoordsGMS")?.addEventListener("click", () => {
  const selFormato = document.getElementById("perFormatoCoord");
  if (selFormato) selFormato.value = "gms";
  new Array("coordA", "coordB", "coordC", "coordD").forEach((cid) => {
    const inp = document.getElementById(cid);
    if (inp && inp.value.trim()) {
      inp.value = formatearCoordenadaSegunModo(inp.value);
    }
  });
  const destInput = document.getElementById("rutaDestino");
  if (destInput) delete destInput.dataset.manualEdit;
  guardarEstadoLocal();
  dibujarPerimetro();
});

document.getElementById("btnActualizarSpat")?.addEventListener("click", dibujarSpat);
document.getElementById("btnDescargarSpat")?.addEventListener("click", () => {
  dibujarSpat();
  descargarCanvas("canvasSpat", "1_ESQUEMA_SPAT");
});

document.getElementById("btnActualizarPer")?.addEventListener("click", dibujarPerimetro);
document.getElementById("btnDescargarPer")?.addEventListener("click", () => {
  dibujarPerimetro();
  descargarCanvas("canvasPerimetro", "2_ESQUEMA_PERIMETRO");
});

document.getElementById("btnActualizarTorre")?.addEventListener("click", dibujarTorreElevacion);
document.getElementById("btnDescargarTorre")?.addEventListener("click", () => {
  const modelo = document.getElementById("torreTipo").value.toUpperCase();
  dibujarTorreElevacion();
  descargarCanvas("canvasTorre", `3_ESQUEMA_TORRE_${modelo}`);
});

document.getElementById("btnCalcularRuta")?.addEventListener("click", calcularYTrazarRuta);
document.getElementById("btnRedibujarRuta")?.addEventListener("click", capturarMapaParaCanvasRuta);
document.getElementById("btnAbrirGoogleMaps")?.addEventListener("click", () => {
  const orig = encodeURIComponent(document.getElementById("rutaOrigen")?.value || "");
  const dest = encodeURIComponent(document.getElementById("rutaDestino")?.value || "");
  const baseGmaps = "https://www.google.com/maps/dir/?api=1&origin=";
  window.open(baseGmaps + orig + "&destination=" + dest + "&travelmode=driving", "_blank", "noopener,noreferrer");
});
document.getElementById("btnDescargarRuta")?.addEventListener("click", () => {
  dibujarCanvasRutaFinal();
  descargarCanvas("canvasRutaFinal", "5_DIAGRAMA_RUTA_SITIO");
});

document.getElementById("btnDescargarTodoLote")?.addEventListener("click", () => {
  dibujarTodo();
  const modelo = (document.getElementById("torreTipo")?.value || "TORRE").toUpperCase();
  const tareas = new Array(
    () => descargarCanvas("canvasSpat", "1_ESQUEMA_SPAT"),
    () => descargarCanvas("canvasPerimetro", "2_ESQUEMA_PERIMETRO"),
    () => descargarCanvas("canvasTorre", `3_ESQUEMA_TORRE_${modelo}`)
  );
  if (typeof window.descargarDiagramaEquiposNuevo === "function") {
    tareas.push(() => window.descargarDiagramaEquiposNuevo());
  }
  if (imagenMapaBase) {
    tareas.push(() => descargarCanvas("canvasRutaFinal", "5_DIAGRAMA_RUTA_SITIO"));
  }
  if (typeof window.descargarPanoramicos360 === "function") {
    tareas.push(() => window.descargarPanoramicos360());
  }
  tareas.forEach((fn, idx) => {
    setTimeout(fn, idx * 750);
  });
});

document.getElementById("btnNuevoSitioConBase")?.addEventListener("click", () => {
  const sitioInput = document.getElementById("sitio");
  if (sitioInput) {
    sitioInput.value = "";
    sitioInput.focus();
  }
  new Array("coordA", "coordB", "coordC", "coordD", "rutaOrigen", "rutaDestino", "rutaDetalleTexto").forEach((cid) => {
    const el = document.getElementById(cid);
    if (el) {
      el.value = "";
      delete el.dataset.manualEdit;
    }
  });
  imagenMapaBase = null;
  guardarEstadoLocal();
  dibujarTodo();
});

document.getElementById("btnResetTodo")?.addEventListener("click", () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (_) {}
  location.reload();
});

restaurarEstadoLocal();
actualizarCamposTorre();
dibujarSpat();

const inpTab7 = document.querySelector("#tabDiagramaTablero #siteNameTablero");
const inpGlobalSitio = document.getElementById("sitio");
if (inpTab7 && inpGlobalSitio) {
  inpTab7.value = getSitio();
  if (typeof window.draw === "function") window.draw();

  inpTab7.addEventListener("input", () => {
    inpGlobalSitio.value = inpTab7.value;
    guardarEstadoLocal();
    dibujarTodo();
  });
}

// =========================================================
// MODO OSCURO GLOBAL (SINCRONIZADO CON PESTAÑA 4)
// =========================================================
function aplicarTemaGlobal(esOscuro) {
  document.body.classList.toggle("dark-mode", esOscuro);
  const tabEq = document.getElementById("tabEquipos");
  if (tabEq) tabEq.classList.toggle("oscuro", esOscuro);

  const btnGlobal = document.getElementById("btnTemaGlobal");
  const btnTab4 = document.getElementById("btnTema");
  const texto = esOscuro ? "☀️ Modo Claro" : "🌙 Modo Oscuro";
  if (btnGlobal) btnGlobal.textContent = texto;
  if (btnTab4) btnTab4.textContent = texto;

  localStorage.setItem("f10_tema_oscuro", esOscuro ? "1" : "0");
}

document.getElementById("btnTemaGlobal")?.addEventListener("click", () => {
  aplicarTemaGlobal(!document.body.classList.contains("dark-mode"));
});

document.getElementById("btnTema")?.addEventListener("click", () => {
  setTimeout(() => {
    const esOscuro = document.getElementById("tabEquipos")?.classList.contains("oscuro");
    aplicarTemaGlobal(Boolean(esOscuro));
  }, 10);
});

if (localStorage.getItem("f10_tema_oscuro") === "1") {
  aplicarTemaGlobal(true);
}

// =========================================================
// OCULTAR / ANCLAR ENCABEZADO PARA MAYOR ÁREA DE TRABAJO
// =========================================================
function toggleEncabezado(ocultar) {
  const header = document.querySelector("header") || document.querySelector(".header-principal") || document.querySelector(".top-panel");
  const navTabs = document.querySelector("nav.tabs");
  const barraSitio = document.getElementById("sitio")?.closest(".grid, .row, .card, .panel, .global-bar, div[class*='grid']");
  const btnOcultar = document.getElementById("btnToggleHeader");
  let btnFlotante = document.getElementById("btnMostrarHeaderFlotante");

  // Si el botón flotante quedó atrapado dentro de una pestaña oculta, moverlo directamente al <body>
  if (btnFlotante && btnFlotante.parentElement !== document.body) {
    document.body.appendChild(btnFlotante);
  }

  if (header) header.style.display = ocultar ? "none" : "";
  if (navTabs) navTabs.style.display = ocultar ? "none" : "";
  if (barraSitio && barraSitio !== document.body && !barraSitio.classList.contains("container") && !barraSitio.classList.contains("app")) {
    barraSitio.style.display = ocultar ? "none" : "";
  }

  if (btnFlotante) {
    btnFlotante.style.display = ocultar ? "block" : "none";
    btnFlotante.style.pointerEvents = "auto";
    btnFlotante.style.zIndex = "999999";
  }
  if (btnOcultar) {
    btnOcultar.textContent = ocultar ? "🔽 Mostrar Menú" : "🔼 Ocultar Menú";
  }

  if (typeof mapaRuta !== "undefined" && mapaRuta) {
    setTimeout(() => mapaRuta.invalidateSize(), 120);
  }
  window.dispatchEvent(new Event("resize"));
}

// Delegación global de eventos para que el clic funcione siempre sin importar dónde esté el botón
document.addEventListener("click", (e) => {
  if (e.target.closest("#btnToggleHeader")) {
    toggleEncabezado(true);
  } else if (e.target.closest("#btnMostrarHeaderFlotante")) {
    toggleEncabezado(false);
  }
});

// Atajo rápido: Alt + H para ocultar o mostrar el encabezado desde cualquier pestaña
document.addEventListener("keydown", (e) => {
  if (e.altKey && e.key.toLowerCase() === "h") {
    e.preventDefault();
    const btnFlotante = document.getElementById("btnMostrarHeaderFlotante");
    const estaOculto = btnFlotante && btnFlotante.style.display === "block";
    toggleEncabezado(!estaOculto);
  }
});