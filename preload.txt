/**
 * PortCallApp v1.0.1
 * (c) 2025 ASMAHRI Abderrahman, Comanav
 * Email: eun.aasmahri@cma-cgm.com
 * All rights reserved.
 */

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("PortCallAPI", {
  lookupVessel: (imo) => ipcRenderer.invoke("vessel:lookup", imo),
  generateDossier: (payload) => ipcRenderer.invoke("generate-dossier", payload),
  mswordGeneratePdf: (vName) => ipcRenderer.invoke("msword-generate-pdf", vName),
  openOutputFolder: (vName) => ipcRenderer.invoke("open-output-folder", vName)
});

// Listener for logs coming FROM main.js
ipcRenderer.on('log-message', (event, message) => {
  const consoleEl = document.getElementById("logConsole");
  if (consoleEl) {
    consoleEl.textContent += `\n> ${message}`;
    consoleEl.scrollTop = consoleEl.scrollHeight;
  }
});