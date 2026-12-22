// Renders /agentco/people from team.js (Minglai's draft, restyled to the site 21 Dec 2026).
(() => {
  "use strict";

  const directory = window.PEOPLE_DIRECTORY || {};
  const groups = (directory.groups || []).filter(group => group.members?.length);
  const $ = selector => document.querySelector(selector);

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  // Last name = the name's final word ("Tu (Alina) Trinh" → Trinh); ties go by the full name.
  const lastName = name => name.trim().split(/\s+/).pop();
  const byLastName = (a, b) =>
    lastName(a.name).localeCompare(lastName(b.name), "en", { sensitivity: "base" }) ||
    a.name.localeCompare(b.name, "en", { sensitivity: "base" });

  function initials(name) {
    const words = name.replace(/\(.*?\)/g, " ").trim().split(/\s+/);
    const first = Array.from(words[0])[0] || "";
    const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : "";
    const node = element("span", "initials", (first + last).toLocaleUpperCase());
    node.setAttribute("aria-hidden", "true");
    return node;
  }

  function showPortrait(frame, member, lazy) {
    if (!member.photo) return frame.replaceChildren(initials(member.name));
    const image = new Image();
    image.alt = "";
    image.loading = lazy ? "lazy" : "eager";
    image.decoding = "async";
    image.addEventListener("error", () => frame.replaceChildren(initials(member.name)), { once: true });
    image.src = member.photo;
    frame.replaceChildren(image);
  }

  function linked(tag, className, member) {
    const href = /^https?:\/\//i.test(member.link || "") ? member.link : "";
    const node = element(href ? "a" : tag, className);
    if (href) {
      node.href = href;
      node.target = "_blank";
      node.rel = "noopener noreferrer";
    }
    return node;
  }

  function memberCard(member, lazy) {
    const card = linked("div", "member", member);
    const portrait = element("span", "portrait");
    showPortrait(portrait, member, lazy);
    card.append(portrait, element("span", "member-name", member.name));
    const item = element("li");
    item.append(card);
    return item;
  }

  function memberName(member) {
    const name = linked("span", "member-name", member);
    name.textContent = member.name;
    const item = element("li");
    item.append(name);
    return item;
  }

  function render() {
    $("#introduction").textContent = directory.subtitle || "";
    $("#order-note").textContent = directory.note || "";
    const container = $("#groups");
    container.replaceChildren();
    if (!groups.length) {
      container.append(element("p", "empty-state", "The member directory could not be loaded."));
      return;
    }
    groups.forEach((group, index) => {
      const section = element("section", "group");
      section.id = group.id;
      const heading = element("h2", "", group.title);
      heading.id = group.id + "-heading";
      section.setAttribute("aria-labelledby", heading.id);
      const title = element("div", "group-heading");
      title.append(heading, element("span", "group-count", String(group.members.length)));
      const roster = element("ul", group.namesOnly ? "roster names" : "roster");
      [...group.members].sort(byLastName).forEach((member, position) => {
        roster.append(group.namesOnly ? memberName(member) : memberCard(member, index > 0 || position > 3));
      });
      section.append(title, roster);
      if (group.note) section.append(element("p", "group-note", group.note));
      container.append(section);
    });
  }

  render();
})();
