    var wacgVar = 4.5;
    var wacgTxt = "AA Normal"
    document.getElementById("wacgLevel").addEventListener("change", wLevelFunction);
    function wLevelFunction(){
        var wacg = document.getElementById("wacgLevel").value;
        if (wacg == "aaLevel-lg" ){
            wacgVar = 3;
            wacgTxt = "AA Large";       
        }
        if (wacg == "aaLevel-sm" ){
            wacgVar = 4.5;
            wacgTxt = "AA Normal";
        }
        if (wacg == "aaaLevel-lg"  ){
            wacgVar = 4.5;
            wacgTxt = "AAA Large";
        }   
        if (wacg == "aaaLevel-sm"  ){
            wacgVar = 7;
            wacgTxt = "AAA Normal";
        }   
    }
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
    return v <= 0.03928
      ? v / 12.92
    : Math.pow( (v + 0.055) / 1.055, 2.4 );
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

function calculateRatio(cl1, cl2) {

  // read the colors and transform them into rgb format
  const color1 = cl1 ;
  const color2 = cl2 ;
  const color1rgb = hexToRgb(color1);
  const color2rgb = hexToRgb(color2);

  // calculate the relative luminance
  const color1luminance = luminance(color1rgb.r, color1rgb.g, color1rgb.b);
  const color2luminance = luminance(color2rgb.r, color2rgb.g, color2rgb.b);

  // calculate the color contrast ratio
  const lighter = Math.max(color1luminance, color2luminance);
  const darker = Math.min(color1luminance, color2luminance);
  // round to 2 decimals as WCAG checkers do, so 4.499 is not shown as a pass
  const ratio = Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;

  return ratio;
}

//----check----//
var html;
var arryDiv = document.getElementById("arrayHere");
var printBtn = document.getElementById('cmd');
printBtn.addEventListener('click', saveAs);
var coloursContainer = document.getElementById('container');
var addItem = coloursContainer.querySelector('.add-item');

function colourItems(){
    return coloursContainer.querySelectorAll('li.colour-item');
}
//---Add Colours Functions: new colour goes after the last colour, before the Add tile---//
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
//---Remove Colours Functions---//
function myRemove(el){
    el.parentElement.remove();
    refreshColours();
}
//---Renumber ids, labels and count; hide remove buttons when only 2 colours are left---//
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
//---Check and create Colours Matrix---//
function CheckFunc(){
    var arr = [];
    html = "";
    arryDiv.innerHTML = "";
    var warning = document.getElementById("editor");
    warning.innerHTML = "";
    warning.removeAttribute("class");
    var items = colourItems();
    for (var i = 0; i < items.length; i++){
        arr.push(items[i].getElementsByTagName("input")[0].value.replace("#", ""));
    }
    var cols = arr.length + 2;
    html += "<table id='bypassme'>";
    html += "<tr><th colspan='" + cols + "' style='text-align:left;padding: 16px;'>Brand Colours Matrix WCAG level " + wacgTxt + " Text Size</th></tr>";
    html += "<tr><th colspan='2' class='axisHead'></th><th colspan='" + arr.length + "' class='axisHead'>Font</th></tr>";
    // colour swatch row + hex labels for font colours
    html += "<tr style='height:10px; padding:0px;'><td colspan='2' style='height:10px;'></td>";
    for (var a = 0; a < arr.length; a++){
        html += "<td style='min-width:10px; height:10px; padding:0px; background-color:#" + arr[a] + "!important'></td>";
    }
    html += "</tr><tr><td colspan='2' class='txt-label'>Background</td>";
    for (var b = 0; b < arr.length; b++){
        html += "<td class='boldCell-bottom'>" + arr[b] + "</td>";
    }
    html += "</tr>";
    // one row per background colour
    for (var g = 0; g < arr.length; g++){
        html += "<tr><td style='min-width:10px; padding:10px; width:10px; background-color:#" + arr[g] + "!important'></td><td class='boldCell-right'>" + arr[g] + "</td>";
        for (var f = 0; f < arr.length; f++){
            compair(arr[g], arr[f]);
        }
        html += "</tr>";
    }
    html += "</table>";
    arryDiv.innerHTML = html;
}
//---Check Colours Ratio---//
function compair(bg, fg){
    var ratio = calculateRatio(bg, fg);
    if (bg !== fg && ratio >= wacgVar){
        html += "<td title='" + ratio.toFixed(2) + ":1' style='background-color:#" + bg + "!important; color:#" + fg + "!important;'>PASS<br><small>" + ratio.toFixed(2) + ":1</small></td>";
    } else {
        html += "<td></td>";
    }
}
//---Convert Table to Image---//  
function saveAs(){
    var table= document.getElementById("bypassme");
    var noTable = document.getElementById("editor");
    if (table == null){
        noTable.setAttribute("class", "alert alert-danger");
        noTable.innerHTML = "No matrix yet. Press Check contrast first, then download.";
    }else{
        var tableWidth = table.offsetWidth;
        noTable.innerHTML ="";
        noTable.classList.remove("alert", "alert-danger");
        noTable.removeAttribute("class");
         
        domtoimage.toJpeg(document.getElementById('bypassme'),{ quality: 0.95,bgcolor:'#ffffff', width: tableWidth})

        .then(function (dataUrl) {
        var link = document.createElement('a');
        link.download = 'wcag-contrast-matrix-' + wacgTxt.toLowerCase().replace(' ', '-') + '.jpg';
        link.href = dataUrl;
        link.click();      
        });
    }
  }