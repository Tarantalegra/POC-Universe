// Простий показ відповіді моделі на «свій стиль»: заголовки, списки, таблиці, **жирний**.
// Лише текст React, без HTML із відповіді. З onSeek таймкоди 1:23 відкривають це місце запису.
type Seek = (sec: number) => void;

const seconds = (stamp: string) => {
  const [m, s] = stamp.replace(/[[\]]/g, "").split(":").map(Number);
  return m * 60 + s;
};

const stamps = (text: string, onSeek?: Seek) => {
  if (!onSeek) return text;
  return text.split(/(\[?\b\d{1,3}:[0-5]\d\b\]?)/g).map((part, i) =>
    i % 2 ? (
      <button key={i} type="button" className="font-semibold text-brand underline" onClick={() => onSeek(seconds(part))}>
        {part}
      </button>
    ) : (
      part
    ),
  );
};

const cells = (row: string) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

export function Markdown({ text, onSeek }: { text: string; onSeek?: Seek }) {
  const inline = (value: string) =>
    value.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <b key={i}>{stamps(part, onSeek)}</b> : <span key={i}>{stamps(part, onSeek)}</span>));
  const lines = text.replace(/\r/g, "").split("\n");
  const blocks: React.ReactNode[] = [];
  for (let i = 0; i < lines.length; ) {
    const line = lines[i].trim();
    const take = (test: RegExp) => {
      const found: string[] = [];
      while (i < lines.length && test.test(lines[i].trim())) found.push(lines[i++].trim());
      return found;
    };
    if (!line) i++;
    else if (line.startsWith("|")) {
      const rows = take(/^\|/).filter((r) => !/^\|[\s:|-]+\|?$/.test(r)).map(cells);
      const [head, ...body] = rows;
      blocks.push(
        <div key={i} className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-base">
            <thead>
              <tr>{head?.map((c, k) => <th key={k} className="border border-line bg-card2 px-2 py-1.5 align-top">{inline(c)}</th>)}</tr>
            </thead>
            <tbody>
              {body.map((r, j) => (
                <tr key={j}>{r.map((c, k) => <td key={k} className="border border-line px-2 py-1.5 align-top">{inline(c)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    } else if (/^#{1,6}\s/.test(line)) {
      blocks.push(<h3 key={i} className="text-base font-bold">{inline(line.replace(/^#+\s/, ""))}</h3>);
      i++;
    } else if (/^([-*•]|\d+[.)])\s/.test(line)) {
      const ordered = /^\d/.test(line);
      const items = take(ordered ? /^\d+[.)]\s/ : /^[-*•]\s/);
      const List = ordered ? "ol" : "ul";
      blocks.push(
        <List key={i} className={`space-y-1 pl-5 ${ordered ? "list-decimal" : "list-disc"}`}>
          {items.map((x, k) => <li key={k}>{inline(x.replace(/^([-*•]|\d+[.)])\s/, ""))}</li>)}
        </List>,
      );
    } else {
      blocks.push(<p key={i}>{inline(line)}</p>);
      i++;
    }
  }
  return <div className="space-y-2 text-[1.0625rem]">{blocks}</div>;
}
