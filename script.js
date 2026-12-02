"use strict";

// DOM helpers: concise, reusable selectors for the application.
const $ = (selector, root = document) => root.querySelector(selector);  // return first element we search for
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];  // return all matching elements 

// Product catalog: shared data source for the homepage and full menu.
// A single catalog powers both the homepage preview and the full menu.
// Prices are demo values retained from the supplied project and should be approved by the café.
let products = [
  {
    id: "espresso",
    name: "Espresso",
    category: "hot",
    description: "A bold, beautifully simple shot with a rich crema.",
    price: 14,
    image: "image-espresso",
    tag: "CLASSIC",
  },
  {
    id: "cappuccino",
    name: "Cappuccino",
    category: "hot",
    description: "Balanced espresso under silky steamed milk.",
    price: 19,
    image: "image-cappuccino",
    tag: "FAVORITE",
  },
  {
    id: "cafe-latte",
    name: "Café Latte",
    category: "hot",
    description: "Smooth espresso softened with creamy milk.",
    price: 20,
    image: "image-hot-latte",
  },
  {
    id: "flat-white",
    name: "Flat White",
    category: "hot",
    description: "A velvety microfoam finish over rich espresso.",
    price: 20,
    image: "image-flat-white",
  },
  {
    id: "americano",
    name: "Americano",
    category: "hot",
    description: "Deep espresso flavor with a clean, mellow finish.",
    price: 16,
    image: "image-americano",
  },
  {
    id: "spanish-latte",
    name: "Spanish Latte",
    category: "hot",
    description: "Espresso and milk with a gently sweet touch.",
    price: 23,
    image: "image-spanish-latte",
  },
  {
    id: "iced-latte",
    name: "Iced Latte",
    category: "cold",
    description: "Cool espresso, fresh milk, and plenty of ice.",
    price: 22,
    image: "image-iced-latte",
    tag: "CHILLED",
  },
  {
    id: "iced-americano",
    name: "Iced Americano",
    category: "cold",
    description: "Bright espresso served crisp and refreshing.",
    price: 17,
    image: "image-iced-americano",
  },
  {
    id: "iced-mocha",
    name: "Iced Mocha",
    category: "cold",
    description: "Chocolate and espresso in a chilled favorite.",
    price: 25,
    image: "image-iced-mocha",
  },
  {
    id: "cold-brew-tonic",
    name: "Cold Brew Tonic",
    category: "cold",
    description: "Slow-steeped coffee with a sparkling finish.",
    price: 24,
    image: "image-cold-brew-tonic",
  },
  {
    id: "berry-cooler",
    name: "Berry Cooler",
    category: "cold",
    description: "A bright berry refreshment for sunny moments.",
    price: 21,
    image: "image-berry-cooler",
  },
  {
    id: "tiramisu",
    name: "Classic Tiramisu",
    category: "dessert",
    description: "Coffee-soaked layers with a soft mascarpone cream.",
    price: 24,
    image: "image-tiramisu",
    tag: "HOUSE FAVORITE",
  },
  {
    id: "blueberry-cheesecake",
    name: "Blueberry Cheesecake",
    category: "dessert",
    description: "Creamy cheesecake topped with a bright blueberry compote.",
    price: 23,
    image: "image-blueberry-cheesecake",
  },
  {
    id: "chocolate-brownie",
    name: "Chocolate Brownie",
    category: "dessert",
    description: "A rich, fudgy chocolate bite with a delicate crust.",
    price: 18,
    image: "image-brownie",
  },
  {
    id: "san-sebastian",
    name: "San Sebastian Cake",
    category: "dessert",
    description: "Burnt Basque cheesecake with a silky center.",
    price: 25,
    image: "image-san-sebastian",
  },
  {
    id: "butter-croissant",
    name: "Butter Croissant",
    category: "dessert",
    description: "Golden, flaky pastry baked until beautifully crisp.",
    price: 16,
    image: "image-croissant",
  },
];

// Local storage helpers and shared formatting utilities. // من ذاكره المتصفح 
const read = (key, fallback = []) => {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const money = (value) => `SAR ${Number(value).toFixed(2).replace(/\.00$/, "")}`; 
const orders = () => read("mhlOrders", []);  //return the saved visitor orders list
  
const escapeHTML = (value) => // securty
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );

// Update the order counter wherever it appears.
function updateCounters() {
  const count = orders().reduce( // for summation
    (sum, item) => sum + Math.max(0, Number(item.quantity) || 0), // ensure quantity not negative
    0,
  );
  $$(".cart-count").forEach((element) => {
    element.textContent = String(count);
    element.setAttribute("aria-label", `${count} items in My Orders`);
  });
}
// Keep loyalty points and progress indicators synchronized.
function updateRewards() {
  const storedPoints = Math.max(0, Number(localStorage.getItem("mhlPoints") || 0),); // not <0
  const points = Math.min(200,Number.isFinite(storedPoints) ? storedPoints : 0,);    // not >200

  if (points !== storedPoints)
    localStorage.setItem("mhlPoints", String(points));
  $$("#rewards-points").forEach(
    (element) => (element.textContent = `${points} / 200 points`), // show points to user
  );
  $$("#rewards-bar").forEach(
    (element) => (element.style.width = `${points / 2}%`),   //show width of bar
  );
  $$(".reward-claim-btn").forEach((button) => {
    button.hidden = points < 200; // 
  });
}
// Build 1 accessible menu card from a catalog product.
function cardMarkup(product) {
  const categoryName =
    product.category === "hot" ? "HOT"
  : product.category === "cold"? "COLD"
  : "DESSERT";
//bult the menu card layout 
  return `<article class="menu-card" data-category="${product.category}" data-product="${product.id}">
    <div class="menu-image ${product.image}" role="img" aria-label="${escapeHTML(product.name)}"><span class="menu-tag">${categoryName}</span></div>
    <div class="menu-info"><div><h3>${escapeHTML(product.name)}</h3><p>${escapeHTML(product.description)}</p></div><strong>${money(product.price)}</strong></div>
    <button class="buy-btn" type="button" data-buy="${product.id}">Buy Now <span aria-hidden="true">＋</span></button>
  </article>`;
}
// Initialize menu rendering and category filtering.
async function initMenu() {
  const grid = $("#menu-grid");
  if (!grid) return;
  const isFullMenu = document.body.dataset.page === "menu";
  let activeFilter = "all"; // THE first  value is "all"
  let refreshInProgress = false;

  const render = () => { // draw the cards of menu
    // Keep the complete catalog in memory,
    //  but render only products the administrator has marked available.
    const availableProducts = products.filter(
      (product) => product.is_active === undefined || product.is_active === true || Number(product.is_active) === 1 || String(product.is_active).toLowerCase() === "yes",
    );
    const matches = availableProducts.filter(
      (product) => activeFilter === "all" || product.category === activeFilter,
    );
    // The homepage picks its featured items first, then fills remaining slots
    // from every other available product returned by the API.
    const homePreview = ["espresso", "cappuccino", "iced-latte", "tiramisu"];
    const preferred = homePreview
      .map((id) => matches.find((product) => product.id === id))
      .filter(Boolean);
    const preferredIds = new Set(preferred.map((product) => product.id));
    const homeProducts = [
      ...preferred,
      ...matches.filter((product) => !preferredIds.has(product.id)),
    ];
    const visible = isFullMenu ? matches : homeProducts.slice(0, 4);
    grid.innerHTML = visible.map(cardMarkup).join("");
    const empty = $("#menu-empty");
    if (empty) empty.hidden = visible.length > 0;
  };

  const refreshProducts = async () => {
    if (refreshInProgress) return;
    refreshInProgress = true;
    try {
      const response = await fetch(`api.php?action=products&_=${Date.now()}`, {
        headers: { Accept: "application/json", "Cache-Control": "no-cache" },
        cache: "no-store",
      });
      const result = await response.json();
      if (response.ok && result.success && Array.isArray(result.products)) {
        const nextProducts = result.products.map((p) => ({ ...p, id: String(p.id), price: Number(p.price), is_active: Number(p.is_active) === 1 || p.is_active === true || String(p.is_active).toLowerCase() === "yes" ? 1 : 0 }));
        products = nextProducts;
        // Always render the refreshed catalog. Availability can change while
        // product IDs remain the same, so comparing IDs alone is insufficient.
        render();
        grid.dataset.initialized = "true";
      }
    } catch (error) {
      console.error("Could not refresh the live menu from MySQL:", error);
    } finally {
      refreshInProgress = false;
    }
  };

  // Initial load and cross-tab/live updates after an admin changes availability.
  await refreshProducts();
  render();
  window.addEventListener("focus", refreshProducts);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshProducts();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === "mhl-product-availability-updated") refreshProducts();
  });
  if ("BroadcastChannel" in window) {
    const menuUpdates = new BroadcastChannel("mhl-menu-updates");
    menuUpdates.addEventListener("message", (event) => {
      if (event.data?.type === "availability-changed" || event.data?.type === "product-deleted") refreshProducts();
    });
  }
  window.setInterval(refreshProducts, 2500);

  $$(".filter-btn").forEach((button) =>
    button.addEventListener("click", () => {
      $$(".filter-btn").forEach((item) =>
        item.classList.toggle("active", item === button),
      );
      activeFilter = button.dataset.filter || "all";
      render();
    }),
  );
}

// Initialize the muted, local brand video.
function initBrandVideo() {
  const video = $("#brand-video"),
    frame = $("#brand-video-frame"),
    play = $("#brand-video-play"),
    error = $("#brand-video-error");
  if (!video || !frame || !play) return;
  video.muted = true;
  video.defaultMuted = true;
  video.volume = 0;
  video.removeAttribute("controls");
  video.addEventListener("volumechange", () => {
    video.muted = true;
    video.volume = 0;
  });
  const showError = () => {
    if (error) {
      error.hidden = false;
      error.textContent =
        "The video could not be played. Make sure the local video file is included in the project.";
    }
  };
  const sync = () =>
    frame.classList.toggle("is-playing", !video.paused && !video.ended);
  const startPlayback = async () => {
    if (error) error.hidden = true;
    video.muted = true;
    video.volume = 0;
    try {
      if (video.readyState === 0) video.load();
      await video.play();
    } catch {
      showError();
    }
  };
  play.addEventListener("click", startPlayback);
  ["play", "playing", "pause", "ended"].forEach((event) =>
    video.addEventListener(event, sync),
  );
  video.addEventListener("error", showError);
  video.addEventListener("canplay", () => {
    if (error) error.hidden = true;
  });
  video.addEventListener("click", () => {
    if (video.paused) startPlayback();
  });
}
// Handle the responsive navigation menu.
function initNav() {
  const toggle = $(".menu-toggle"),
    links = $("#nav-links");
  if (toggle && links)
    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  $$(".nav-links a").forEach((link) =>
    link.addEventListener("click", () => {
      links?.classList.remove("open");
      toggle?.setAttribute("aria-expanded", "false");
    }),
  );
}
// Add the shared back-to-top control to every page.
function initBackToTop() {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "back-to-top";
  button.setAttribute("aria-label", "Back to top");
  button.setAttribute("title", "Back to top");
  button.innerHTML = '<span aria-hidden="true">↑</span>';
  document.body.append(button);
  const update = () =>
    button.classList.toggle("is-visible", window.scrollY > 320);
  window.addEventListener("scroll", update, { passive: true });
  button.addEventListener("click", () =>
    window.scrollTo({ top: 0, behavior: "smooth" }),
  );
  update();
}

// Restore and toggle the saved color theme.
function initTheme() {
  const saved = localStorage.getItem("mhlTheme");
  const theme = saved === "light" ? "light" : "dark";
  document.body.dataset.theme = theme; //
  const updateButtons = () =>     //method to update the button appearance
    $$(".theme-toggle").forEach((button) => {
      const light = document.body.dataset.theme === "light";
      button.innerHTML = `<span class="theme-icon" aria-hidden="true">${light ? "☀" : "☾"}</span>`;
      button.setAttribute(
        "aria-label",
        light ? "Switch to dark mode" : "Switch to light mode",
      );
    });
  updateButtons();
  $$(".theme-toggle").forEach((button) =>
    button.addEventListener("click", () => {
      document.body.dataset.theme =
        document.body.dataset.theme === "light" ? "dark" : "light";
      localStorage.setItem("mhlTheme", document.body.dataset.theme);
      updateButtons();
    }),
  );
}
// Handle product options, price updates, and adding/editing order lines.
function initCustomize() {
  const dialog = $("#customize-dialog"),
    form = $("#customize-form");
  if (!dialog || !form) return;
  let activeProduct = null;
  let editingLineId = null;
  const optionGroups = {
    milk: form.querySelector('[name="milk"]')?.closest("fieldset"),
    sugar: form.querySelector('[name="sugar"]')?.closest("fieldset"),
    size: form.querySelector('[name="size"]')?.closest("fieldset"),
  };
  const quantityField = form.elements.namedItem("quantity");
  const isDessert = (product) => product?.category === "dessert";
  const openCustomizer = (product, existing = null) => {
    if (!product) return;
    activeProduct = product;
    editingLineId = existing?.lineId || null;
    form.reset();
    $("#custom-title").textContent = product.name;
    $("#custom-product-id").value = product.id;
    Object.entries(optionGroups).forEach(([key, group]) => {
      if (group) group.hidden = isDessert(product);
    });
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton)
      submitButton.textContent = editingLineId
        ? "Save Changes"
        : "Add to My Orders";
    if (existing) {
      if (!isDessert(product)) {
        const milk = form.querySelector(
          `[name="milk"][value="${CSS.escape(existing.milk || "Whole milk")}"]`,
        );
        const sugar = form.querySelector(
          `[name="sugar"][value="${CSS.escape(existing.sugar || "Regular")}"]`,
        );
        const size = form.querySelector(
          `[name="size"][value="${Number(existing.size === "Large" ? 4 : 0)}"]`,
        );
        if (milk) milk.checked = true;
        if (sugar) sugar.checked = true;
        if (size) size.checked = true;
      }
      quantityField.value = String(existing.quantity || 1);
    }
    updatePrice();
    dialog.showModal();
  };
  document.addEventListener("click", (event) => {
    const buyButton = event.target.closest("[data-buy]");
    if (buyButton) {
      openCustomizer(
        products.find((product) => product.id === buyButton.dataset.buy),
      );
      return;
    }
    const editButton = event.target.closest("[data-edit-order]");
    if (editButton) {
      const item = orders().find(
        (entry) => entry.lineId === editButton.dataset.editOrder,
      );
      if (item)
        openCustomizer(
          products.find((product) => product.id === item.productId),
          item,
        );
    }
  });
  // Recalculate the displayed item price when size or quantity changes.
  function updatePrice() {
    if (!activeProduct) return;
    const quantity = Math.max(
      1,
      Math.min(20, Number(quantityField.value) || 1),
    );
    const sizeExtra = isDessert(activeProduct)
      ? 0
      : Number(form.elements.namedItem("size").value || 0);
    $("#custom-price").textContent =
      `${money((activeProduct.price + sizeExtra) * quantity)} total`;
  }
  form.addEventListener("input", updatePrice);
  form.addEventListener("change", updatePrice);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!activeProduct) return;
    const data = Object.fromEntries(new FormData(form));
    const quantity = Math.max(1, Math.min(20, Number(data.quantity) || 1));
    const dessert = isDessert(activeProduct);
    const unitPrice =
      activeProduct.price + (dessert ? 0 : Number(data.size || 0));
    const current = orders();
    const updatedItem = {
      lineId:
        editingLineId ||
        globalThis.crypto?.randomUUID?.() ||
        `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      productId: activeProduct.id,
      name: activeProduct.name,
      price: unitPrice,
      quantity,
      ...(dessert
        ? { size: "—", milk: "", sugar: "" }
        : {
            milk: data.milk || "Whole milk",
            sugar: data.sugar || "Regular",
            size: Number(data.size) ? "Large" : "Regular",
          }),
    };
    if (editingLineId) {
      const index = current.findIndex((item) => item.lineId === editingLineId);
      if (index !== -1) current[index] = updatedItem;
    } else current.push(updatedItem);
    write("mhlOrders", current);
    updateCounters();
    dialog.close();
    if (document.body.dataset.page === "orders") {
      const ordersList = $("#orders-list");
      if (ordersList) {
        // The page renderer is initialized below; a storage event is unnecessary.
        window.dispatchEvent(new CustomEvent("mhl:orders-updated"));
      }
    } else window.location.href = "orders.html";
  });
  $(".dialog-close button", dialog)?.addEventListener("click", () =>
    dialog.close(),
  );
}
// Render the current order and handle order confirmation.
function initOrders() {
  const list = $("#orders-list");
  if (!list) return;
  const render = () => {
    const data = orders();
    list.innerHTML = "";
    if (!data.length)
      list.innerHTML =
        '<div class="empty-orders"><div>Your order list is empty. <a href="index.html#menu">Explore the menu</a> to add your favorites.</div><span id="order-status-indicator" class="status-indicator status-under-empty" role="status" aria-live="polite" hidden></span></div>';
    data.forEach((item) => {
      const row = document.createElement("article");
      row.className = "order-item";
      const details = document.createElement("div");
      const product = products.find((entry) => entry.id === item.productId);
      const options =
        product?.category === "dessert"
          ? "Dessert"
          : `${escapeHTML(item.size || "Regular")} · ${escapeHTML(item.milk || "Whole milk")} · ${escapeHTML(item.sugar || "Regular")} sugar`;
      details.innerHTML = `<h3>${escapeHTML(item.name)}</h3><p>${options}</p><small>Quantity: ${Number(item.quantity) || 1}</small>`;
      const price = document.createElement("strong");
      price.textContent = money(Number(item.price) * Number(item.quantity));
      const actions = document.createElement("div");
      actions.className = "order-actions";
      const edit = document.createElement("button");
      edit.className = "icon-action edit-btn";
      edit.type = "button";
      edit.dataset.editOrder = item.lineId;
      edit.setAttribute("aria-label", `Update ${item.name}`);
      edit.title = "Update item";
      edit.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg>';
      const remove = document.createElement("button");
      remove.className = "icon-action delete-btn";
      remove.type = "button";
      remove.setAttribute("aria-label", `Remove ${item.name}`);
      remove.title = "Remove item";
      remove.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg>';
      remove.addEventListener("click", () => {
        write(
          "mhlOrders",
          orders().filter((entry) => entry.lineId !== item.lineId),
        );
        render();
      });
      actions.append(edit, remove);
      row.append(details, price, actions);
      list.append(row);
    });
    $("#order-total").textContent = money(
      data.reduce(
        (sum, item) => sum + Number(item.price) * Number(item.quantity),
        0,
      ),
    );
    updateCounters();
  };
  render();
  window.addEventListener("mhl:orders-updated", render);
  const phoneDialog = $("#phone-dialog"),
    phoneForm = $("#phone-form"),
    phoneInput = $("#customer-phone");
  const openPhoneDialog = () => {
    const data = orders(),
      message = $("#order-message");
    if (!data.length) {
      message.textContent = "Add at least one item before confirming.";
      return;
    }
    $("#phone-error").textContent = "";
    phoneForm?.reset();
    phoneDialog?.showModal();
    phoneInput?.focus();
  };
  $("#confirm-order")?.addEventListener("click", openPhoneDialog);
  $(".phone-dialog-close")?.addEventListener("click", () =>
    phoneDialog?.close(),
  );
  $("#order-success-close")?.addEventListener("click", () =>
    $("#order-success-dialog")?.close(),
  );
  phoneForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const normalized = String(phoneInput.value || "").replace(/\D/g, "");
    const customerName = String($("#customer-name")?.value || "").trim();
    if (customerName.length < 2 || !/^\d{8}$/.test(normalized)) {
      $("#phone-error").textContent = "Please check your details and try again.";
      (!customerName ? $("#customer-name") : phoneInput)?.focus();
      return;
    }
    const data = orders();
    if (!data.length) { phoneDialog.close(); return; }
    const items = data.map((item) => ({ productId: item.productId, quantity: Number(item.quantity), milk: item.milk || "Whole milk", sugar: item.sugar || "Regular", size: item.size || "Regular" }));
    const submitButton = phoneForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    try {
      const response = await fetch("api.php?action=create-order", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ name: customerName, phone: normalized, items }) });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Could not save your order.");
      localStorage.setItem("mhlLastOrderToken", result.order.token);
      localStorage.setItem("mhlLastOrderNumber", result.order.number);
      write("mhlOrders", []);
      phoneDialog.close();
      $("#order-message").textContent = "";
      render();
      updateRewards();
      await refreshOrderStatus();
      $("#order-success-title").textContent = `Order ${result.order.number} received`;
      $("#order-success-dialog .order-success-content > p:not(.section-kicker)").textContent = "Your order is now Pending. The café team will update its status after reviewing it.";
      $("#order-success-dialog")?.showModal();
    } catch (error) {
      $("#phone-error").textContent = error.message;
    } finally { submitButton.disabled = false; }
  });}
// Validate and save table reservations using Saudi local time.
function initBooking() {
  const form = $("#booking-form");
  if (!form) return;
  const date = $("#booking-date"),
    time = $("#booking-time");
  const bookingPhone = form.elements.namedItem("phone");
  const saudiDate = () => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Riyadh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const values = Object.fromEntries(
      parts.map((part) => [part.type, part.value]),
    );
    return `${values.year}-${values.month}-${values.day}`;
  };
  const saudiTime = () =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Riyadh",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date());
  const today = saudiDate();
  date.min = today;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form)),
      message = $("#booking-message");
    if (!/^\d{8}$/.test(data.phone)) {
      message.textContent =
        "Enter exactly 8 digits.";
      bookingPhone?.focus();
      return;
    }
    if (data.date < today) {
      message.textContent = "Please choose today or a future date.";
      return;
    }
    if (
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.time) ||
      data.time < "09:00" ||
      data.time > "23:00"
    ) {
      message.textContent = "Choose a time between 9:00 AM and 11:00 PM.";
      return;
    }
    if (data.date === today && data.time <= saudiTime()) {
      message.textContent = "Please choose a future time.";
      return;
    }
    try {
      const response = await fetch("api.php?action=create-booking", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ ...data, phone: data.phone }) });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Could not save your reservation.");
      message.textContent = "";
      const successDialog = $("#booking-success-dialog");
      const codeOutput = $("#booking-code-value");
      if (codeOutput) codeOutput.textContent = result.booking.code;
      if (successDialog?.showModal) successDialog.showModal();
      form.reset();
      if (bookingPhone) bookingPhone.value = "";
      date.min = today;
    } catch (error) { message.textContent = error.message; }
  });
}


// Read the latest order status from the database using its private tracking token.
async function refreshOrderStatus() {
  const indicator = $("#order-status-indicator");
  const token = localStorage.getItem("mhlLastOrderToken");
  if (!token) return;
  try {
    const response = await fetch(`api.php?action=order-status&token=${encodeURIComponent(token)}`, { cache: "no-store" });
    const result = await response.json();
    if (!response.ok || !result.success) return;
    const seenKey = `mhlCompletedSeen_${token}`;
    if (indicator) {
      if (result.order.status === "Completed") {
        if (!localStorage.getItem(seenKey)) {
          indicator.textContent = "Complete";
          indicator.dataset.status = "completed";
          indicator.hidden = false;
          // Mark it as seen only after it has actually been placed visibly in the page.
          localStorage.setItem(seenKey, "1");
        } else {
          indicator.hidden = true;
        }
      } else if (result.order.status === "Pending") {
        indicator.textContent = "Pending";
        indicator.dataset.status = "pending";
        indicator.hidden = false;
      } else if (result.order.status === "Rejected") {
        indicator.textContent = "Rejected";
        indicator.dataset.status = "rejected";
        indicator.hidden = false;
      }
    }
    if (result.order.points_balance !== undefined) {
      localStorage.setItem("mhlPoints", String(result.order.points_balance));
      updateRewards();
    }
  } catch (error) { console.error("Could not refresh order status:", error); }
}
function initStatusIndicators() {
  refreshOrderStatus();
  window.setInterval(refreshOrderStatus, 15000);
}

// Export the booking confirmation dialog as an image.
function initBookingScreenshot() {
  const button = $("#booking-screenshot");
  if (!button) return;
  button.addEventListener("click", async () => {
    const target = $("#booking-success-dialog .dialog-content");
    if (!target) return;
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    try {
      if (typeof html2canvas !== "function")
        throw new Error("Screenshot library unavailable");
      const canvas = await html2canvas(target, {
        backgroundColor:
          getComputedStyle(target).backgroundColor === "rgba(0, 0, 0, 0)"
            ? "#191714"
            : null,
        scale: 2,
      });
      const link = document.createElement("a");
      link.download = `MHL-Booking-${$("#booking-code-value")?.textContent || "confirmation"}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch {
      alert(
        "Could not save the booking screenshot. Please try again or take a regular screenshot.",
      );
    } finally {
      button.disabled = false;
      button.removeAttribute("aria-busy");
    }
  });
}

// Reward claim: fetch the customer identity from MySQL, submit a claim, and export proof.
function initRewardClaim() {
  const dialog = $("#reward-dialog");
  if (!dialog) return;
  const claimButton = $("#reward-dialog-get");
  const downloadButton = $("#reward-dialog-download");
  const token = () => localStorage.getItem("mhlLastOrderToken") || "";
  const loadRewardInfo = async () => {
    const currentToken = token();
    if (!currentToken) throw new Error("Place an order with your registered phone number to view your reward details.");
    const response = await fetch(`api.php?action=reward-info&token=${encodeURIComponent(currentToken)}`, {cache:"no-store"});
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || "Could not load reward details.");
    $("#reward-customer-name").textContent = result.customer.name;
    $("#reward-customer-phone").textContent = result.customer.phone;
    $("#reward-customer-points").textContent = `${result.customer.points} Points`;
    if (result.claim) {
      claimButton.disabled = true;
      claimButton.textContent = "Request Sent";
      $("#reward-request-note").textContent = "Your reward request is waiting for the café team to verify and approve it.";
    } else {
      claimButton.disabled = false;
      claimButton.textContent = "Get Reward";
      $("#reward-request-note").textContent = "Show this confirmation to the café team. Your points will reset only after the team confirms that the free drink was given.";
    }
  };
  $$(".reward-claim-btn").forEach(button => button.addEventListener("click", async () => {
    const points = Math.max(0, Number(localStorage.getItem("mhlPoints") || 0));
    if (points < 200) return;
    try { await loadRewardInfo(); dialog.showModal(); }
    catch(error) { alert(error.message); }
  }));
  claimButton?.addEventListener("click", async () => {
    claimButton.disabled = true;
    try {
      const response = await fetch("api.php?action=reward-claim", {method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({token:token()})});
      const result = await response.json();
      if(!response.ok || !result.success) throw new Error(result.message || "Could not send reward request.");
      $("#reward-request-note").textContent = result.message + " The café team will verify delivery before resetting your points.";
      claimButton.textContent = "Request Sent";
    } catch(error) { alert(error.message); claimButton.disabled = false; }
  });
  downloadButton?.addEventListener("click", async () => {
    const target = $("#reward-dialog .dialog-content");
    if (!target) return;
    downloadButton.disabled = true;
    try {
      if (typeof html2canvas !== "function") throw new Error("Screenshot library unavailable");
      const canvas = await html2canvas(target, {backgroundColor:"#191714",scale:2,ignoreElements:element=>element.hasAttribute("data-html2canvas-ignore")});
      const link = document.createElement("a");
      link.download = `MHL-Reward-${($("#reward-customer-phone")?.textContent || "confirmation").replace(/[^0-9+]/g, "")}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch(error) { alert("Could not download the reward image. Please try again."); }
    finally { downloadButton.disabled = false; }
  });
  $("#reward-dialog-close")?.addEventListener("click", () => dialog.close());
  $(".dialog-close button", dialog)?.addEventListener("click", () => dialog.close());
}
// Manage the booking success dialog.
function initBookingSuccess() {
  const dialog = $("#booking-success-dialog");
  if (!dialog) return;
  $("#booking-success-close")?.addEventListener("click", () => dialog.close());
  $(".dialog-close button", dialog)?.addEventListener("click", () =>
    dialog?.close(),
  );
}
// Save customer reviews to MySQL and display database-backed reviews.
function initReviews() {
  const toggle = $("#review-toggle"), form = $("#review-form");
  const grid = $("#reviews-grid");
  const addReviewCard = (data) => {
    if (!grid) return;
    const rating = Math.max(1, Math.min(5, Number(data.rating)));
    const article = document.createElement("article");
    article.className = "review-card";
    article.innerHTML = `<div class="stars">${"★".repeat(rating)}${"☆".repeat(5-rating)}</div><p>“${escapeHTML(data.review)}”</p><div class="review-author"><span class="avatar">${escapeHTML(String(data.reviewer || "G").trim()[0].toUpperCase())}</span><div><strong>${escapeHTML(data.reviewer)}</strong><small>Guest review</small></div></div>`;
    grid.prepend(article);
  };
  if (grid) fetch("api.php?action=reviews", {cache:"no-store"}).then(r=>r.json()).then(result=>{
    if(result.success) result.reviews.slice().reverse().forEach(addReviewCard);
  }).catch(error=>console.error("Could not load customer reviews:",error));
  if (!toggle || !form) return;
  toggle.addEventListener("click", () => {
    const hidden = form.classList.toggle("hidden");
    toggle.setAttribute("aria-expanded", String(!hidden));
    toggle.textContent = hidden ? "+ Leave a review" : "− Close review form";
  });
  $("#review-success-close")?.addEventListener("click", () => $("#review-success-dialog")?.close());
  $(".dialog-close button", $("#review-success-dialog"))?.addEventListener("click", () => $("#review-success-dialog")?.close());
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      const response = await fetch("api.php?action=create-review", {method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify(data)});
      const result = await response.json();
      if(!response.ok || !result.success) throw new Error(result.message || "Could not save your review.");
      addReviewCard(data);
      $("#review-success-dialog")?.showModal();
      form.reset();
    } catch(error) { alert(error.message); }
    finally { submit.disabled = false; }
  });
}

// Application startup: initialize shared navigation, theme, menu, dialogs, and page features.
initNav();
initTheme();
initBackToTop();
initBrandVideo();
initMenu();
initCustomize();
initOrders();
initBooking();
initBookingSuccess();
initBookingScreenshot();
initStatusIndicators();
initRewardClaim();
initReviews();
updateCounters();
updateRewards();

// Footer utility: display the current year automatically.
const year = $("#year");
if (year) year.textContent = new Date().getFullYear();
