// A local, read-only set of commands. File contents come from the CV in the page.
const transcript = document.getElementById("transcript");
const form = document.querySelector("form");
const input = form.querySelector("input");
const cv = document.getElementById("cv.txt");
const profile = cv.querySelector("header");
const sections = [...cv.querySelectorAll("section")];
const files = new Map([cv, ...sections].map(file => [file.id, file]));
const spanish = document.documentElement.lang === "es";
const commands = [];
let position = 0;
let draft = "";

function copyFile(source) {
  const copy = source.cloneNode(true);
  copy.hidden = false;
  copy.removeAttribute("id");
  copy.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"));
  if (source.tagName === "SECTION") copy.classList.add("single");
  return copy;
}

function write(command) {
  const entry = document.createElement("div");
  entry.className = "entry";
  const line = document.createElement("div");
  line.className = "line";
  const prompt = form.querySelector(".prompt").cloneNode(true);
  line.append(prompt, " " + command);
  entry.append(line);

  const [name, ...args] = command.split(/\s+/);
  const file = args.join(" ").replace(/^\.\//, "");
  if (name === "ls" || name === "help") {
    const template = document.getElementById(name === "ls" ? "listing" : "help");
    entry.append(template.content.cloneNode(true));
  } else if (name === "fastfetch" || name === "whoami") {
    entry.append(copyFile(profile));
  } else if (name === "cat" || files.has(name)) {
    const key = name === "cat" ? file : name;
    const source = key === "*" ? cv : files.get(key);
    if (source) {
      entry.append(copyFile(source));
    } else {
      entry.append(spanish ? "Archivo desconocido. Usa ls para ver los archivos." :
        "Unknown file. Use ls to list files.");
    }
  } else if (command) {
    entry.append(spanish ? "Comando desconocido. Escribe help para ver los comandos." :
      "Unknown command. Type help to see available commands.");
  }
  transcript.append(entry);
  return entry;
}

function start() {
  transcript.replaceChildren();
  write("fastfetch");
  write("cat " + sections[0].id);
  write("ls");
}

function run(command) {
  input.value = "";
  if (command) commands.push(command);
  position = commands.length;
  draft = "";
  if (command === "clear") {
    transcript.replaceChildren();
  } else if (command === "reset") {
    start();
    window.scrollTo(0, 0);
  } else {
    const entry = write(command);
    // Long files open at their first line, short responses keep the prompt in sight.
    if (entry.offsetHeight + form.offsetHeight > window.innerHeight - 80) {
      entry.scrollIntoView({block: "start"});
    } else {
      form.scrollIntoView({block: "nearest"});
    }
  }
}

form.addEventListener("click", () => input.focus());
form.addEventListener("submit", event => {
  event.preventDefault();
  run(input.value.trim());
});

transcript.addEventListener("click", event => {
  const file = event.target.closest(".files a");
  const button = event.target.closest("button");
  if (!file && !button) return;
  event.preventDefault();
  run(file ? "cat " + file.textContent : button.textContent);
  if (matchMedia("(pointer: fine)").matches) input.focus({preventScroll: true});
});

input.addEventListener("keydown", event => {
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault();
    if (position === commands.length) draft = input.value;
    position = Math.max(0, Math.min(commands.length, position + (event.key === "ArrowUp" ? -1 : 1)));
    input.value = commands[position] ?? draft;
  } else if (event.key === "Tab" && !event.shiftKey && input.value) {
    const options = ["help", "ls", "clear", "reset", "fastfetch", "whoami",
      ...Array.from(files.keys(), name => "cat " + name)];
    const matches = options.filter(option => option.startsWith(input.value));
    if (matches.length === 1 && input.value !== matches[0]) {
      event.preventDefault();
      input.value = matches[0];
    }
  }
});

start();
cv.hidden = true;
form.hidden = false;
transcript.setAttribute("role", "log");
if (matchMedia("(pointer: fine)").matches) input.focus({preventScroll: true});
