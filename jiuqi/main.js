"use strict";
const find = s => document.querySelector(s);
const list = s => [...document.querySelectorAll(s)];
const root = document.documentElement;
function remember(key, value) {
  try { localStorage.setItem("jw." + key, value); } catch {}
}

// Navigation follows reading position, including the short sections at the end.
const nav = find("#nav");
const links = list("nav a");
const menu = find("#menu");
function toggleMenu(open) {
  menu.setAttribute("aria-expanded", open);
  nav.classList.toggle("open", open);
}
menu.onclick = () => toggleMenu(!nav.classList.contains("open"));
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("focusin", event => {
  if (!find(".bar").contains(event.target)) toggleMenu(false);
});
function highlight() {
  const current = links.filter(a => find(a.hash).getBoundingClientRect().top <= innerHeight * .32 + 45);
  let active = current.at(-1) || links[0];
  const end = innerHeight + scrollY >= root.scrollHeight - 4;
  const focus = links.find(a => a.hash === location.hash);
  if (end) active = links.at(-1);
  if (focus && ["#talks","#honors","#service"].includes(focus.hash)) {
    const rect = find(focus.hash).getBoundingClientRect();
    if (rect.top >= -10 && rect.top < innerHeight - 22 && (end || rect.top < innerHeight*.45)) active = focus;
  }
  for (const a of links) {
    if (a === active) a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  }
}
addEventListener("scroll",highlight,{passive:true});
addEventListener("resize",highlight);
addEventListener("hashchange",highlight);
addEventListener("load",highlight);

// The full list remains readable if JavaScript is disabled.
const papers = list(".paper");
const selected = find("#selected");
const all = find("#all");
const query = find("#query");
const queryBar = find("#query-bar");
const search = find("#search");
const expand = find("#expand");
const curated = () => find("#papers").classList.contains("selected");
const matches = new Map(papers.map(p => [p, (p.textContent + " " + p.querySelector(".bib").content.textContent).toLowerCase()]));
let beforeSearch = true;
function filterPapers() {
  const terms = query.value.trim().toLowerCase().split(/\s+/);
  let count = 0;
  for (const p of papers) {
    p.hidden = !terms.every(t => matches.get(p).includes(t));
    if (!p.hidden && (!curated() || p.classList.contains("featured"))) count++;
  }
  find(".results").textContent = count + (count === 1 ? " result" : " results");
  find("#no-results").hidden = count > 0;
  expand.hidden = !curated();
  highlight();
}
function showPapers(shortlist) {
  find("#papers").classList.toggle("selected",shortlist);
  selected.setAttribute("aria-pressed",shortlist);
  all.setAttribute("aria-pressed",!shortlist);
  filterPapers();
}
function toggleSearch(open,shortlist) {
  queryBar.hidden = !open;
  search.setAttribute("aria-expanded",open);
  query.value = "";
  showPapers(shortlist);
  if (open) query.focus();
}
selected.onclick = () => toggleSearch(false,true);
all.onclick = () => toggleSearch(false,false);
expand.onclick = () => {
  toggleSearch(false,false);
  all.focus({preventScroll:true});
  find("#publications").scrollIntoView();
};
search.onclick = () => {
  if (queryBar.hidden) {
    beforeSearch = curated();
    toggleSearch(true,false);
  } else toggleSearch(false,beforeSearch);
};
query.oninput = filterPapers;
document.addEventListener("keydown",event => {
  if (event.key !== "Escape" || modal.open || viewer.open) return;
  if (nav.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  } else if (!queryBar.hidden) {
    toggleSearch(false,beforeSearch);
    search.focus();
  }
});
find(".count").textContent = "(" + papers.length + ")";
expand.textContent = "View all " + papers.length + " publications";
function followPaper(hash) {
  const paper = papers.find(p => hash === "#"+p.id);
  if (!paper) return;
  toggleSearch(false,paper.classList.contains("featured"));
  paper.scrollIntoView({behavior:"instant"});
}
for (const link of list('#news a[href^="#"]')) {
  if (!link.hash || !papers.some(p => link.hash === "#"+p.id)) continue;
  link.addEventListener("click",event=>{
    if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link.hash !== location.hash) history.pushState(null,"",link.hash);
    followPaper(link.hash);
    const heading = find(link.hash+" h3 a");
    heading.focus({preventScroll:true});
  });
}
addEventListener("hashchange",()=> followPaper(location.hash));
followPaper(location.hash);

// Paper links open the complete figure, including any panels stacked in the thumbnail.
const viewer = find("#viewer");
for (const link of list(".figure")) {
  link.setAttribute("aria-haspopup","dialog");
  link.onclick = event => {
    if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const img = viewer.querySelector("img");
    img.src = link.href;
    img.alt = link.dataset.label;
    find("#figure-title").textContent = link.closest("article").querySelector(".venue").textContent;
    find("#figure-note").textContent = link.dataset.label;
    find("#source-paper").href = link.dataset.source;
    viewer.showModal();
  };
}

// Email addresses and citations share a native, keyboard-accessible dialog.
const modal = find("#modal");
const contact = find("#contact-view");
const bib = find("#bib-view");
const bibText = find("#bib-text");
function showDialog(paper) {
  contact.hidden = !!paper;
  bib.hidden = !paper;
  find("#modal-heading").textContent = paper ? "BibTeX" : "Email";
  if (paper) bibText.textContent = paper.querySelector(".bib").content.textContent.trim();
  find(".feedback").textContent = "";
  modal.showModal();
}
for (const button of list(".cite")) {
  button.onclick = () => showDialog(button.closest(".paper"));
}
for (const link of list(".email-link")) {
  link.setAttribute("aria-haspopup","dialog");
  link.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showDialog(null);
  };
}
find("#dismiss").onclick = () => modal.close();
for (const dialog of [viewer,modal]) {
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) dialog.close();
  };
}
let timer;
for (const button of list(".copy")) {
  button.onclick = async () => {
    const value = button.dataset.value || bibText.textContent;
    const output = find(".feedback");
    clearTimeout(timer);
    output.textContent = "";
    try {
      await navigator.clipboard.writeText(value);
      output.textContent = "Copied to clipboard";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(button.dataset.value ? button.previousElementSibling : bibText);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      output.textContent = "Text selected. Use your device’s Copy command.";
    }
    timer = setTimeout(() => { output.textContent = ""; },3000);
  };
}
const theme = find("#theme");
theme.setAttribute("aria-pressed", root.dataset.theme === "dark");
theme.onclick = () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  remember("theme",root.dataset.theme);
  theme.setAttribute("aria-pressed", root.dataset.theme === "dark");
  window.dispatchEvent(new Event("palette"));
};
const compact = matchMedia("(max-width: 31rem)");
function updatePrompt() {
  query.placeholder = compact.matches ? "Search all papers" : "Search by title, author, venue or year";
}
compact.addEventListener("change",updatePrompt);
updatePrompt();
filterPapers();
