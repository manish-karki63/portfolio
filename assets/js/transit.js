(() => {
  const seriesStyles = [
    { color: "#12634e", dash: [], pattern: "solid" },
    { color: "#65419b", dash: [7, 4], pattern: "dashed" },
    { color: "#9b4b13", dash: [2, 4], pattern: "dotted" },
  ];
  function drawChart(context, years, metros, selected) {
    const canvas = context.canvas;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;

    const density = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);
    const x = (index) => 38 + index * (width - 62) / (years.length - 1);
    const y = (share) => 13 + (30 - share) * (height - 40) / 30;
    context.font = "13px system-ui";
    context.fillStyle = "#49615a";
    context.textBaseline = "middle";
    context.textAlign = "right";

    for (const tick of [0, 10, 20, 30]) {
      context.strokeStyle = "#cedcd5";
      context.beginPath();
      context.moveTo(x(0), y(tick));
      context.lineTo(x(years.length - 1), y(tick));
      context.stroke();
      context.fillText(`${tick}%`, x(0) - 6, y(tick));
    }

    context.strokeStyle = "#889e94";
    context.beginPath();
    context.moveTo(x(selected), y(30));
    context.lineTo(x(selected), y(0));
    context.stroke();
    context.textAlign = "center";
    years.forEach((year, index) => context.fillText(year, x(index), height - 9));

    for (const metro of metros) {
      context.strokeStyle = metro.color;
      context.lineWidth = 2.5;
      context.setLineDash(metro.dash);
      context.beginPath();
      context.moveTo(x(0), y(metro.values[0]));
      metro.values.slice(1).forEach((value, index) => context.lineTo(x(index + 1), y(value)));
      context.stroke();
      context.setLineDash([]);
    }
    for (const metro of metros) {
      context.fillStyle = metro.color;
      context.beginPath();
      context.arc(x(selected), y(metro.values[selected]), 3.5, 0, Math.PI * 2);
      context.fill();
    }
  }

  function updateReadout(readout, year, metros, selected) {
    const label = document.createElement("strong");
    label.textContent = `May ${year}`;
    const values = metros.map(({ name, values, pattern, color }) => {
      const value = document.createElement("span");
      value.style.setProperty("--pattern", pattern);
      value.style.setProperty("--color", color);
      value.textContent = `${name} ${values[selected].toFixed(1)}%`;
      return value;
    });
    readout.replaceChildren(label, ...values);
  }

  function initializeExplorer() {
    const canvas = document.getElementById("trend");
    const context = canvas.getContext("2d");
    if (!context) return;

    const table = document.getElementById("transit-data");
    const years = Array.from(table.tHead.rows[0].cells).slice(1).map((cell) => cell.textContent);
    const metros = Array.from(table.tBodies[0].rows, (row, index) => {
      const [name, ...values] = Array.from(row.cells, (cell) => cell.textContent);
      return { name, values: values.map(Number), ...seriesStyles[index] };
    });
    const yearSelect = document.getElementById("year");
    const readout = document.getElementById("series");
    for (const year of years) yearSelect.add(new Option(year));
    yearSelect.value = years.at(-1);
    document.getElementById("explorer").hidden = false;
    document.getElementById("observations").open = false;

    const redraw = () => drawChart(context, years, metros, yearSelect.selectedIndex);
    const update = () => {
      const selected = yearSelect.selectedIndex;
      updateReadout(readout, years[selected], metros, selected);
      redraw();
    };
    yearSelect.addEventListener("change", update);
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(redraw).observe(canvas);
    } else {
      window.addEventListener("resize", redraw);
    }
    update();
  }

  initializeExplorer();
})();
