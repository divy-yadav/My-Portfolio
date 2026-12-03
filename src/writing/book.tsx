import { createRoot } from "react-dom/client";
import { FlipBook } from "../components/ui/flip-book";
import cover from "../../assets/img/Book Cover.png";

const manuscripts = import.meta.glob<string>(
  ["../../writing section/*.txt", "!../../writing section/list.txt"],
  { eager: true, query: "?raw", import: "default" },
);

// These two manuscripts begin with the verse itself, without a separate title line.
const untitledInFile = new Set(["Good People", "If home is where"]);

function versePages(body: string): string[] {
  const lines = body.split("\n");
  const lineHeights = lines.map(line => Math.max(1, Math.ceil(line.length / 52)));
  const height = lineHeights.reduce((sum, value) => sum + value, 0);
  const capacity = 28;
  if (height <= capacity || lines.length === 1) return [body];

  // Balance longer poems across leaves, keeping stanzas together when possible.
  const target = height / Math.ceil(height / capacity);
  let used = 0, best = 1, bestScore = Infinity;
  for (let i = 1; i < lines.length; i++) {
    used += lineHeights[i - 1];
    if (used > capacity) break;
    if (!lines[i].trim()) continue;
    const withinStanza = Boolean(lines[i - 1].trim());
    const score = Math.abs(used - target) + (withinStanza ? capacity : 0);
    if (score < bestScore) { best = i; bestScore = score; }
  }
  return [lines.slice(0, best).join("\n").trimEnd(), ...versePages(lines.slice(best).join("\n"))];
}

const poetry = Object.entries(manuscripts).flatMap(([path, raw]) => {
  const fileTitle = path.split("/").pop()!.slice(0, -4);
  const content = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!content) return [];
  const [firstLine, ...rest] = content.split("\n");
  const title = untitledInFile.has(fileTitle) ? fileTitle : firstLine.trim().replace(/^\*(.+)\*$/, "$1");
  const body = untitledInFile.has(fileTitle) ? content : rest.join("\n").trim();
  return [{ title, body }];
}).sort((a, b) => a.title.localeCompare(b.title, "en", {numeric:true}));

const pages = [
  <img className="book-cover" src={cover} alt="In Other Words by Divy Yadav" draggable={false} />,
  <div className="title-page"><p>In Other Words</p><small>Divy Yadav</small></div>,
  <div className="thought-page">
    <p>I don’t want to spend my life becoming just one thing.</p>
    <p>There is too much to learn, too much to create, and too much of the world left to discover.</p>
    <p><i>Not there yet. Becoming.</i></p>
  </div>,
  ...poetry.flatMap(({ title, body }) => versePages(body).map((verse, index) =>
    <article className="poem-page" key={title + index} aria-label={title}>
      {index === 0 && <h2>{title}</h2>}
      <p>{verse}</p>
    </article>
  )),
];
// The back cover belongs on the reverse of the final leaf.
if (pages.length % 2 === 0) pages.push(<div />);
pages.push(<div className="back-cover">Divy Yadav</div>);

createRoot(document.getElementById("writing-book")!).render(<>
  <FlipBook pages={pages} label="In Other Words" />
  <details className="reading-view"><summary>Read in larger type</summary>
    {poetry.map(({title, body}) => <article key={title}><h2>{title}</h2><p>{body}</p></article>)}
  </details>
</>);
