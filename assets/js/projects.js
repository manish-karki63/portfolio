(() => {
  const projectNav = document.querySelector(".project-nav");
  const projects = Array.from(projectNav.querySelectorAll('a[href^="#"]'), (link) => ({
    link,
    section: document.getElementById(link.hash.slice(1)),
  }));
  const page = document.scrollingElement;
  let currentLink;
  let updateScheduled = false;

  function markCurrentProject() {
    updateScheduled = false;
    const visibleTop = Math.min(window.innerHeight, projectNav.getBoundingClientRect().bottom);
    const readingLine = (visibleTop + window.innerHeight) / 2;
    const atBottom = page.scrollTop > 0 && page.scrollHeight - page.scrollTop - page.clientHeight <= 1;
    const current = atBottom
      ? projects.at(-1)
      : projects.findLast(({ section }) => section.getBoundingClientRect().top <= readingLine);
    if (currentLink === current?.link) return;

    currentLink?.removeAttribute("aria-current");
    currentLink = current?.link;
    currentLink?.setAttribute("aria-current", "location");
  }

  function scheduleCurrentProjectUpdate() {
    if (updateScheduled) return;
    updateScheduled = true;
    window.requestAnimationFrame(markCurrentProject);
  }

  window.addEventListener("scroll", scheduleCurrentProjectUpdate, { passive: true });
  window.addEventListener("resize", scheduleCurrentProjectUpdate);
  window.addEventListener("hashchange", scheduleCurrentProjectUpdate);
  new ResizeObserver(scheduleCurrentProjectUpdate).observe(document.querySelector("main"));
  scheduleCurrentProjectUpdate();

  const formatters = {
    count: new Intl.NumberFormat("en-CA"),
    currency: new Intl.NumberFormat("en-CA", {
      style: "currency", currency: "CAD", maximumFractionDigits: 0,
    }),
    rate: new Intl.NumberFormat("en-CA", {
      style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1,
    }),
    share: new Intl.NumberFormat("en-CA", {
      style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2,
    }),
  };
  const compact = new Intl.NumberFormat("en-CA", { notation: "compact" });

  function drawBars(plot, points, max, format) {
    const bars = points.map(({ label, value }) => {
      const row = document.createElement("div");
      row.className = "bar-item";
      const name = document.createElement("span");
      name.textContent = label;
      const amount = document.createElement("strong");
      amount.textContent = format(value);
      const track = document.createElement("span");
      track.className = "bar-track";
      const fill = document.createElement("span");
      fill.className = "bar-fill";
      fill.style.width = `${value / max * 100}%`;
      track.append(fill);
      row.append(name, amount, track);
      return row;
    });
    const scale = document.createElement("div");
    scale.className = "bar-scale";
    for (const value of [0, max]) {
      const tick = document.createElement("span");
      tick.textContent = format(value);
      scale.append(tick);
    }
    plot.replaceChildren(...bars, scale);
  }

  function drawLine(canvas, context, points, max, format, colors) {
    const { width, height } = canvas.getBoundingClientRect();
    if (width < 100 || height < 100) return;

    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.font = "12px system-ui, sans-serif";
    const left = context.measureText(format(max)).width + 11;
    const right = width - 18;
    const top = 12;
    const bottom = height - 29;
    const x = (index) => left + index * (right - left) / (points.length - 1);
    const y = (value) => bottom - value / max * (bottom - top);

    context.strokeStyle = colors.grid;
    context.fillStyle = colors.label;
    context.textBaseline = "middle";
    context.textAlign = "right";
    for (let tick = 0; tick <= 4; tick++) {
      const value = max * tick / 4;
      context.beginPath();
      context.moveTo(left, y(value));
      context.lineTo(right, y(value));
      context.stroke();
      context.fillText(format(value), left - 7, y(value));
    }

    context.textAlign = "center";
    const lastIndex = points.length - 1;
    const labelStep = Math.ceil(40 * lastIndex / (right - left));
    points.forEach(({ label }, index) => {
      if (index === lastIndex || (index % labelStep === 0 && index <= lastIndex - labelStep)) {
        context.fillText(label, x(index), bottom + 16);
      }
    });

    context.strokeStyle = colors.line;
    context.lineWidth = 2.5;
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(x(0), y(points[0].value));
    points.slice(1).forEach(({ value }, index) => context.lineTo(x(index + 1), y(value)));
    context.stroke();

    context.fillStyle = colors.line;
    points.forEach(({ value }, index) => {
      context.beginPath();
      context.arc(x(index), y(value), 3.5, 0, 2 * Math.PI);
      context.fill();
    });
  }

  for (const chart of document.querySelectorAll("[data-chart]")) {
    const table = chart.querySelector("table");
    const interactive = chart.querySelector(".chart-interactive");
    const select = interactive.querySelector("select");
    const readout = interactive.querySelector(".chart-readout");
    const bars = interactive.querySelector(".bar-chart");
    const canvas = interactive.querySelector("canvas");
    const context = canvas?.getContext("2d");
    if (canvas && !context) continue;

    const styles = getComputedStyle(chart);
    const colors = {
      grid: styles.getPropertyValue("--chart-grid").trim(),
      label: styles.getPropertyValue("--muted").trim(),
      line: styles.getPropertyValue("--accent").trim(),
    };
    const rows = Array.from(table.tBodies[0].rows);
    const columns = Array.from(table.tHead.rows[0].cells).slice(1);
    const series = columns.map((column, index) => {
      const label = column.textContent.trim();
      const type = column.dataset.format ?? chart.dataset.format;
      const isPercent = type === "rate" || type === "share";
      const format = (value) => formatters[type].format(isPercent ? value / 100 : value);
      const points = rows.map(({ cells }) => ({
        label: cells[0].textContent.trim(),
        value: Number(cells[index + 1].textContent.replaceAll(",", "")),
      }));
      const selected = column.hasAttribute("data-default");
      select.add(new Option(label, index, selected, selected));
      return { format, points, max: Number(column.dataset.max), type };
    });

    function render() {
      const { format, points, max, type } = series[select.selectedIndex];
      if (bars) {
        drawBars(bars, points, max, format);
        const peak = points.reduce((highest, point) => point.value > highest.value ? point : highest);
        readout.textContent = `The largest value is ${format(peak.value)} (${peak.label}).`;
      } else {
        const axisFormat = type === "count" ? compact.format : (value) => `${value}%`;
        drawLine(canvas, context, points, max, axisFormat, colors);
        const latest = points.at(-1);
        const previous = points.at(-2);
        readout.textContent = `In ${latest.label}, the value was ${format(latest.value)}, compared with ${format(previous.value)} in ${previous.label}.`;
      }
    }

    interactive.hidden = false;
    chart.querySelector("details").open = false;
    render();
    select.addEventListener("change", render);
    if (canvas) new ResizeObserver(render).observe(canvas);
  }
})();
