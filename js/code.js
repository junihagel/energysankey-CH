/********************
 1 TAB LOGIC
 ********************/
const tabs = document.querySelectorAll('.tab');
const contents = document.querySelectorAll('.tab-content');

function activateTab(name) {

    tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === name));
    contents.forEach(c => c.classList.toggle('active', c.id === name));

    fitVisibleGraph();
}

// explorer.html#sankey and explorer.html#lines open the matching tab
function activateTabFromHash() {
    activateTab(window.location.hash === "#lines" ? "lines" : "sankey");
}

tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        history.replaceState(null, "", `#${tab.dataset.tab}`);
        activateTab(tab.dataset.tab);
    });
});

window.addEventListener("hashchange", activateTabFromHash);


/* =========================================================
   2 SORTING
   ========================================================= */
const inputOrder = [
  "Oil",
  "Natural Gas",
  "Wood",
  "Waste",
  "Solar Thermal",
  "Ambient",
  "Uranium",
  "Hydro River",
  "Hydro Dams",
  "Photovoltaic",
  "Wind",
  "Electr. Import",
  "Gasoline",
  "Diesel",
  "Jet fuel"
];
const inputRank = new Map(inputOrder.map((d,i)=>[d,i]));

const conversionOrder = [
  "Boilers",
  "CHP",
  "Electricity",
  "Heat Pumps",
  "District Heat",
  "Heat"
  
];
const conversionRank = new Map(conversionOrder.map((d,i)=>[d,i]));


const outputOrder = [
  "Space Heat",
  "Hot Water",
  "Ind Heat",
  "Loss",
  "Electr. Export",
  "Households",
  "Services",
  "Industry",
  "Road",
  "Rail",
  "Aviation"
];
const outputRank = new Map(outputOrder.map((d,i)=>[d,i]));


/* =========================================================
   3) LINKS Get Link-Values for a specific year
   ========================================================= */
function linksForYear(year) {
  const i = years.indexOf(year);
  return linkDefs.map(d => ({
    source: d.source,
    target: d.target,
    value: d.values[i]
  }));
}

/* =========================================================
   4) DROPDOWN For Years selection
   ========================================================= */
const yearSelect = d3.select("#yearSelect");

yearSelect.selectAll("option")
  .data(years)
  .join("option")
  .attr("value", d => d)
  .text(d => d);

yearSelect.property("value", years[years.length - 1]);

/* =========================================================
   5) SANKEY
   ========================================================= */
const svg = d3.select("#sankeyChart");
const width = +svg.attr("width");
const height = +svg.attr("height");
const tooltip = d3.select("#tooltip");
document.body.append(tooltip.node()); // used by both tabs, so it must not be inside one of them

const sankey = d3.sankey()
  .nodeId(d => d.name)
  .nodeWidth(20)
  .nodePadding(14)
  .nodeSort((a, b) => {

    // Inputs
    if (inputRank.has(a.name) && inputRank.has(b.name)) {
      return inputRank.get(a.name) - inputRank.get(b.name);
    }

    // Conversions
    if (conversionRank.has(a.name) && conversionRank.has(b.name)) {
      return conversionRank.get(a.name) - conversionRank.get(b.name);
    }
	
	// Outputs
    if (outputRank.has(a.name) && outputRank.has(b.name)) {
      return outputRank.get(a.name) - outputRank.get(b.name);
    }

    return 0; // sonst Reihenfolge beibehalten
  })

  .extent([[10, 10], [width - 10, height - 10]]);
  
  
  
let showValues = false;

d3.select("#showValuesCheckbox")
  .on("change", function () {
    showValues = this.checked;
    draw(+yearSelect.property("value")); // Sankey neu zeichnen
  });


// here starts the block that draws the sankey inside the viewbox
const WIDTH = 1200;
const HEIGHT = 720;

/* =========================================================
   RESPONSIVE GRAPH HEIGHT
   ========================================================= */
// Hidden graphs are skipped by fitGraphToWindow
function fitVisibleGraph() {
    fitGraphToWindow("sankeyChart");
    fitGraphToWindow("lineChart");
}

window.addEventListener("resize", fitVisibleGraph);

/* =========================================================
   FIT GRAPH INTO AVAILABLE WINDOW
   ========================================================= */

function fitGraphToWindow(svgId) {

    const svgElement = document.getElementById(svgId);
    if (!svgElement || svgElement.getClientRects().length === 0) return;

    // Original SVG dimensions
    const originalWidth = WIDTH;
    const originalHeight = svgElement.viewBox.baseVal.height; // taller with a long legend

    // Available width of the actual page content
    const availableWidth = svgElement.parentElement.clientWidth;

    // Available height from graph position to bottom of viewport
    // (measured from the top of the page, so the scroll position does not matter).
    // window.innerHeight and window.scrollY must not be used here: in Safari on iOS
    // they change while zooming with two fingers, which would shrink the graph again.
    const page = document.documentElement;
    const graphTop = svgElement.getBoundingClientRect().top - page.getBoundingClientRect().top;

    // Use all remaining visible browser height.
    // Footer is deliberately not considered.
    // The line chart keeps a minimum height when many flow groups are open.
    const minHeight = svgId === "lineChart" ? 300 * originalHeight / HEIGHT : 0;
    const availableHeight = Math.max(minHeight, page.clientHeight - graphTop - 10);

    if (availableWidth <= 0 || availableHeight <= 0) return;

    // Fit while preserving aspect ratio
    const scale = Math.min(
        availableWidth / originalWidth,
        availableHeight / originalHeight
    );

    // Set displayed dimensions
    svgElement.style.width = `${originalWidth * scale}px`;
    svgElement.style.height = `${originalHeight * scale}px`;

    svgElement.style.maxWidth = "none";
    svgElement.style.maxHeight = "none";
    svgElement.style.margin = "0";

    alignLangSwitch(svgElement);
}

// Language switch in the top bar: ends where the visible graph ends,
// as far as the tabs next to it leave room
function alignLangSwitch(svgElement) {
    const langSwitch = document.querySelector(".topbar .lang-switch");
    const tabs = document.querySelector(".topbar .tabs");
    if (!langSwitch || !tabs) return;

    langSwitch.style.marginRight = "0";
    const switchBox = langSwitch.getBoundingClientRect();
    const tabsBox = tabs.getBoundingClientRect();

    // On narrow screens the switch wraps to its own row and stays at the right
    const sameRow = switchBox.top < tabsBox.bottom;
    const room = sameRow ? switchBox.left - tabsBox.right - 24 : 0;
    const shift = switchBox.right - svgElement.getBoundingClientRect().right;
    langSwitch.style.marginRight = `${Math.max(0, Math.min(shift, room))}px`;
}


svg
  .attr("viewBox", `0 0 ${WIDTH} ${HEIGHT}`)
  .attr("preserveAspectRatio", "xMidYMid meet");

// ===== Fixed scale: 1 TWh has the same thickness in every year =====
function layoutSankey(links, layoutHeight) {
  sankey.extent([[0, 0], [WIDTH, layoutHeight]]);
  return sankey({
    nodes: nodes.map(d => ({ ...d })),
    links: links.map(d => ({ ...d }))
  });
}

// Height that the tallest column needs at the given scale (pixels per TWh)
function heightForScale(graph, scale) {
  return d3.max(
    d3.groups(graph.nodes, n => n.layer),
    ([, column]) => scale * d3.sum(column, n => n.value) + (column.length - 1) * sankey.nodePadding()
  );
}

// Pixels per TWh of the year that needs the most space, i.e. the one with the
// largest sum of inputs. Always with gross import / export, so that the net
// mode keeps the same scale. Calculated once from the data.
let fixedScale = null;

function getFixedScale(fullHeight) {
  if (fixedScale === null) {
    fixedScale = d3.min(years, year => {
      const link = d3.greatest(layoutSankey(linksForYear(year), fullHeight).links, d => d.value);
      return link.width / link.value;
    });
  }
  return fixedScale;
}

function draw(year) {

  
  const width = WIDTH;
  const height = HEIGHT;
  const titleHeight = 50; // space reserved for the title
  const sankeyHeight = height - titleHeight - 15; // 15 for the footer
  const netMode = document.getElementById("netImportExport").checked;

  svg.selectAll("*").remove();

  // ===== Left and right background bar for export / import =====
  svg.append("rect")
    .attr("x", 0)
    .attr("y", 0)          
    .attr("width", 50)
    .attr("height", height)
    .attr("fill", "#f9f2f2ff"); 

    svg.append("rect")
    .attr("x", width-50)
    .attr("y", 0)          
    .attr("width", 50)
    .attr("height", height)
    .attr("fill", "#f9f2f2ff"); 

  // ===== Title =====
  svg.append("text")
    .attr("class", "sankey-title")
    .attr("x", width / 2)
    .attr("y", 20)
    .text(`${t("Energy Flows of Switzerland in TWh/a – Year")} ${year}`);

    // ===== Import and Export Labels=====
  svg.append("text")
    .attr("class", "export-import")
    .attr("x", 5)
    .attr("y", 20)
    .text(t("Import"));

  svg.append("text")
    .attr("class", "export-import")
    .attr("x", width - 48)
    .attr("y", 20)
    .text(t("Export"));

  // ===== Group for Sankey (shifted down) =====
  const sankeyGroup = svg.append("g")
    .attr("transform", `translate(0, ${titleHeight})`);

  let links = linksForYear(year);

  if (netMode) {
    links = applyNetImportExport(links);
  }

  
  // Other years are less tall than the available height, aligned at the top
  const scale = getFixedScale(sankeyHeight);
  const graph = layoutSankey(links, heightForScale(layoutSankey(links, sankeyHeight), scale));

  // Verschiebung von Knoten:
  graph.nodes.forEach(n => {
    // correct horizontal position
    n.x0 += n.xshift;
    n.x1 += n.xshift;
    // correct vertical positions
    if (n.name === "Heat Pumps") {
      let dy = 20;
      n.y0 -= dy;
      n.y1 -= dy;

      n.sourceLinks.forEach(l => {
        l.y0 -= dy;
      });

      n.targetLinks.forEach(l => {
        l.y1 -= dy;
      });
    }

    if (n.name === "District Heat") {
      let dy = 20;
      n.y0 += dy;
      n.y1 += dy;

      n.sourceLinks.forEach(l => {
        l.y0 += dy;
      });

      n.targetLinks.forEach(l => {
        l.y1 += dy;
      });
    }

  });

  sankeyGroup.append("g")
    .selectAll("path")
    .data(graph.links)
    .join("path")
    .attr("class", "link")
    .attr("d", d3.sankeyLinkHorizontal())
    .attr("stroke", d => d.source.linkColor ?? "rgba(150,150,150,0.4)")
    .attr("fill", "none")
    .attr("stroke-width", d => Math.max(1, d.width))
    .on("mouseover", function (event, d) {
      if (!showValues) {
        tooltip
          .style("opacity", 0.9)
          .html(d.value.toLocaleString(language.locale))
          .style("left", (event.pageX + 10) + "px")
          .style("top", (event.pageY + 10) + "px");
      }
    })
    .on("mousemove", function (event) {
      if (!showValues) {
        tooltip
          .style("left", (event.pageX + 10) + "px")
          .style("top", (event.pageY + 10) + "px");
      }
    })
    .on("mouseout", function () {
      tooltip.style("opacity", 0);
    });

  const linkLabels = sankeyGroup.append("g")
    .attr("class", "link-labels")
    .selectAll("text")
    .data(graph.links)
    .join("text")
    .attr("class", "link-value")
    .attr("x", d => (d.source.x1 + d.target.x0) / 2)
    .attr("y", d => (d.y0 + d.y1) / 2)
    .attr("dy", "0.35em")
    .attr("text-anchor", "middle")
    .text(d => d.value.toLocaleString(language.locale))
    .style("font-size", "12px")
    .style("fill", "#333")
    .style("pointer-events", "none")
    .style("opacity", showValues ? 1 : 0);

  const node = sankeyGroup.append("g")
    .selectAll(".node")
    .data(graph.nodes)
    .join("g")
    .attr("class", "node");

  node.append("rect")
    .attr("x", d => d.x0)
    .attr("y", d => d.y0)
    .attr("height", d => d.y1 - d.y0)
    .attr("width", d => d.x1 - d.x0)
    .attr("fill", d => d.color ?? "#ccc");

  node.append("text")
    .attr("x", d => d.x0 < width / 2 ? d.x1 + 6 : d.x0 - 6)
    .attr("y", d => (d.y0 + d.y1) / 2)
    .attr("dy", "0.35em")
    .attr("text-anchor", d => d.x0 < width / 2 ? "start" : "end")
    .text(d => t(d.name));

 

  // ===== copyright information =====
  svg.append("text")
    .attr("class", "copyright")
    .attr("x", width - 10)
    .attr("y", height - 2)
    .attr("text-anchor", "end")
    .attr("dominant-baseline", "ideographic")
    .text("(c) by Michel Haller");

  // Fit Sankey graph into available browser window
  requestAnimationFrame(() => {
      fitGraphToWindow("sankeyChart");
  });

}

function applyNetImportExport(links) {
  let importSum = 0;
  let exportSum = 0;

  // Identify import/export links
  links.forEach(l => {
    if (l.source === "Electr. Import") importSum += l.value;
    if (l.target === "Electr. Export") exportSum += l.value;
  });

  const net = importSum - exportSum;

  return links.map(l => {
    // Import links
    if (l.source === "Electr. Import") {
      return {
        ...l,
        value: net > 0 ? l.value * (net / importSum) : 0
      };
    }

    // Export links
    if (l.target === "Electr. Export") {
      return {
        ...l,
        value: net < 0 ? l.value * (-net / exportSum) : 0
      };
    }

    // All other links unchanged
    return l;
  });
}


/* =========================================================
   8) INIT + EVENT
   ========================================================= */
draw(years[years.length - 1]);

yearSelect.on("change", e => {
  draw(+e.target.value);
});

/* =========================================================
   9) Play Years Automatically
   ========================================================= */
let playInterval = null;
let currentYearIndex = 0;

const playButton = d3.select("#playButton");

// Navigate between years with left/right arrow keys
document.addEventListener("keydown", function(event) {

    // Only active in the Sankey tab
    if (!document.getElementById("sankey").classList.contains("active")) {
        return;
    }

    // Do not intercept keys when using form controls
    if (["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(event.target.tagName)) {
        return;
    }

    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
        return;
    }

    event.preventDefault();

    // Stop automatic playback if running
    if (playInterval) {
        clearInterval(playInterval);
        playInterval = null;
        playButton.text(t("Play"));
    }

    const currentIndex = years.indexOf(+yearSelect.property("value"));

    const direction = event.key === "ArrowRight" ? 1 : -1;

    const nextIndex = Math.max(
        0,
        Math.min(years.length - 1, currentIndex + direction)
    );

    if (nextIndex === currentIndex) return;

    currentYearIndex = nextIndex;

    yearSelect.property("value", years[nextIndex]);

    draw(years[nextIndex]);
});


playButton.on("click", () => {
  if (playInterval) {
    // Stoppen, wenn schon läuft
    clearInterval(playInterval);
    playInterval = null;
    playButton.text(t("Play"));
  } else {
    // Starten
    playButton.text(t("Pause"));
    currentYearIndex = 0; // von vorne
    playInterval = setInterval(() => {
      const year = years[currentYearIndex];
      draw(year);

      // Dropdown auch synchron aktualisieren
      yearSelect.property("value", year);

      currentYearIndex++;
      if (currentYearIndex >= years.length) {
        clearInterval(playInterval);
        playInterval = null;
        playButton.text(t("Play"));
        currentYearIndex--;
      }
    }, 500); // Halbsekunde
  }
});

// event listener for redraw after netImportExportChange
d3.select("#netImportExport")
  .on("change", () => {
    draw(+yearSelect.property("value"));   
  });

/*******************************************************
 * 10) D3 Line Chart and Update of Line Chart
 *******************************************************/
 
// Checkboxes for selecting the lines
linkGroups.forEach(group => {
  const box = d3.select("#linkGroups").append("div").attr("class", "group");
  box.append("button").attr("class", "group-title").text(t(group.title));

  const labels = box.append("div").attr("class", "group-content")
    .selectAll("label")
    .data(group.keys.map(key => linkDefs.find(d => d.key === key)))
    .join("label");

  labels.append("input")
    .attr("type", "checkbox")
    .attr("value", d => d.key)
    .property("checked", d => defaultLinks.includes(d.key));
  labels.append("span").text(d => ` ${linkLabel(d)}`);
});

// Dimensions and margins
const margin = { top: 30, right: 80, bottom: 50, left: 60 };
const lchartwidth = WIDTH - margin.left - margin.right;
const lchartheight = HEIGHT - margin.top - margin.bottom;


const svgRoot = d3.select("#lineChart");

svgRoot
  .attr("viewBox", `0 0 ${WIDTH} ${HEIGHT}`)
  .attr("preserveAspectRatio", "xMidYMid meet");

const svgLine = svgRoot
  .append("g")
  .attr("class", "plot")
  .attr("transform", `translate(${margin.left},${margin.top})`);

// Scales
const xScale = d3.scaleLinear()
  .domain([d3.min(years), d3.max(years)])
  .range([0, lchartwidth]);

const yScale = d3.scaleLinear()
  .domain([0, d3.max(linkDefs, d => d3.max(d.values)) * 1.1])
  .range([lchartheight, 0]);

// Axes
const xAxis = d3.axisBottom(xScale).tickFormat(d3.format("d"));
const yAxis = d3.axisLeft(yScale);

svgLine.append("g")
  .attr("class", "x-axis")
  .attr("transform", `translate(0, ${lchartheight})`)
  .call(xAxis)
  .append("text")
  .attr("x", lchartwidth / 2)
  .attr("y", 45)
  .attr("fill", "black")
  .attr("text-anchor", "middle")
  .text(t("Year"));

svgLine.append("g")
  .attr("class", "y-axis")
  .call(yAxis)
  .append("text")
  .attr("class", "y-axis-title")
  .attr("transform", "rotate(-90)")
  .attr("x", -lchartheight / 2)
  .attr("y", -40)
  .attr("fill", "black")
  .attr("text-anchor", "middle")
  .text(t("TWh/year"));
  
  // copyright information
  svgLine.append("text")
  .attr("class", "copyright")
  .attr("x", lchartwidth)
  .attr("y", lchartheight + 40)
  .attr("text-anchor", "end")
  .text("(c) by Michel Haller");

// Line styles: every selected flow gets its own one. The first 10 are solid
// lines, the following ones use other shades together with a dash pattern.
const lineStyles = [
  { shade: c => c, dash: "none" },
  { shade: c => d3.color(c).darker(1.3).formatHex(), dash: "8 4" },
  { shade: c => d3.color(d3.interpolateRgb(c, "white")(0.4)).formatHex(), dash: "3 3" },
  { shade: c => d3.color(c).darker(2.4).formatHex(), dash: "12 4 3 4" },
  { shade: c => d3.color(c).darker(0.6).formatHex(), dash: "18 6" }
].flatMap(({ shade, dash }) => d3.schemeCategory10.map(c => ({ color: shade(c), dash })));

// A flow keeps its style while it is selected, afterwards the style is free again
const styleOfFlow = new Map();

function assignLineStyles(keys) {
  Array.from(styleOfFlow.keys())
    .filter(key => !keys.includes(key))
    .forEach(key => styleOfFlow.delete(key));

  keys.filter(key => !styleOfFlow.has(key)).forEach(key => {
    const used = new Set(styleOfFlow.values());
    styleOfFlow.set(key, lineStyles.find(style => !used.has(style)) ?? lineStyles[0]);
  });
}

const color = key => styleOfFlow.get(key).color;
const dash = key => styleOfFlow.get(key).dash;

// Line generator
const line = d3.line()
  .x((d, i) => xScale(years[i]))
  .y(d => yScale(d))
  .curve(d3.curveLinear);
  

	  d3.selectAll(".x-axis text, .y-axis text")
  .style("font-size", "18px");

	d3.selectAll(".x-axis-label, .y-axis-label")
	  .style("font-size", "18px");

// call updateChart when stackedline checkbox changes value
let stackedMode = false;



// ===== Legend: inside the plot for a few flows, two columns above it for more =====
const legendTopFrom = 5;      // number of flows from which the legend is above the plot
const legendRowHeight = 22;
const legendColumnGap = 30;
const legendTextX = 42;       // text starts to the right of the line sample
const minPlotHeight = 400;    // below this the chart gets taller instead

// Makes room for the legend above the plot
function layoutLineChart(flowCount) {
  const legendHeight = flowCount >= legendTopFrom
    ? Math.ceil(flowCount / 2) * legendRowHeight
    : 0;
  const plotHeight = Math.max(minPlotHeight, lchartheight - legendHeight);

  svgRoot.attr("viewBox", `0 0 ${WIDTH} ${margin.top + legendHeight + plotHeight + margin.bottom}`);
  yScale.range([plotHeight, 0]);

  // Same duration as the lines, so that everything moves together
  const move = selection => selection.transition().duration(500);
  move(svgLine).attr("transform", `translate(${margin.left},${margin.top + legendHeight})`);
  move(svgLine.select(".x-axis")).attr("transform", `translate(0, ${plotHeight})`);
  move(svgLine.select(".y-axis-title")).attr("x", -plotHeight / 2);
  move(svgLine.select(".copyright")).attr("y", plotHeight + 40);
}

// Update function
function updateChart() {

  // ----------------------------------
  // 1) Aktive Linien bestimmen
  // ----------------------------------
  const checked = Array.from(
    document.querySelectorAll('#lines input:checked')
  ).map(cb => cb.value);

  const filteredData = linkDefs.filter(d => checked.includes(d.key));
  layoutLineChart(filteredData.length);
  assignLineStyles(filteredData.map(d => d.key));

  // ----------------------------------
  // 2) Daten vorbereiten
  // ----------------------------------
  const plotData = stackedMode
    ? getStackedValues(filteredData)
    : filteredData;

  // ----------------------------------
  // 3) Y-Skala setzen
  // ----------------------------------
  const maxY = stackedMode
    ? d3.max(plotData, d => d3.max(d.stacked, s => s.y1))
    : d3.max(plotData, d => d3.max(d.values));

  yScale.domain([0, maxY * 1.1]);

  hideLineValue();
  hoverLines = plotData.map(d => ({
    link: d,
    heights: stackedMode ? d.stacked.map(v => v.y1) : d.values
  }));

  svgLine.select(".y-axis")
    .transition()
    .duration(500)
    .call(d3.axisLeft(yScale));

  // ----------------------------------
  // 4) Area-Generator (für stacked mode)
  // ----------------------------------
  const areaGen = d3.area()
    .x((d, i) => xScale(years[i]))
    .y0(d => yScale(d.y0))
    .y1(d => yScale(d.y1))
    .curve(d3.curveLinear);

  // ----------------------------------
  // 5) AREAS (nur im stackedMode)
  // ----------------------------------
	  const areas = svgLine.selectAll(".area")
	  .data(stackedMode ? plotData : [], d => d.key);

	areas.enter()
	  .append("path")
	  .attr("class", "area")
	  .merge(areas)
	  .transition()
	  .duration(500)
	  .attr("fill", d => color(d.key)) // Farbe = eigene Linie
	  .attr("opacity", 0.4)
	  .attr("d", d => areaGen(d.stacked));

	areas.exit().remove();

  // ----------------------------------
  // 6) Linien zeichnen
  // ----------------------------------
  const lineGen = d3.line()
    .x((d, i) => xScale(years[i]))
    .y(d => yScale(d))
    .curve(d3.curveLinear);

  const lines = svgLine.selectAll(".line")
    .data(plotData, d => d.key);

  lines.enter()
    .append("path")
    .attr("class", "line")
    .merge(lines)
    .attr("stroke-dasharray", d => dash(d.key))
    .transition()
    .duration(500)
    .attr("fill", "none")
    .attr("stroke", d => color(d.key))
    .attr("stroke-width", 2)
    .attr("d", d =>
      stackedMode
        ? lineGen(d.stacked.map(v => v.y1))
        : lineGen(d.values)
    );

  lines.exit().remove();

  // ----------------------------------
  // 7) Labels (in Flächen bei stacked)
  // ----------------------------------
  const labels = svgLine.selectAll(".line-label")
    .data(stackedMode ? plotData : filteredData, d => d.key);

  labels.enter()
    .append("text")
    .attr("class", "line-label")
    .merge(labels)
    .transition()
    .duration(500)
    .attr("x", lchartwidth-5)           // ganz rechts
	  .attr("text-anchor", "end")       // rechtsbündig
	  .attr("y", d => {
		if (!stackedMode) return yScale(d.values[d.values.length - 1]);
		const last = d.stacked[d.stacked.length - 1];
		return yScale((last.y0 + last.y1) / 2); // Mitte der Fläche
	  })
	  .text(linkLabel)
	  .attr("fill", "#555")             // dunkelgrau
	  .attr("font-weight", "bold")
	  .attr("font-size", "14px")
	  .attr("alignment-baseline", "middle");

  labels.exit().remove();

  // ----------------------------------
  // 8) Legend & Fonts
  // ----------------------------------
  updateLegend(filteredData);

  d3.selectAll(".x-axis text, .y-axis text")
    .style("font-size", "18px");

  // Fit line chart into available browser window
  requestAnimationFrame(() => {
    fitGraphToWindow("lineChart");
  });
}


// ===== Mouse-over: year and value of the nearest line =====
let hoverLines = [];          // drawn lines with their height per year, set by updateChart
const hoverDistance = 25;     // largest distance to a line, in units of the viewBox

const hoverPoint = svgLine.append("circle")
  .attr("r", 5)
  .attr("stroke", "white")
  .attr("stroke-width", 1.5)
  .attr("pointer-events", "none")
  .attr("display", "none");

function hideLineValue() {
  hoverPoint.attr("display", "none");
  tooltip.style("opacity", 0);
}

function showLineValue(event) {
  const [x, y] = d3.pointer(event, svgLine.node());
  const position = Math.max(0, Math.min(years.length - 1, xScale.invert(x) - years[0]));
  const left = Math.floor(position);
  const right = Math.min(left + 1, years.length - 1);

  // Vertical distance to the line at the mouse position, also between two years
  const distance = ({ heights }) =>
    Math.abs(yScale(heights[left] + (heights[right] - heights[left]) * (position - left)) - y);
  const nearest = d3.least(hoverLines, distance);

  const besidePlot = x < -hoverDistance || x > lchartwidth + hoverDistance;
  if (!nearest || besidePlot || distance(nearest) > hoverDistance) {
    hideLineValue();
    return;
  }

  const i = Math.round(position);
  const { link, heights } = nearest;
  const twh = value => `${value.toLocaleString(language.locale, {
    minimumFractionDigits: 2, maximumFractionDigits: 2 })} TWh`;

  hoverPoint
    .attr("display", null)
    .attr("cx", xScale(years[i]))
    .attr("cy", yScale(heights[i]))
    .attr("fill", color(link.key));

  tooltip.html(stackedMode
    ? `<strong>${t("Year")} ${years[i]}</strong><br>${t("Total up to this line")}: <strong>${twh(heights[i])}</strong><br>${linkLabel(link)}: ${twh(link.values[i])}`
    : `<strong>${t("Year")} ${years[i]}</strong><br>${linkLabel(link)}: <strong>${twh(heights[i])}</strong>`);

  // To the left of the mouse if there is no room on the right
  const width = tooltip.node().offsetWidth;
  const fitsRight = event.clientX + 14 + width < document.documentElement.clientWidth;
  tooltip
    .style("left", `${Math.max(0, fitsRight ? event.pageX + 14 : event.pageX - 14 - width)}px`)
    .style("top", `${event.pageY + 14}px`)
    .style("opacity", 0.95);
}

svgRoot
  .on("pointermove pointerdown", showLineValue)
  .on("pointerleave", event => {
    if (event.pointerType !== "touch") hideLineValue(); // after a tap the value stays visible
  });


// berechne stacked line plot werte
function getStackedValues(data) {

  const stacked = data.map(d => ({
    ...d,
    stacked: d.values.map(v => ({ y0: 0, y1: v }))
  }));

  for (let i = 1; i < stacked.length; i++) {
    for (let j = 0; j < stacked[i].stacked.length; j++) {
      stacked[i].stacked[j].y0 =
        stacked[i - 1].stacked[j].y1;

      stacked[i].stacked[j].y1 =
        stacked[i].stacked[j].y0 + data[i].values[j];
    }
  }

  return stacked;
}


// Define the legend container
const legend = svgRoot.append("g")
  .attr("class", "legend");

// Width of a legend text in px (also works while the tab is hidden)
const legendFont = document.createElement("canvas").getContext("2d");
legendFont.font = `14px ${getComputedStyle(document.body).fontFamily}`;

// Define the legend update function
function updateLegend(filteredData) {
  const above = filteredData.length >= legendTopFrom;
  const rows = Math.ceil(filteredData.length / 2);

  // Inside the plot: move the legend to the left if a long label would be cut off
  const widestText = data => d3.max(data, d => legendFont.measureText(linkLabel(d)).width) ?? 0;
  const textWidth = widestText(filteredData);
  const legendX = Math.min(lchartwidth - 120, lchartwidth + margin.right - legendTextX - textWidth - 8);

  // Above the plot: columns as wide as their texts, ending at the right edge of the plot
  const secondColumnX = legendTextX + widestText(filteredData.slice(0, rows)) + legendColumnGap;
  const aboveWidth = secondColumnX + legendTextX + widestText(filteredData.slice(rows));

  legend.attr("transform", above
    ? `translate(${margin.left + lchartwidth - aboveWidth}, 12)`
    : `translate(${margin.left + legendX}, ${margin.top})`);

  const legendItems = legend.selectAll(".legend-item")
    .data(filteredData, d => d.key);

  const itemsEnter = legendItems.enter()
    .append("g")
    .attr("class", "legend-item");

  itemsEnter.append("line")
    .attr("x2", 34)
    .attr("y1", 9)
    .attr("y2", 9)
    .attr("stroke-width", 4);

  itemsEnter.append("text")
    .attr("x", legendTextX)
    .attr("y", 14)
    .text(linkLabel)
    .style("font-size", "14px");

  legendItems.select("text")
    .text(linkLabel);

  legendItems.exit().remove();

  // Place all items again, so that no gaps remain after deselecting flows
  const items = itemsEnter.merge(legendItems);
  items.select("line")
    .attr("stroke", d => color(d.key))
    .attr("stroke-dasharray", d => dash(d.key));
  items
    .attr("transform", (d, i) => above
      ? `translate(${i < rows ? 0 : secondColumnX}, ${(i % rows) * legendRowHeight})`
      : `translate(0, ${i * 25})`);
}




d3.select("#stackedCheckbox")
  .on("change", function () {
    stackedMode = this.checked;
    updateChart();
  });

// Attach listeners
document.querySelectorAll('#lines input').forEach(cb => cb.addEventListener('change', updateChart));


// Attach listeners
document.querySelectorAll('#lines input').forEach(cb => {
  cb.addEventListener('change', updateChart);
});


updateChart();


/* =========================================================
   11) Save Graph as svg
   ========================================================= */
   
   
function saveGraphSVG(chartName){
  // Select the SVG element
  const svgEl = document.getElementById(chartName);
  
  // Inline styles for text
  // d3.select(svgEl).selectAll("text")
    // .attr("font-family", "Arial, sans-serif")
    // .attr("font-size", "14px")
    // .attr("fill", "black");

    const clone = svgEl.cloneNode(true);

  // 3. Inline computed styles from live SVG → clone
  inlineComputedStyles(svgEl, clone);
  
  // Serialize SVG
  const serializer = new XMLSerializer();
  let source = serializer.serializeToString(clone);

  // Add namespace if missing (important for standalone SVG)
  if(!source.match(/^<svg[^>]+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)){
      source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  if(!source.match(/^<svg[^>]+"http:\/\/www\.w3\.org\/1999\/xlink"/)){
      source = source.replace(/^<svg/, '<svg xmlns:xlink="http://www.w3.org/1999/xlink"');
  }

  // Add XML declaration
  source = '<?xml version="1.0" standalone="no"?>\r\n' + source;

  // Create a Blob and download
  const blob = new Blob([source], {type: "image/svg+xml;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "chart.svg";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// extract style properties from csss to include in svg for download
function inlineComputedStyles(sourceSVG, targetSVG) {
  const sourceElements = sourceSVG.querySelectorAll("*");
  const targetElements = targetSVG.querySelectorAll("*");

  const styleProps = [
    "fill",
    "stroke",
    "stroke-width",
    "opacity",
    "font-family",
    "font-size",
    "font-weight",
    "font-style",
    "text-anchor",
    "dominant-baseline"
  ];

  sourceElements.forEach((sourceEl, i) => {
    const computed = window.getComputedStyle(sourceEl);
    const targetEl = targetElements[i];

    let style = "";
    styleProps.forEach(prop => {
      const value = computed.getPropertyValue(prop);
      if (value && value !== "normal" && value !== "none") {
        style += `${prop}:${value};`;
      }
    });

    if (style) {
      targetEl.setAttribute("style", style);
    }
  });
}

// Correctly attach the listener (call the function!)
document.getElementById("saveSVG").addEventListener("click", function() {
  saveGraphSVG("lineChart"); 
});
document.getElementById("saveSankeySVG").addEventListener("click", function() {
  saveGraphSVG("sankeyChart"); 
});

// Accordeon controls for selecting graph-lines
  document.querySelectorAll('.group-title').forEach(title => {
    title.addEventListener('click', () => {
      title.parentElement.classList.toggle('active');
      fitGraphToWindow("lineChart");
    });
  });

/* =========================================================
   12) KEEP SETTINGS WHEN SWITCHING THE LANGUAGE
   js/lang.js adds settingsQuery() to the DE | EN links,
   the other page then applies it with restoreSettings().
   ========================================================= */
function settingsQuery() {
  const lines = Array.from(document.querySelectorAll("#linkGroups input:checked"), cb => cb.value);
  const open = Array.from(document.querySelectorAll("#linkGroups .group"))
    .flatMap((group, i) => group.classList.contains("active") ? [i] : []);

  const settings = new URLSearchParams({
    year: yearSelect.property("value"),
    lines: lines.join("."),
    open: open.join(".")
  });
  if (showValues) settings.set("values", "1");
  if (document.getElementById("netImportExport").checked) settings.set("net", "1");
  if (stackedMode) settings.set("stacked", "1");

  return `?${settings}`;
}

function restoreSettings() {
  const settings = new URLSearchParams(window.location.search);
  if (!settings.has("year") || !settings.has("lines")) return;

  // Sankey
  const year = +settings.get("year");
  if (years.includes(year)) yearSelect.property("value", year);
  showValues = settings.has("values");
  document.getElementById("showValuesCheckbox").checked = showValues;
  document.getElementById("netImportExport").checked = settings.has("net");
  draw(+yearSelect.property("value"));

  // Line plots
  const lines = settings.get("lines").split(".");
  document.querySelectorAll("#linkGroups input").forEach(cb => { cb.checked = lines.includes(cb.value); });
  const open = (settings.get("open") ?? "").split(".");
  document.querySelectorAll("#linkGroups .group").forEach((group, i) =>
    group.classList.toggle("active", open.includes(String(i))));
  stackedMode = settings.has("stacked");
  document.getElementById("stackedCheckbox").checked = stackedMode;
  updateChart();

  // Remove the settings from the address, they only apply to this page view
  history.replaceState(null, "", window.location.pathname + window.location.hash);
}

restoreSettings();

// Open the tab given in the address once everything is set up
activateTabFromHash();
