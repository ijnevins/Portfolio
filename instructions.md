Act as an independent web developer and editorial print designer from the late 1990s / early 2000s. Build a personal portfolio website for a Computer Science graduate (M.S. / B.S.) who builds software systems, AI/ML projects, and physical hardware/maker prototypes.

### STRICT ANTI-AI & ANTI-MODERN CONSTRAINTS (CRITICAL)
- **NO modern SaaS aesthetics:** Do NOT use Tailwind-style rounded cards (`border-radius`), drop shadows (`box-shadow`), glassmorphism, backdrop-blur, gradient backgrounds, neon accents, floating navbars, or bento-box grids.
- **NO modern JS frameworks or heavy animations:** Build this using pure, semantic HTML5 and vanilla CSS (zero external CSS frameworks, zero React/Vue boilerplate, zero scroll-triggered fade-ins, zero parallax).
- **NO "AI-slop" copywriting:** Never use buzzwords like "passionate," "delve," "tapestry," "cutting-edge," "elevate," "seamlessly," "empower," or "innovative." Write in plain, understated, matter-of-fact prose—like an engineer's lab notebook or a printed academic directory.

### VISUAL AESTHETIC & LAYOUT (CHOOSE ONE DIRECTION OR BLEND SUBTLY)
Design the site to look like an authentic **1998–2003 academic/engineering personal homepage** mixed with **vintage Swiss editorial print**:
1. **Color Palette:** Warm newsprint/off-white paper background (`#F4F1EA` or `#EAE6DF`), deep ink charcoal text (`#1A1A1A`), muted rules (`#8C857B`), classic unvisited hyperlink blue (`#0000EE` or `#1D4ED8`), and classic visited link purple (`#551A8B`).
2. **Typography:** Use classic system serif fonts (`"Times New Roman", Georgia, "Nimbus Roman", serif`) for body copy and headings, paired with raw monospace (`"Courier New", Courier, monospace`) for dates, file sizes, technical tags, and navigation links.
3. **Layout & Structure:**
   - Single-column, left-aligned or narrow-measure layout (`max-width: 720px`), with generous top/bottom margins—like a printed sheet of paper or early CERN/university faculty page.
   - Structural dividers made of crisp `1px solid` or `double` `<hr>` horizontal rules and clean, unstyled HTML `<table>` elements with subtle `1px` borders for listing projects and work experience.
   - Include a classic plain-text ASCII or typographic header, a "Last updated: [Month Year]" timestamp in monospace, and a simple text-only navigation bar (`[ About ]  [ Projects ]  [ Experience ]  [ Colophon ]`).

### PAGE SECTIONS & CONTENT PLACEHOLDERS
1. **Header:** Name, current location (New York / Connecticut), degree/title, and direct plain-text links (Email, GitHub, Resume PDF) styled with classic underlines.
2. **Index / Introduction:** A concise, 3-sentence bio written in first-person, dry, direct language explaining what I build (software systems, applied AI, and physical hardware).
3. **Selected Works (HTML Table):** A dense, scannable table with columns for `Year`, `Project / System`, `Domain / Stack`, and `Notes`. Include 4–5 realistic entries spanning systems programming, machine learning, data engineering, and physical hardware fabrication. Each row links to a clean, plain-text project detail view or anchor section.
4. **Background & Notes:** Brief bulleted list of education, teaching assistantships, and technical tools—formatted with standard `<ul>` disc bullets, no custom icons or SVGs.
5. **Colophon / Footer:** A small monospace footer noting how the page was built (e.g., "Hand-coded in HTML & CSS. No cookies, no tracking, no frameworks.") and a valid-HTML badge style text block.

### OUTPUT REQUIREMENTS
- Provide the complete `index.html` and `styles.css` files.
- Keep the CSS clean, readable, and under 150 lines.
- Ensure the page is readable on mobile viewports using basic fluid widths, without adding modern hamburger menus or mobile drawers.