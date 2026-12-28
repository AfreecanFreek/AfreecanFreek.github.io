/* CLAUDE BEGIN */
const SIZE = 4; // układanka 4 x 4 = 16 elementów

const raster = document.querySelector("#raster");
const table = document.querySelector("#table");
const board = document.querySelector("#board");
const coords = document.querySelector("#coords");
const message = document.querySelector("#message");

// --- Mapa ---
const map = L.map("map").setView([53.4289, 14.553], 13); // Szczecin
L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
  attribution: "Tiles &copy; Esri",
  maxZoom: 18
}).addTo(map);

const marker = L.marker([0, 0]);

// --- Moja lokalizacja ---
document.querySelector("#location-btn").addEventListener("click", () => {
  navigator.geolocation.getCurrentPosition((position) => {
    const lat = position.coords.latitude;
    const lng = position.coords.longitude;

    coords.textContent = `Szerokość: ${lat.toFixed(5)}, długość: ${lng.toFixed(5)}`;
    map.setView([lat, lng], 15);
    marker.setLatLng([lat, lng]).addTo(map);
  }, (error) => {
    message.textContent = `Nie udało się pobrać lokalizacji: ${error.message}`;
  });
});

// --- Pobierz mapę ---
document.querySelector("#download-btn").addEventListener("click", () => {
  // przeglądarka pyta o zgodę tylko za pierwszym razem
  Notification.requestPermission();

  leafletImage(map, (error, canvas) => {
    if (error) {
      message.textContent = "Nie udało się pobrać mapy.";
      return;
    }
    const context = raster.getContext("2d");
    context.clearRect(0, 0, raster.width, raster.height);
    context.drawImage(canvas, 0, 0, raster.width, raster.height);
    createPuzzle();
    message.textContent = "Przeciągnij elementy ze stołu na układankę.";
  });
});

// --- Podział mapy na puzzle ---
function createPuzzle() {
  const width = raster.width / SIZE;
  const height = raster.height / SIZE;
  const pieces = [];

  table.replaceChildren();
  board.replaceChildren();

  for (let i = 0; i < SIZE * SIZE; i++) {
    const x = (i % SIZE) * width;
    const y = Math.floor(i / SIZE) * height;

    const piece = document.createElement("canvas");
    piece.id = `piece-${i}`;
    piece.className = "piece";
    piece.width = width;
    piece.height = height;
    piece.draggable = true;
    piece.dataset.index = i;
    piece.getContext("2d").drawImage(raster, x, y, width, height, 0, 0, width, height);
    piece.addEventListener("dragstart", (event) => {
      event.dataTransfer.setData("text/plain", piece.id);
    });
    pieces.push(piece);

    board.append(createSlot(i));
  }

  shuffle(pieces);
  table.append(...pieces);
}

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

// --- Drag & Drop ---
function createSlot(index) {
  const slot = document.createElement("div");
  slot.className = "slot";
  slot.dataset.index = index;

  slot.addEventListener("dragover", (event) => event.preventDefault());
  slot.addEventListener("dragenter", () => slot.classList.add("drag-over"));
  slot.addEventListener("dragleave", () => slot.classList.remove("drag-over"));
  slot.addEventListener("drop", (event) => {
    event.preventDefault();
    slot.classList.remove("drag-over");

    const piece = document.getElementById(event.dataTransfer.getData("text/plain"));
    if (!piece) {
      return;
    }
    // jeśli pole jest zajęte, elementy zamieniają się miejscami
    if (slot.firstChild) {
      piece.parentElement.append(slot.firstChild);
    }
    slot.append(piece);
    checkPuzzle();
  });

  return slot;
}

// element można też odłożyć z powrotem na stół
table.addEventListener("dragover", (event) => event.preventDefault());
table.addEventListener("drop", (event) => {
  event.preventDefault();
  const piece = document.getElementById(event.dataTransfer.getData("text/plain"));
  if (piece) {
    table.append(piece);
  }
});

// --- Sprawdzanie ułożenia ---
function checkPuzzle() {
  let correct = 0;
  for (const slot of board.children) {
    if (slot.firstChild && slot.firstChild.dataset.index === slot.dataset.index) {
      correct++;
    }
  }
  console.debug(`Elementy na swoim miejscu: ${correct}/${SIZE * SIZE}`);

  if (correct === SIZE * SIZE) {
    console.debug("Wszystkie puzzle ułożone poprawnie!");
    message.textContent = "Brawo! Mapa ułożona poprawnie.";
    if (Notification.permission === "granted") {
      new Notification("Brawo!", { body: "Mapa ułożona poprawnie." });
    }
  }
}

// --- Automatyczne układanie: wpisz ulozPuzzle() w konsoli ---
function ulozPuzzle() {
  if (board.children.length === 0) {
    console.debug("Najpierw kliknij „Pobierz mapę”.");
    return;
  }
  for (const slot of board.children) {
    slot.append(document.getElementById(`piece-${slot.dataset.index}`));
  }
  checkPuzzle();
}
/* CLAUDE END */
