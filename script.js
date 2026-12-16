(() => {
  "use strict";

  const STORE_KEY = "pawsome-pocket-pet-v1";
  const kittens = [
    { id: "calico", name: "Calico", icon: "◈", body: "#e9ab80", patch: "#65616e", ears: "#d68c80", eye: "#536c59" },
    { id: "cloud", name: "Cloud", icon: "☁", body: "#faf5e8", patch: "#c5bdd7", ears: "#dda5b4", eye: "#687b70" },
    { id: "tangerine", name: "Tangerine", icon: "☼", body: "#e99a5e", patch: "#f5cb78", ears: "#c4775b", eye: "#526650" },
    { id: "midnight", name: "Midnight", icon: "☾", body: "#62617b", patch: "#8986a8", ears: "#c282a0", eye: "#f2db8a" },
    { id: "mint", name: "Mint", icon: "❀", body: "#b9d1b3", patch: "#8aa28b", ears: "#dc9da7", eye: "#526b57" },
    { id: "strawberry", name: "Strawberry", icon: "♡", body: "#e7b4bd", patch: "#f4d5d4", ears: "#c88097", eye: "#596953" }
  ];

  const accessories = [
    { id: "none", title: "Just as they are", symbol: "♡", at: 0 },
    { id: "bow", title: "Tiny bow", symbol: "🎀", at: 0 },
    { id: "flower", title: "Daisy pin", symbol: "✿", at: 3 },
    { id: "scarf", title: "Comfy scarf", symbol: "〰", at: 6 },
    { id: "crown", title: "Nap crown", symbol: "♕", at: 10 },
    { id: "star", title: "Star glasses", symbol: "✦", at: 14 },
    { id: "halo", title: "Dream halo", symbol: "◯", at: 20 }
  ];

  const rooms = [
    { id: "sunroom", title: "SUNROOM", sky: "#d4e5cf", floor: "#c0d3b8", accent: "#f3d982", window: "#fff2bc", plant: "#70916d", bed: "#e7a9ac" },
    { id: "moon-nook", title: "MOON NOOK", sky: "#bac3dc", floor: "#a9b5d1", accent: "#f3dc8a", window: "#e9e1aa", plant: "#809b92", bed: "#d19bb1" },
    { id: "garden", title: "GARDEN", sky: "#c7dfd2", floor: "#aecdb8", accent: "#f3db8e", window: "#e2f1d7", plant: "#608c70", bed: "#e6b18c" },
    { id: "cloud-room", title: "CLOUD ROOM", sky: "#d3d4e8", floor: "#c2c3dd", accent: "#f4d890", window: "#f5eed2", plant: "#8b91ad", bed: "#b4a1d1" }
  ];

  const emptySave = (catId) => ({
    version: 1, catId, name: "Mochi", happiness: 72, energy: 68, moments: 0,
    sleeping: false, room: 0, accessory: "none", unlocked: ["none", "bow"]
  });

  const canvas = document.getElementById("pet-screen");
  const ctx = canvas.getContext("2d");
  const nameInput = document.getElementById("pet-name");
  const happinessValue = document.getElementById("happiness-value");
  const energyValue = document.getElementById("energy-value");
  const happinessBar = document.getElementById("happiness-bar");
  const energyBar = document.getElementById("energy-bar");
  const moodLabel = document.getElementById("pet-mood");
  const messageLabel = document.getElementById("action-message");
  const roomLabel = document.getElementById("room-label");
  const visitCount = document.getElementById("visit-count");
  const levelLabel = document.getElementById("friend-level");
  const saveLabel = document.getElementById("save-label");
  const saveLight = document.querySelector(".save-light");
  const inventory = document.getElementById("inventory-drawer");
  const inventoryGrid = document.getElementById("wardrobe-grid");
  const inventoryToggle = document.getElementById("inventory-toggle");
  const kittenDialog = document.getElementById("kitten-dialog");
  const kittenChoices = document.getElementById("kitten-choices");
  const importFile = document.getElementById("import-file");

  let state = emptySave("calico");
  let animation = "idle";
  let animationUntil = 0;
  let lastBlinkAt = 0;
  let blinkUntil = 0;
  let lastSleepEnergy = 0;
  let roomIndex = 0;

  function getKitten() {
    return kittens.find((kitten) => kitten.id === state.catId) || kittens[0];
  }

  function setMessage(message) {
    messageLabel.textContent = message;
  }

  function setSaveStatus(message, failed) {
    saveLabel.textContent = message;
    saveLight.style.background = failed ? "#d57d8b" : "#88b793";
    saveLight.style.boxShadow = failed ? "0 0 0 3px #f4d9dd" : "0 0 0 3px #e6f0e5";
  }

  function safeSnapshot() {
    return {
      version: 1, catId: state.catId, name: state.name, happiness: state.happiness,
      energy: state.energy, moments: state.moments, sleeping: state.sleeping,
      room: state.room, accessory: state.accessory, unlocked: state.unlocked.slice()
    };
  }

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(safeSnapshot()));
      setSaveStatus("Saved here", false);
      return true;
    } catch (error) {
      setSaveStatus("Save unavailable", true);
      setMessage("Browser storage is unavailable. Export a save file to keep your progress.");
      return false;
    }
  }

  function sanitize(data) {
    if (!data || typeof data !== "object" || data.version !== 1) throw new Error("This is not a Pawsome save file.");
    if (!kittens.some((kitten) => kitten.id === data.catId)) throw new Error("The save file has an unknown kitten.");
    if (!Array.isArray(data.unlocked) || !data.unlocked.every((id) => accessories.some((item) => item.id === id))) throw new Error("The save file has an invalid wardrobe.");
    const name = typeof data.name === "string" ? data.name.trim().slice(0, 16) : "";
    return {
      version: 1,
      catId: data.catId,
      name: name || "Mochi",
      happiness: Number.isFinite(data.happiness) ? Math.round(Math.max(0, Math.min(100, data.happiness))) : 70,
      energy: Number.isFinite(data.energy) ? Math.round(Math.max(0, Math.min(100, data.energy))) : 70,
      moments: Number.isSafeInteger(data.moments) ? Math.max(0, Math.min(100000, data.moments)) : 0,
      sleeping: Boolean(data.sleeping),
      room: Number.isInteger(data.room) ? Math.max(0, Math.min(rooms.length - 1, data.room)) : 0,
      accessory: accessories.some((item) => item.id === data.accessory) && data.unlocked.includes(data.accessory) ? data.accessory : "none",
      unlocked: Array.from(new Set(["none", "bow", ...data.unlocked]))
    };
  }

  function load() {
    try {
      const saved = localStorage.getItem(STORE_KEY);
      if (!saved) return false;
      state = sanitize(JSON.parse(saved));
      setMessage("A soft purr from the window seat.");
      return true;
    } catch (error) {
      setSaveStatus("Save could not load", true);
      setMessage("This browser save could not be read. You can start a new kitten or import a backup.");
      return false;
    }
  }

  function rect(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  }

  function drawRoom(room) {
    rect(0, 0, 160, 128, room.sky);
    rect(0, 92, 160, 36, room.floor);
    rect(0, 89, 160, 3, room.accent);
    rect(15, 17, 40, 35, "#819486");
    rect(18, 20, 34, 29, room.window);
    rect(33, 20, 4, 29, "#94a38c");
    rect(18, 32, 34, 3, "#94a38c");
    rect(60, 50, 8, 39, "#a17e67");
    rect(54, 46, 20, 5, "#a17e67");
    rect(56, 41, 16, 5, "#b99172");
    rect(105, 78, 42, 14, room.bed);
    rect(102, 75, 48, 4, "#f7e9d8");
    rect(109, 71, 15, 7, "#f5f0e9");
    rect(0, 117, 160, 11, "#8d997d");
    rect(11, 112, 33, 3, "#e8d9b5");
    rect(122, 18, 2, 12, room.accent);
    rect(118, 22, 10, 2, room.accent);
    for (let i = 0; i < 4; i++) {
      rect(137 + (i % 2) * 7, 86 - Math.floor(i / 2) * 5, 6, 6, room.plant);
    }
    if (room.id === "garden") {
      rect(3, 73, 8, 8, "#f1d889"); rect(11, 77, 7, 7, "#f1d889");
      rect(146, 34, 5, 5, "#f8f2d7"); rect(136, 41, 6, 5, "#f8f2d7");
    }
    if (room.id === "moon-nook") {
      rect(128, 22, 6, 6, "#f7f1cf"); rect(134, 27, 5, 5, "#f7f1cf");
      rect(133, 18, 3, 5, "#f7f1cf"); rect(124, 26, 5, 3, "#f7f1cf");
    }
    if (room.id === "cloud-room") {
      rect(5, 69, 26, 8, "#efedf5"); rect(11, 63, 13, 6, "#efedf5");
      rect(129, 58, 25, 7, "#efedf5"); rect(136, 52, 13, 6, "#efedf5");
    }
    if (room.id === "sunroom") {
      rect(74, 16, 2, 5, "#fff8d5"); rect(72, 18, 6, 2, "#fff8d5");
      rect(91, 29, 2, 4, "#fff8d5"); rect(89, 30, 6, 2, "#fff8d5");
    }
  }

  function drawKitten(now) {
    const kitten = getKitten();
    const sleeping = state.sleeping;
    const walking = animation === "play" && now < animationUntil;
    const x = walking ? 56 + Math.round(Math.sin(now / 90) * 10) : 64;
    const bob = sleeping ? 1 : Math.round(Math.sin(now / 260) * 1.5);
    const y = 52 + bob;
    const outline = "#595765";
    const tailSwing = Math.round(Math.sin(now / 180) * 4);

    // Tail pixels move independently to make the tiny companion feel alive.
    rect(x + 31, y + 22 + tailSwing, 7, 5, outline);
    rect(x + 37, y + 18 + tailSwing, 5, 6, outline);
    rect(x + 40, y + 13 + tailSwing, 5, 6, kitten.body);
    rect(x + 36, y + 15 + tailSwing, 6, 5, outline);
    rect(x + 43, y + 12 + tailSwing, 5, 6, outline);
    rect(x + 42, y + 13 + tailSwing, 4, 4, kitten.patch);

    // Squared silhouette and ears.
    rect(x + 5, y + 6, 27, 29, outline);
    rect(x + 4, y + 11, 29, 21, kitten.body);
    rect(x + 7, y + 3, 9, 10, outline);
    rect(x + 8, y + 5, 6, 8, kitten.body);
    rect(x + 22, y + 3, 9, 10, outline);
    rect(x + 23, y + 5, 6, 8, kitten.body);
    rect(x + 10, y + 7, 3, 4, kitten.ears);
    rect(x + 24, y + 7, 3, 4, kitten.ears);

    // Patch placement changes for each little cat.
    const patchIndex = kittens.findIndex((entry) => entry.id === state.catId);
    if (patchIndex === 0) { rect(x + 6, y + 12, 8, 8, kitten.patch); rect(x + 24, y + 25, 7, 6, kitten.patch); }
    if (patchIndex === 1) { rect(x + 7, y + 8, 7, 4, kitten.patch); rect(x + 25, y + 9, 5, 4, kitten.patch); }
    if (patchIndex === 2) { rect(x + 6, y + 9, 9, 6, kitten.patch); }
    if (patchIndex === 3) { rect(x + 7, y + 10, 7, 5, kitten.patch); rect(x + 24, y + 25, 6, 5, kitten.patch); }
    if (patchIndex === 4) { rect(x + 7, y + 25, 7, 5, kitten.patch); rect(x + 24, y + 10, 7, 5, kitten.patch); }
    if (patchIndex === 5) { rect(x + 8, y + 9, 5, 5, kitten.patch); rect(x + 25, y + 22, 6, 6, kitten.patch); }

    // Paws, belly, face and scarf detail.
    rect(x + 8, y + 30, 7, 8, outline); rect(x + 22, y + 30, 7, 8, outline);
    rect(x + 9, y + 30, 5, 6, kitten.body); rect(x + 23, y + 30, 5, 6, kitten.body);
    rect(x + 14, y + 26, 9, 6, "#f2e7d8");
    if (sleeping || now < blinkUntil) {
      rect(x + 11, y + 19, 5, 2, outline); rect(x + 23, y + 19, 5, 2, outline);
    } else {
      rect(x + 12, y + 17, 3, 5, kitten.eye); rect(x + 24, y + 17, 3, 5, kitten.eye);
      rect(x + 12, y + 17, 1, 2, "#fff9e8"); rect(x + 24, y + 17, 1, 2, "#fff9e8");
    }
    rect(x + 18, y + 23, 3, 2, "#d28a91");
    rect(x + 17, y + 26, 2, 2, outline); rect(x + 20, y + 26, 2, 2, outline);
    rect(x + 5, y + 25, 3, 2, "#d992a0"); rect(x + 30, y + 25, 3, 2, "#d992a0");
    if (state.accessory === "bow") { rect(x + 20, y + 7, 3, 3, "#dc899e"); rect(x + 17, y + 5, 4, 3, "#dc899e"); rect(x + 22, y + 5, 4, 3, "#dc899e"); }
    if (state.accessory === "flower") { rect(x + 5, y + 12, 3, 3, "#f1d580"); rect(x + 4, y + 11, 2, 2, "#fff1e0"); rect(x + 7, y + 11, 2, 2, "#fff1e0"); }
    if (state.accessory === "scarf") { rect(x + 9, y + 29, 19, 4, "#cf8ea5"); rect(x + 23, y + 32, 4, 6, "#cf8ea5"); }
    if (state.accessory === "crown") { rect(x + 13, y + 2, 3, 4, "#e4c369"); rect(x + 17, y, 3, 6, "#e4c369"); rect(x + 21, y + 2, 3, 4, "#e4c369"); }
    if (state.accessory === "star") { rect(x + 9, y + 17, 8, 6, "#8b83a3"); rect(x + 22, y + 17, 8, 6, "#8b83a3"); rect(x + 18, y + 19, 3, 2, "#8b83a3"); rect(x + 11, y + 18, 4, 3, "#dce6d0"); rect(x + 24, y + 18, 4, 3, "#dce6d0"); }
    if (state.accessory === "halo") { rect(x + 12, y - 4, 14, 2, "#e7d27b"); rect(x + 10, y - 2, 2, 2, "#e7d27b"); rect(x + 26, y - 2, 2, 2, "#e7d27b"); }

    if (sleeping) {
      rect(x + 46, y - 17, 4, 4, "#fff8de"); rect(x + 53, y - 24, 3, 3, "#fff8de");
      rect(x + 58, y - 32, 4, 4, "#fff8de");
    } else if (animation === "feed" && now < animationUntil) {
      rect(x + 47, y + 17, 6, 5, "#dc8b76"); rect(x + 44, y + 20, 3, 4, "#f4dc9d");
      rect(x + 53, y + 16, 2, 2, "#f4dc9d");
    } else if (animation === "play" && now < animationUntil) {
      rect(x + 48, y + 1, 5, 5, "#f1d582"); rect(x + 55, y + 5, 3, 3, "#f1d582");
    }
  }

  function paint(now) {
    const room = rooms[state.room] || rooms[0];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawRoom(room);
    if (now - lastBlinkAt > 3400 && now > blinkUntil) {
      lastBlinkAt = now;
      blinkUntil = now + 145;
    }
    if (state.sleeping && now - lastSleepEnergy > 1800) {
      lastSleepEnergy = now;
      state.energy = Math.min(100, state.energy + 2);
      state.happiness = Math.min(100, state.happiness + 1);
      save();
      renderStatus();
    }
    drawKitten(now);
    requestAnimationFrame(paint);
  }

  function renderStatus() {
    nameInput.value = state.name;
    happinessValue.textContent = `${state.happiness}%`;
    energyValue.textContent = `${state.energy}%`;
    happinessBar.style.width = `${state.happiness}%`;
    energyBar.style.width = `${state.energy}%`;
    roomIndex = state.room;
    roomLabel.textContent = rooms[roomIndex].title;
    document.getElementById("sleep-label").textContent = state.sleeping ? "Wake" : "Sleep";
    document.getElementById("visit-count").textContent = `${state.moments} ${state.moments === 1 ? "little moment" : "little moments"}`;
    levelLabel.textContent = state.moments >= 14 ? "BEST BUDS" : state.moments >= 6 ? "GOOD FRIENDS" : state.moments >= 2 ? "NEW ROUTINE" : "NEW FRIEND";
    moodLabel.textContent = state.sleeping ? "fast asleep" : state.happiness >= 78 ? "feeling loved" : state.energy < 30 ? "ready for a rest" : "feeling cozy";
  }

  function renderWardrobe() {
    inventoryGrid.replaceChildren();
    accessories.forEach((item) => {
      const unlocked = state.unlocked.includes(item.id);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "wardrobe-item";
      button.disabled = !unlocked;
      button.setAttribute("aria-pressed", String(state.accessory === item.id));
      const icon = document.createElement("span");
      icon.textContent = unlocked ? item.symbol : "🔒";
      const title = document.createElement("span");
      title.textContent = item.title;
      const detail = document.createElement("small");
      detail.textContent = unlocked ? (state.accessory === item.id ? "wearing" : "tap to wear") : `after ${item.at} moments`;
      button.append(icon, title, detail);
      button.addEventListener("click", () => {
        if (!unlocked) return;
        state.accessory = item.id;
        save(); renderWardrobe();
        setMessage(`${getKitten().name} is wearing ${item.title.toLowerCase()}.`);
      });
      inventoryGrid.append(button);
    });
  }

  function unlockNewItems() {
    let newlyUnlocked = null;
    for (const item of accessories) {
      if (item.at > 0 && state.moments >= item.at && !state.unlocked.includes(item.id)) {
        state.unlocked.push(item.id);
        newlyUnlocked = item;
      }
    }
    if (newlyUnlocked) setMessage(`A little surprise: ${newlyUnlocked.title.toLowerCase()} unlocked!`);
  }

  function action(kind) {
    if (kind === "sleep" && state.sleeping) {
      state.sleeping = false;
      animation = "idle";
      setMessage(`${state.name} woke up all cozy.`);
      save(); renderStatus();
      return;
    }
    if (state.sleeping) {
      state.sleeping = false;
    }
    const effects = {
      feed: { happiness: 5, energy: 12, message: "A happy little munch. Yum!" },
      play: { happiness: 15, energy: -13, message: "Pounce, pounce! A very good game." },
      pet: { happiness: 9, energy: 2, message: "A soft head pat and a tiny purr." },
      groom: { happiness: 8, energy: -2, message: "All brushed and feeling lovely." }
    };
    if (kind === "sleep") {
      state.sleeping = true;
      animation = "sleep";
      lastSleepEnergy = 0;
      state.moments += 1;
      unlockNewItems();
      setMessage(`${state.name} is having a peaceful nap. Tap Wake when they're ready.`);
      save(); renderStatus(); renderWardrobe();
      return;
    }
    const effect = effects[kind];
    if (!effect) return;
    state.happiness = Math.max(0, Math.min(100, state.happiness + effect.happiness));
    state.energy = Math.max(0, Math.min(100, state.energy + effect.energy));
    state.moments += 1;
    animation = kind;
    animationUntil = Date.now() + (kind === "play" ? 2800 : 1500);
    unlockNewItems();
    if (kind === "play" && state.energy < 20) setMessage(`${effect.message} That was fun — maybe a rest soon.`);
    else setMessage(effect.message);
    save(); renderStatus(); renderWardrobe();
  }

  function changeRoom(step) {
    state.room = (state.room + step + rooms.length) % rooms.length;
    renderStatus(); save();
    setMessage(`A fresh corner to explore: ${rooms[state.room].title.toLowerCase()}.`);
  }

  document.querySelectorAll(".care-button").forEach((button) => {
    button.addEventListener("click", () => action(button.dataset.action));
  });
  document.getElementById("room-left").addEventListener("click", () => changeRoom(-1));
  document.getElementById("room-up").addEventListener("click", () => changeRoom(-1));
  document.getElementById("room-right").addEventListener("click", () => changeRoom(1));
  document.getElementById("room-down").addEventListener("click", () => changeRoom(1));
  nameInput.addEventListener("input", () => {
    state.name = nameInput.value.trim().slice(0, 16) || "Mochi";
    save();
  });

  inventoryToggle.addEventListener("click", () => {
    const open = inventory.hidden;
    inventory.hidden = !open;
    inventoryToggle.setAttribute("aria-expanded", String(open));
    if (open) { renderWardrobe(); inventory.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
  });
  document.getElementById("close-inventory").addEventListener("click", () => {
    inventory.hidden = true;
    inventoryToggle.setAttribute("aria-expanded", "false");
    inventoryToggle.focus();
  });

  function drawKittenChoices() {
    kittenChoices.replaceChildren();
    kittens.forEach((kitten) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "kitten-choice";
      const icon = document.createElement("span");
      icon.textContent = kitten.icon;
      const label = document.createElement("span");
      label.textContent = kitten.name;
      button.append(icon, label);
      button.addEventListener("click", () => {
        state = emptySave(kitten.id);
        state.name = kitten.id === "calico" ? "Mochi" : kitten.name;
        state.room = roomIndex;
        save(); renderStatus(); renderWardrobe();
        setMessage(`Hello, ${state.name}! Let's make this a cozy place.`);
        kittenDialog.close();
      });
      kittenChoices.append(button);
    });
  }

  document.getElementById("change-pet").addEventListener("click", () => {
    drawKittenChoices();
    kittenDialog.showModal();
  });

  document.getElementById("export-save").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(safeSnapshot(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "pawsome-pet-save.json";
    link.click();
    URL.revokeObjectURL(url);
    setMessage("A save file for your little friend is ready.");
  });
  document.getElementById("import-save").addEventListener("click", () => importFile.click());
  importFile.addEventListener("change", async () => {
    const file = importFile.files && importFile.files[0];
    if (!file) return;
    try {
      const incoming = JSON.parse(await file.text());
      state = sanitize(incoming);
      save(); renderStatus(); renderWardrobe();
      setMessage(`${state.name} is back, just as you remembered.`);
    } catch (error) {
      setMessage(error instanceof SyntaxError ? "That file isn't readable JSON. Your current kitten is unchanged." : `${error.message} Your current kitten is unchanged.`);
    } finally {
      importFile.value = "";
    }
  });

  document.getElementById("save-state").addEventListener("click", () => {
    if (save()) setMessage("Your kitten's progress is saved in this browser.");
  });

  load();
  renderStatus();
  renderWardrobe();
  requestAnimationFrame(paint);
})();
