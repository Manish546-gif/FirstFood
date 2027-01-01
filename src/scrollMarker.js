// The normal page remains the scroll container, including for keyboard and touch.
export function connectMarker(rail, jump) {
  const thumb = rail.firstElementChild;
  const root = document.documentElement;
  let travel = 0,
    limit = 0,
    grab = 0;
  function paint() {
    const ratio = limit ? Math.min(1, Math.max(0, scrollY / limit)) : 0;
    thumb.style.transform = "translate3d(0," + ratio * travel + "px,0)";
  }
  function measure() {
    limit = Math.max(0, root.scrollHeight - root.clientHeight);
    rail.hidden = !limit;
    travel = rail.clientHeight - thumb.offsetHeight;
    paint();
  }
  function move(e) {
    if (!thumb.hasPointerCapture(e.pointerId) || travel <= 0) return;
    const pos = e.clientY - rail.getBoundingClientRect().top - grab;
    jump(Math.max(0, Math.min(1, pos / travel)) * limit);
  }
  function start(e) {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    grab = e.clientY - thumb.getBoundingClientRect().top;
    thumb.setPointerCapture(e.pointerId);
    jump(scrollY);
  }
  thumb.addEventListener("pointerdown", start);
  thumb.addEventListener("pointermove", move);
  window.addEventListener("scroll", paint, { passive: true });
  window.addEventListener("resize", measure);
  const observer = new ResizeObserver(measure);
  observer.observe(document.body);
  observer.observe(rail);
  root.classList.add("brandScroll");
  measure();
  return () => {
    observer.disconnect();
    root.classList.remove("brandScroll");
    window.removeEventListener("scroll", paint);
    window.removeEventListener("resize", measure);
    thumb.removeEventListener("pointerdown", start);
    thumb.removeEventListener("pointermove", move);
  };
}
