(() => {
  const ROWS = 8;
  const COLS = 8;

  function onLoad() {
    const root = document.getElementById("garden-root");
    if (!root || root.dataset.initialized === "true") {
      return;
    }

    root.dataset.initialized = "true";
    const imageMap = readImageMap();
    const state = {
      current: "Water",
      grid: makeEmptyGrid(),
      waterGrid: makeEmptyWaterGrid(),
      flowers: [],
      search: "",
      pastGrids: [],
      saveUrl: null
    };

    const elements = {
      grid: document.getElementById("garden-grid"),
      flowerBody: document.getElementById("flower-table-body"),
      waterButton: document.getElementById("water-button"),
      removeButton: document.getElementById("remove-button"),
      rewindButton: document.getElementById("rewind-button"),
      advanceButton: document.getElementById("advance-button"),
      saveLink: document.getElementById("save-link"),
      loadInput: document.getElementById("load-input"),
      searchInput: document.getElementById("search-input")
    };

    bindEvents(root, state, elements, imageMap);
    renderGrid(state, elements, imageMap);
    refreshSaveFile(state, elements);
    loadFlowers(root, state, elements);
  }

  function readImageMap() {
    const mapNode = document.getElementById("flower-image-map");
    if (!mapNode) {
      return { null: "" };
    }

    try {
      return JSON.parse(mapNode.textContent) || { null: "" };
    } catch (_error) {
      return { null: "" };
    }
  }

  function bindEvents(root, state, elements, imageMap) {
    elements.grid.addEventListener("click", (event) => {
      const cell = event.target.closest(".grid-cell");
      if (!cell) {
        return;
      }

      const x = Number(cell.dataset.x);
      const y = Number(cell.dataset.y);

      if (state.current === "Water") {
        state.waterGrid[x][y] = !state.waterGrid[x][y];
      } else {
        state.grid[x][y] = state.current.slice();
      }

      renderCell(x, y, state, elements, imageMap);
      refreshSaveFile(state, elements);
    });

    elements.searchInput.addEventListener("input", (event) => {
      state.search = event.target.value.toLowerCase();
      renderFlowerTable(state, elements);
    });

    elements.waterButton.addEventListener("click", () => {
      state.current = "Water";
      elements.waterButton.classList.add("active");
      elements.removeButton.classList.remove("active");
    });

    elements.removeButton.addEventListener("click", () => {
      state.current = [ "null", "null", "null" ];
      elements.removeButton.classList.add("active");
      elements.waterButton.classList.remove("active");
    });

    elements.rewindButton.addEventListener("click", () => {
      if (state.pastGrids.length === 0) {
        return;
      }

      state.grid = state.pastGrids.pop();
      renderGrid(state, elements, imageMap);
      refreshSaveFile(state, elements);
    });

    elements.advanceButton.addEventListener("click", async () => {
      await advanceGrid(root, state, elements, imageMap);
      refreshSaveFile(state, elements);
    });

    elements.loadInput.addEventListener("change", (event) => {
      const file = event.target.files[0];
      if (!file) {
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        try {
          const decoded = atob(reader.result);
          const data = JSON.parse(decoded);
          state.grid = data.grid || makeEmptyGrid();
          state.waterGrid = data.waterGrid || data.watergrid || makeEmptyWaterGrid();
          state.pastGrids = data.pastGrids || [];
          renderGrid(state, elements, imageMap);
          refreshSaveFile(state, elements);
        } catch (_error) {
          // Ignore malformed saves and keep current state.
        }
      };

      reader.readAsText(file);
      event.target.value = "";
    });
  }

  async function loadFlowers(root, state, elements) {
    const endpoint = root.dataset.flowersEndpoint;
    if (!endpoint) {
      return;
    }

    try {
      const response = await fetch(endpoint);
      const payload = await response.json();

      if (payload.execution && payload.execution.status === "SUCCESS" && Array.isArray(payload.execution.flowers)) {
        state.flowers = payload.execution.flowers;
        renderFlowerTable(state, elements);
      }
    } catch (_error) {
      // Keep the page interactive even if flower list fetch fails.
    }
  }

  function renderFlowerTable(state, elements) {
    elements.flowerBody.innerHTML = "";
    const searchParts = state.search.split(/\s+/).filter((part) => part.length > 0);

    state.flowers.forEach((flower) => {
      const species = flower[0];
      const color = flower[1];
      const gene = flower[2];

      if (!showFlowerEntry(species, color, gene, searchParts)) {
        return;
      }

      const row = document.createElement("tr");
      const speciesCell = document.createElement("td");
      const colorCell = document.createElement("td");
      const geneCell = document.createElement("td");

      speciesCell.textContent = species;
      colorCell.textContent = color;
      geneCell.textContent = gene;

      row.appendChild(speciesCell);
      row.appendChild(colorCell);
      row.appendChild(geneCell);
      row.addEventListener("click", () => {
        state.current = [ imageIdForFlower(species, color), gene, species ];
        elements.removeButton.classList.remove("active");
        elements.waterButton.classList.remove("active");
      });

      elements.flowerBody.appendChild(row);
    });
  }

  function showFlowerEntry(species, color, gene, searchParts) {
    const speciesToken = species.toLowerCase();
    const colorToken = color.toLowerCase();
    const geneToken = gene.toLowerCase();

    if (searchParts.length === 0) {
      return true;
    }

    if (searchParts.length === 1) {
      const term = searchParts[0];
      return speciesToken.includes(term) || colorToken.includes(term) || geneToken.includes(term);
    }

    const first = searchParts[0];
    const second = searchParts[1];

    if (speciesToken.includes(first)) {
      return colorToken.includes(second) || geneToken.includes(second);
    }
    if (colorToken.includes(first)) {
      return speciesToken.includes(second) || geneToken.includes(second);
    }
    if (geneToken.includes(first)) {
      return speciesToken.includes(second) || colorToken.includes(second);
    }

    return false;
  }

  function makeEmptyGrid() {
    const grid = [];

    for (let x = 0; x < ROWS; x += 1) {
      const row = [];
      for (let y = 0; y < COLS; y += 1) {
        row.push([ "null", "null", "null" ]);
      }
      grid.push(row);
    }

    return grid;
  }

  function makeEmptyWaterGrid() {
    const grid = [];

    for (let x = 0; x < ROWS; x += 1) {
      const row = [];
      for (let y = 0; y < COLS; y += 1) {
        row.push(false);
      }
      grid.push(row);
    }

    return grid;
  }

  function cloneGrid(grid) {
    return grid.map((row) => row.map((cell) => cell.slice()));
  }

  function clonePastGrids(pastGrids) {
    return pastGrids.map((grid) => cloneGrid(grid));
  }

  function renderGrid(state, elements, imageMap) {
    elements.grid.innerHTML = "";

    for (let x = 0; x < ROWS; x += 1) {
      for (let y = 0; y < COLS; y += 1) {
        const cell = document.createElement("button");
        const image = document.createElement("img");

        cell.type = "button";
        cell.className = "grid-cell";
        cell.dataset.x = String(x);
        cell.dataset.y = String(y);
        updateCellGeneTooltip(cell, state.grid[x][y]);

        image.className = "grid-flower-image";
        image.alt = state.grid[x][y][0];
        image.src = imageSource(imageMap, state.grid[x][y][0]);

        cell.appendChild(image);
        elements.grid.appendChild(cell);
      }
    }

    for (let x = 0; x < ROWS; x += 1) {
      for (let y = 0; y < COLS; y += 1) {
        renderCell(x, y, state, elements, imageMap);
      }
    }
  }

  function renderCell(x, y, state, elements, imageMap) {
    const selector = `.grid-cell[data-x="${x}"][data-y="${y}"]`;
    const cell = elements.grid.querySelector(selector);
    if (!cell) {
      return;
    }

    cell.classList.toggle("watered", state.waterGrid[x][y]);
    const image = cell.querySelector("img");
    image.alt = state.grid[x][y][0];
    image.src = imageSource(imageMap, state.grid[x][y][0]);
    updateCellGeneTooltip(cell, state.grid[x][y]);
  }

  function updateCellGeneTooltip(cell, flower) {
    const isPlanted = flower[0] !== "null";
    cell.classList.toggle("planted", isPlanted);

    if (!isPlanted) {
      delete cell.dataset.geneTooltip;
      cell.removeAttribute("title");
      return;
    }

    const genes = flower[1] || "";
    const tooltip = `Genes: ${genes}`;
    cell.dataset.geneTooltip = tooltip;
    cell.title = tooltip;
  }

  function imageSource(imageMap, key) {
    if (key && imageMap[key]) {
      return imageMap[key];
    }
    return imageMap.null || "";
  }

  async function advanceGrid(root, state, elements, imageMap) {
    const sourceGrid = cloneGrid(state.grid);
    const nextGrid = cloneGrid(sourceGrid);
    state.pastGrids = [ ...clonePastGrids(state.pastGrids), sourceGrid ];
    const updates = [];

    for (let x = 0; x < ROWS; x += 1) {
      for (let y = 0; y < COLS; y += 1) {
        updates.push(advanceSquare(root, sourceGrid, state.waterGrid, x, y));
      }
    }

    const children = await Promise.all(updates);
    children.forEach((child) => {
      if (!child) {
        return;
      }

      const childFlower = child[0];
      const childSpace = child[1];
      nextGrid[childSpace[0]][childSpace[1]] = childFlower;
    });

    state.grid = nextGrid;
    renderGrid(state, elements, imageMap);
  }

  async function advanceSquare(root, sourceGrid, waterGrid, x, y) {
    const flower = sourceGrid[x][y];

    if (flower[0] === "null" || !waterGrid[x][y]) {
      return null;
    }

    const spaces = openSpaces(sourceGrid, x, y);
    if (spaces.length === 0) {
      return null;
    }

    const neighbors = neighborsForFlower(sourceGrid, flower, x, y);
    return getChildFlower(root, flower, neighbors, spaces);
  }

  function openSpaces(sourceGrid, x, y) {
    const spaces = [];

    for (let a = x - 1; a <= x + 1; a += 1) {
      for (let b = y - 1; b <= y + 1; b += 1) {
        if (a < 0 || a >= ROWS || b < 0 || b >= COLS || (a === x && b === y)) {
          continue;
        }
        if (sourceGrid[a][b][0] === "null") {
          spaces.push([ a, b ]);
        }
      }
    }

    return spaces;
  }

  function neighborsForFlower(sourceGrid, flower, x, y) {
    const neighbors = [];

    for (let a = x - 1; a <= x + 1; a += 1) {
      for (let b = y - 1; b <= y + 1; b += 1) {
        if (a < 0 || a >= ROWS || b < 0 || b >= COLS || (a === x && b === y)) {
          continue;
        }

        const candidate = sourceGrid[a][b];
        if (candidate[2] === flower[2]) {
          neighbors.push(candidate);
        }
      }
    }

    return neighbors;
  }

  async function getChildFlower(root, flower, neighbors, spaces) {
    if (neighbors.length === 0) {
      return [ flower.slice(), randomSpace(spaces) ];
    }

    const neighbor = neighbors[Math.floor(Math.random() * neighbors.length)];
    const childEndpoint = root.dataset.childEndpoint;
    const fallback = [ [ "null", "null", "null" ], randomSpace(spaces) ];

    if (!childEndpoint) {
      return fallback;
    }

    try {
      const params = new URLSearchParams({
        gene1: flower[1],
        gene2: neighbor[1],
        species: flower[2]
      });
      const response = await fetch(`${childEndpoint}?${params.toString()}`);
      const payload = await response.json();

      if (!payload.execution || payload.execution.status !== "SUCCESS" || !payload.execution.child) {
        return fallback;
      }

      const childData = payload.execution.child;
      const childSpecies = childData[0];
      const childColor = childData[1];
      const childGene = childData[2];

      return [ [ imageIdForFlower(childSpecies, childColor), childGene, childSpecies ], randomSpace(spaces) ];
    } catch (_error) {
      return fallback;
    }
  }

  function randomSpace(spaces) {
    const index = Math.floor(Math.random() * spaces.length);
    return spaces[index];
  }

  function imageIdForFlower(species, color) {
    const trimmed = color.toLowerCase().replace(/\s*\(seed\)\s*$/, "").replace(/\s+/g, "");
    return `${trimmed}${species.toLowerCase()}`;
  }

  function refreshSaveFile(state, elements) {
    const payload = {
      grid: state.grid,
      waterGrid: state.waterGrid,
      pastGrids: state.pastGrids
    };

    if (state.saveUrl) {
      URL.revokeObjectURL(state.saveUrl);
      state.saveUrl = null;
    }

    const encoded = btoa(JSON.stringify(payload));
    const blob = new Blob([ encoded ], { type: "text/plain" });
    state.saveUrl = URL.createObjectURL(blob);
    elements.saveLink.href = state.saveUrl;
  }

  document.addEventListener("DOMContentLoaded", onLoad);
  document.addEventListener("turbo:load", onLoad);
})();
