const journey = document.querySelector(".journey");
const bus = document.querySelector(".bus");
const route = document.querySelector(".route-drawing path");
const stops = [...document.querySelectorAll(".stop")];
const messages = stops.map((stop) => stop.querySelector(".message"));
const arrival = document.querySelector(".arrival");
const registration = document.querySelector(".six-seven");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const gesture = registration.querySelector(".six-seven-gesture");
function playGesture() {
  if (reduceMotion.matches) return;
  registration.classList.remove("playing");
  void gesture.offsetWidth;
  registration.classList.add("playing");
}
gesture.addEventListener("click", playGesture);
let positions = [];
let frame;

function measure() {
  const width = journey.clientWidth;
  const top = journey.getBoundingClientRect().top;
  const y = (node, offset) => node.getBoundingClientRect().top - top + offset;
  const messageY = (index) => {
    const message = messages[index];
    return y(message.offsetParent, message.offsetTop + message.offsetHeight / 2);
  };
  // Keep the route in the gutter, curving toward each new stop.
  const center = width / 2;
  const bend = Math.min(16, width * .014);
  positions = [[center, 10], ...stops.map((stop, index) => [
    center + (stop.classList.contains("stop-reverse") ? -bend : bend),
    messageY(index),
  ]), [center, y(arrival, 75)]];
  const dots = positions.map(([x, y], index) => {
    if (!index) return `M ${x} ${y}`;
    const [previousX, previousY] = positions[index - 1];
    const midpoint = (y + previousY) / 2;
    return `C ${previousX} ${midpoint}, ${x} ${midpoint}, ${x} ${y}`;
  });
  route.setAttribute("d", dots.join(" "));
  schedule();
}

function draw() {
  frame = undefined;
  if (reduceMotion.matches) return;
  const view = window.innerHeight;
  const top = journey.getBoundingClientRect().top;
  const start = positions[0][1];
  const end = positions.at(-1)[1];
  const target = Math.min(end, Math.max(start, view * .49 - top));
  const index = Math.max(1, positions.findIndex(([, y]) => y >= target));
  const [x0, y0] = positions[index - 1];
  const [x1, y1] = positions[index];
  const t = (target - y0) / (y1 - y0);
  const curve = t * t * (3 - 2 * t);
  const facing = x1 >= x0 ? 1 : -1;
  const angle = Math.sin(t * Math.PI) * 12 * facing;
  bus.style.transform = `translate(${x0 + (x1 - x0) * curve}px,${target}px) translate(-50%,-50%) rotate(${angle}deg) scaleX(${facing})`;
  bus.style.opacity = target >= end - 4 ? "0" : "1";

  stops.forEach((stop, index) => {
    const [, stopY] = positions[index + 1];
    stop.classList.toggle("reached", target + 12 >= stopY);
  });
  arrival.classList.toggle("reached", target >= end - 4);
  if (!registration.classList.contains("reached") && registration.getBoundingClientRect().top < view * .68) {
    registration.classList.add("reached");
    playGesture();
  }
}

function schedule() {
  if (!frame && !reduceMotion.matches) frame = requestAnimationFrame(draw);
}

function updatePreference() {
  gesture.disabled = reduceMotion.matches;
  if (reduceMotion.matches) registration.classList.remove("playing");
  document.documentElement.classList.toggle("motion-ready", !reduceMotion.matches);
  schedule();
}

measure();
updatePreference();
new ResizeObserver(measure).observe(journey);
window.addEventListener("scroll", schedule, { passive: true });
window.addEventListener("resize", measure, { passive: true });
reduceMotion.addEventListener("change", updatePreference);
