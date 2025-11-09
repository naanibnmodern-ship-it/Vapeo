// app.js - VAPEO full v4
import { db, auth } from "./firebase.js";
import { signOut } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import {
  collection, addDoc, getDocs, updateDoc, doc, onSnapshot, deleteDoc
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

// ====== DOM Elements ======
const sidebar = document.querySelector(".sidebar");
const mobileMenuBtn = document.getElementById("mobileMenuBtn");

const stockList = document.getElementById("stockList");
const productSelect = document.getElementById("productSelect");
const totalStockCard = document.getElementById("totalStockCard");
const totalItemsSoldCard = document.getElementById("totalItemsSoldCard");
const totalRevenueCard = document.getElementById("totalRevenueCard");
const chartCanvas = document.getElementById("productRevenueChart");
const salesTableBody = document.querySelector("#salesHistoryTable tbody");

const currencySelect = document.getElementById("currencySelect");
const selectedPrice = document.getElementById("selectedPrice");
const saleQty = document.getElementById("saleQty");
const saleDiscount = document.getElementById("saleDiscount");
const saleTotal = document.getElementById("saleTotal");
const customerName = document.getElementById("customerName");
const customerContact = document.getElementById("customerContact");
const saleNotes = document.getElementById("saleNotes");
const saleDate = document.getElementById("saleDate");
const recordSaleBtn = document.getElementById("recordSaleBtn");

const addStockBtn = document.getElementById("addStockBtn");
const productNameIn = document.getElementById("productName");
const productQtyIn = document.getElementById("productQty");
const productPriceIn = document.getElementById("productPrice");

let productMap = {};
let revenueChart;
let currentUser = null;
let userRole = null;

// ====== Sidebar Toggle ======
mobileMenuBtn.addEventListener("click", () => {
  sidebar.classList.toggle("mobile-hidden");
});

// ====== Tab Navigation ======
document.querySelectorAll(".sidebar button").forEach(btn => {
  btn.addEventListener("click", () => {
    const sectionId = btn.id.replace("tab","").toLowerCase();
    const section = document.getElementById(sectionId);
    if(!section) return;

    // Hide all sections
    document.querySelectorAll(".content section").forEach(s => s.classList.remove("active"));
    // Show selected
    section.classList.add("active");

    // Hide sidebar on mobile
    if(window.innerWidth <= 768) sidebar.classList.add("mobile-hidden");
  });
});

// ====== Logout ======
document.getElementById("logoutBtn").addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "index.html";
});

// ====== Persistent Login & Load Role ======
auth.onAuthStateChanged(async user => {
  if(!user) {
    window.location.href = "index.html";
  } else {
    currentUser = user;
    const usersCol = collection(db, "users");
    const snapshot = await getDocs(usersCol);
    snapshot.forEach(docSnap => {
      const u = docSnap.data();
      if(u.uid === currentUser.uid) userRole = u.role;
    });

    // After role loaded, render stock
    renderStock();
  }
});

// ====== Stock Collection ======
const stockCol = collection(db, "stock");

// ====== Render Stock Function ======
function renderStock() {
  onSnapshot(stockCol, snapshot => {
    productMap = {};
    stockList.innerHTML = "";
    productSelect.innerHTML = '<option value="" disabled selected>Select Product...</option>';

    snapshot.forEach(docSnap => {
      const data = docSnap.data();
      productMap[docSnap.id] = { id: docSnap.id, ...data };

      // Stock List Item
      const li = document.createElement("li");
      li.textContent = `${data.name} - ${data.qty} pcs @ ${data.price} MVR`;

      // Remove Button for Admin
      if(userRole === "admin") {
        const delBtn = document.createElement("button");
        delBtn.textContent = "Remove";
        delBtn.style.marginLeft = "10px";
        delBtn.style.backgroundColor = "#ef4444";
        delBtn.style.color = "#fff";
        delBtn.style.border = "none";
        delBtn.style.borderRadius = "4px";
        delBtn.addEventListener("click", async () => {
          if(confirm(`Remove ${data.name} from stock?`)) {
            await deleteDoc(doc(db, "stock", docSnap.id));
          }
        });
        li.appendChild(delBtn);
      }

      stockList.appendChild(li);

      // Product select
      const option = document.createElement("option");
      option.value = docSnap.id;
      option.textContent = data.name;
      productSelect.appendChild(option);
    });

    updateDashboard();
  });
}

// ====== Add Stock ======
addStockBtn.addEventListener("click", async () => {
  const name = productNameIn.value.trim();
  const qty = parseInt(productQtyIn.value);
  const price = parseFloat(productPriceIn.value);
  if(!name || isNaN(qty) || isNaN(price)) return alert("Fill all fields correctly");
  await addDoc(stockCol, { name, qty, price });
  productNameIn.value = productQtyIn.value = productPriceIn.value = "";
});

// ====== Product Selection ======
productSelect.addEventListener("change", () => {
  const pid = productSelect.value;
  if(pid && productMap[pid]) {
    selectedPrice.value = productMap[pid].price;
    calculateTotal();
  }
});

// ====== Sale Calculation ======
saleQty.addEventListener("input", calculateTotal);
saleDiscount.addEventListener("input", calculateTotal);
currencySelect.addEventListener("change", calculateTotal);

function calculateTotal() {
  const qty = parseFloat(saleQty.value) || 0;
  const price = parseFloat(selectedPrice.value) || 0;
  const discount = parseFloat(saleDiscount.value) || 0;
  const total = Math.max((price * qty) - discount, 0);
  saleTotal.value = total.toFixed(2);
}

// ====== Record Sale ======
recordSaleBtn.addEventListener("click", async () => {
  const pid = productSelect.value;
  const qty = parseInt(saleQty.value);
  const discount = parseFloat(saleDiscount.value) || 0;
  const total = parseFloat(saleTotal.value);
  const currency = currencySelect.value;
  const date = saleDate.value || new Date().toISOString().split("T")[0];
  const customer = customerName.value;
  const contact = customerContact.value;
  const notes = saleNotes.value;

  if(!pid || isNaN(qty) || qty <= 0) return alert("Select product and quantity");
  if(!productMap[pid]) return alert("Product not found");

  // Update stock
  const prodRef = doc(db, "stock", pid);
  const currentStock = productMap[pid].qty;
  if(qty > currentStock) return alert("Not enough stock");
  await updateDoc(prodRef, { qty: currentStock - qty });

  // Record sale
  await addDoc(collection(db, "sales"), {
    productId: pid,
    productName: productMap[pid].name,
    qty,
    price: parseFloat(selectedPrice.value),
    discount,
    total,
    currency,
    customer,
    contact,
    notes,
    date
  });

  // Reset form
  productSelect.value = "";
  selectedPrice.value = "";
  saleQty.value = 1;
  saleDiscount.value = 0;
  saleTotal.value = "";
  customerName.value = customerContact.value = saleNotes.value = "";
  saleDate.value = "";
});

// ====== Sales History & Dashboard ======
const salesCol = collection(db, "sales");
onSnapshot(salesCol, snapshot => {
  const sales = [];
  salesTableBody.innerHTML = "";
  snapshot.forEach(docSnap => {
    const s = docSnap.data();
    sales.push(s);

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${s.date}</td>
      <td>${s.productName}</td>
      <td>${s.qty}</td>
      <td>${s.price}</td>
      <td>${s.discount}</td>
      <td>${s.total}</td>
      <td>${s.currency}</td>
      <td>${s.customer}</td>
      <td>${s.contact}</td>
      <td>${s.notes}</td>
    `;
    salesTableBody.appendChild(tr);
  });

  updateDashboard(sales);
});

// ====== Dashboard Update ======
function updateDashboard(sales = []) {
  const stockQty = Object.values(productMap).reduce((sum,p)=>sum+p.qty,0);
  totalStockCard.textContent = `Total Stock: ${stockQty}`;

  const totalSold = sales.reduce((sum,s)=>sum+s.qty,0);
  totalItemsSoldCard.textContent = `Items Sold: ${totalSold}`;

  const revenue = sales.reduce((sum,s)=>sum+s.total,0);
  totalRevenueCard.textContent = `Revenue: ${revenue.toFixed(2)}`;

  const labels = Object.values(productMap).map(p=>p.name);
  const data = Object.values(productMap).map(p=>{
    return sales.filter(s=>s.productName===p.name).reduce((a,b)=>a+b.total,0);
  });

  if(revenueChart) revenueChart.destroy();
  revenueChart = new Chart(chartCanvas,{
    type:"bar",
    data:{labels,datasets:[{label:"Revenue per Product",data,backgroundColor:"rgba(54,162,235,0.6)"}]},
    options:{responsive:true}
  });
}

// ====== Activate default section ======
document.addEventListener("DOMContentLoaded", ()=>{
  const defaultSection = document.getElementById("dashboard");
  if(defaultSection) defaultSection.classList.add("active");
});
