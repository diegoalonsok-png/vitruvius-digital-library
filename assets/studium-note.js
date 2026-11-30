(() => {
  "use strict";
  const fields = [
    ["hypothesis", "Research question or hypothesis"],
    ["source", "Author, work, edition, locus and source URL"],
    ["original", "Original passage"],
    ["translation", "Translation and translator or method"],
    ["evidence", "Documentary evidence and uncertainties"],
    ["interpretation", "Researcher's interpretation"]
  ];
  function collect() {
    return Object.fromEntries(fields.map(([id]) => [id, document.getElementById(id).value]));
  }
  function save(filename, type, content) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function exportNote(format) {
    const note = collect();
    const status = document.getElementById("note-status");
    if (!Object.values(note).some(value => value.trim())) {
      status.textContent = "Enter at least one research field before exporting.";
      return;
    }
    if (format === "json") {
      save("studium-research-note.json", "application/json;charset=utf-8", JSON.stringify({ schema: "vdl-studium-note-1", ...note }, null, 2) + "\n");
    } else {
      save("studium-research-note.txt", "text/plain;charset=utf-8", fields.map(([id, label]) => label + "\n" + note[id]).join("\n\n") + "\n");
    }
    status.textContent = "Export requested. Check your browser downloads.";
  }
  document.getElementById("export-note").addEventListener("click", () => exportNote("txt"));
  document.getElementById("export-note-json").addEventListener("click", () => exportNote("json"));
})();
