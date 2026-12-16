#!/usr/bin/env python3
"""Local dev server with drag-and-drop media upload, inline HTML saving, and tab management."""

import html
import http.server
import json
import os
import re
import socketserver
import subprocess
from urllib.parse import unquote

PORT = 8000
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
IMAGES_DIR = os.path.join(ROOT_DIR, "images")
PROTECTED_PAGES = {"index.html", "splitflap-demo.html"}

TAB_TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{title} — Ian Nevins</title>
  <link rel="stylesheet" href="styles.css?v=3">
</head>
<body>
<div id="container">

  <div class="site-header">
    <h1>Ian Nevins</h1>
    <p>M.S. / B.S. Computer Science, Stevens Institute of Technology &mdash; Hoboken, NJ / Avon, CT</p>
    <p>
      <a href="mailto:ijnevins@gmail.com">ijnevins@gmail.com</a> &middot;
      860-877-8576 &middot;
      <a href="https://www.linkedin.com/in/iannevins/">LinkedIn</a> &middot;
      <a href="INevinsResume.pdf">CV</a>
    </p>
  </div>

{tabnav}

  <div class="tabbox">
    <h2>{title}</h2>
    <p class="meta">{meta}</p>
    <p>{description}</p>

    <h3>Photos</h3>
    <div class="table-wrap">
      <table class="photo-grid">
        <tbody>
          <tr>
            <td>
              <div class="photo-slot">Drop or click to upload</div>
              <div class="photo-caption-text">Photo 1 Caption</div>
            </td>
            <td>
              <div class="photo-slot">Drop or click to upload</div>
              <div class="photo-caption-text">Photo 2 Caption</div>
            </td>
            <td>
              <div class="photo-slot">Drop or click to upload</div>
              <div class="photo-caption-text">Photo 3 Caption</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <h3>Videos</h3>
    <div class="project-video">
      <div class="photo-slot">Drop or click video (.mp4/.mov) here</div>
    </div>
  </div>

  <div class="footer">
    Ian Nevins &middot; Hoboken, NJ &middot; Updated December 2026
  </div>

</div>
<script src="editor.js?v=9"></script>
</body>
</html>
"""


def is_valid_page(name):
    return bool(re.fullmatch(r"[a-z0-9][a-z0-9-]*\.html", name or "")) and name != "splitflap-demo.html"


def list_tab_pages():
    pages = []
    for fname in sorted(os.listdir(ROOT_DIR)):
        if is_valid_page(fname):
            path = os.path.join(ROOT_DIR, fname)
            with open(path, "r", encoding="utf-8") as f:
                if 'class="tabnav"' in f.read():
                    pages.append(fname)
    return pages


def sync_tabnav_add(slug_page, label):
    escaped = html.escape(label)
    new_li = f'      <li><a href="{slug_page}">{escaped}</a></li>\n'
    for fname in list_tab_pages():
        path = os.path.join(ROOT_DIR, fname)
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()
        if f'href="{slug_page}"' in content:
            continue
        updated = re.sub(
            r'(<ul class="tabnav">.*?)(</ul>)',
            lambda m: m.group(1) + new_li + "    " + m.group(2),
            content,
            count=1,
            flags=re.DOTALL,
        )
        with open(path, "w", encoding="utf-8") as f:
            f.write(updated)


def sync_tabnav_remove(slug_page):
    li_pattern = re.compile(
        r'\s*<li[^>]*>\s*<a href="' + re.escape(slug_page) + r'">.*?</a>\s*</li>',
        re.DOTALL,
    )
    for fname in list_tab_pages():
        path = os.path.join(ROOT_DIR, fname)
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()
        updated = li_pattern.sub("", content)
        with open(path, "w", encoding="utf-8") as f:
            f.write(updated)


def add_project_row_to_index(slug_page, title, meta, description):
    index_path = os.path.join(ROOT_DIR, "index.html")
    with open(index_path, "r", encoding="utf-8") as f:
        content = f.read()
    row_html = (
        "            <tr>\n"
        "              <td>\n"
        '                <div class="proj-slot">Drop or click photo</div>\n'
        "              </td>\n"
        "              <td>2026</td>\n"
        f'              <td><a href="{slug_page}">{html.escape(title)}</a></td>\n'
        f"              <td>{html.escape(meta)}</td>\n"
        "              <td>\n"
        f"                {html.escape(description)}\n"
        f'                <a href="{slug_page}">Photos &amp; Details</a>\n'
        "              </td>\n"
        "            </tr>\n"
    )
    updated = re.sub(
        r'(<table class="data">.*?<tbody>.*?)(</tbody>)',
        lambda m: m.group(1) + row_html + "          " + m.group(2),
        content,
        count=1,
        flags=re.DOTALL,
    )
    with open(index_path, "w", encoding="utf-8") as f:
        f.write(updated)


def remove_project_row_from_index(slug_page):
    index_path = os.path.join(ROOT_DIR, "index.html")
    with open(index_path, "r", encoding="utf-8") as f:
        content = f.read()
    row_re = re.compile(
        r'\s*<tr>(?:(?!</tr>).)*?href="' + re.escape(slug_page) + r'"(?:(?!</tr>).)*?</tr>',
        re.DOTALL,
    )
    updated = row_re.sub("", content)
    with open(index_path, "w", encoding="utf-8") as f:
        f.write(updated)


class EditorHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _send_json(self, code, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/__editor/ping":
            self._send_json(200, {"ok": True})
            return
        range_header = self.headers.get("Range")
        if range_header:
            path = self.translate_path(self.path)
            if os.path.isfile(path):
                m = re.match(r"bytes=(\d+)-(\d*)", range_header)
                if m:
                    size = os.path.getsize(path)
                    start = int(m.group(1))
                    end = int(m.group(2)) if m.group(2) else size - 1
                    end = min(end, size - 1)
                    if 0 <= start <= end < size:
                        ctype = self.guess_type(path)
                        length = end - start + 1
                        self.send_response(206)
                        self.send_header("Content-Type", ctype)
                        self.send_header("Accept-Ranges", "bytes")
                        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
                        self.send_header("Content-Length", str(length))
                        self.end_headers()
                        try:
                            with open(path, "rb") as f:
                                f.seek(start)
                                self.wfile.write(f.read(length))
                        except BrokenPipeError:
                            pass
                        return
        try:
            super().do_GET()
        except BrokenPipeError:
            pass

    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length) if length > 0 else b""

        if self.path == "/__editor/upload":
            raw_name = unquote(self.headers.get("X-Filename", "upload.bin"))
            safe_name = re.sub(r"[^A-Za-z0-9._-]", "_", os.path.basename(raw_name))
            if not safe_name:
                self._send_json(400, {"error": "Invalid filename"})
                return
            os.makedirs(IMAGES_DIR, exist_ok=True)
            dest = os.path.join(IMAGES_DIR, safe_name)
            with open(dest, "wb") as f:
                f.write(raw)
            if safe_name.lower().endswith((".heic", ".heif")):
                jpg_name = os.path.splitext(safe_name)[0] + ".jpg"
                jpg_dest = os.path.join(IMAGES_DIR, jpg_name)
                subprocess.run(
                    ["/usr/bin/sips", "-s", "format", "jpeg", dest, "--out", jpg_dest],
                    check=True,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                )
                os.remove(dest)
                safe_name = jpg_name
            self._send_json(200, {"path": f"images/{safe_name}"})
            return

        if self.path == "/__editor/save":
            try:
                data = json.loads(raw.decode("utf-8"))
                page = data.get("page", "")
                container_html = data.get("containerHtml", "")
                dest = os.path.join(ROOT_DIR, page)
                if not is_valid_page(page) or not os.path.isfile(dest) or not container_html:
                    self._send_json(400, {"error": "Invalid page or empty content"})
                    return
                with open(dest, "r", encoding="utf-8") as f:
                    existing = f.read()
                updated, count = re.subn(
                    r'<div id="container">.*?(?=\s*<script src="editor\.js)',
                    lambda _: container_html,
                    existing,
                    count=1,
                    flags=re.DOTALL,
                )
                if count != 1:
                    self._send_json(500, {"error": "Could not locate container block"})
                    return
                with open(dest, "w", encoding="utf-8") as f:
                    f.write(updated)
                self._send_json(200, {"saved": page})
            except Exception as exc:
                self._send_json(500, {"error": str(exc)})
            return

        if self.path == "/__editor/tabs/add":
            try:
                data = json.loads(raw.decode("utf-8"))
                label = (data.get("label") or "").strip()
                title = (data.get("title") or label).strip()
                meta = (data.get("meta") or "Project Notes").strip()
                description = (data.get("description") or "Write about this project here.").strip()
                add_row = bool(data.get("addToProjectsTable", True))
                if not label:
                    self._send_json(400, {"error": "Tab label is required"})
                    return
                base = re.sub(r"[^a-z0-9]+", "-", label.lower()).strip("-") or "tab"
                slug_page = f"{base}.html"
                idx = 2
                while os.path.exists(os.path.join(ROOT_DIR, slug_page)):
                    slug_page = f"{base}-{idx}.html"
                    idx += 1

                sync_tabnav_add(slug_page, label)
                with open(os.path.join(ROOT_DIR, "index.html"), "r", encoding="utf-8") as f:
                    index_html = f.read()
                nav_match = re.search(r'<ul class="tabnav">.*?</ul>', index_html, re.DOTALL)
                nav_html = nav_match.group(0) if nav_match else '<ul class="tabnav"></ul>'
                nav_html = re.sub(r'\s+class="active"', "", nav_html)
                nav_html = nav_html.replace(f'<li><a href="{slug_page}">', f'<li class="active"><a href="{slug_page}">')

                page_html = TAB_TEMPLATE.format(
                    title=html.escape(title),
                    meta=html.escape(meta),
                    description=html.escape(description),
                    tabnav=nav_html,
                )
                with open(os.path.join(ROOT_DIR, slug_page), "w", encoding="utf-8") as f:
                    f.write(page_html)

                if add_row:
                    add_project_row_to_index(slug_page, title, meta, description)

                self._send_json(200, {"page": slug_page})
            except Exception as exc:
                self._send_json(500, {"error": str(exc)})
            return

        if self.path == "/__editor/tabs/delete":
            try:
                data = json.loads(raw.decode("utf-8"))
                page = data.get("page", "")
                if not is_valid_page(page) or page in PROTECTED_PAGES:
                    self._send_json(400, {"error": "Cannot delete this page"})
                    return
                sync_tabnav_remove(page)
                remove_project_row_from_index(page)
                target = os.path.join(ROOT_DIR, page)
                if os.path.isfile(target):
                    os.remove(target)
                self._send_json(200, {"deleted": page, "redirect": "index.html"})
            except Exception as exc:
                self._send_json(500, {"error": str(exc)})
            return

        self._send_json(404, {"error": "Not found"})


class ReusableTCPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    allow_reuse_address = True


if __name__ == "__main__":
    with ReusableTCPServer(("", PORT), EditorHandler) as httpd:
        print(f"Serving portfolio + local editor at http://localhost:{PORT}/")
        httpd.serve_forever()
