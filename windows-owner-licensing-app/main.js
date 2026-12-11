const { app, BrowserWindow, shell } = require("electron");

const PORTAL_URL = "https://Mostafa17-1992.github.io/smartstore-3d/web-github-pages/licensing.html";

function createWindow() {
  const win = new BrowserWindow({
    width: 1320,
    height: 860,
    title: "SmartStore 3D - بوابة التراخيص (للمالك فقط)",
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });
  win.webContents.session.clearCache().then(() => {
    win.loadURL(PORTAL_URL + (PORTAL_URL.includes("?") ? "&" : "?") + "_t=" + Date.now());
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (event, url) => {
    if (url.startsWith("tel:") || url.startsWith("mailto:") || url.startsWith("whatsapp:") ||
        url.includes("wa.me") || (!url.includes("github.io") && !url.startsWith("file://"))) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });
}

app.whenReady().then(createWindow);
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
