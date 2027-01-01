import { useLayoutEffect, useState } from "react";
import logo from "./assets/La Molina logo.svg?inline";
import "./HomeLoader.css";

const key = "firstFoods.intro.v1";
let seen = false;
try {
  seen = sessionStorage.getItem(key) === "done";
} catch {
  // In storage-restricted browsers keep the flag in memory.
}

export default function HomeLoader() {
  const [visible, setVisible] = useState(!seen);
  const [progress, setProgress] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useLayoutEffect(() => {
    if (!visible) return;
    const root = document.getElementById("root");
    const hero = root.querySelector('.hero img[aria-hidden="false"]');
    const mark = root.querySelector(".introLogo img");
    const untilDecoded = image => image?.decode?.();
    const assets = [
      untilDecoded(mark),
      document.fonts.load('300 52px "Host Grotesk Variable"'),
      document.fonts.load('italic 30px "EB Garamond Variable"'),
      untilDecoded(hero),
    ];

    const siblings = [...root.children].filter(el => !el.matches(".homeIntro") && !el.inert);
    siblings.forEach(el => { el.inert = true; });
    let active = true;
    let completed = 0;
    let fade, remove;
    // Commit the empty mask before cached assets can resolve.
    mark.nextElementSibling.getBoundingClientRect();
    function finish() {
      if (!active) return;
      active = false;
      seen = true;
      try { sessionStorage.setItem(key, "done"); } catch { /* memory fallback */ }
      setProgress(1);
      fade = setTimeout(() => setLeaving(true), 460);
      remove = setTimeout(() => setVisible(false), 780);
    }
    const timeout = setTimeout(finish, 4000);
    function settled() {
      if (!active) return;
      completed++;
      if (completed === assets.length) finish();
      else setProgress(completed / assets.length);
    }
    assets.forEach(asset => Promise.resolve(asset).then(settled, settled));
    return () => {
      active = false;
      [timeout, fade, remove].forEach(clearTimeout);
      siblings.forEach(el => { el.inert = false; });
    };
  }, [visible]);

  if (!visible) return null;
  return (
    <div className="homeIntro" data-leaving={leaving} data-lenis-prevent>
      <div className="introLogo" role="progressbar" aria-label="Loading La Molina"
        aria-valuenow={Math.round(progress * 100)}>
        <img src={logo} alt="" />
        <img src={logo} alt="" style={{clipPath: 'inset(' + (100 - progress * 100) + '% 0 0)'}} />
      </div>
    </div>
  );
}
