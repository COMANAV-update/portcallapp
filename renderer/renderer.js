// =======================
// INTEGRATED TRANSLATIONS
// =======================
const TRANSLATIONS = {
  "en": {
    "vessel_specs": "1. Vessel Specifications",
    "vessel_name": "Vessel Name",
    "imo": "IMO Number",
    "flag": "Flag",
    "grt": "GRT",
    "dwt": "DWT",
    "loa": "LOA (m)",
    "tva": "TVA",
    "owner": "Owner / Manager",
    "description": "Description",
    "quantity": "Qty",
    "unit": "Unit",
    "voyage_parties": "2. Voyage & Parties",
    "port_from": "Port From",
    "port_to": "Port To",
    "current_port": "Current Port",
    "arrival_date": "Arrival Date",
    "berthing_date": "Berthing Date",
    "sailing_date": "Sailing Date",
    "shipper": "Shipper",
    "receiver": "Receiver",
    "op_selection": "3. Operation Mode",
    "import": "Import",
    "export": "Export",
    "cargo_decl": "4. Cargo Declaration",
    "add_item": "ADD",
    "btn_generate": "1. Generate DOCX Dossier",
    "btn_pdf": "2. Export to PDF",
    "btn_folder": "Open Output Folder",
    "log_online": "Vessel Dossier V0.1 Online. Ready for processing.",
    "log_searching": "Searching for",
    "log_found": "Vessel data filled.",
    "log_not_found": "Vessel not found or API error.",
    "log_op_set": "Operation set to",
    "log_gen_docx": "Generating Word files...",
    "log_docx_ready": "Word files ready.",
    "log_pdf_converting": "Generating PDFs via Word...",
    "log_pdf_done": "PDF Export Complete!",
    "log_error": "An error occurred.",
    // --- NEW TRANSLATIONS ---
    "menu_file": "📁 FILE",
    "menu_open_folder": "Open Output Folder",
    "menu_quit": "Quit",
    "menu_tools": "🛠️ TOOLS",
    "menu_clear_all": "Clear All",
    "menu_view_logs": "View Logs",
    "menu_help": "❓ HELP",
    "help_title": "Vessel Dossier V0.1",
    "help_description": "Professional application for port call management and automated port document generation.",
    "help_developer": "Developer:",
    "help_contact": "Contact:",
    "help_close": "CLOSE",
    "clear_all": "CLEAR ALL 🗑️",
    "destination": "Destination:",
    "speed": "Speed (SOG):"
  },
  "fr": {
    "vessel_specs": "1. Spécifications du Navire",
    "vessel_name": "Nom du Navire",
    "imo": "N° IMO",
    "flag": "Pavillon",
    "grt": "Jauge Brute (GRT)",
    "dwt": "Port en Lourd (DWT)",
    "loa": "Longueur (LOA)",
    "tva": "TVA",
    "owner": "Armateur / Manager",
    "voyage_parties": "2. Voyage & Parties",
    "port_from": "Port de Provenance",
    "port_to": "Port de Destination",
    "current_port": "Port Actuel",
    "arrival_date": "Date d'Arrivée",
    "berthing_date": "Date d'Accostage",
    "sailing_date": "Date de Départ",
    "shipper": "Chargeur",
    "receiver": "Réceptionnaire",
    "op_selection": "3. Mode d'Opération",
    "import": "Importation",
    "export": "Exportation",
    "cargo_decl": "4. Déclaration de Cargaison",
    "add_item": "AJOUTER",
    "description": "Description",
    "quantity": "Qté",
    "unit": "Unité",
    "btn_generate": "1. Générer le Dossier DOCX",
    "btn_pdf": "2. Exporter en PDF",
    "btn_folder": "Ouvrir le dossier de sortie",
    "log_online": "Vessel Dossier V0.1 en ligne. Prêt.",
    "log_searching": "Recherche de",
    "log_found": "Données du navire remplies.",
    "log_not_found": "Navire non trouvé ou erreur API.",
    "log_op_set": "Opération réglée sur",
    "log_gen_docx": "Génération des fichiers Word...",
    "log_docx_ready": "Fichiers Word prêts.",
    "log_pdf_converting": "Conversion PDF via Word en cours...",
    "log_pdf_done": "Export PDF terminé !",
    "log_error": "Une erreur est survenue.",
    // --- NEW TRANSLATIONS ---
    "menu_file": "📁 FICHIER",
    "menu_open_folder": "Ouvrir Dossier Sortie",
    "menu_quit": "Quitter",
    "menu_tools": "🛠️ OUTILS",
    "menu_clear_all": "Tout Effacer",
    "menu_view_logs": "Voir les Logs",
    "menu_help": "❓ AIDE",
    "help_title": "Vessel Dossier V0.1",
    "help_description": "Application professionnelle pour la gestion des escales et la génération automatisée de documents portuaires.",
    "help_developer": "Développeur :",
    "help_contact": "Contact :",
    "help_close": "FERMER",
    "clear_all": "TOUT EFFACER 🗑️",
    "destination": "Destination:",
    "speed": "Vitesse (SOG):"
  }
};

// =======================
// STATE & INIT
// =======================
let currentLang = 'fr';
const CARGO_MEMORY_KEY = 'vessel_cargo_memory';

document.addEventListener('DOMContentLoaded', () => {
  initI18n();
  loadCargoHistory(); 
  setupDatalist();   

  // =======================
  // MEMORY FIELDS SETUP
  // =======================
  
  // 1. Ports (Shared Memory)
  setupMemoryField('portFrom', 'vessel_ports_history');
  setupMemoryField('portTo', 'vessel_ports_history');

  // 2. Parties
  setupMemoryField('shipper', 'vessel_shipper_history');
  setupMemoryField('receiver', 'vessel_receiver_history');

  // 3. Owner/Manager
  setupMemoryField('owner', 'vessel_owner_history');
});

// =======================
// HELPER: MEMORY FIELD SETUP
// =======================
// Adds autocomplete (datalist) + local storage memory to any input
function setupMemoryField(inputId, storageKey) {
  const input = document.getElementById(inputId);
  if (!input) return;

  const listId = `dl_${inputId}`; // Unique ID for the datalist

  // 1. Load History
  let history = [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) history = JSON.parse(raw);
  } catch (e) { console.error(e); }

  // 2. Create Datalist Element (if not exists)
  let dl = document.getElementById(listId);
  if (!dl) {
    dl = document.createElement('datalist');
    dl.id = listId;
    document.body.appendChild(dl);
  }

  // 3. Populate Options
  dl.innerHTML = ''; 
  history.sort().forEach(item => {
    const opt = document.createElement('option');
    opt.value = item;
    dl.appendChild(opt);
  });

  // 4. Link Input to Datalist
  input.setAttribute('list', listId);

  // 5. Save new entries when user leaves the field (blur event)
  input.addEventListener('blur', () => {
    const val = input.value.trim();
    if (val && !history.some(h => h.toLowerCase() === val.toLowerCase())) {
      history.push(val);
      localStorage.setItem(storageKey, JSON.stringify(history));
      // Refresh the list immediately
      setupMemoryField(inputId, storageKey); 
    }
  });
}

// =======================
// I18N SYSTEM
// =======================
window.changeLang = (lang) => {
  currentLang = lang;
  const strings = TRANSLATIONS[lang];
  if (!strings) return;
  
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (strings[key]) el.textContent = strings[key];
  });
  
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (strings[key]) el.placeholder = strings[key];
  });

  const el = document.getElementById("logConsole");
  el.textContent = "> " + (strings["log_online"] || "Online");
  el.scrollTop = el.scrollHeight;
};

function log(key, val = "") {
  const el = document.getElementById("logConsole");
  const msg = (TRANSLATIONS[currentLang] && TRANSLATIONS[currentLang][key]) ? TRANSLATIONS[currentLang][key] : key;
  el.textContent += "\n> " + msg + " " + val;
  el.scrollTop = el.scrollHeight;
}

// =======================
// IMO FETCHING
// =======================
document.getElementById("imo").addEventListener("input", async (e) => {
  const imo = e.target.value.trim();
  if (imo.length === 7) {
    log("log_searching", `${imo} (Waiting for server...)`);
    
    const input = e.target;
    input.disabled = true;

    try {
      const data = await window.PortCallAPI.lookupVessel(imo);
      if (data) {
        document.getElementById("vesselName").value = data.vessel_name || "";
        document.getElementById("flag").value = data.flag || "";
        document.getElementById("grt").value = data.grt || "";
        document.getElementById("dwt").value = data.dwt || "";
        document.getElementById("loa").value = data.loa || "";
        document.getElementById("owner").value = data.owner || "";
        
        // News Bar
        document.getElementById("newsDest").textContent = data.destination || "---";
        const speed = data.sog || 0;
        document.getElementById("newsSpeed").textContent = speed + " kts";
        
        log("log_found");
      }
    } catch (err) {
      log("log_not_found");
    } finally {
      input.disabled = false;
      input.focus();
    }
  }
});

// =======================
// UI INTERACTIONS
// =======================
document.getElementById("currentPort").addEventListener("change", (e) => {
  document.getElementById("extraDakhla").style.display = (e.target.value === "DAKHLA") ? "grid" : "none";
});

// =======================
// CARGO LOGIC
// =======================
let cargoList = [];

function loadCargoHistory() {
  const historyRaw = localStorage.getItem(CARGO_MEMORY_KEY);
  setupDatalist(historyRaw ? JSON.parse(historyRaw) : []);
}

function saveToCargoHistory(name) {
  if (!name) return;
  let history = [];
  try {
    const raw = localStorage.getItem(CARGO_MEMORY_KEY);
    if (raw) history = JSON.parse(raw);
  } catch (e) {}
  
  if (!history.some(h => h.toLowerCase() === name.toLowerCase())) {
    history.push(name);
    localStorage.setItem(CARGO_MEMORY_KEY, JSON.stringify(history));
    setupDatalist(history);
  }
}

function setupDatalist(items = null) {
  let history = items;
  if (!history) {
    try { history = JSON.parse(localStorage.getItem(CARGO_MEMORY_KEY) || '[]'); } 
    catch (e) { history = []; }
  }

  let dl = document.getElementById('cargoDatalist');
  if (!dl) {
    dl = document.createElement('datalist');
    dl.id = 'cargoDatalist';
    document.body.appendChild(dl);
  }
  dl.innerHTML = '';
  history.sort().forEach(item => {
    const opt = document.createElement('option');
    opt.value = item;
    dl.appendChild(opt);
  });
}

document.getElementById("btnAddCargo").addEventListener("click", () => {
  const desc = document.getElementById("cargoDesc").value.trim();
  const qty = document.getElementById("cargoQty").value.trim();
  const unit = document.getElementById("cargoUnit").value.trim() || "MT";
  
  if (!desc || !qty) return;
  
  cargoList.push(`${desc} - ${qty} ${unit}`);
  saveToCargoHistory(desc);
  renderCargoList();
  
  document.getElementById("cargoDesc").value = "";
  document.getElementById("cargoQty").value = "";
  document.getElementById("cargoDesc").focus();
});

function renderCargoList() {
  const div = document.getElementById("cargoList");
  div.innerHTML = "";
  cargoList.forEach((item, index) => {
    div.innerHTML += `<div class="cargo-item"><span>${item}</span><button class="delete-btn" onclick="deleteCargoItem(${index})">X</button></div>`;
  });
}
window.deleteCargoItem = (i) => { cargoList.splice(i, 1); renderCargoList(); };

document.getElementById("cargoDesc").setAttribute("list", "cargoDatalist");

// =======================
// OPERATION MODE
// =======================
let operationType = "Import";
const btnImport = document.getElementById("btnImport");
const btnExport = document.getElementById("btnExport");

function updateOperationMode(mode) {
  operationType = mode;
  if (mode === "Import") {
    btnImport.classList.add("btn-active");
    btnExport.classList.remove("btn-active");
    log("log_op_set", "Importation");
  } else {
    btnExport.classList.add("btn-active");
    btnImport.classList.remove("btn-active");
    log("log_op_set", "Exportation");
  }
}

btnImport.addEventListener("click", () => updateOperationMode("Import"));
btnExport.addEventListener("click", () => updateOperationMode("Export"));
updateOperationMode("Import");

// =======================
// GENERATION & PDF EXPORT
// =======================
document.getElementById("btnGenerate").addEventListener("click", async () => {
  const payload = {
    vesselName: document.getElementById("vesselName").value,
    imo: document.getElementById("imo").value,
    flag: document.getElementById("flag").value,
    grt: document.getElementById("grt").value,
    dwt: document.getElementById("dwt").value,
    loa: document.getElementById("loa").value,
    tva: document.getElementById("tva").value,
    owner: document.getElementById("owner").value,
    portFrom: document.getElementById("portFrom").value,
    portTo: document.getElementById("portTo").value,
    currentPort: document.getElementById("currentPort").value,
    arrivalDate: document.getElementById("arrivalDate").value,
    berthingDate: document.getElementById("berthingDate").value,
    sailingDate: document.getElementById("sailingDate").value,
    shipper: document.getElementById("shipper").value,
    receiver: document.getElementById("receiver").value,
    all_cargo: cargoList,
    operationType,
    watchDay: document.getElementById("watchDay").value,
    watchNight: document.getElementById("watchNight").value,
    remorquageText: document.getElementById("includeRemorquage").checked ? "ET REMORQUAGE" : ""
  };

  log("log_gen_docx");
  try {
    await window.PortCallAPI.generateDossier(payload);
    log("log_docx_ready");
  } catch (e) { 
    console.error(e);
    log("log_error"); 
  }
});

// =======================
// MS WORD PDF EXPORT
// =======================
document.getElementById("btnPdf").addEventListener("click", async () => {
  const vesselName = document.getElementById("vesselName").value.trim();
  
  if (!vesselName) {
    alert("Please enter a Vessel Name first.");
    return;
  }

  log("log_pdf_converting");
  try {
    await window.PortCallAPI.mswordGeneratePdf(vesselName);
    log("log_pdf_done");
  } catch (e) {
    console.error(e);
    log("log_error");
  }
});

document.getElementById("btnFolder").addEventListener("click", () => {
  window.PortCallAPI.openOutputFolder(document.getElementById("vesselName").value);
});

// =======================
// CLEAR & ACTIONS
// =======================
const clearAction = () => { location.reload(); };

document.getElementById("btnClear").addEventListener("click", clearAction);
document.getElementById("menuClear").addEventListener("click", clearAction);

document.getElementById("menuOpenFolder").addEventListener("click", () => {
  window.PortCallAPI.openOutputFolder("");
});

// =======================
// POPUP AIDE
// =======================
window.showHelp = () => {
  document.getElementById("helpModal").style.display = "block";
};
window.closeHelp = () => {
  document.getElementById("helpModal").style.display = "none";
};
window.onclick = (event) => {
  let modal = document.getElementById("helpModal");
  if (event.target == modal) closeHelp();
};

function initI18n() {
  document.getElementById("logConsole").textContent = "";
  changeLang('fr');
}