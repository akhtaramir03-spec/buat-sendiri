const STORAGE_KEY = "notaku_pwa_notes";

// Elemen DOM
const notesListEl = document.getElementById("notes-list");
const btnNewNote = document.getElementById("btn-new-note");
const searchInput = document.getElementById("search-input");
const emptyStateEl = document.getElementById("empty-state");
const editorWrapperEl = document.getElementById("editor-wrapper");
const noteTitleInput = document.getElementById("note-title");
const noteContentInput = document.getElementById("note-content");
const noteCategorySelect = document.getElementById("note-category");
const btnPin = document.getElementById("btn-pin");
const btnDelete = document.getElementById("btn-delete");
const noteTimestampEl = document.getElementById("note-timestamp");
const saveStatusEl = document.getElementById("save-status");
const btnInstall = document.getElementById("btn-install");

let notes = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let activeNoteId = null;
let deferredPrompt = null;

// Simpan ke localStorage
function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

// Format tarikh
function formatDate(timestamp) {
  return new Date(timestamp).toLocaleString("ms-MY", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Paparkan senarai nota
function renderNotesList() {
  const query = searchInput.value.trim().toLowerCase();
  notesListEl.innerHTML = "";

  const filteredNotes = notes
    .filter(
      (note) =>
        note.title.toLowerCase().includes(query) ||
        note.content.toLowerCase().includes(query) ||
        note.category.toLowerCase().includes(query)
    )
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return b.pinned ? 1 : -1;
      return b.updatedAt - a.updatedAt;
    });

  if (filteredNotes.length === 0) {
    notesListEl.innerHTML = `<p style="color:#9ca3af; font-size:0.85rem; text-align:center; margin-top:20px;">Tiada nota dijumpai.</p>`;
    return;
  }

  filteredNotes.forEach((note) => {
    const item = document.createElement("div");
    item.className = `note-item ${note.id === activeNoteId ? "active" : ""}`;
    item.innerHTML = `
      <div class="note-item-header">
        <span class="note-item-title">${note.title || "Nota Tanpa Tajuk"}</span>
        <span>${note.pinned ? "📌" : ""}</span>
      </div>
      <div class="note-item-preview">${note.content || "Tiada isi..."}</div>
      <div class="note-item-meta">
        <span class="badge">${note.category}</span>
        <span>${formatDate(note.updatedAt)}</span>
      </div>
    `;
    item.addEventListener("click", () => selectNote(note.id));
    notesListEl.appendChild(item);
  });
}

// Pilih nota untuk diedit
function selectNote(id) {
  activeNoteId = id;
  const note = notes.find((n) => n.id === id);
  if (!note) return;

  emptyStateEl.classList.add("hidden");
  editorWrapperEl.classList.remove("hidden");

  noteTitleInput.value = note.title;
  noteContentInput.value = note.content;
  noteCategorySelect.value = note.category;
  btnPin.classList.toggle("pinned", note.pinned);
  noteTimestampEl.textContent = `Dikemas kini: ${formatDate(note.updatedAt)}`;

  renderNotesList();
}

// Cipta nota baharu
function createNewNote() {
  const newNote = {
    id: Date.now().toString(),
    title: "",
    content: "",
    category: "Umum",
    pinned: false,
    updatedAt: Date.now(),
  };

  notes.unshift(newNote);
  saveToStorage();
  selectNote(newNote.id);
  noteTitleInput.focus();
}

// Kemas kini nota semasa
function updateActiveNote() {
  const note = notes.find((n) => n.id === activeNoteId);
  if (!note) return;

  note.title = noteTitleInput.value;
  note.content = noteContentInput.value;
  note.category = noteCategorySelect.value;
  note.updatedAt = Date.now();

  saveToStorage();
  noteTimestampEl.textContent = `Dikemas kini: ${formatDate(note.updatedAt)}`;
  saveStatusEl.textContent = "Disimpan";
  renderNotesList();
}

// Semat / Nyahsemat nota
function togglePin() {
  const note = notes.find((n) => n.id === activeNoteId);
  if (!note) return;

  note.pinned = !note.pinned;
  btnPin.classList.toggle("pinned", note.pinned);
  saveToStorage();
  renderNotesList();
}

// Padam nota
function deleteActiveNote() {
  if (!activeNoteId) return;
  if (!confirm("Adakah anda pasti mahu memadam nota ini?")) return;

  notes = notes.filter((n) => n.id !== activeNoteId);
  activeNoteId = null;
  saveToStorage();

  emptyStateEl.classList.remove("hidden");
  editorWrapperEl.classList.add("hidden");
  renderNotesList();
}

// Event Listeners
btnNewNote.addEventListener("click", createNewNote);
searchInput.addEventListener("input", renderNotesList);
noteTitleInput.addEventListener("input", updateActiveNote);
noteContentInput.addEventListener("input", updateActiveNote);
noteCategorySelect.addEventListener("change", updateActiveNote);
btnPin.addEventListener("click", togglePin);
btnDelete.addEventListener("click", deleteActiveNote);

// Pendaftaran Service Worker (PWA)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .then(() => console.log("Service Worker berjaya didaftarkan."))
      .catch((err) => console.error("Ralat Service Worker:", err));
  });
}

// Pengendalian Butang Pasang PWA
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  btnInstall.classList.remove("hidden");
});

btnInstall.addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  btnInstall.classList.add("hidden");
});

// Mula paparan
renderNotesList();
