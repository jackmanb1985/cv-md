(function () {
  "use strict";

  const CV_URL = "cv.md";
  const SECTION_IDS = {
    summary: "summary",
    "hard skills": "hard-skills",
    experience: "experience",
    certifications: "certifications",
    courses: "courses",
    education: "education",
    "additional activities": "additional-activities",
  };

  const loadingEl = document.getElementById("resume-loading");
  const contentEl = document.getElementById("resume-content");
  const resumeEl = document.getElementById("resume");
  const printBtn = document.getElementById("print-btn");

  printBtn.addEventListener("click", () => window.print());

  init();

  async function init() {
    try {
      const markdown = await fetchMarkdown(CV_URL);
      const html = renderResume(markdown);
      contentEl.innerHTML = html;
      contentEl.hidden = false;
      loadingEl.classList.add("is-hidden");
      loadingEl.setAttribute("hidden", "");
      resumeEl.setAttribute("aria-busy", "false");
      document.title = extractDocumentTitle(contentEl) || document.title;
    } catch (error) {
      loadingEl.classList.add("is-hidden");
      loadingEl.setAttribute("hidden", "");
      contentEl.hidden = false;
      contentEl.innerHTML =
        '<p class="resume-error">Unable to load <code>cv.md</code>. Serve this folder over HTTP (for example <code>python3 -m http.server</code>) and ensure the file is present.</p>';
      resumeEl.setAttribute("aria-busy", "false");
      console.error(error);
    }
  }

  async function fetchMarkdown(url) {
    const response = await fetch(url, { cache: "no-cache" });
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status}`);
    }
    return response.text();
  }

  function renderResume(markdown) {
    const cleaned = stripFrontMatter(markdown).trim();
    const { headerMarkdown, bodyMarkdown } = splitHeader(cleaned);

    const headerHtml = renderHeader(headerMarkdown);
    const bodyHtml = enhanceBody(
      marked.parse(bodyMarkdown, { gfm: true, breaks: false })
    );

    return headerHtml + bodyHtml;
  }

  function stripFrontMatter(text) {
    if (!text.startsWith("---")) {
      return text;
    }
    const end = text.indexOf("\n---", 3);
    if (end === -1) {
      return text;
    }
    return text.slice(end + 4);
  }

  function splitHeader(markdown) {
    const lines = markdown.split("\n");
    const headerLines = [];
    let index = 0;

    while (index < lines.length) {
      const line = lines[index];
      if (/^##\s+/.test(line)) {
        break;
      }
      headerLines.push(line);
      index += 1;
    }

    return {
      headerMarkdown: headerLines.join("\n").trim(),
      bodyMarkdown: lines.slice(index).join("\n").trim(),
    };
  }

  function renderHeader(headerMarkdown) {
    const lines = headerMarkdown
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const nameLine = lines.find((line) => line.startsWith("# "));
    const name = nameLine ? nameLine.replace(/^#\s+/, "") : "Curriculum Vitae";

    const contactLines = lines.filter((line) =>
      /^(Phone|Email|LinkedIn)\s*:/i.test(line)
    );
    const titleLine = lines.find(
      (line) =>
        !line.startsWith("#") && !/^(Phone|Email|LinkedIn)\s*:/i.test(line)
    );

    const contactItems = contactLines
      .map((line) => {
        const match = line.match(/^(Phone|Email|LinkedIn)\s*:\s*(.+)$/i);
        if (!match) {
          return "";
        }
        const label = match[1];
        const valueHtml = marked.parseInline(match[2], { gfm: true });
        return `<li><span class="pf-v6-u-screen-reader">${escapeHtml(
          label
        )}: </span>${valueHtml}</li>`;
      })
      .join("");

    return `
      <header class="resume-header">
        <h1>${escapeHtml(name)}</h1>
        ${
          titleLine
            ? `<p class="resume-title">${escapeHtml(titleLine)}</p>`
            : ""
        }
        ${
          contactItems
            ? `<ul class="resume-contact">${contactItems}</ul>`
            : ""
        }
      </header>
    `;
  }

  function enhanceBody(html) {
    const wrapper = document.createElement("div");
    wrapper.innerHTML = html;

    groupSections(wrapper);
    enhanceSkills(wrapper);
    enhanceEntries(wrapper);

    return wrapper.innerHTML;
  }

  function groupSections(root) {
    const children = Array.from(root.childNodes);
    root.innerHTML = "";

    let currentSection = null;

    children.forEach((node) => {
      if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "H2") {
        currentSection = document.createElement("section");
        currentSection.className = "resume-section-block";
        const key = node.textContent.trim().toLowerCase();
        if (SECTION_IDS[key]) {
          currentSection.id = SECTION_IDS[key];
        }
        currentSection.appendChild(node);
        root.appendChild(currentSection);
        return;
      }

      if (currentSection) {
        currentSection.appendChild(node);
      } else {
        root.appendChild(node);
      }
    });
  }

  function enhanceSkills(root) {
    const skillsSection = root.querySelector("#hard-skills");
    if (!skillsSection) {
      return;
    }

    const paragraph = skillsSection.querySelector("p");
    if (!paragraph) {
      return;
    }

    const skills = paragraph.textContent
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);

    const group = document.createElement("div");
    group.className = "pf-v6-c-label-group resume-skills";
    group.innerHTML = `
      <div class="pf-v6-c-label-group__main">
        <ul class="pf-v6-c-label-group__list" role="list" aria-label="Hard skills"></ul>
      </div>
    `;

    const list = group.querySelector(".pf-v6-c-label-group__list");

    skills.forEach((skill) => {
      const item = document.createElement("li");
      item.className = "pf-v6-c-label-group__list-item";
      item.innerHTML = `
        <span class="pf-v6-c-label pf-m-outline">
          <span class="pf-v6-c-label__content">
            <span class="pf-v6-c-label__text">${escapeHtml(skill)}</span>
          </span>
        </span>
      `;
      list.appendChild(item);
    });

    paragraph.replaceWith(group);
  }

  function enhanceEntries(root) {
    root
      .querySelectorAll("#experience, #education, #additional-activities")
      .forEach((section) => {
        const nodes = Array.from(section.children);
        const heading = nodes.shift();
        section.innerHTML = "";
        if (heading) {
          section.appendChild(heading);
        }

        let entry = null;

        nodes.forEach((node) => {
          if (node.tagName === "H3") {
            entry = document.createElement("div");
            entry.className = "resume-entry";
            entry.appendChild(node);
            section.appendChild(entry);
            return;
          }

          if (!entry) {
            section.appendChild(node);
            return;
          }

          if (node.tagName === "P" && node.querySelector("strong")) {
            node.classList.add("resume-meta");
          }

          entry.appendChild(node);
        });
      });
  }

  function extractDocumentTitle(container) {
    const heading = container.querySelector(".resume-header h1");
    return heading ? `${heading.textContent.trim()} — CV` : null;
  }

  function escapeHtml(value) {
    return value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
})();
