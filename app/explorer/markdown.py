"""Minimal GitHub-flavoured markdown -> HTML.

Deliberately small: it handles exactly what the two project documents use —
ATX headings with GitHub-compatible slugs, pipe tables, fenced code,
blockquotes, nested lists, rules, and inline bold/italic/code/links — plus two
project-specific extensions:

  [[WIDGET:name]]   ->  <div data-widget="name"></div>
  **[V]**           ->  a provenance chip span

No third-party dependency, so the server runs on a bare Python 3.
"""
import html
import re

PROV = ("V", "D", "E", "S")


def slug(text):
    """GitHub-compatible heading anchor."""
    s = re.sub(r"<[^>]+>", "", text).lower()
    s = re.sub(r"[^\w\s-]", "", s)
    return re.sub(r"\s", "-", s.strip())


def inline(t):
    """Inline span-level markdown."""
    spans = []

    def keep_code(m):
        spans.append(m.group(1))
        return "\x00%d\x00" % (len(spans) - 1)

    t = re.sub(r"`([^`]+)`", keep_code, t)

    # protect intentional backslash escapes from the HTML escape below
    t = t.replace("\\*", "\x01").replace("\\_", "\x02").replace("\\`", "\x03")
    t = html.escape(t, quote=False)

    t = re.sub(
        r"\[([^\]]+)\]\(([^)]+)\)",
        lambda m: '<a href="%s">%s</a>' % (html.escape(m.group(2), quote=True), m.group(1)),
        t,
    )
    t = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"(?<![\w*])\*([^*\n]+)\*(?![\w*])", r"<em>\1</em>", t)

    t = re.sub(
        r"<strong>\[([%s])\]</strong>" % "".join(PROV),
        lambda m: '<span class="prov prov-%s">%s</span>' % (m.group(1), m.group(1)),
        t,
    )

    t = t.replace("\x01", "*").replace("\x02", "_").replace("\x03", "`")
    return re.sub(
        r"\x00(\d+)\x00",
        lambda m: "<code>%s</code>" % html.escape(spans[int(m.group(1))], quote=False),
        t,
    )


def render(src):
    """Block-level markdown -> HTML string."""
    lines = src.split("\n")
    out, para, i, n = [], [], 0, len(lines)

    def flush():
        if para:
            out.append("<p>%s</p>" % inline(" ".join(para).strip()))
            para.clear()

    while i < n:
        ln = lines[i]

        m = re.match(r"^\[\[WIDGET:(\w+)\]\]$", ln.strip())
        if m:
            flush()
            out.append('<div data-widget="%s"></div>' % m.group(1))
            i += 1
            continue

        if ln.startswith("```"):
            flush()
            i += 1
            code = []
            while i < n and not lines[i].startswith("```"):
                code.append(lines[i])
                i += 1
            i += 1
            out.append("<pre><code>%s</code></pre>" % html.escape("\n".join(code), quote=False))
            continue

        m = re.match(r"^(#{1,6})\s+(.*)$", ln)
        if m:
            flush()
            lvl, txt = len(m.group(1)), m.group(2).strip()
            out.append('<h%d id="%s">%s</h%d>' % (lvl, slug(txt), inline(txt), lvl))
            i += 1
            continue

        if re.match(r"^\s*(-{3,}|\*{3,})\s*$", ln):
            flush()
            out.append("<hr/>")
            i += 1
            continue

        # pipe table (needs the |---|---| separator on the next line)
        if ln.lstrip().startswith("|") and i + 1 < n and re.match(r"^\s*\|[\s:|-]+\|\s*$", lines[i + 1]):
            flush()

            def cells(r):
                return [c.strip() for c in r.strip().strip("|").split("|")]

            head = cells(ln)
            i += 2
            rows = []
            while i < n and lines[i].lstrip().startswith("|"):
                rows.append(cells(lines[i]))
                i += 1
            t = ['<div class="twrap"><table%s><thead><tr>' % (' class="num"' if len(head) > 2 else "")]
            t += ['<th scope="col">%s</th>' % inline(c) for c in head]
            t.append("</tr></thead><tbody>")
            for r in rows:
                t.append("<tr>" + "".join("<td>%s</td>" % inline(c) for c in r) + "</tr>")
            t.append("</tbody></table></div>")
            out.append("".join(t))
            continue

        if ln.lstrip().startswith("> "):
            flush()
            q = []
            while i < n and lines[i].lstrip().startswith(">"):
                q.append(re.sub(r"^\s*>\s?", "", lines[i]))
                i += 1
            out.append("<blockquote>%s</blockquote>" % render("\n".join(q)))
            continue

        m = re.match(r"^(\s*)([-*]|\d+\.)\s+(.*)$", ln)
        if m:
            flush()
            ordered = bool(re.match(r"\d", m.group(2)))
            items, ind = [], len(m.group(1))
            while i < n:
                mm = re.match(r"^(\s*)([-*]|\d+\.)\s+(.*)$", lines[i])
                if mm and len(mm.group(1)) == ind:
                    items.append([mm.group(3)])
                    i += 1
                elif items and lines[i].strip() and len(lines[i]) - len(lines[i].lstrip()) > ind:
                    items[-1].append(lines[i])
                    i += 1
                else:
                    break
            tag = "ol" if ordered else "ul"
            buf = ["<%s>" % tag]
            for first, *rest in items:
                inner = inline(first)
                if rest:
                    ded = "\n".join(r[ind + 2:] if len(r) > ind + 2 else r.strip() for r in rest)
                    inner += render(ded) if re.search(r"^\s*([-*]|\d+\.)\s", ded, re.M) \
                        else " " + inline(" ".join(x.strip() for x in rest))
                buf.append("<li>%s</li>" % inner)
            buf.append("</%s>" % tag)
            out.append("".join(buf))
            continue

        if not ln.strip():
            flush()
            i += 1
            continue

        para.append(ln.strip())
        i += 1

    flush()
    return "\n".join(out)
