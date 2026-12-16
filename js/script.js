/* WCAG Brand Colours Contrast Matrix */

//---Pass threshold: 3:1 is the lowest WCAG pass (AA large text)---//
var MIN_PASS = 3;

//---Colour maths---//
// function from https://stackoverflow.com/a/5624139/3695983
function hexToRgb(hex) {
    var shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    hex = hex.replace(shorthandRegex, function(m, r, g, b) {
        return r + r + g + g + b + b;
    });
    var result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : null;
}
// function from https://stackoverflow.com/a/9733420/3695983
function luminance(r, g, b) {
    var a = [r, g, b].map(function (v) {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}
function calculateRatio(cl1, cl2) {
    var c1 = hexToRgb(cl1), c2 = hexToRgb(cl2);
    var l1 = luminance(c1.r, c1.g, c1.b), l2 = luminance(c2.r, c2.g, c2.b);
    var lighter = Math.max(l1, l2), darker = Math.min(l1, l2);
    // round to 2 decimals as WCAG checkers do, so 4.499 is not shown as a pass
    return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}
// Grade a ratio against every WCAG threshold
function grade(ratio){
    if (ratio >= 7)   return { label: "AAA",      tone: "aaa" };
    if (ratio >= 4.5) return { label: "AA",       tone: "aa" };
    if (ratio >= 3)   return { label: "AA Large", tone: "large" };
    return { label: "Fail", tone: "fail" };
}
function describe(ratio){
    var passes = [];
    if (ratio >= 4.5) passes.push("AA");
    if (ratio >= 3)   passes.push("AA large");
    if (ratio >= 7)   passes.push("AAA");
    if (ratio >= 4.5) passes.push("AAA large");
    return passes.length ? "Passes " + passes.join(", ") : "Fails all WCAG levels";
}
// Accept 3 or 6 digit hex with or without #, return 6 upper-case digits or null
function normaliseHex(value){
    var v = String(value).trim().replace(/^#/, "");
    if (/^[0-9a-f]{3}$/i.test(v)) v = v.replace(/(.)/g, "$1$1");
    return /^[0-9a-f]{6}$/i.test(v) ? v.toUpperCase() : null;
}

//---Colour list: add / remove---//
var coloursContainer = document.getElementById('container');
var addItem = coloursContainer.querySelector('.add-item');
function colourItems(){
    return coloursContainer.querySelectorAll('li.colour-item');
}
// New colour goes after the last colour, before the Add tile
function myFunction() {
    addColour(null, true);
}
function addColour(hex, openPicker) {
    var item = document.createElement("li");
    var rem = document.createElement("button");
    var input = document.createElement('input');
    item.setAttribute("class", "colour-item");
    rem.setAttribute("type", "button");
    rem.setAttribute("aria-label", "Remove colour");
    rem.setAttribute("class", "removeBtn");
    rem.setAttribute("onclick", "myRemove(this)");
    rem.innerHTML = "<span aria-hidden='true'>&times;</span>";
    item.appendChild(input);
    item.appendChild(rem);
    coloursContainer.insertBefore(item, addItem);
    var picker = new jscolor(input);
    input._picker = picker;
    if (hex) picker.fromString(hex); else picker.fromHSV(0, 0, 50);
    refreshColours();
    if (openPicker){
        input.focus();
        picker.show();
    }
}
function myRemove(el){
    el.parentElement.remove();
    refreshColours();
}
// Renumber ids, labels and count; hide remove buttons when only 2 colours are left
function refreshColours(){
    var items = colourItems();
    items.forEach(function(item, i){
        item.setAttribute("id", "color-" + i);
        item.querySelector("input").setAttribute("aria-label", "Colour " + (i + 1) + " hex value");
    });
    document.querySelectorAll(".removeBtn").forEach(function(btn){
        btn.style.display = items.length <= 2 ? "none" : "block";
    });
    document.getElementById("colourCount").textContent = items.length + " colours";
}

//---Messages in the side panel---//
var messageBox = document.getElementById("editor");
var messageTimer = null;
function showMessage(text, kind){
    clearTimeout(messageTimer);
    messageBox.className = kind === "success" ? "alert-success" : "alert-danger";
    messageBox.textContent = text;
    if (kind === "success") messageTimer = setTimeout(clearMessage, 4000);
}
function clearMessage(){
    messageBox.removeAttribute("class");
    messageBox.textContent = "";
}

//---Build the matrix---//
var arryDiv = document.getElementById("arrayHere");
var lastColours = null;
var view = "matrix";

function CheckFunc(){
    clearMessage();
    var colours = [], seen = {}, bad = [];
    colourItems().forEach(function(item, i){
        var hex = normaliseHex(item.querySelector("input").value);
        if (!hex) { bad.push(i + 1); return; }
        if (!seen[hex]) { seen[hex] = true; colours.push(hex); }
    });
    if (bad.length){
        showMessage("Colour " + bad.join(", ") + " isn't a valid hex code. Use 6 digits, like 1F4FD6.");
        return;
    }
    if (colours.length < 2){
        showMessage("Add at least 2 different colours to compare.");
        return;
    }
    lastColours = colours;
    render();
}

function swatchHead(hex){
    return "<span class='mx-head'><span class='mx-dot' style='background:#" + hex + "'></span>" + hex + "</span>";
}
function badge(g){
    return "<span class='mx-badge mx-" + g.tone + "'>" + g.label + "</span>";
}

function render(){
    var colours = lastColours;
    var pairs = [], passCount = 0, tally = {};
    for (var i = 0; i < colours.length; i++){
        for (var j = i + 1; j < colours.length; j++){
            var r = calculateRatio(colours[i], colours[j]);
            pairs.push({ a: colours[i], b: colours[j], ratio: r });
            if (r >= MIN_PASS) passCount++;
            var t = grade(r).tone;
            tally[t] = (tally[t] || 0) + 1;
        }
    }
    var today = new Date().toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

    var out = "";
    out += "<div id='matrixCard' class='mx-card'>";
    // summary header
    out += "<div class='mx-top'>"
        + "<div><h2 class='mx-title'>" + (view === "matrix" ? "Brand colours contrast matrix" : "Accessible colour pairs") + "</h2>"
        + "<p class='mx-sub'>WCAG 2.2 · " + (tally.aaa || 0) + " AAA · " + (tally.aa || 0) + " AA · " + (tally.large || 0) + " AA Large · " + today + "</p></div>"
        + "<div class='mx-stat'><div class='mx-stat-num'>" + passCount + " of " + pairs.length + "</div>"
        + "<div class='mx-stat-label'>pairs pass WCAG</div></div>"
        + "</div>";

    out += view === "matrix" ? matrixHtml(colours) : listHtml(pairs);

    // legend
    out += "<div class='mx-legend'>"
        + "<span>" + badge({label:"AAA",tone:"aaa"}) + " 7:1 and up</span>"
        + "<span>" + badge({label:"AA",tone:"aa"}) + " 4.5:1 and up</span>"
        + "<span>" + badge({label:"AA Large",tone:"large"}) + " 3:1 and up</span>"
        + (view === "matrix" ? "<span class='mx-legend-note'>Empty cells are under 3:1 and fail every level.</span>" : "")
        + "</div>";
    out += "</div>";

    tooltip.classList.remove("is-on");
    arryDiv.innerHTML = out;
    // keep the address bar in step, so it can be shared as it is
    try { history.replaceState(null, "", shareUrl()); } catch (e) {}
    if (view === "matrix") bindHover();
}

// Rows are text colours, columns are background colours
function matrixHtml(colours){
    var h = "<table id='bypassme' class='mx'>";
    h += "<thead><tr><th class='mx-corner'><span>Text ↓</span><span>Background →</span></th>";
    colours.forEach(function(bg, c){
        h += "<th scope='col' data-col='" + c + "'>" + swatchHead(bg) + "</th>";
    });
    h += "</tr></thead><tbody>";
    colours.forEach(function(fg, r){
        h += "<tr><th scope='row' data-row='" + r + "'>" + swatchHead(fg) + "</th>";
        colours.forEach(function(bg, c){
            if (fg === bg){
                h += "<td class='mx-same' data-row='" + r + "' data-col='" + c + "'><span class='sr-only'>Same colour</span></td>";
                return;
            }
            var ratio = calculateRatio(fg, bg);
            var meets = ratio >= MIN_PASS;
            var tip = fg + " text on " + bg + " · " + ratio.toFixed(2) + ":1 · " + describe(ratio);
            if (!meets){
                // failing pairs stay empty: only passing values are shown
                h += "<td class='mx-cell mx-miss' data-row='" + r + "' data-col='" + c + "'><span class='sr-only'>Fails WCAG</span></td>";
                return;
            }
            h += "<td class='mx-cell' data-row='" + r + "' data-col='" + c + "' data-tip='" + tip + "' style='background:#" + bg + ";color:#" + fg + "'>"
               + "<div class='mx-inner'><span class='mx-sample'>Aa</span><span class='mx-ratio'>" + ratio.toFixed(2) + ":1</span>" + badge(grade(ratio)) + "</div></td>";
        });
        h += "</tr>";
    });
    h += "</tbody></table>";
    return h;
}

// Pairs that pass WCAG, best first
function listHtml(pairs){
    var ok = pairs.filter(function(p){ return p.ratio >= MIN_PASS; })
                  .sort(function(x, y){ return y.ratio - x.ratio; });
    if (!ok.length){
        return "<p class='mx-empty'>No pairs reach 3:1. Try adding a darker or lighter colour.</p>";
    }
    var h = "<ul class='mx-list'>";
    ok.forEach(function(p){
        h += "<li>"
           + "<span class='mx-chips'><span class='mx-chip' style='background:#" + p.b + ";color:#" + p.a + "'>Aa</span>"
           + "<span class='mx-chip' style='background:#" + p.a + ";color:#" + p.b + "'>Aa</span></span>"
           + "<span class='mx-pair'><span class='mx-pair-hex'>" + p.a + " and " + p.b + "</span><small>" + describe(p.ratio) + "</small></span>"
           + "<span class='mx-ratio-lg'>" + p.ratio.toFixed(2) + ":1</span>"
           + badge(grade(p.ratio))
           + "</li>";
    });
    h += "</ul>";
    return h;
}

// Tabs at the top switch between the matrix and the list of accessible pairs
function setView(v){
    view = v;
    [["matrix", "tab-matrix"], ["list", "tab-list"]].forEach(function(t){
        var btn = document.getElementById(t[1]);
        var on = t[0] === v;
        btn.classList.toggle("is-on", on);
        btn.setAttribute("aria-selected", on);
    });
    if (lastColours) render();
}

//---Hover: highlight row and column, show tooltip---//
var tooltip = document.createElement("div");
tooltip.className = "mx-tooltip";
tooltip.setAttribute("role", "tooltip");
document.body.appendChild(tooltip);

function bindHover(){
    var table = document.getElementById("bypassme");
    if (!table) return;
    function clear(){
        table.querySelectorAll(".mx-hl").forEach(function(el){ el.classList.remove("mx-hl"); });
        tooltip.classList.remove("is-on");
    }
    table.addEventListener("mouseover", function(e){
        var td = e.target.closest("td");
        clear();
        if (!td) return;
        var r = td.getAttribute("data-row"), c = td.getAttribute("data-col");
        table.querySelectorAll("th[data-row='" + r + "'], th[data-col='" + c + "']").forEach(function(el){
            el.classList.add("mx-hl");
        });
        table.querySelectorAll("td[data-row='" + r + "'], td[data-col='" + c + "']").forEach(function(el){
            if (el !== td) el.classList.add("mx-hl");
        });
        var tip = td.getAttribute("data-tip");
        if (tip){
            tooltip.textContent = tip;
            tooltip.classList.add("is-on");
        }
    });
    table.addEventListener("mousemove", function(e){
        var x = e.clientX + 14, y = e.clientY + 16;
        var w = tooltip.offsetWidth, hgt = tooltip.offsetHeight;
        if (x + w > window.innerWidth - 8) x = e.clientX - w - 14;
        if (y + hgt > window.innerHeight - 8) y = e.clientY - hgt - 16;
        tooltip.style.left = x + "px";
        tooltip.style.top = y + "px";
    });
    table.addEventListener("mouseleave", clear);
}

//---Download as a sharp PNG---//
document.getElementById('cmd').addEventListener('click', saveAs);
function saveAs(){
    var card = document.getElementById("matrixCard");
    if (!card){
        showMessage("No matrix yet. Press Check contrast first, then download.");
        return;
    }
    clearMessage();
    card.classList.add("is-exporting");
    domtoimage.toPng(card, {
        bgcolor: "#ffffff",
        scale: 2,
        width: card.scrollWidth,
        height: card.scrollHeight
    }).then(function (dataUrl) {
        card.classList.remove("is-exporting");
        var link = document.createElement('a');
        link.download = 'wcag-contrast-' + (view === "list" ? "pairs" : "matrix") + '.png';
        link.href = dataUrl;
        link.click();
    }).catch(function(){
        card.classList.remove("is-exporting");
        showMessage("Couldn't create the image. Try again, or use your browser's print to PDF.");
    });
}

//---Share link: the colours live in the URL---//
function shareUrl(){
    var url = location.origin + location.pathname;
    if (!lastColours) return url;
    return url + "?colours=" + lastColours.join(",") + (view === "list" ? "&view=list" : "");
}
function copyText(text){
    if (navigator.clipboard && window.isSecureContext){
        return navigator.clipboard.writeText(text);
    }
    return new Promise(function(resolve, reject){
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (e) {}
        ta.remove();
        ok ? resolve() : reject();
    });
}
function needMatrix(){
    if (!lastColours){
        showMessage("Press Check contrast first, then share or export.");
        return false;
    }
    return true;
}
function copyShareLink(){
    if (!needMatrix()) return;
    var url = shareUrl();
    copyText(url).then(function(){
        showMessage("Link copied. Anyone who opens it sees this matrix.", "success");
    }, function(){
        window.prompt("Copy this link:", url);
    });
}

//---Developer export---//
function passingPairs(){
    var list = [];
    for (var i = 0; i < lastColours.length; i++){
        for (var j = i + 1; j < lastColours.length; j++){
            var r = calculateRatio(lastColours[i], lastColours[j]);
            if (r >= MIN_PASS) list.push({ a: lastColours[i], b: lastColours[j], ratio: r });
        }
    }
    return list.sort(function(x, y){ return y.ratio - x.ratio; });
}
function useFor(ratio){
    return ratio >= 4.5 ? "Any text" : "Large text (18pt / 14pt bold) and UI only";
}
function downloadJson(){
    closeDevMenu();
    if (!needMatrix()) return;
    var pairs = [];
    passingPairs().forEach(function(p){
        [[p.a, p.b], [p.b, p.a]].forEach(function(d){
            pairs.push({
                text: "#" + d[0],
                background: "#" + d[1],
                ratio: p.ratio,
                grade: grade(p.ratio).label,
                passes: {
                    aa: p.ratio >= 4.5,
                    aaLarge: p.ratio >= 3,
                    aaa: p.ratio >= 7,
                    aaaLarge: p.ratio >= 4.5
                }
            });
        });
    });
    var data = {
        name: "Brand colours contrast",
        standard: "WCAG 2.2",
        generated: new Date().toISOString(),
        shareUrl: shareUrl(),
        minimumRatio: MIN_PASS,
        colours: lastColours.map(function(c){ return "#" + c; }),
        pairs: pairs
    };
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    var link = document.createElement("a");
    link.download = "wcag-contrast-pairs.json";
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(function(){ URL.revokeObjectURL(link.href); }, 1000);
    showMessage("JSON downloaded with " + pairs.length + " text and background combinations.", "success");
}
function copyMarkdown(){
    closeDevMenu();
    if (!needMatrix()) return;
    var rows = passingPairs();
    var md = "## Brand colour contrast (WCAG 2.2)\n\n"
        + "Live matrix: " + shareUrl() + "\n\n"
        + "| Colour A | Colour B | Ratio | Grade | Use for |\n"
        + "|---|---|---|---|---|\n";
    rows.forEach(function(p){
        md += "| `#" + p.a + "` | `#" + p.b + "` | " + p.ratio.toFixed(2) + ":1 | " + grade(p.ratio).label + " | " + useFor(p.ratio) + " |\n";
    });
    if (!rows.length) md += "| – | – | – | – | No pairs reach 3:1 |\n";
    md += "\nPairs work either way round: either colour can be the text.\n";
    copyText(md).then(function(){
        showMessage("Markdown table copied with " + rows.length + " pairs.", "success");
    }, function(){
        window.prompt("Copy this Markdown:", md);
    });
}
var devBtn = document.getElementById("devBtn");
var devMenu = document.getElementById("devMenu");
function toggleDevMenu(){
    if (devMenu.hidden){
        devMenu.hidden = false;
        devBtn.setAttribute("aria-expanded", "true");
        devMenu.querySelector("button").focus();
    } else {
        closeDevMenu();
    }
}
function closeDevMenu(){
    devMenu.hidden = true;
    devBtn.setAttribute("aria-expanded", "false");
}
document.addEventListener("click", function(e){
    if (!devMenu.hidden && !e.target.closest(".menu-wrap")) closeDevMenu();
});
document.addEventListener("keydown", function(e){
    if (e.key === "Escape" && !devMenu.hidden){
        closeDevMenu();
        devBtn.focus();
    }
});

//---Bulk add: paste many hex codes at once---//
var MAX_COLOURS = 30;
// Finds 6-digit codes (with or without #) and 3-digit codes written with #
function parseHexList(text){
    var found = [], seen = {}, m;
    var re = /#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])|(?:^|[^0-9a-z#])([0-9a-f]{6})(?![0-9a-z])/gi;
    text = String(text);
    // a list made only of codes and separators can use any form
    var pureList = /^[\s,;|#0-9a-f]*$/i.test(text);
    while ((m = re.exec(text))){
        var bare = m[2];
        // in other text, skip bare words like "decade" or "facade"
        if (bare && !pureList && !/\d/.test(bare) && bare !== bare.toUpperCase()) continue;
        var hex = normaliseHex(m[1] || m[2]);
        if (hex && !seen[hex]) { seen[hex] = true; found.push(hex); }
    }
    return found;
}
function currentHexes(){
    var list = [];
    colourItems().forEach(function(item){
        var hex = normaliseHex(item.querySelector("input").value);
        if (hex) list.push(hex);
    });
    return list;
}
function setInputHex(input, hex){
    var picker = input.jscolor || input._picker;
    if (picker) picker.fromString(hex); else input.value = hex;
}
// Adds the colours (or replaces the list), then builds the matrix
function bulkAdd(list, replace){
    if (replace){
        colourItems().forEach(function(item){ item.remove(); });
    }
    var existing = {};
    currentHexes().forEach(function(h){ existing[h] = true; });
    var added = 0, dupes = 0, overflow = 0;
    list.forEach(function(hex){
        if (existing[hex]) { dupes++; return; }
        if (colourItems().length >= MAX_COLOURS) { overflow++; return; }
        existing[hex] = true;
        addColour(hex, false);
        added++;
    });
    refreshColours();
    var note = "Added " + added + (added === 1 ? " colour" : " colours");
    if (dupes) note += ", skipped " + dupes + " already in the list";
    if (overflow) note += ", " + overflow + " over the " + MAX_COLOURS + "-colour limit";
    if (colourItems().length >= 2) CheckFunc();
    showMessage(note + ".", added ? "success" : undefined);
    return added;
}

var bulkPanel = document.getElementById("bulkPanel");
var bulkInput = document.getElementById("bulkInput");
var bulkPreview = document.getElementById("bulkPreview");
var bulkToggle = document.getElementById("bulkToggle");
function toggleBulk(force){
    var open = typeof force === "boolean" ? force : bulkPanel.hidden;
    bulkPanel.hidden = !open;
    bulkToggle.setAttribute("aria-expanded", open);
    if (open) bulkInput.focus();
}
function updateBulkPreview(){
    var list = parseHexList(bulkInput.value);
    if (!bulkInput.value.trim()){
        bulkPreview.textContent = "Separate with commas, spaces or new lines.";
        return;
    }
    if (!list.length){
        bulkPreview.textContent = "No hex codes found yet. Use 6 digits, like 1F4FD6.";
        return;
    }
    var dots = list.slice(0, 16).map(function(h){
        return "<span class='mx-dot' title='#" + h + "' style='background:#" + h + "'></span>";
    }).join("");
    bulkPreview.innerHTML = "<span class='bulk-dots'>" + dots + (list.length > 16 ? "<span class='bulk-more'>+" + (list.length - 16) + "</span>" : "") + "</span>"
        + "<span>" + list.length + (list.length === 1 ? " colour" : " colours") + " found</span>";
}
bulkInput.addEventListener("input", updateBulkPreview);
bulkInput.addEventListener("keydown", function(e){
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); applyBulk(false); }
});
function applyBulk(replace){
    var list = parseHexList(bulkInput.value);
    if (!list.length){
        showMessage("No hex codes found. Use 6 digits, like 1F4FD6.");
        bulkInput.focus();
        return;
    }
    if (replace && list.length < 2){
        showMessage("Paste at least 2 colours to replace the list.");
        return;
    }
    bulkAdd(list, replace);
    bulkInput.value = "";
    updateBulkPreview();
    toggleBulk(false);
}

// Pasting several codes into a colour field fills it and adds the rest
coloursContainer.addEventListener("paste", function(e){
    var input = e.target.closest("li.colour-item input");
    if (!input) return;
    var list = parseHexList((e.clipboardData || window.clipboardData).getData("text"));
    if (list.length < 2) return;   // a single code pastes as normal
    e.preventDefault();
    var first = list.shift();
    var dupeOfOther = currentHexes().filter(function(h){ return h === first; }).length > 0
        && normaliseHex(input.value) !== first;
    if (!dupeOfOther) setInputHex(input, first); else list.unshift(first);
    input.blur();
    bulkAdd(list, false);
});
// Cmd/Ctrl+V on the page (not in a field): open the paste box first so the
// paste lands in it. Safari sends no paste event when nothing is focused.
var pasteShortcut = false;
document.addEventListener("keydown", function(e){
    if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || String(e.key).toLowerCase() !== "v") return;
    var t = e.target;
    if (t.closest && t.closest("input, textarea, select, [contenteditable]")) return;
    pasteShortcut = true;
    toggleBulk(true);   // focuses the textarea before the paste happens
});
bulkInput.addEventListener("paste", function(){
    if (!pasteShortcut) return;
    pasteShortcut = false;
    setTimeout(function(){
        updateBulkPreview();
        if (parseHexList(bulkInput.value).length) applyBulk(false);
    }, 0);
});
// Fallback: a paste event that still reaches the page (e.g. Edit > Paste)
document.addEventListener("paste", function(e){
    var t = e.target;
    if (t.closest && t.closest("input, textarea, [contenteditable]")) return;
    var list = parseHexList((e.clipboardData || window.clipboardData).getData("text"));
    if (!list.length) return;
    e.preventDefault();
    bulkAdd(list, false);
});

//---Open a shared link: ?colours=1B1F27,FFFFFF&view=list---//
(function loadFromUrl(){
    var params = new URLSearchParams(location.search);
    var raw = params.get("colours") || params.get("colors");
    if (!raw) return;
    var colours = [], seen = {};
    raw.split(/[,\s]+/).forEach(function(v){
        var hex = normaliseHex(v);
        if (hex && !seen[hex]) { seen[hex] = true; colours.push(hex); }
    });
    if (colours.length < 2) return;
    colourItems().forEach(function(item){ item.remove(); });
    colours.forEach(function(hex){ addColour(hex, false); });
    if (params.get("view") === "list") setView("list");
    CheckFunc();
})();
