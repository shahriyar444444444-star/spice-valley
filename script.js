






const sb = window.supabaseClient;

/* ============ SETTINGS ============ */
const DELIVERY_CHARGE = 60;
const FREE_DELIVERY_ABOVE = 1000;

/* ============ PRODUCTS ============ */
let products = [];

/* ============ STATE ============ */
let cart = JSON.parse(localStorage.getItem("sv_cart") || "[]");
const selected = {};
let directOrder = null;
let currentUser = JSON.parse(localStorage.getItem("sv_user") || "null");
let authMode = "login";

const $ = (id) => document.getElementById(id);
const money = (n) => "৳" + n.toLocaleString("en-US");

/* ============ RENDER PRODUCTS ============ */
function renderProducts() {
  const grid = $("productGrid");
  if (!grid) return;

  if (!products.length) {
    grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:#8a7a6e;">এখনো কোনো প্রোডাক্ট যোগ করা হয়নি।</p>`;
    return;
  }

  grid.innerHTML = products.map(p => {
    selected[p.id] = 0;

    const baseName = (p.img || "").replace(/\.(jpeg|jpg|png)$/i, "");
    const fallbackChain = `this.dataset.step=(+this.dataset.step||0)+1;
      if(this.dataset.step===1){this.src='${baseName}.jpeg';}
      else if(this.dataset.step===2){this.src='${baseName}.jpg';}
      else if(this.dataset.step===3){this.src='${baseName}.png';}
      else{this.style.display='none';}`;

    return `
    <div class="card" data-id="${p.id}">
      <div class="card-img" style="background:${p.color || '#3a1f14'}">
        <span class="ph">${p.bn}</span>
        <span class="tag">${p.tag || 'New'}</span>
        <img src="${p.img || ''}" alt="${p.name}"
             onload="this.parentElement.classList.add('has-img')"
             onerror="${fallbackChain}">
      </div>
      <div class="card-body">
        <h3>${p.name}</h3>
        <div class="bn">${p.bn}</div>
        <p>${p.desc || ''}</p>
        <div class="sizes">
          ${(p.sizes || []).map((s, i) =>
            `<button type="button" class="size ${i === 0 ? "active" : ""}" data-i="${i}">${s.label}</button>`).join("")}
        </div>
        <div class="price-row">
          <span class="price">${money(p.sizes?.[0]?.price || 0)}</span>
        </div>
        <div class="action-row">
          <button type="button" class="add-btn">Add to Cart</button>
          <button type="button" class="order-now-btn">Order Now</button>
        </div>
        <div class="details-hint">🔍 বিস্তারিত দেখতে কার্ডে ক্লিক করুন</div>
      </div>
    </div>`;
  }).join("");

  grid.querySelectorAll(".card-img img").forEach(img => {
    if (img.complete && img.naturalWidth > 0) {
      img.parentElement.classList.add("has-img");
    }
  });
}

/* ============ PRODUCT DETAILS MODAL ============ */
let modalProduct = null;
let modalSizeIndex = 0;
let modalQty = 1;

function openProductModal(p) {
  modalProduct = p;
  modalSizeIndex = selected[p.id] || 0;
  modalQty = 1;

  const s = p.sizes[modalSizeIndex];
  const baseName = (p.img || "").replace(/\.(jpeg|jpg|png)$/i, "");
  const fallbackChain = `this.dataset.step=(+this.dataset.step||0)+1;
    if(this.dataset.step===1){this.src='${baseName}.jpeg';}
    else if(this.dataset.step===2){this.src='${baseName}.jpg';}
    else if(this.dataset.step===3){this.src='${baseName}.png';}
    else{this.style.display='none';}`;

  $("productModalContent").innerHTML = `
    <div class="pm-grid">
      <div class="pm-left">
        <div class="pm-img-wrap" style="background:${p.color || '#3a1f14'}">
          <span class="pm-ph">${p.bn}</span>
          <span class="tag">${p.tag || 'New'}</span>
          <img src="${p.img || ''}" alt="${p.name}"
               onload="this.parentElement.classList.add('has-img')"
               onerror="${fallbackChain}">
        </div>
      </div>

      <div class="pm-right">
        <h2>${p.name}</h2>
        <div class="pm-bn">${p.bn}</div>
        <div class="pm-price" id="pmPrice">${money(s.price)}</div>

        <div class="pm-field">
          <label>পরিমাণ / সাইজ:</label>
          <div class="sizes pm-sizes">
            ${p.sizes.map((sz, i) =>
              `<button type="button" class="size ${i === modalSizeIndex ? "active" : ""}" data-i="${i}">${sz.label}</button>`).join("")}
          </div>
        </div>

        <div class="pm-field pm-qty-row">
          <label>কোয়ান্টিটি:</label>
          <div class="pm-qty">
            <button type="button" id="pmMinus">−</button>
            <span id="pmQtyNum">1</span>
            <button type="button" id="pmPlus">+</button>
          </div>
        </div>

        <div class="pm-buttons">
          <button type="button" class="btn pm-cart-btn" id="pmAddCart">🛒 Add to Cart</button>
          <button type="button" class="btn pm-buy-btn" id="pmOrderNow">⚡ Order Now</button>
        </div>

        <div class="pm-total-line">মোট: <strong id="pmTotal">${money(s.price * modalQty)}</strong></div>
      </div>
    </div>

    <div class="pm-extra">
      ${p.details ? `
      <div class="pm-section">
        <h3>প্রোডাক্ট ডিটেইলস</h3>
        <p>${p.details}</p>
      </div>` : ''}

      ${p.benefits?.length ? `
      <div class="pm-section">
        <h3>উপকারিতা (Benefits)</h3>
        <ul>
          ${p.benefits.map(b => `<li>${b}</li>`).join("")}
        </ul>
      </div>` : ''}

      ${p.why?.length ? `
      <div class="pm-section">
        <h3> কেন আমাদের থেকে নেবেন?</h3>
        <ul>
          ${p.why.map(w => `<li>${w}</li>`).join("")}
        </ul>
      </div>` : ''}
    </div>
  `;

  const content = $("productModalContent");

  content.querySelectorAll(".pm-sizes .size").forEach(btn => {
    btn.addEventListener("click", () => {
      modalSizeIndex = +btn.dataset.i;
      content.querySelectorAll(".pm-sizes .size").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      const newPrice = modalProduct.sizes[modalSizeIndex].price;
      $("pmPrice").textContent = money(newPrice);
      $("pmTotal").textContent = money(newPrice * modalQty);
    });
  });

  $("pmMinus").addEventListener("click", () => {
    modalQty = Math.max(1, modalQty - 1);
    $("pmQtyNum").textContent = modalQty;
    $("pmTotal").textContent = money(modalProduct.sizes[modalSizeIndex].price * modalQty);
  });

  $("pmPlus").addEventListener("click", () => {
    modalQty++;
    $("pmQtyNum").textContent = modalQty;
    $("pmTotal").textContent = money(modalProduct.sizes[modalSizeIndex].price * modalQty);
  });

  $("pmAddCart").addEventListener("click", () => {
    addToCart(modalProduct, modalSizeIndex, modalQty);
    closeProductModal();
  });

  $("pmOrderNow").addEventListener("click", () => {
    closeProductModal();
    orderNow(modalProduct, modalSizeIndex, modalQty);
  });

  $("productModal").classList.add("show");
  document.body.style.overflow = "hidden";
}

function closeProductModal() {
  $("productModal").classList.remove("show");
  document.body.style.overflow = "";
  modalProduct = null;
}

$("closeProductModal")?.addEventListener("click", closeProductModal);
$("productModal")?.addEventListener("click", (e) => {
  if (e.target.id === "productModal") closeProductModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("productModal")?.classList.contains("show")) {
    closeProductModal();
  }
});

/* ============ PRODUCT GRID CLICK ============ */
$("productGrid")?.addEventListener("click", (e) => {
  const card = e.target.closest(".card");
  if (!card) return;
  const p = products.find(x => x.id === card.dataset.id);
  if (!p) return;

  const sizeBtn = e.target.closest(".size");
  if (sizeBtn) {
    selected[p.id] = +sizeBtn.dataset.i;
    card.querySelectorAll(".size").forEach(b => b.classList.remove("active"));
    sizeBtn.classList.add("active");
    card.querySelector(".price").textContent = money(p.sizes[selected[p.id]].price);
    return;
  }

  if (e.target.closest(".add-btn")) {
    addToCart(p, selected[p.id]);
    return;
  }

  if (e.target.closest(".order-now-btn")) {
    orderNow(p, selected[p.id]);
    return;
  }

  openProductModal(p);
});

/* ============ CART ============ */
function saveCart() {
  localStorage.setItem("sv_cart", JSON.stringify(cart));
}

function addToCart(p, sizeIndex, qty = 1) {
  const s = p.sizes[sizeIndex];
  const key = p.id + "-" + s.label;
  const found = cart.find(i => i.key === key);
  if (found) found.qty += qty;
  else cart.push({ key, name: p.name, bn: p.bn, size: s.label, price: s.price, qty });
  saveCart();
  renderCart();
  showToast(`${p.bn} (${s.label}) × ${qty} কার্টে যোগ হয়েছে ✔`);
}

function calcCartTotals() {
  const sub = cart.reduce((t, i) => t + i.price * i.qty, 0);
  const del = sub === 0 ? 0 : (sub >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_CHARGE);
  return { sub, del, total: sub + del };
}

function calcDirectTotals() {
  if (!directOrder) return { sub: 0, del: 0, total: 0 };
  const sub = directOrder.price * directOrder.qty;
  const del = sub >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_CHARGE;
  return { sub, del, total: sub + del };
}

function renderCart() {
  const box = $("cartItems");
  if (!box) return;

  if (cart.length === 0) {
    box.innerHTML = `<p class="empty">আপনার কার্ট খালি 🛒<br>কিছু মশলা যোগ করুন!</p>`;
  } else {
    box.innerHTML = cart.map(i => `
      <div class="item">
        <div>
          <h4>${i.bn}</h4>
          <small>${i.name} • ${i.size}</small>
          <div class="qty">
            <button type="button" data-act="minus" data-key="${i.key}">−</button>
            <span class="qty-num">${i.qty}</span>
            <button type="button" data-act="plus" data-key="${i.key}">+</button>
          </div>
        </div>
        <div class="item-right">
          <strong>${money(i.price * i.qty)}</strong>
          <button type="button" class="remove" data-act="remove" data-key="${i.key}">মুছুন</button>
        </div>
      </div>`).join("");
  }

  const t = calcCartTotals();
  $("subTotal").textContent = money(t.sub);
  $("delivery").textContent = t.del === 0 && t.sub > 0 ? "ফ্রি" : money(t.del);
  $("grandTotal").textContent = money(t.total);
  $("cartCount").textContent = cart.reduce((n, i) => n + i.qty, 0);
  $("freeNote").textContent = t.sub > 0 && t.sub < FREE_DELIVERY_ABOVE
    ? `আর ${money(FREE_DELIVERY_ABOVE - t.sub)} কিনলে ডেলিভারি ফ্রি!`
    : (t.sub >= FREE_DELIVERY_ABOVE ? "🎉 আপনি ফ্রি ডেলিভারি পাচ্ছেন!" : "");
}

$("cartItems")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  e.preventDefault();

  const act = btn.dataset.act;
  const key = btn.dataset.key;
  const item = cart.find(i => i.key === key);
  if (!item) return;

  if (act === "plus") item.qty++;
  if (act === "minus") item.qty = Math.max(1, item.qty - 1);
  if (act === "remove") cart = cart.filter(i => i.key !== key);

  saveCart();
  renderCart();
});

/* ============ DRAWER / CHECKOUT MODAL ============ */
const openDrawer = () => { $("drawer").classList.add("show"); $("overlay").classList.add("show"); };
const closeDrawer = () => { $("drawer").classList.remove("show"); $("overlay").classList.remove("show"); };
$("openCart")?.addEventListener("click", openDrawer);
$("closeCart")?.addEventListener("click", closeDrawer);
$("overlay")?.addEventListener("click", closeDrawer);

function autofillCheckout() {
  if (!currentUser) return;
  if ($("name")) $("name").value = currentUser.name || "";
  if ($("phone")) $("phone").value = currentUser.phone || "";
  if ($("address")) $("address").value = currentUser.address || "";

  if (currentUser.district) {
    if ($("districtSearch")) $("districtSearch").value = currentUser.district;
    if ($("district")) $("district").value = currentUser.district;
  }
}

function openCheckoutModal(total) {
  $("formView").hidden = false;
  $("successView").hidden = true;
  $("formTotal").textContent = money(total);
  $("modal").classList.add("show");
  autofillCheckout();
}

function orderNow(p, sizeIndex, qty = 1) {
  const s = p.sizes[sizeIndex];
  directOrder = {
    key: p.id + "-" + s.label,
    name: p.name,
    bn: p.bn,
    size: s.label,
    price: s.price,
    qty
  };
  const t = calcDirectTotals();
  openCheckoutModal(t.total);
}

$("checkoutBtn")?.addEventListener("click", () => {
  if (cart.length === 0) return showToast("আগে কার্টে কিছু যোগ করুন");
  directOrder = null;
  closeDrawer();
  openCheckoutModal(calcCartTotals().total);
});

$("closeModal")?.addEventListener("click", () => {
  $("modal").classList.remove("show");
  directOrder = null;
});

$("doneBtn")?.addEventListener("click", () => {
  $("modal").classList.remove("show");
  directOrder = null;
});

/* ============ ORDER SUBMIT (DIRECT SUPABASE + OTP) ============ */
$("orderForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("placeBtn");
  btn.disabled = true;
  btn.textContent = "অর্ডার হচ্ছে...";

  const t = directOrder ? calcDirectTotals() : calcCartTotals();
  const orderId = "SV" + Date.now().toString().slice(-7);
  const items = directOrder ? [directOrder] : cart;

  // ৬ সংখ্যার র‍্যান্ডম OTP
  const otp = String(Math.floor(100000 + Math.random() * 900000));

  const orderData = {
    order_id: orderId,
    date: new Date().toLocaleString("en-GB"),
    name: $("name").value.trim(),
    phone: $("phone").value.trim(),
    district: $("district").value,
    address: $("address").value.trim(),
    note: $("note").value.trim(),
    items: items.map(i => `${i.name} ${i.size} x${i.qty}`).join(", "),
    subtotal: t.sub,
    delivery: t.del,
    total: t.total,
    payment: "Cash on Delivery",
    status: "New",
    otp: otp
  };

  try {
    const { error: orderErr } = await sb.from("orders").insert([orderData]);
    if (orderErr) throw orderErr;

        // কাস্টমার আগে আছে কিনা চেক
    const { data: cust } = await sb
      .from("customers")
      .select("total_orders, total_spent")
      .eq("phone", orderData.phone)
      .maybeSingle();

    const newOrders = (cust?.total_orders || 0) + 1;
    const newSpent = Number(cust?.total_spent || 0) + Number(orderData.total);

    // upsert: না থাকলে insert, থাকলে update
    const { error: custErr } = await sb.from("customers").upsert({
      phone: orderData.phone,
      name: orderData.name,
      district: orderData.district,
      address: orderData.address,
      total_orders: newOrders,
      total_spent: newSpent,
      last_order_date: orderData.date,
      last_order_id: orderId
    }, { onConflict: "phone" });

    if (custErr) throw custErr;





    $("orderIdShow").textContent = orderId;
    $("formView").hidden = true;
    $("successView").hidden = false;

    if (!directOrder) {
      cart = [];
      saveCart();
      renderCart();
    }
    $("orderForm").reset();
    if ($("districtSearch")) $("districtSearch").value = "";
    if ($("district")) $("district").value = "";
  } catch (err) {
    console.error("Order error:", err);
    showToast("সমস্যা হয়েছে: " + (err.message || "আবার চেষ্টা করুন"));
  }
  btn.disabled = false;
  btn.textContent = "অর্ডার করুন";
});

/* ============ DISTRICT SEARCH (৬৪ জেলা) ============ */
const districts = [
  "Bagerhat", "Bandarban", "Barguna", "Barishal", "Bhola", "Bogura",
  "Brahmanbaria", "Chandpur", "Chapainawabganj", "Chattogram", "Chuadanga",
  "Cox's Bazar", "Cumilla", "Dhaka", "Dinajpur", "Faridpur", "Feni",
  "Gaibandha", "Gazipur", "Gopalganj", "Habiganj", "Jamalpur", "Jashore",
  "Jhalokati", "Jhenaidah", "Joypurhat", "Khagrachhari", "Khulna", "Kishoreganj",
  "Kurigram", "Kushtia", "Lakshmipur", "Lalmonirhat", "Madaripur", "Magura",
  "Manikganj", "Meherpur", "Moulvibazar", "Munshiganj", "Mymensingh", "Naogaon",
  "Narail", "Narayanganj", "Narsingdi", "Natore", "Netrokona", "Nilphamari",
  "Noakhali", "Pabna", "Panchagarh", "Patuakhali", "Pirojpur", "Rajbari",
  "Rajshahi", "Rangamati", "Rangpur", "Satkhira", "Shariatpur", "Sherpur",
  "Sirajganj", "Sunamganj", "Sylhet", "Tangail", "Thakurgaon"
];

function setupDistrictSearch(wrapId, searchId, listId, hiddenId) {
  const wrap = $(wrapId);
  const search = $(searchId);
  const list = $(listId);
  const hidden = $(hiddenId);
  if (!wrap || !search || !list || !hidden) return;

  let current = hidden.value || "";
  let isOpen = false;

  // Capital/small যেকোনোভাবে লেখা জেলাকে আসল নামে বদলায়
  function normalizeDistrict(val) {
    if (!val) return "";
    const q = val.trim().toLowerCase();
    const exact = districts.find(d => d.toLowerCase() === q);
    if (exact) return exact;
    const matches = districts.filter(d => d.toLowerCase().includes(q));
    return matches.length === 1 ? matches[0] : "";
  }

  function render(filter = "") {
    const q = filter.trim().toLowerCase();
    const matches = districts.filter(d => d.toLowerCase().includes(q));
    if (matches.length === 0) {
      list.innerHTML = `<div class="no-result">কোনো জেলা পাওয়া যায়নি</div>`;
      return;
    }
    list.innerHTML = matches.map(d =>
      `<div data-value="${d}" class="${d === current ? "active" : ""}">${d}</div>`
    ).join("");
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    list.classList.add("show");
    render(search.value === hidden.value ? "" : search.value);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    list.classList.remove("show");
  }

  function selectDistrict(val) {
    current = val;
    search.value = val;
    hidden.value = val;
    close();
    search.blur();
  }

  search.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!isOpen) open();
  });

  search.addEventListener("focus", () => {
    if (!isOpen) open();
  });

  search.addEventListener("input", () => {
    const val = search.value;
    hidden.value = "";
    current = "";

    // ক্যাপিটালে লিখলেও জেলা মিলে গেলে সাথে সাথে সেট হয়ে যাবে
    const exact = normalizeDistrict(val);
    if (exact) {
      hidden.value = exact;
      current = exact;
    }

    if (!isOpen) open();
    render(val);
  });

  // ইনপুট থেকে বের হলে বা Enter চাপলে অটো সিলেক্ট/বন্ধ
  search.addEventListener("blur", () => {
    setTimeout(() => {
      if (!isOpen) return;
      const matched = normalizeDistrict(search.value);
      if (matched) selectDistrict(matched);
      else if (hidden.value) search.value = hidden.value;
      else close();
    }, 150);
  });

  search.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      close();
    } else if (e.key === "Enter") {
      e.preventDefault();
      const matched = normalizeDistrict(search.value);
      if (matched) selectDistrict(matched);
      else close();
    }
  });

  // জেলার ওপর ট্যাপ/ক্লিক করলেই সাথে সাথে সিলেক্ট ও লিস্ট বন্ধ
  const pickItem = (e) => {
    if (!isOpen) return;
    const item = e.target.closest("[data-value]");
    if (!item) return;
    e.preventDefault();
    e.stopPropagation();
    selectDistrict(item.dataset.value);
  };

  list.addEventListener("mousedown", pickItem);
  list.addEventListener("touchstart", pickItem, { passive: false });
  list.addEventListener("click", pickItem);

  // বাইরে ক্লিক/ট্যাপ করলেও বন্ধ হবে
  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target)) close();
  });

  document.addEventListener("touchstart", (e) => {
    if (!wrap.contains(e.target)) close();
  }, { passive: true });
}

/* ============ USER ACCOUNT SYSTEM ============ */
function updateAccountBtn() {
  const btn = $("accountBtn");
  if (!btn) return;
  if (currentUser) {
    const firstName = (currentUser.name || "User").split(" ")[0];
    btn.innerHTML = `👤 ${firstName}`;
  } else {
    btn.innerHTML = `👤 Login`;
  }
}

function renderAccountView() {
  if (currentUser) {
    $("authView").hidden = true;
    $("profileView").hidden = false;
    $("profName").textContent = currentUser.name || "-";
    $("profPhone").textContent = currentUser.phone || "-";
    $("profDistrict").textContent = currentUser.district || "-";
    $("profAddress").textContent = currentUser.address || "-";
  } else {
    $("authView").hidden = false;
    $("profileView").hidden = true;
  }
}

$("accountBtn")?.addEventListener("click", () => {
  renderAccountView();
  if ($("authMsg")) $("authMsg").textContent = "";
  $("accountModal").classList.add("show");
  if (currentUser) loadMyOrders();
});

$("closeAccountModal")?.addEventListener("click", () => {
  $("accountModal").classList.remove("show");
});

$("accountModal")?.addEventListener("click", (e) => {
  if (e.target.id === "accountModal") $("accountModal").classList.remove("show");
});

$("tabLogin")?.addEventListener("click", () => {
  authMode = "login";
  $("tabLogin").classList.add("active");
  $("tabRegister").classList.remove("active");
  $("registerFields").hidden = true;
  $("authTitle").textContent = "লগইন করুন";
  $("authSubmitBtn").textContent = "লগইন করুন";
  if ($("authMsg")) $("authMsg").textContent = "";
});

$("tabRegister")?.addEventListener("click", () => {
  authMode = "register";
  $("tabRegister").classList.add("active");
  $("tabLogin").classList.remove("active");
  $("registerFields").hidden = false;
  $("authTitle").textContent = "নতুন অ্যাকাউন্ট খুলুন";
  $("authSubmitBtn").textContent = "রেজিস্টার করুন";
  if ($("authMsg")) $("authMsg").textContent = "";
});

/* ============ AUTH SUBMIT ============ */
$("authForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const phone = $("authPhone").value.trim();
  const password = $("authPassword").value;
  const btn = $("authSubmitBtn");
  btn.disabled = true;
  $("authMsg").textContent = "অপেক্ষা করুন...";

  try {
    if (authMode === "register") {
      const district = $("authDistrict").value;
      const name = $("authName").value.trim();
      const address = $("authAddress").value.trim();

      if (!name || !district || !address) {
        $("authMsg").textContent = "নাম, জেলা ও ঠিকানা দিন";
        btn.disabled = false;
        return;
      }

      const { data: existing, error: checkErr } = await sb
        .from("users")
        .select("phone")
        .eq("phone", phone)
        .maybeSingle();

      if (checkErr) throw checkErr;
      if (existing) {
        $("authMsg").textContent = "এই নাম্বারে অ্যাকাউন্ট আছে, লগইন করুন";
        btn.disabled = false;
        return;
      }

      const { error: insertErr } = await sb.from("users").insert([{
        phone, password, name, district, address
      }]);

      if (insertErr) throw insertErr;
      currentUser = { phone, name, district, address };
    } else {
      const { data: user, error } = await sb
        .from("users")
        .select("*")
        .eq("phone", phone)
        .eq("password", password)
        .maybeSingle();

      if (error) throw error;
      if (!user) {
        $("authMsg").textContent = "ফোন বা পাসওয়ার্ড ভুল";
        btn.disabled = false;
        return;
      }

      currentUser = {
        phone: user.phone,
        name: user.name,
        district: user.district || "",
        address: user.address || ""
      };
    }

    localStorage.setItem("sv_user", JSON.stringify(currentUser));
    updateAccountBtn();
    renderAccountView();
    loadMyOrders();
    showToast("✅ সফলভাবে লগইন হয়েছে");
    $("authForm").reset();
    if ($("authDistrictSearch")) $("authDistrictSearch").value = "";
    if ($("authDistrict")) $("authDistrict").value = "";
  } catch (err) {
    console.error("Auth error:", err);
    $("authMsg").textContent = "সমস্যা হয়েছে: " + (err.message || "আবার চেষ্টা করুন");
  }
  btn.disabled = false;
});

$("logoutBtn")?.addEventListener("click", () => {
  currentUser = null;
  localStorage.removeItem("sv_user");
  updateAccountBtn();
  renderAccountView();
  showToast("লগআউট হয়েছে");
});

$("editProfileBtn")?.addEventListener("click", () => {
  $("accountModal").classList.remove("show");
  if (!$("modal").classList.contains("show")) {
    directOrder = null;
    openCheckoutModal(calcCartTotals().total);
  }
});



let myOrdersCache = [];
let showAllMyOrders = false;

async function loadMyOrders() {
  const box = $("myOrdersList");
  if (!box || !currentUser) return;

  box.innerHTML = "লোড হচ্ছে...";
  showAllMyOrders = false; // নতুন করে খুললে সবসময় ৩টা দেখাবে

  const { data, error } = await sb
    .from("orders")
    .select("*")
    .eq("phone", currentUser.phone)
    .order("id", { ascending: false });

  if (error) {
    box.innerHTML = `<p style="color:var(--red);">লোড হয়নি: ${error.message}</p>`;
    return;
  }

  myOrdersCache = data || [];
  renderMyOrdersList();
}

function renderMyOrdersList() {
  const box = $("myOrdersList");
  if (!box) return;

  if (!myOrdersCache.length) {
    box.innerHTML = `<p style="color:#8a7a6e;font-size:13px;">আপনার কোনো অর্ডার নেই।</p>`;
    return;
  }

  const visibleOrders = showAllMyOrders ? myOrdersCache : myOrdersCache.slice(0, 3);

  let html = visibleOrders.map(o => `
    <div class="my-order-item">
      <div class="my-order-top">
        <span class="my-order-id">${o.order_id}</span>
        <span class="my-order-status ${o.status}">${o.status}</span>
      </div>
      <div>${o.items}</div>
      <div style="margin-top:4px;font-weight:600;">মোট: ৳${o.total}</div>
      ${o.status !== "Delivered" && o.status !== "Cancelled" ? `
        <div class="my-order-otp">
          <span>ডেলিভারি OTP (ডেলিভারিম্যানকে বলুন):</span>
          <strong>${o.otp || "------"}</strong>
        </div>
      ` : (o.status === "Delivered" ? `<div class="otp-delivered-note">✅ ডেলিভারি সম্পন্ন হয়েছে</div>` : "")}

      <div class="my-order-inv-wrap">
        <button type="button" class="my-order-inv-btn" onclick="showCustomerInvoice('${o.id}')">🖨 ইনভয়েস</button>
      </div>
    </div>
  `).join("");

  // যদি ৩টার বেশি অর্ডার থাকে, "আরও দেখুন" বাটন দেখাবে
  if (myOrdersCache.length > 3) {
    const remaining = myOrdersCache.length - 3;
    html += `
      <div style="text-align:center; margin-top:6px;">
        <button type="button" class="my-order-inv-btn" onclick="toggleMyOrders()">
          ${showAllMyOrders ? "কম দেখুন ▲" : `আরও দেখুন (আরও ${remaining} টি) ▼`}
        </button>
      </div>
    `;
  }

  box.innerHTML = html;
}

function toggleMyOrders() {
  showAllMyOrders = !showAllMyOrders;
  renderMyOrdersList();
}

/* ============ কাস্টমার ইনভয়েস ============ */
function showCustomerInvoice(id) {
  const o = myOrdersCache.find(x => String(x.id) === String(id));
  if (!o) return;

  const itemsText = (o.items || "").split(",").map(x => x.trim()).filter(Boolean);

  $("customerInvoiceBox").innerHTML = `
    <div class="inv-header">
      <div class="inv-brand">
        <img src="logo.jpeg" alt="Spice Valley">
        <div>
          <h2>SPICE VALLEY</h2>
          <small>PURE SPICES • 100% NATURAL</small>
        </div>
      </div>
      <div class="inv-meta">
        <div><strong>INVOICE</strong></div>
        <div>Order ID: <strong>${o.order_id}</strong></div>
        <div>Date: ${o.date || ""}</div>
        <div>Payment: ${o.payment || "Cash on Delivery"}</div>
      </div>
    </div>

    <div class="inv-section">
      <h4>কাস্টমারের তথ্য</h4>
      <p><strong>নাম:</strong> ${o.name || ""}</p>
      <p><strong>মোবাইল:</strong> ${o.phone || ""}</p>
      <p><strong>জেলা:</strong> ${o.district || ""}</p>
      <p><strong>ঠিকানা:</strong> ${o.address || ""}</p>
      ${o.note ? `<p><strong>নোট:</strong> ${o.note}</p>` : ""}
    </div>

    <div class="inv-section">
      <h4>অর্ডারের আইটেম</h4>
      <table class="inv-table">
        <thead>
          <tr>
            <th>#</th>
            <th>আইটেম</th>
          </tr>
        </thead>
        <tbody>
          ${itemsText.map((it, idx) => `
            <tr>
              <td>${idx + 1}</td>
              <td>${it}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>

      <div class="inv-totals">
        <div class="row"><span>Subtotal</span><span>৳${o.subtotal ?? 0}</span></div>
        <div class="row"><span>Delivery</span><span>${Number(o.delivery) === 0 ? "ফ্রি" : "৳" + (o.delivery ?? 0)}</span></div>
        <div class="row grand"><span>মোট বিল</span><span>৳${o.total ?? 0}</span></div>
      </div>
    </div>

    <div class="inv-footer">
      📞 Call / WhatsApp: 01882-925179<br>
      ধন্যবাদ! Spice Valley-এর সাথে থাকার জন্য।
    </div>
  `;

  $("customerInvoiceModal").classList.add("show");
}

$("custPrintInvoiceBtn")?.addEventListener("click", () => window.print());

$("custCloseInvoiceBtn")?.addEventListener("click", () => {
  $("customerInvoiceModal").classList.remove("show");
});

$("customerInvoiceModal")?.addEventListener("click", (e) => {
  if (e.target.id === "customerInvoiceModal") {
    $("customerInvoiceModal").classList.remove("show");
  }
});

/* ============ MISC ============ */
function showToast(msg) {
  const t = $("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2200);
}

$("burger")?.addEventListener("click", () => $("menu").classList.toggle("open"));
document.querySelectorAll("#menu a").forEach(a =>
  a.addEventListener("click", () => $("menu").classList.remove("open"))
);

if ($("year")) $("year").textContent = new Date().getFullYear();

/* ============ INIT (SUPABASE থেকে প্রোডাক্ট লোড) ============ */
async function loadProducts() {
  try {
    const { data, error } = await sb
      .from("products")
      .select("*")
      .order("id", { ascending: true });

    if (error) throw error;

    products = (data || []).map(p => ({
      id: String(p.id),
      name: p.name,
      bn: p.bn,
      desc: p.description || "",
      img: p.image || "",
      color: p.color || "linear-gradient(135deg,#c9972b,#a87a17)",
      tag: p.tag || "New",
      sizes: p.sizes || [],
      details: p.details || "",
      benefits: p.benefits || [],
      why: p.why || []
    }));
  } catch (err) {
    console.error("প্রোডাক্ট লোড হয়নি:", err);
    products = [];
  }

  renderProducts();
  renderCart();
  setupDistrictSearch("districtWrap", "districtSearch", "districtList", "district");
  setupDistrictSearch("authDistrictWrap", "authDistrictSearch", "authDistrictList", "authDistrict");
  updateAccountBtn();
}

loadProducts();






/* ================= FB / Instagram In-App Browser Detect & Open ================= */
function initInAppBrowserNotice() {
  const ua = navigator.userAgent || navigator.vendor || window.opera;
  const isInApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger/i.test(ua);

  if (!isInApp) return;
  if (sessionStorage.getItem("sv_inapp_skip") === "1") return;

  // মোডাল তৈরি
  const notice = document.createElement("div");
  notice.className = "inapp-notice";
  notice.innerHTML = `
    <div class="inapp-card">
      <img src="logo.jpeg" alt="Spice Valley" class="inapp-logo" onerror="this.style.display='none'">
      <h3>ব্রাউজারে খুলুন</h3>
      <p>আপনি Facebook/Instagram-এর ভেতরের ব্রাউজারে আছেন। সব ফিচার ও অর্ডার হিস্ট্রি ঠিকমতো পেতে সাইটটি আপনার ফোনের আসল ব্রাউজারে (Chrome/Safari) খুলুন।</p>
      <div class="inapp-tip">
        💡 <strong>নিচের বাটন কাজ না করলে:</strong> উপরের ডানদিকের <strong>(•••)</strong> মেনু চেপে <strong>"Open in Browser"</strong> সিলেক্ট করুন।
      </div>
      <button type="button" class="inapp-open-btn" id="inappOpenBtn">🌐 Open in Browser</button>
      <br>
      <button type="button" class="inapp-skip-btn" id="inappSkipBtn">এখানেই থাকুন</button>
    </div>
  `;
  document.body.appendChild(notice);
  requestAnimationFrame(() => notice.classList.add("show"));

  document.getElementById("inappSkipBtn").onclick = () => {
    sessionStorage.setItem("sv_inapp_skip", "1");
    notice.classList.remove("show");
    setTimeout(() => notice.remove(), 300);
  };

  document.getElementById("inappOpenBtn").onclick = () => {
    const url = window.location.href;
    const hostPath = window.location.host + window.location.pathname + window.location.search;
    const isAndroid = /Android/i.test(ua);
    const isIOS = /iPhone|iPad|iPod/i.test(ua);

    if (isAndroid) {
      // Android: Chrome বা ডিফল্ট ব্রাউজারে পাঠানোর চেষ্টা
      const intentUrl =
        `intent://${hostPath}#Intent;scheme=https;action=android.intent.action.VIEW;` +
        `category=android.intent.category.BROWSABLE;` +
        `S.browser_fallback_url=${encodeURIComponent(url)};end`;
      window.location.href = intentUrl;
    } else if (isIOS) {
      // iOS: Safari-তে খোলার চেষ্টা
      window.location.href = "x-safari-" + url;
    } else {
      window.open(url, "_blank");
    }

    // কিছুক্ষণ পর যদি এখনো এখানেই থাকে, নির্দেশনা দেখাও
    setTimeout(() => {
      alert("ব্রাউজার অটো খুলতে না পারলে উপরের (•••) মেনু থেকে 'Open in Browser' চাপুন।");
    }, 1800);
  };
}

initInAppBrowserNotice();
