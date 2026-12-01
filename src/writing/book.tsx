import { createRoot } from "react-dom/client";
import { FlipBook } from "../components/ui/flip-book";
import cover from "../../assets/img/Book Cover.png";

const pages = [
  <img className="book-cover" src={cover} alt="In Other Words by Divy Yadav" draggable={false} />,
  <div className="title-page"><p>In Other Words</p><small>Divy Yadav</small></div>,
  <div className="thought-page">
    <p>I don’t want to spend my life becoming just one thing.</p>
    <p>There is too much to learn, too much to create, and too much of the world left to discover.</p>
    <p><i>Not there yet. Becoming.</i></p>
  </div>,
  <div className="back-cover">Divy Yadav</div>,
];

createRoot(document.getElementById("writing-book")!).render(<FlipBook pages={pages} label="In Other Words" />);
