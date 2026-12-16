(function () {
  const PAGE = window.location.pathname.split("/").pop() || "index.html";
  const PROTECTED = new Set(["index.html", "splitflap-demo.html"]);
  let editMode = false;
  let fileInput = null;
  let pendingTarget = null;

  fetch("/__editor/ping")
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((d) => { if (d && d.ok) initEditor(); })
    .catch(() => {});

  function btnStyle(bg, color, border) {
    return `cursor:pointer;padding:4px 8px;font-family:Verdana,sans-serif;font-size:12px;font-weight:bold;background:${bg};color:${color};border:1px solid ${border};`;
  }

  function initEditor() {
    fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/*,.heic,.heif,video/*";
    fileInput.style.display = "none";
    document.body.appendChild(fileInput);

    const bar = document.createElement("div");
    bar.id = "__editor_bar";
    bar.style.cssText =
      "position:fixed;bottom:14px;right:14px;z-index:9999;background:#fff;border:2px solid #000;" +
      "padding:8px 10px;font-family:Verdana,sans-serif;font-size:12px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;max-width:92vw;";

    const toggleBtn = document.createElement("button");
    toggleBtn.textContent = "Edit Page";
    toggleBtn.style.cssText = btnStyle("#ddddee", "#000", "#777788");

    const addPhotoBtn = document.createElement("button");
    addPhotoBtn.textContent = "+ Photo";
    addPhotoBtn.style.cssText = btnStyle("#ddddee", "#000", "#777788") + "display:none;";
    addPhotoBtn.onclick = () => {
      const grid = document.querySelector("table.photo-grid");
      if (grid) {
        addPhotoSlot(grid);
        grid.scrollIntoView({ behavior: "smooth", block: "end" });
      }
    };

    const addSectionBtn = document.createElement("button");
    addSectionBtn.textContent = "+ Section";
    addSectionBtn.style.cssText = btnStyle("#ddddee", "#000", "#777788") + "display:none;";
    addSectionBtn.onclick = () => addTextSection();

    const addVideoBtn = document.createElement("button");
    addVideoBtn.textContent = "+ Video";
    addVideoBtn.style.cssText = btnStyle("#ddddee", "#000", "#777788") + "display:none;";
    addVideoBtn.onclick = () => addVideoSection();

    const addRowBtn = document.createElement("button");
    addRowBtn.textContent = "+ Project Row";
    addRowBtn.style.cssText = btnStyle("#ddddee", "#000", "#777788") + "display:none;";
    addRowBtn.onclick = () => addProjectRow();

    const addTabBtn = document.createElement("button");
    addTabBtn.textContent = "+ Add Tab";
    addTabBtn.style.cssText = btnStyle("#e6f0ff", "#003366", "#6699cc") + "display:none;";
    addTabBtn.onclick = () => openAddTabModal();

    const delTabBtn = document.createElement("button");
    delTabBtn.textContent = "Delete Tab";
    delTabBtn.style.cssText = btnStyle("#f8d7da", "#721c24", "#f5c6cb") + "display:none;";
    delTabBtn.onclick = () => deleteCurrentTab(status);

    const saveBtn = document.createElement("button");
    saveBtn.textContent = "Save to Disk";
    saveBtn.style.cssText = btnStyle("#2d6a4f", "#fff", "#1b4332") + "display:none;";
    saveBtn.onclick = () => savePage(status);

    const status = document.createElement("span");
    status.style.cssText = "color:#444;margin-left:2px;";
    status.textContent = "Local Editor";

    fileInput.onchange = () => {
      if (fileInput.files.length && pendingTarget) {
        uploadAndApply(fileInput.files[0], pendingTarget, status);
      }
      fileInput.value = "";
      pendingTarget = null;
    };

    toggleBtn.onclick = () => {
      editMode = !editMode;
      const hasGrid = Boolean(document.querySelector("table.photo-grid"));
      const hasProjTable = Boolean(document.querySelector("table.data"));
      toggleBtn.textContent = editMode ? "Exit Edit" : "Edit Page";
      addPhotoBtn.style.display = (editMode && hasGrid) ? "inline-block" : "none";
      addSectionBtn.style.display = editMode ? "inline-block" : "none";
      addVideoBtn.style.display = editMode ? "inline-block" : "none";
      addRowBtn.style.display = (editMode && hasProjTable) ? "inline-block" : "none";
      addTabBtn.style.display = editMode ? "inline-block" : "none";
      delTabBtn.style.display = (editMode && !PROTECTED.has(PAGE)) ? "inline-block" : "none";
      saveBtn.style.display = editMode ? "inline-block" : "none";
      status.textContent = editMode ? "Click text to type. Click or drop photos/videos." : "Local Editor";
      setEditable(editMode);
      toggleGridControls(editMode);
      toggleProjectRowControls(editMode);
      toggleVideoControls(editMode);
    };

    bar.append(toggleBtn, addPhotoBtn, addSectionBtn, addVideoBtn, addRowBtn, addTabBtn, delTabBtn, saveBtn, status);
    document.body.appendChild(bar);
    setupMediaHandlers(status);
  }

  function setEditable(on) {
    const selectors = ".tabbox p, .tabbox h2, .tabbox h3, .tabbox li, table.data td";
    document.querySelectorAll(selectors).forEach((el) => {
      if (el.querySelector("img, .photo-slot, .proj-slot, video")) return;
      if (on) {
        el.setAttribute("contenteditable", "true");
        el.style.outline = "1px dashed #8888cc";
      } else {
        el.removeAttribute("contenteditable");
        el.style.outline = "";
      }
    });

    document.querySelectorAll("table.photo-grid td").forEach((td) => {
      if (!td.querySelector("img, .photo-slot")) return;
      let cap = td.querySelector(".photo-caption-text");
      if (!cap && on) {
        cap = document.createElement("div");
        cap.className = "photo-caption-text";
        const nodes = Array.from(td.childNodes).filter(
          (n) => !(n.nodeType === 1 && (n.matches("a, img, .photo-slot, .__photo_controls") || n.querySelector("img")))
        );
        nodes.forEach((n) => cap.appendChild(n));
        if (!cap.textContent.trim()) cap.textContent = "Photo Caption";
        td.appendChild(cap);
      }
      if (!cap) return;
      if (on) {
        cap.setAttribute("contenteditable", "true");
        cap.style.outline = "1px dashed #8888cc";
      } else {
        cap.removeAttribute("contenteditable");
        cap.style.outline = "";
      }
    });
  }

  function toggleGridControls(on) {
    document.querySelectorAll(".__photo_controls, .__add_photo_btn").forEach((el) => el.remove());
    if (!on) return;

    document.querySelectorAll("table.photo-grid").forEach((grid) => {
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "__add_photo_btn";
      addBtn.textContent = "+ Add Photo Slot";
      addBtn.style.cssText = btnStyle("#ddddee", "#000", "#777788") + "margin:6px 0 12px;";
      addBtn.onclick = () => addPhotoSlot(grid);
      const wrap = grid.closest(".table-wrap") || grid;
      wrap.insertAdjacentElement("afterend", addBtn);
    });

    document.querySelectorAll("table.photo-grid td").forEach((td) => {
      if (!td.querySelector("img, .photo-slot")) return;
      const wrap = document.createElement("div");
      wrap.className = "__photo_controls";
      wrap.style.cssText = "margin:5px auto 0;display:flex;justify-content:center;gap:4px;";

      const leftBtn = document.createElement("button");
      leftBtn.type = "button";
      leftBtn.textContent = "←";
      leftBtn.title = "Move left";
      leftBtn.style.cssText = btnStyle("#eee", "#000", "#999");
      leftBtn.onclick = () => movePhotoCell(td, -1);

      const rightBtn = document.createElement("button");
      rightBtn.type = "button";
      rightBtn.textContent = "→";
      rightBtn.title = "Move right";
      rightBtn.style.cssText = btnStyle("#eee", "#000", "#999");
      rightBtn.onclick = () => movePhotoCell(td, 1);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.textContent = "Remove";
      delBtn.style.cssText = btnStyle("#f8d7da", "#721c24", "#f5c6cb");
      delBtn.onclick = () => removePhotoCell(td);

      wrap.append(leftBtn, rightBtn, delBtn);
      td.appendChild(wrap);
    });
  }

  function reflowPhotoGrid(grid, cells) {
    const tbody = grid.querySelector("tbody") || grid;
    tbody.innerHTML = "";
    for (let i = 0; i < cells.length; i += 3) {
      const tr = document.createElement("tr");
      cells.slice(i, i + 3).forEach((c) => tr.appendChild(c));
      tbody.appendChild(tr);
    }
    if (editMode) toggleGridControls(true);
  }

  function movePhotoCell(td, delta) {
    const grid = td.closest("table.photo-grid");
    const cells = Array.from(grid.querySelectorAll("td")).filter((c) => c.querySelector("img, .photo-slot"));
    const idx = cells.indexOf(td);
    const next = idx + delta;
    if (idx < 0 || next < 0 || next >= cells.length) return;
    [cells[idx], cells[next]] = [cells[next], cells[idx]];
    reflowPhotoGrid(grid, cells);
  }

  function removePhotoCell(td) {
    const grid = td.closest("table.photo-grid");
    const cells = Array.from(grid.querySelectorAll("td")).filter(
      (c) => c !== td && c.querySelector("img, .photo-slot")
    );
    reflowPhotoGrid(grid, cells);
  }

  function addPhotoSlot(grid) {
    const cells = Array.from(grid.querySelectorAll("td")).filter((c) => c.querySelector("img, .photo-slot"));
    const td = document.createElement("td");
    const slot = document.createElement("div");
    slot.className = "photo-slot";
    slot.textContent = "Drop or click to upload";
    const cap = document.createElement("div");
    cap.className = "photo-caption-text";
    cap.textContent = "Photo Caption";
    if (editMode) {
      cap.setAttribute("contenteditable", "true");
      cap.style.outline = "1px dashed #8888cc";
    }
    td.append(slot, cap);
    cells.push(td);
    reflowPhotoGrid(grid, cells);
  }

  function toggleProjectRowControls(on) {
    document.querySelectorAll(".__row_del_btn").forEach((b) => b.remove());
    if (!on) return;
    document.querySelectorAll("table.data tbody tr").forEach((tr) => {
      const lastTd = tr.lastElementChild;
      if (!lastTd) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "__row_del_btn";
      btn.textContent = "Remove Row";
      btn.style.cssText = btnStyle("#f8d7da", "#721c24", "#f5c6cb") + "display:block;margin-top:6px;";
      btn.onclick = () => tr.remove();
      lastTd.appendChild(btn);
    });
  }

  function addProjectRow() {
    const tbody = document.querySelector("table.data tbody");
    if (!tbody) return;
    const tr = document.createElement("tr");
    tr.innerHTML =
      '<td><div class="proj-slot">Drop or click photo</div></td>' +
      '<td>2026</td>' +
      '<td>New Project</td>' +
      '<td>Tech Stack</td>' +
      '<td>Short description of the project.</td>';
    tbody.appendChild(tr);
    setEditable(true);
    toggleProjectRowControls(true);
    tr.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function toggleVideoControls(on) {
    document.querySelectorAll(".__video_controls").forEach((b) => b.remove());
    if (!on) return;
    document.querySelectorAll(".project-video").forEach((vidWrap) => {
      const bar = document.createElement("div");
      bar.className = "__video_controls";
      bar.style.cssText = "display:flex;gap:6px;margin-top:6px;";

      const repBtn = document.createElement("button");
      repBtn.type = "button";
      repBtn.textContent = "Upload / Replace Video";
      repBtn.style.cssText = btnStyle("#ddddee", "#000", "#777788");
      repBtn.onclick = () => {
        pendingTarget = vidWrap;
        fileInput.accept = "video/*";
        fileInput.click();
      };

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.textContent = "Remove Video Section";
      delBtn.style.cssText = btnStyle("#f8d7da", "#721c24", "#f5c6cb");
      delBtn.onclick = () => {
        const prev = vidWrap.previousElementSibling;
        if (prev && prev.tagName === "H3" && /videos?/i.test(prev.textContent)) {
          if (vidWrap.parentElement.querySelectorAll(".project-video").length <= 1) {
            prev.remove();
          }
        }
        vidWrap.remove();
      };

      bar.append(repBtn, delBtn);
      vidWrap.appendChild(bar);
    });
  }

  function addVideoSection() {
    const tabbox = document.querySelector(".tabbox");
    if (!tabbox) return;
    const hasHeading = Array.from(tabbox.querySelectorAll("h3")).some((el) => /videos?/i.test(el.textContent));
    if (!hasHeading) {
      const h3 = document.createElement("h3");
      h3.textContent = "Videos";
      tabbox.appendChild(h3);
    }
    const vidWrap = document.createElement("div");
    vidWrap.className = "project-video";
    vidWrap.innerHTML = '<div class="photo-slot">Drop or click video (.mp4/.mov) here</div>';
    tabbox.appendChild(vidWrap);
    setEditable(true);
    toggleVideoControls(true);
    vidWrap.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function addTextSection() {
    const tabbox = document.querySelector(".tabbox");
    if (!tabbox) return;
    const h3 = document.createElement("h3");
    h3.textContent = "New Section";
    const p = document.createElement("p");
    p.textContent = "Click here to write...";
    const photosHeading = Array.from(tabbox.querySelectorAll("h3")).find((el) => el.textContent.trim() === "Photos");
    if (photosHeading) {
      tabbox.insertBefore(h3, photosHeading);
      tabbox.insertBefore(p, photosHeading);
    } else {
      tabbox.append(h3, p);
    }
    setEditable(true);
    p.focus();
  }

  function openAddTabModal() {
    const existing = document.getElementById("__add_tab_modal");
    if (existing) existing.remove();
    const overlay = document.createElement("div");
    overlay.id = "__add_tab_modal";
    overlay.style.cssText =
      "position:fixed;inset:0;background:rgba(0,0,0,0.45);z-index:10000;display:flex;align-items:center;justify-content:center;";
    overlay.innerHTML = `
      <div style="background:#fff;border:2px solid #000;padding:18px;width:340px;font-family:Verdana,sans-serif;font-size:12px;">
        <h3 style="margin:0 0 10px;font-size:15px;">Add New Tab</h3>
        <label style="display:block;margin-bottom:8px;">Tab Name:<br>
          <input id="__tab_label" type="text" placeholder="e.g. Drone Project" style="width:100%;padding:5px;margin-top:3px;">
        </label>
        <label style="display:block;margin-bottom:8px;">Page Title:<br>
          <input id="__tab_title" type="text" placeholder="e.g. Autonomous Quadcopter" style="width:100%;padding:5px;margin-top:3px;">
        </label>
        <label style="display:block;margin-bottom:8px;">Stack / Subtitle:<br>
          <input id="__tab_meta" type="text" placeholder="e.g. STM32, C++, PX4" style="width:100%;padding:5px;margin-top:3px;">
        </label>
        <label style="display:block;margin-bottom:8px;">Short Description:<br>
          <textarea id="__tab_desc" rows="3" placeholder="What did you build?" style="width:100%;padding:5px;margin-top:3px;"></textarea>
        </label>
        <label style="display:flex;align-items:center;gap:6px;margin-bottom:12px;">
          <input id="__tab_add_row" type="checkbox" checked> Add to Projects table on Home page
        </label>
        <div style="display:flex;gap:8px;justify-content:flex-end;">
          <button id="__tab_cancel" type="button" style="${btnStyle("#eee", "#000", "#999")}">Cancel</button>
          <button id="__tab_create" type="button" style="${btnStyle("#2d6a4f", "#fff", "#1b4332")}">Create Tab</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector("#__tab_cancel").onclick = () => overlay.remove();
    overlay.querySelector("#__tab_create").onclick = async () => {
      const label = overlay.querySelector("#__tab_label").value.trim();
      if (!label) return alert("Please enter a tab name.");
      const res = await fetch("/__editor/tabs/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label,
          title: overlay.querySelector("#__tab_title").value.trim() || label,
          meta: overlay.querySelector("#__tab_meta").value.trim(),
          description: overlay.querySelector("#__tab_desc").value.trim(),
          addToProjectsTable: overlay.querySelector("#__tab_add_row").checked,
        }),
      });
      if (!res.ok) return alert("Failed to create tab.");
      const { page } = await res.json();
      window.location.href = page;
    };
  }

  async function deleteCurrentTab(statusEl) {
    if (!confirm(`Delete tab "${PAGE}" and remove it from navigation?`)) return;
    statusEl.textContent = "Deleting tab...";
    const res = await fetch("/__editor/tabs/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page: PAGE }),
    });
    if (!res.ok) {
      statusEl.textContent = "Delete failed";
      return;
    }
    const { redirect } = await res.json();
    window.location.href = redirect || "index.html";
  }

  function findMediaTarget(el) {
    if (!el || !el.closest) return null;
    return el.closest(".photo-slot, .proj-slot, table.photo-grid img, table.data img.proj-thumb");
  }

  function setupMediaHandlers(statusEl) {
    document.addEventListener("click", (e) => {
      if (!editMode) return;
      const target = findMediaTarget(e.target);
      if (!target) return;
      e.preventDefault();
      pendingTarget = target;
      fileInput.accept = target.closest(".project-video") ? "video/*" : "image/*,.heic,.heif";
      fileInput.click();
    });

    document.addEventListener("dragover", (e) => {
      if (!editMode) return;
      const target = findMediaTarget(e.target);
      if (target) {
        e.preventDefault();
        target.style.outline = "2px dashed #0000ee";
      }
    });

    document.addEventListener("dragleave", (e) => {
      const target = findMediaTarget(e.target);
      if (target) target.style.outline = "";
    });

    document.addEventListener("drop", (e) => {
      if (!editMode) return;
      const target = findMediaTarget(e.target);
      if (!target || !e.dataTransfer || !e.dataTransfer.files.length) return;
      e.preventDefault();
      target.style.outline = "";
      uploadAndApply(e.dataTransfer.files[0], target, statusEl);
    });
  }

  async function uploadAndApply(file, target, statusEl) {
    statusEl.textContent = `Uploading ${file.name}...`;
    const res = await fetch("/__editor/upload", {
      method: "POST",
      headers: { "X-Filename": encodeURIComponent(file.name) },
      body: file,
    });
    if (!res.ok) {
      statusEl.textContent = "Upload failed";
      return;
    }
    const { path } = await res.json();

    if (file.type.startsWith("video/") || /\.(mp4|mov|webm)$/i.test(file.name)) {
      let vidWrap = target.closest(".project-video");
      if (!vidWrap) {
        vidWrap = document.createElement("div");
        vidWrap.className = "project-video";
        target.replaceWith(vidWrap);
      }
      vidWrap.innerHTML = `<video controls playsinline preload="metadata" src="${path}"><a href="${path}">Download video</a></video>`;
      if (editMode) toggleVideoControls(true);
    } else {
      const isTableThumb = Boolean(target.closest("table.data"));
      if (target.tagName === "IMG") {
        target.src = path;
        target.removeAttribute("style");
        if (target.parentElement && target.parentElement.tagName === "A") {
          target.parentElement.href = path;
        }
      } else {
        const a = document.createElement("a");
        a.href = path;
        const img = document.createElement("img");
        img.src = path;
        img.alt = file.name;
        if (isTableThumb) img.className = "proj-thumb";
        a.appendChild(img);
        target.replaceWith(a);
      }
    }
    statusEl.textContent = `Loaded ${path} (click Save to Disk)`;
  }

  async function savePage(statusEl) {
    statusEl.textContent = "Saving...";
    const container = document.getElementById("container");
    if (!container) return;
    const clone = container.cloneNode(true);
    [".__add_photo_btn", ".__photo_controls", ".__row_del_btn", ".__video_controls"].forEach((sel) => {
      clone.querySelectorAll(sel).forEach((el) => el.remove());
    });
    clone.querySelectorAll("[contenteditable]").forEach((el) => {
      el.removeAttribute("contenteditable");
      el.style.outline = "";
    });
    clone.querySelectorAll("[style]").forEach((el) => {
      if (!el.getAttribute("style").trim()) el.removeAttribute("style");
    });

    const res = await fetch("/__editor/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page: PAGE, containerHtml: clone.outerHTML }),
    });
    statusEl.textContent = res.ok ? `Saved ${PAGE}` : "Save failed";
  }
})();
