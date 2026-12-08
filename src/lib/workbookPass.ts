export type WorkbookPass = {
  active: boolean;
  source: string;
  medium: string;
  campaign: string;
};

const storageKey = "nort-workbook-pass";

export function getWorkbookPass(): WorkbookPass {
  const params = new URLSearchParams(window.location.search);
  const access = (params.get("access") ?? "").toLowerCase();
  const pass = (params.get("pass") ?? "").toLowerCase();
  const active =
    access === "workbook" ||
    params.get("workbook") === "1" ||
    pass === "workbook" ||
    pass === "workbook2026";

  const workbookPass = {
    active,
    source: params.get("utm_source") ?? params.get("source") ?? "workbook",
    medium: params.get("utm_medium") ?? "pdf",
    campaign: params.get("utm_campaign") ?? "script_9_fat_loss_workbook",
  };

  if (active) {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ ...workbookPass, unlockedAt: new Date().toISOString() }),
      );
    } catch {
      // The pass should still work if local storage is unavailable.
    }
  }

  return workbookPass;
}
