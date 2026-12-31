import { chromium } from "playwright-core";

export async function launch() {
  try {
    return await chromium.launch();
  } catch (error) {
    if (!String(error).includes("Executable doesn't exist")) throw error;
    // No Playwright browser (the Mac): use the installed Google Chrome.
    return await chromium.launch({ channel: "chrome" });
  }
}
