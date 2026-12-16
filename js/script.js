/* WCAG Brand Colours Contrast Matrix */

//---WCAG level---//
var LEVELS = {
    "aaLevel-sm":  { min: 4.5, label: "AA normal text",  short: "AA" },
    "aaLevel-lg":  { min: 3,   label: "AA large text",   short: "AA Large" },
    "aaaLevel-sm": { min: 7,   label: "AAA normal text", short: "AAA" },
    "aaaLevel-lg": { min: 4.5, label: "AAA large text",  short: "AAA Large" }
};
var level = LEVELS["aaLevel-sm"];
var levelSelect = document.getElementById("wacgLevel");
levelSelect.addEventListener("change", wLevelFunction);
function wLevelFunction(){
    level = LEVELS[levelSelect.value];
    if (lastColours) render();   // refresh an existing matrix straight away
}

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
    picker.fromHSV(0, 0, 50);
    refreshColours();
    input.focus();
    picker.show();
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
function showMessage(text){
    messageBox.className = "alert-danger";
    messageBox.textContent = text;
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
    var pairs = [], passCount = 0;
    for (var i = 0; i < colours.length; i++){
        for (var j = i + 1; j < colours.length; j++){
            var r = calculateRatio(colours[i], colours[j]);
            pairs.push({ a: colours[i], b: colours[j], ratio: r });
            if (r >= level.min) passCount++;
        }
    }
    var today = new Date().toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

    var out = "";
    // view switch (not part of the exported image)
    out += "<div class='mx-toolbar d-print-none' role='group' aria-label='View'>"
        + "<button type='button' class='seg" + (view === "matrix" ? " is-on" : "") + "' aria-pressed='" + (view === "matrix") + "' onclick='setView(\"matrix\")'>Matrix</button>"
        + "<button type='button' class='seg" + (view === "list" ? " is-on" : "") + "' aria-pressed='" + (view === "list") + "' onclick='setView(\"list\")'>Accessible pairs</button>"
        + "</div>";

    out += "<div id='matrixCard' class='mx-card'>";
    // summary header
    out += "<div class='mx-top'>"
        + "<div><h2 class='mx-title'>" + (view === "matrix" ? "Brand colours contrast matrix" : "Accessible colour pairs") + "</h2>"
        + "<p class='mx-sub'>WCAG 2.2 · " + level.label + " (" + level.min + ":1) · " + today + "</p></div>"
        + "<div class='mx-stat'><div class='mx-stat-num'>" + passCount + " of " + pairs.length + "</div>"
        + "<div class='mx-stat-label'>pairs pass " + level.short + "</div></div>"
        + "</div>";

    out += view === "matrix" ? matrixHtml(colours) : listHtml(pairs);

    // legend
    out += "<div class='mx-legend'>"
        + "<span>" + badge({label:"AAA",tone:"aaa"}) + " 7:1 and up</span>"
        + "<span>" + badge({label:"AA",tone:"aa"}) + " 4.5:1 and up</span>"
        + "<span>" + badge({label:"AA Large",tone:"large"}) + " 3:1 and up</span>"
        + (view === "matrix" ? "<span class='mx-legend-note'>Empty cells don't meet " + level.label + ".</span>" : "")
        + "</div>";
    out += "</div>";

    tooltip.classList.remove("is-on");
    arryDiv.innerHTML = out;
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
            var meets = ratio >= level.min;
            var tip = fg + " text on " + bg + " · " + ratio.toFixed(2) + ":1 · " + describe(ratio);
            if (!meets){
                // failing pairs stay empty: only passing values are shown
                h += "<td class='mx-cell mx-miss' data-row='" + r + "' data-col='" + c + "'><span class='sr-only'>Doesn't meet " + level.label + "</span></td>";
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

// Pairs that meet the chosen level, best first
function listHtml(pairs){
    var ok = pairs.filter(function(p){ return p.ratio >= level.min; })
                  .sort(function(x, y){ return y.ratio - x.ratio; });
    if (!ok.length){
        return "<p class='mx-empty'>No pairs meet " + level.label + ". Try a lower level or adjust your colours.</p>";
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

function setView(v){
    view = v;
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
        link.download = 'wcag-contrast-' + (view === "list" ? "pairs" : "matrix") + '-' + level.short.toLowerCase().replace(' ', '-') + '.png';
        link.href = dataUrl;
        link.click();
    }).catch(function(){
        card.classList.remove("is-exporting");
        showMessage("Couldn't create the image. Try again, or use your browser's print to PDF.");
    });
}
