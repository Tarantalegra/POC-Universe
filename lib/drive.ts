// Файл із Google Drive: вікно вибору Google (Picker) і завантаження вибраного файлу в браузер.
// Доступ лише до файлу, який людина сама обрала (scope drive.file); токен живе в пам'яті й нікуди не йде.
import { drive, uploadTypes } from "@/config";

type Google = {
  accounts: { oauth2: { initTokenClient: (o: { client_id: string; scope: string; callback: (r: { access_token?: string; error?: string }) => void; error_callback?: () => void }) => { requestAccessToken: (o?: { prompt?: string }) => void } } };
  picker: any; // eslint-disable-line @typescript-eslint/no-explicit-any
};
declare global {
  interface Window {
    google?: Google;
    gapi?: { load: (name: string, cb: () => void) => void };
  }
}

const scripts: Record<string, Promise<void>> = {};
const load = (src: string) =>
  (scripts[src] ??= new Promise<void>((ok, fail) => {
    const el = document.createElement("script");
    el.src = src;
    el.async = true;
    el.onload = () => ok();
    el.onerror = () => {
      delete scripts[src];
      fail(new Error("script"));
    };
    document.head.appendChild(el);
  }));

export const driveReady = () => Boolean(drive.clientId && drive.apiKey);

let token: { value: string; until: number } | null = null;

function signIn(): Promise<string> {
  if (token && token.until > Date.now() + 30_000) return Promise.resolve(token.value);
  return new Promise((ok, fail) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: drive.clientId,
      scope: "https://www.googleapis.com/auth/drive.file",
      callback: (r) => {
        if (!r.access_token) return fail(new Error(r.error ?? "auth"));
        token = { value: r.access_token, until: Date.now() + 50 * 60_000 };
        ok(r.access_token);
      },
      error_callback: () => fail(new Error("closed")),
    });
    client.requestAccessToken();
  });
}

// null - людина закрила вікно, нічого не обравши.
export async function pickFromDrive(): Promise<File | null> {
  await Promise.all([load("https://accounts.google.com/gsi/client"), load("https://apis.google.com/js/api.js")]);
  await new Promise<void>((ok) => window.gapi!.load("picker", () => ok()));
  const access = await signIn();
  const picker = window.google!.picker;
  const picked = await new Promise<{ id: string; name: string; mimeType: string } | null>((ok) => {
    const view = new picker.DocsView(picker.ViewId.DOCS).setIncludeFolders(true).setMimeTypes([...new Set(Object.values(uploadTypes))].join(","));
    new picker.PickerBuilder()
      .addView(view)
      .setOAuthToken(access)
      .setDeveloperKey(drive.apiKey)
      .setCallback((d: { action: string; docs?: { id: string; name: string; mimeType: string }[] }) => {
        if (d.action === picker.Action.PICKED && d.docs?.[0]) ok(d.docs[0]);
        else if (d.action === picker.Action.CANCEL) ok(null);
      })
      .build()
      .setVisible(true);
  });
  if (!picked) return null;
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(picked.id)}?alt=media`, { headers: { authorization: `Bearer ${access}` } });
  if (!res.ok) throw new Error("download");
  return new File([await res.blob()], picked.name, { type: picked.mimeType });
}
