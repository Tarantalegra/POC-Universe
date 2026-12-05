// Політика конфіденційності: потрібна Google для публікації входу через Drive (Branding → privacy policy link).
export const metadata = { title: "Privacy - LetThem Note" };

const items = [
  ["What this is", "LetThem Note is a proof-of-concept demo. There is no account and no sign-up."],
  ["Your notes stay on your device", "Recordings, notes and settings are kept in your browser (localStorage and IndexedDB). Clearing the browser data deletes them."],
  ["Audio processing", "To make notes, audio is sent to our server: AssemblyAI turns it into text, Google Gemini writes notes and answers. Large files go to temporary Vercel Blob storage and are deleted after transcription."],
  ["Google Drive", "We ask access only to the one file you pick (drive.file scope). The access token lives in your browser memory, is not stored and is not sent to our server. We cannot see your other files. Use of data from Google APIs follows the Google API Services User Data Policy, including the Limited Use requirements."],
  ["Telegram", "Only if you connect it, notes are sent to you by our Telegram bot."],
  ["Abuse protection", "We count requests per IP address to keep the free demo from being overloaded."],
  ["No selling, no ads", "We do not sell your data and do not use it for advertising."],
];

export default function Page() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-10">
      <h1 className="text-2xl font-extrabold">Privacy policy</h1>
      {items.map(([title, text]) => (
        <section key={title}>
          <h2 className="font-bold">{title}</h2>
          <p className="text-mute">{text}</p>
        </section>
      ))}
      <p className="text-sm text-mute">Updated December 5, 2026.</p>
    </main>
  );
}
