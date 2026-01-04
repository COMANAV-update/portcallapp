const { app, BrowserWindow, ipcMain, shell, dialog } = require("electron");
const { autoUpdater } = require("electron-updater"); // ADDED
const { exec } = require("child_process");
const path = require("path");
const fs = require('fs-extra');
const PizZip = require("pizzip");
const Docxtemplater = require("docxtemplater");

// ============================================================
// CONFIGURATION & PERSISTENCE
// ============================================================
const APP_DATA = app.getPath('userData');
const OUTPUT_ROOT = path.join(APP_DATA, "output");
const CACHE_FILE = path.join(APP_DATA, "vessel_cache.json");

// --- CHANGE: Templates Path Logic ---
// 1. Define where we want them to live (User AppData)
const TEMPLATES_USER_DIR = path.join(APP_DATA, "templates");

// 2. Determine where they are coming from (Installation folder)
// In dev: __dirname works. In production (portable/asar), we use process.resourcesPath
let TEMPLATES_SRC_DIR;
if (app.isPackaged) {
    // Production: resources/app/dossier/templates
    TEMPLATES_SRC_DIR = path.join(process.resourcesPath, 'app', 'dossier', 'templates');
} else {
    // Development: project_root/dossier/templates
    TEMPLATES_SRC_DIR = path.join(__dirname, "dossier", "templates");
}

// 3. Initialize Structure (Copy templates if missing)
fs.ensureDirSync(OUTPUT_ROOT);
if (!fs.existsSync(CACHE_FILE)) {
    fs.writeJsonSync(CACHE_FILE, {}, { spaces: 2 });
}

// FIRST RUN LOGIC: Copy Templates to AppData
if (!fs.existsSync(TEMPLATES_USER_DIR)) {
    console.log("[Setup] Copying templates to AppData...");
    try {
        fs.copySync(TEMPLATES_SRC_DIR, TEMPLATES_USER_DIR);
        console.log("[Setup] Templates copied successfully.");
    } catch (err) {
        console.error("[Setup] Error copying templates:", err);
        // If copy fails, fallback to source to prevent crash
    }
}

// Use the AppData path for the rest of the app
const TEMPLATES_DIR = TEMPLATES_USER_DIR; 
console.log(`[System] Using Templates from: ${TEMPLATES_DIR}`);

// ... [Keep your existing helper functions: getCleanFolderName] ...
const getCleanFolderName = (name) => {
    return (name || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase().trim();
};

// ============================================================
// AUTO UPDATER LOGIC
// ============================================================
let mainWindow;

function sendStatusToWindow(text) {
    logToRenderer(text);
    // Also send specific event for UI if you want to show a button later
}

autoUpdater.setFeedURL({
    provider: 'github',
    owner: 'YOUR_GITHUB_USERNAME', // MUST MATCH package.json
    repo: 'YOUR_REPO_NAME'          // MUST MATCH package.json
});

autoUpdater.on('checking-for-update', () => {
    sendStatusToWindow('Checking for update...');
});
autoUpdater.on('update-available', (info) => {
    sendStatusToWindow('Update available. Downloading...');
});
autoUpdater.on('update-not-available', (info) => {
    sendStatusToWindow('Update not available.');
});
autoUpdater.on('error', (err) => {
    sendStatusToWindow('Error in auto-updater.');
});
autoUpdater.on('update-downloaded', (info) => {
    sendStatusToWindow('Update downloaded; will install in 5 seconds');
    setTimeout(() => {
        autoUpdater.quitAndInstall();
    }, 5000);
});

// ============================================================
// ... [KEEP ALL YOUR IPC HANDLERS: vessel:lookup, generate-dossier, msword-generate-pdf] ...
// ... (Just ensure TEMPLATES_DIR is used correctly in generate-dossier) ...
// ============================================================

ipcMain.handle("vessel:lookup", async (event, imo) => {
    try {
        const cache = fs.readJsonSync(CACHE_FILE);
        if (cache[imo]) {
            console.log(`[Cache Hit] OMI: ${imo}`);
            return cache[imo];
        }

        const response = await fetch(`https://vessel-api-s85s.onrender.com/vessel-full/${imo}`);
        if (!response.ok) throw new Error("API Offline");
        const data = await response.json();

        const vesselData = {
            vessel_name: data.vessel_name || data.name || "",
            flag: data.flag || "",
            grt: data.gross_tonnage || data.grt || "",
            dwt: data.deadweight_t || data.dwt || "",
            loa: data.length_overall_m || data.loa || "",
            owner: data.owner || "",
            destination: data.destination || "",
            sog: data.sog || 0
        };

        cache[imo] = vesselData;
        fs.writeJsonSync(CACHE_FILE, cache, { spaces: 2 });
        return vesselData;
    } catch (err) {
        console.error("Lookup Error:", err);
        throw err;
    }
});

ipcMain.handle("generate-dossier", async (ev, payload) => {
    try {
        const cleanFolderName = getCleanFolderName(payload.vesselName);
        const folderPath = path.join(OUTPUT_ROOT, cleanFolderName);
        await fs.ensureDir(path.join(folderPath, "PDFs"));

        const port = (payload.currentPort || "").toUpperCase();
        const op = (payload.operationType || "Import").toLowerCase();
        let templates = [];

        if (port === "JORF LASFAR") {
            templates = ["JORF EXO.ANP.docx", "JORF EXO.LAMANAGE.docx", "TIME SHEET.docx"];
            if (op === "import") {
                templates.push("JORF Peage.docx", "manifest sortie.docx", "manifeste entree.docx");
            } else {
                templates.push("JORF Peage exp.docx", "manifest entree exp.docx", "manifeste sortie exp.docx");
            }
        } else if (port === "DAKHLA") {
            templates = ["BON PILOT DAKHLA.docx", "gardiennage Laayoune.docx", "TIME SHEET.docx", "tva anp dakhla.docx", "tva mm dakhla.docx", "peage.docx"];
            if (op === "import") {
                templates.push("manifest sortie.docx", "manifeste entree.docx");
            } else {
                templates.push("manifest entree exp.docx", "manifeste sortie exp.docx");
            }
        } else if (port === "LAAYOUNE") {
            templates = ["gardiennage Laayoune.docx", "TIME SHEET.docx", "tva anp eun.docx", "tva mm eun.docx", "peage.docx"];
            if (op === "import") {
                templates.push("manifest sortie.docx", "manifeste entree.docx");
            } else {
                templates.push("manifest entree exp.docx", "manifeste sortie exp.docx");
            }
        } else if (port === "TAN TAN") {
            templates = ["TIME SHEET.docx", "tva tantan.docx", "peage.docx"];
            if (op === "import") {
                templates.push("manifest sortie.docx", "manifeste entree.docx");
            } else {
                templates.push("manifest entree exp.docx", "manifeste sortie exp.docx");
            }
        }

        const fmt = d => d ? new Date(d).toLocaleDateString('fr-FR') : "";
        const data = { 
            ...payload, 
            ARRIVAL_DATE: fmt(payload.arrivalDate), 
            VESSEL_NAME: (payload.vesselName || "").toUpperCase(),
            cargo_description: (payload.all_cargo || []).map(i => i.split(' - ')[0]).join(', ')
        };

        for (const file of [...new Set(templates)]) {
            const tplPath = path.join(TEMPLATES_DIR, file); // Uses the AppData Path
            if (fs.existsSync(tplPath)) {
                const content = await fs.readFile(tplPath, "binary");
                const doc = new Docxtemplater(new PizZip(content), { delimiters: { start: "[[", end: "]]" } });
                doc.render(data);
                await fs.writeFile(path.join(folderPath, file), doc.getZip().generate({ type: "nodebuffer" }));
            } else {
                console.warn(`Template missing: ${file}`);
            }
        }

        logToRenderer(`Génération terminée: ${cleanFolderName}`);
        return folderPath;
    } catch (err) {
        throw err;
    }
});

ipcMain.handle("msword-generate-pdf", async (event, vesselName) => {
    // ... [Keep existing PDF logic] ...
    try {
        const cleanName = getCleanFolderName(vesselName);
        const vesselFolder = path.join(OUTPUT_ROOT, cleanName);
        const pdfFolder = path.join(vesselFolder, "PDFs");

        if (!fs.existsSync(vesselFolder)) return;
        await fs.ensureDir(pdfFolder);
        
        const files = (await fs.readdir(vesselFolder)).filter(f => f.endsWith(".docx") && !f.startsWith("~$"));
        if (files.length === 0) return;

        logToRenderer(`Conversion PDF : ${files.length} fichiers...`);

        const psCommands = files.map(file => {
            const src = path.join(vesselFolder, file);
            const dest = path.join(pdfFolder, file.replace(".docx", ".pdf"));
            return `$doc = $word.Documents.Open('${src}'); $doc.SaveAs([ref] '${dest}', [ref] 17); $doc.Close();`;
        }).join(" ");

        const script = `$word = New-Object -ComObject Word.Application; $word.Visible = $false; try { ${psCommands} } finally { $word.Quit(); [System.Runtime.Interopservices.Marshal]::ReleaseComObject($word) | Out-Null; }`;

        return new Promise((resolve, reject) => {
            exec(`powershell -NoProfile -ExecutionPolicy Bypass -Command "${script}"`, (err) => {
                if (err) {
                    logToRenderer("Erreur conversion PDF.");
                    reject(err);
                } else {
                    logToRenderer("Export PDF terminé avec succès.");
                    resolve();
                }
            });
        });
    } catch (err) { throw err; }
});

ipcMain.handle("open-output-folder", (event, vName) => {
    const cleanName = getCleanFolderName(vName);
    const p = cleanName ? path.join(OUTPUT_ROOT, cleanName) : OUTPUT_ROOT;
    shell.openPath(p);
});

function logToRenderer(msg) {
    if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('log-message', msg);
    }
}

app.whenReady().then(() => {
    mainWindow = new BrowserWindow({
        width: 1200, height: 900,
        webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true }
    });
    mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));

    // Check for updates after 3 seconds (to let app load first)
    setTimeout(() => {
        autoUpdater.checkForUpdates();
    }, 3000);
});