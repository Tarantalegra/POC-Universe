// Усі тексти інтерфейсу. Ключі однакові в uk.ts. {x} - місце для значення.
import { brand } from "@/brand";

export const en = {
  common: {
    skip: "Skip", cont: "Continue", back: "Back", close: "Close", cancel: "Cancel", save: "Save",
    min: "min", later: "Coming in the next build stage",
  },
  lang: { en: "English", uk: "Українська", auto: "Auto" },
  nav: { notes: "Notes", tasks: "Tasks", newNote: "New note", profile: "Profile" },
  welcome: {
    pill1: "Context first", pill2: "Honest limit", pill3: "Speakers and tasks",
    title: brand.slogan.en,
    lead: "Record a meeting, lecture or call and get a summary, decisions and tasks in under a minute. No sign-up. Your free minutes are visible before you record.",
    tryExample: "Try an example", record: "Record your conversation",
  },
  quiz: {
    title: "Two quick questions", lead: "So your notes start in the right format.",
    q1: "What will you record most?", q2: "How did you hear about us?",
    sources: { friend: "Friend or colleague", social: "Social media", ad: "Online ad", store: "App Store or Google Play", search: "Search", other: "Other" },
  },
  templates: { meeting: "Meeting", lecture: "Lecture", interview: "Interview", call: "Call or voice note", recap: "Short recap" },
  home: {
    title: "My notes", search: "Search notes", all: "All", tasks: "Tasks · {n}", pro: "PRO",
    saveTitle: "Save your notes on all devices", signIn: "Sign in", dismiss: "Dismiss",
    empty: "Nothing found", example: "Example", speakers: "Speakers: {n}",
    unfinished: "Unfinished recording", makeNotes: "Make notes", discard: "Delete",
  },
  limit: {
    freeNow: "Free now: {m}", none: "Free minutes are used for now. Longer is Pro.", laterBefore: "+{m} min {h} h after your first recording",
    laterIn: "+{m} min in", thisRec: "This recording: up to {m}. Longer is Pro.", midnight: "refills after midnight", newDayIn: "new day: {m} min in",
  },
  poc: {
    title: "Prototype: no limits here", paywall: "See Pro",
    body: "You can record and upload without limits (up to {max} min at a time). In the product the free plan will work as shown: {now} min now and {later} more after {h} hours; longer recordings are Pro.",
  },
  tasks: { title: "Tasks", meta: "{n} open · from all your notes", open: "Open", done: "Done", all: "All", empty: "No tasks here", from: "From “{t}”" },
  newNote: {
    title: "New note", context: "Context (optional, makes notes more accurate)",
    placeholder: "Example: weekly product sync. Participants: Anna (PM), Tom (design). Terms: Figma, Q1 roadmap.",
    chipTopic: "Topic", chipPeople: "Participants", chipTerms: "Names & terms",
    style: "Style", language: "Language", record: "Record", upload: "Upload file",
    cut: "Only the first {max} min will be processed",
    pending: "Finish or delete the previous recording first", badFormat: "This file type is not supported", tooBig: "The file is too large (up to {mb} MB)", noStorage: "This browser cannot save the recording",
  },
  consent: {
    title: "Before your first recording",
    p1: "Audio is processed by AssemblyAI (transcription) and Google Gemini (notes). In this free demo they may use recordings to improve their models, so please don't record anything confidential.",
    p2: "We delete the audio from our servers and services after processing; a copy stays only on your device. Your notes stay in this browser.",
    mic: "Your browser will ask for the microphone.",
    agree: "Everyone in the conversation knows it is being recorded.",
    ok: "Agree and record", okUpload: "Agree and upload", need: "Please confirm everyone knows about the recording",
  },
  record: {
    title: "Recording", paused: "Paused", chunks: "Saved in chunks", context: "Context", left: "Free minutes left",
    ios: "On iPhone keep the screen on while recording.", skip: "Demo: jump to the free limit",
    pause: "Pause", resume: "Resume", stop: "Stop and make notes",
    starting: "Allow the microphone to start", denied: "No access to the microphone", deniedHelp: "Allow the microphone for this site in your browser settings, then try again. You can also upload a file.", unsupported: "This browser cannot record audio. Upload a file instead.", retry: "Try again", nearLimit: "The free limit is about to end", tooShort: "Too short to make notes", interrupted: "Recording was interrupted. The saved part is being processed.",
  },
  processing: {
    title: "Making your notes",
    steps: ["Uploading audio", "Transcribing", "Finding speakers", "Writing notes and tasks", "Done"],
    leave: "Keep this tab open. If it closes, processing continues when you come back.",
    failed: "Could not make notes", retry: "Try again", download: "Download the recording", discard: "Delete the recording",
    errors: {
      offline: "No internet connection. Your recording is safe - try again when you are online.",
      rate: "Too many requests from your network. Try again in an hour.",
      too_big: "The recording is too large.",
      bad_format: "We could not read audio from this file.",
      no_speech: "We did not hear any speech in this recording.",
      no_audio: "The recording is no longer in this browser.",
      upload: "Upload failed. Try again.",
      config: "The service is not set up yet.",
      server: "The service did not respond. Try again.",
    },
  },
  note: {
    notFound: "This note is not on this device", toNotes: "To my notes",
    speakers: "Speakers: {n}", context: "Context", ask: "Ask", style: "Style", spk: "Speakers", followUp: "Follow-up",
    summary: "Summary", timeline: "Timeline", transcript: "Transcript", tasks: "Tasks",
    timelineEmpty: "No timeline for this note yet.", timelineBuild: "Update the note: timeline and full summary", timelineBuilding: "Updating…", timelineFailed: "Could not update it. Try again.", updated: "Note updated",
    cut: "Processed {done} of {total}.", cutUnknown: "Only the first {done} were processed.", processAll: "Process the whole recording",
    overview: "Overview", keyPoints: "Key points", decisions: "Decisions", openQuestions: "Open questions",
    good: "Are these notes right?", yes: "Yes", no: "No", thanks: "Thanks for the feedback",
    tasksHint: "Tasks appear only if someone actually got one in the conversation.", noTasks: "No tasks were assigned in this conversation.",
    play: "Play", position: "Position in the recording", speed: "Playback speed", volume: "Volume", mute: "Mute", unmute: "Unmute", noAudio: "No audio on this device", deleteAudio: "Delete audio", audioDeleted: "Audio deleted from this device", delete: "Delete note", deleteAsk: "Delete this note from this browser?", deleted: "Note deleted",
    whoTitle: "Who was here?", whoCount: "{i} of {n}", spoke: "spoke {s} s", namePh: "Type a name…", notNow: "Not now",
    speaker: "Speaker {id}", editSpeaker: "Edit speaker", rename: "Name", merge: "Merge with", merged: "Speakers merged",
  },
  ask: { title: "Ask about this conversation", placeholder: "Ask anything…", send: "Send", copy: "Copy", thinking: "Thinking…", error: "Could not answer. Try again." },
  style: {
    title: "Summary style", own: "Write your own", ownPh: "Example: short bullets, decisions first, each task with owner and date",
    language: "Summary language", asRecorded: "As recorded", rewrite: "Rewrite the summary", rewriting: "Rewriting…", rewritten: "Summary rewritten", exampleOnly: "Your own format works on your own recordings", failed: "Could not rewrite. Try again.",
    about: {
      meeting: "Overview, key points, decisions, tasks",
      lecture: "Key ideas, terms, questions to revise",
      interview: "Questions and answers, quotes, follow-ups",
      call: "Main points, agreements, next steps",
      recap: "5 bullets, nothing else",
    },
  },
  share: {
    title: "Share", copySummary: "Copy summary", copyTranscript: "Copy transcript", download: "Download Markdown",
    telegram: "Send to Telegram", followUp: "Draft a follow-up email", more: "More options",
    copied: "Copied", saved: "Saved as .md", failed: "Could not do that in this browser",
  },
  paywall: {
    why: "Long recordings are Pro", whyLimit: "Your free minutes are used", title: "Never lose a meeting to a time limit",
    today: "Today", todaySub: "Full Pro access, no charge", d2: "Day 2", d2Sub: "We remind you the trial ends", d3: "Day 3", d3Sub: "Plan starts unless you cancel",
    best: "BEST VALUE", yearly: "Yearly", yearlySub: "{d} days free · {p} a year", monthly: "Monthly", monthlySub: "Cancel anytime", perWeek: "/wk", perMonth: "/mo",
    free: "Free", proCol: "Pro", minutes: "Minutes", minutesFree: "{a} + {b} today", withinFree: "within free minutes", fileTooLong: "This file is {len} long. Free time left: {left}.", processFirst: "Process the first {left}", unlimited: "Unlimited",
    oneRec: "One recording", upToMin: "up to {m} min", upToH: "up to {h} h", extras: "Styles, export, Telegram", basic: "basic",
    start: "Start my {d} free days", demo: "Demo: no payment is taken. Sample prices.", paid: "Demo: no payment is taken in this prototype",
  },
  profile: {
    title: "Profile", saveText: "Optional. Without signing in, notes stay in this browser.", google: "Continue with Google",
    upgrade: "Upgrade to Pro", general: "General", appLang: "App language", recLang: "Recording language", recLangValue: "Auto, per recording",
    telegram: "Send summaries to Telegram", connect: "Connect", privacy: "Privacy", audioDeleted: "Audio is deleted from our servers after processing; a copy stays only on your device",
    local: "Notes stay in this browser", deleteAll: "Delete all my data",
    deleteAsk: "Delete all notes and settings from this browser?", deleteYes: "Delete", deleted: "All data deleted from this browser",
  },
};

export type Dictionary = typeof en;
