// Global State
let appData = {
  settings: {
    bigLeavesRate: 180,
    smallLeavesRate: 220,
    transportRate: 3
  },
  bills: [],
  customers: []
};

// DOM Elements
const views = {
  dashboard: document.getElementById('view-dashboard'),
  'new-bill': document.getElementById('view-new-bill'),
  history: document.getElementById('view-history'),
  settings: document.getElementById('view-settings')
};

const navItems = {
  dashboard: document.getElementById('nav-dashboard'),
  'new-bill': document.getElementById('nav-new-bill'),
  history: document.getElementById('nav-history'),
  settings: document.getElementById('nav-settings')
};

// On App Load
document.addEventListener('DOMContentLoaded', () => {
  initApp();
  setupNavigation();
  setupFormEventListeners();
  setupSearchFilters();
  setupAutocomplete();
  setupSettingsForm();
});

// Initialize App Data
function initApp() {
  loadFromLocalStorage();
  renderDashboard();
  renderHistory();
  resetBillForm(); // Initialize default preview values
}

// -------------------------------------------------------------
// LOCALSTORAGE DB HELPERS
// -------------------------------------------------------------
function loadFromLocalStorage() {
  try {
    const dataStr = localStorage.getItem('tea_supply_db');
    if (dataStr) {
      appData = JSON.parse(dataStr);
      // Ensure expected structure is present
      if (!appData.settings) appData.settings = { bigLeavesRate: 180, smallLeavesRate: 220, transportRate: 3 };
      if (!appData.bills) appData.bills = [];
      if (!appData.customers) appData.customers = [];
    } else {
      saveToLocalStorage();
    }
  } catch (error) {
    console.error('Error loading data from localStorage, resetting to default', error);
  }
}

function saveToLocalStorage() {
  try {
    localStorage.setItem('tea_supply_db', JSON.stringify(appData));
  } catch (error) {
    console.error('Error writing to localStorage', error);
    alert('Warning: Failed to save changes to PC local storage. Storage might be full.');
  }
}

// -------------------------------------------------------------
// NAVIGATION MODULE
// -------------------------------------------------------------
function setupNavigation() {
  Object.keys(navItems).forEach(key => {
    navItems[key].addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo(key);
    });
  });
}

function navigateTo(viewId) {
  // Hide all views, deactivate all nav items
  Object.keys(views).forEach(k => {
    views[k].classList.remove('active');
    navItems[k].classList.remove('active');
  });
  
  // Show active view, activate nav item
  views[viewId].classList.add('active');
  navItems[viewId].classList.add('active');
  
  // Set top bar title
  const pageTitles = {
    dashboard: 'Dashboard Overview',
    'new-bill': 'New Monthly Bill Calculator',
    history: 'Leaf Supply Bill Records',
    settings: 'System Configuration'
  };
  document.getElementById('page-title').innerText = pageTitles[viewId];
  
  // Refresh data on switching to Dashboard or History
  if (viewId === 'dashboard') {
    loadFromLocalStorage();
    renderDashboard();
  } else if (viewId === 'history') {
    loadFromLocalStorage();
    renderHistory();
  }
}

// -------------------------------------------------------------
// DYNAMIC CALCULATIONS & FORM LOGIC
// -------------------------------------------------------------
function setupFormEventListeners() {
  const form = document.getElementById('bill-form');
  const inputIds = [
    'bill-customer-id', 'bill-customer-name', 'bill-month-year',
    'bill-weight-big', 'bill-weight-small',
    'bill-advance-big', 'bill-advance-small',
    'bill-fertilizer-big', 'bill-fertilizer-small'
  ];
  
  // Trigger preview recalculation on any input change
  inputIds.forEach(id => {
    document.getElementById(id).addEventListener('input', updateCalculationPreview);
  });
  
  // Form submission
  form.addEventListener('submit', handleSaveBill);
}

// Perform calculations matching spreadsheet logic
function runCalculations() {
  const input = {
    customerId: document.getElementById('bill-customer-id').value.trim(),
    customerName: document.getElementById('bill-customer-name').value.trim(),
    monthYear: document.getElementById('bill-month-year').value,
    weightBig: parseFloat(document.getElementById('bill-weight-big').value) || 0,
    weightSmall: parseFloat(document.getElementById('bill-weight-small').value) || 0,
    advanceBig: parseFloat(document.getElementById('bill-advance-big').value) || 0,
    advanceSmall: parseFloat(document.getElementById('bill-advance-small').value) || 0,
    fertilizerBig: parseFloat(document.getElementById('bill-fertilizer-big').value) || 0,
    fertilizerSmall: parseFloat(document.getElementById('bill-fertilizer-small').value) || 0
  };

  // Rates
  const rateBig = appData.settings.bigLeavesRate;
  const rateSmall = appData.settings.smallLeavesRate;
  const transportRate = appData.settings.transportRate;

  // 1. Total Weight
  const totalWeight = input.weightBig + input.weightSmall;

  // 2. 2% Deduction: ROUND(Weight * 2%, 1)
  const deductBig = Math.round((input.weightBig * 0.02) * 10) / 10;
  const deductSmall = Math.round((input.weightSmall * 0.02) * 10) / 10;
  const deductTotal = deductBig + deductSmall;

  // 3. Net Weight
  const netBig = Math.max(0, Math.round((input.weightBig - deductBig) * 10) / 10);
  const netSmall = Math.max(0, Math.round((input.weightSmall - deductSmall) * 10) / 10);
  const netTotal = netBig + netSmall;

  // 4. Gross Earnings = Net Weight * Rate per KG
  const earningsBig = netBig * rateBig;
  const earningsSmall = netSmall * rateSmall;
  const grossEarnings = earningsBig + earningsSmall;

  // 5. Transport Cost = Net Weight * Rs 3 per KG
  const transportCost = Math.round(netTotal * transportRate * 100) / 100;

  // 6. Advances
  const totalAdvance = input.advanceBig + input.advanceSmall;

  // 7. Fertilizer Cost
  const totalFertilizer = input.fertilizerBig + input.fertilizerSmall;

  // 8. Final Net Payable = Gross - (Transport + Advance + Fertilizer)
  const finalNetPayable = Math.round((grossEarnings - (transportCost + totalAdvance + totalFertilizer)) * 100) / 100;

  return {
    input,
    rates: { big: rateBig, small: rateSmall, transport: transportRate },
    totalWeight,
    deductions: { big: deductBig, small: deductSmall, total: deductTotal },
    netWeights: { big: netBig, small: netSmall, total: netTotal },
    earnings: { big: earningsBig, small: earningsSmall, gross: grossEarnings },
    transportCost,
    advances: { big: input.advanceBig, small: input.advanceSmall, total: totalAdvance },
    fertilizer: { big: input.fertilizerBig, small: input.fertilizerSmall, total: totalFertilizer },
    finalNetPayable
  };
}

// Update the Excel-like spreadsheet preview table in real-time
function updateCalculationPreview() {
  const calc = runCalculations();
  
  // Meta details
  const nameIdText = calc.input.customerId || calc.input.customerName 
    ? `${calc.input.customerName} - ${calc.input.customerId}`
    : 'Ex: Perera - C001';
  document.getElementById('sheet-preview-customer').innerText = nameIdText;
  
  // Format Month e.g., "June 2026"
  let monthText = 'June 2026';
  if (calc.input.monthYear) {
    const [year, month] = calc.input.monthYear.split('-');
    const dateObj = new Date(year, month - 1);
    monthText = dateObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }
  document.getElementById('sheet-preview-month').innerText = monthText;

  // Weights (Row 1)
  document.getElementById('preview-total-wt-big').innerText = `${calc.input.weightBig.toFixed(1)} KG`;
  document.getElementById('preview-total-wt-small').innerText = `${calc.input.weightSmall.toFixed(1)} KG`;

  // Deductions (Row 2)
  document.getElementById('preview-deduct-big').innerText = `${calc.deductions.big.toFixed(1)} KG`;
  document.getElementById('preview-deduct-small').innerText = `${calc.deductions.small.toFixed(1)} KG`;

  // Net Weight (Row 3)
  document.getElementById('preview-net-wt-big').innerText = `${calc.netWeights.big.toFixed(1)} KG`;
  document.getElementById('preview-net-wt-small').innerText = `${calc.netWeights.small.toFixed(1)} KG`;
  document.getElementById('preview-rate-big').innerText = `Rs. ${calc.rates.big}`;
  document.getElementById('preview-rate-small').innerText = `Rs. ${calc.rates.small}`;

  // Gross Earnings (Row 4)
  document.getElementById('preview-gross-earnings').innerText = `Rs. ${formatCurrency(calc.earnings.gross)}`;

  // Transport (Row 5)
  document.getElementById('preview-transport').innerText = `Rs. ${formatCurrency(calc.transportCost)}`;

  // Advances (Row 6)
  document.getElementById('preview-advance-big').innerText = `Rs. ${calc.advances.big.toLocaleString()}`;
  document.getElementById('preview-advance-small').innerText = `Rs. ${calc.advances.small.toLocaleString()}`;
  document.getElementById('preview-advance-total').innerText = `Rs. ${formatCurrency(calc.advances.total)}`;

  // Fertilizer (Row 7)
  document.getElementById('preview-fertilizer-big').innerText = `Rs. ${calc.fertilizer.big.toLocaleString()}`;
  document.getElementById('preview-fertilizer-small').innerText = `Rs. ${calc.fertilizer.small.toLocaleString()}`;
  document.getElementById('preview-fertilizer-total').innerText = `Rs. ${formatCurrency(calc.fertilizer.total)}`;

  // Final Net Payable (Row 8)
  document.getElementById('preview-net-payable').innerText = `Rs. ${formatCurrency(calc.finalNetPayable)}`;
}

// Reset bill form to defaults
function resetBillForm() {
  document.getElementById('bill-form').reset();
  
  // Set current month/year as default
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  document.getElementById('bill-month-year').value = `${year}-${month}`;
  
  // Triggers recalculation
  updateCalculationPreview();
}

// Save bill details to database
function handleSaveBill(e) {
  e.preventDefault();
  
  const calc = runCalculations();
  
  // Save bill object
  const billRecord = {
    id: 'BILL-' + Date.now(),
    createdAt: new Date().toISOString(),
    customerId: calc.input.customerId,
    customerName: calc.input.customerName,
    monthYear: calc.input.monthYear,
    weightBig: calc.input.weightBig,
    weightSmall: calc.input.weightSmall,
    deductBig: calc.deductions.big,
    deductSmall: calc.deductions.small,
    netBig: calc.netWeights.big,
    netSmall: calc.netWeights.small,
    rateBig: calc.rates.big,
    rateSmall: calc.rates.small,
    grossEarnings: calc.earnings.gross,
    transportRate: calc.rates.transport,
    transportCost: calc.transportCost,
    advanceBig: calc.advances.big,
    advanceSmall: calc.advances.small,
    advanceTotal: calc.advances.total,
    fertilizerBig: calc.fertilizer.big,
    fertilizerSmall: calc.fertilizer.small,
    fertilizerTotal: calc.fertilizer.total,
    finalNetPayable: calc.finalNetPayable
  };
  
  // Save locally
  appData.bills.unshift(billRecord);

  // Add unique customer to autocomplete database if not exists
  const exists = appData.customers.some(
    c => c.id.toLowerCase() === billRecord.customerId.toLowerCase()
  );
  if (!exists) {
    appData.customers.push({
      id: billRecord.customerId,
      name: billRecord.customerName
    });
  }

  saveToLocalStorage();
  
  // Show printable invoice popup
  openInvoiceModal(billRecord);
  
  // Reset form
  resetBillForm();
}

// -------------------------------------------------------------
// AUTOCOMPLETE FOR CUSTOMER IDS
// -------------------------------------------------------------
function setupAutocomplete() {
  const input = document.getElementById('bill-customer-id');
  const listContainer = document.getElementById('autocomplete-list');
  let currentFocus = -1;

  input.addEventListener('input', function() {
    const val = this.value;
    closeAllLists();
    
    if (!val) return false;
    currentFocus = -1;

    // Filter unique customers matching entered text
    const matches = appData.customers.filter(
      c => c.id.toLowerCase().includes(val.toLowerCase())
    );

    matches.forEach(match => {
      const item = document.createElement('div');
      item.innerHTML = `<strong>${match.id}</strong> - ${match.name}`;
      item.innerHTML += `<input type='hidden' value='${JSON.stringify(match)}'>`;
      
      item.addEventListener('click', function() {
        const data = JSON.parse(this.getElementsByTagName('input')[0].value);
        input.value = data.id;
        document.getElementById('bill-customer-name').value = data.name;
        closeAllLists();
        updateCalculationPreview();
      });
      listContainer.appendChild(item);
    });
  });

  input.addEventListener('keydown', function(e) {
    let items = listContainer.getElementsByTagName('div');
    if (e.keyCode === 40) { // Arrow Down
      currentFocus++;
      addActive(items);
    } else if (e.keyCode === 38) { // Arrow Up
      currentFocus--;
      addActive(items);
    } else if (e.keyCode === 13) { // Enter
      e.preventDefault();
      if (currentFocus > -1) {
        if (items) items[currentFocus].click();
      }
    }
  });

  function addActive(x) {
    if (!x) return false;
    removeActive(x);
    if (currentFocus >= x.length) currentFocus = 0;
    if (currentFocus < 0) currentFocus = (x.length - 1);
    x[currentFocus].classList.add('autocomplete-active');
  }

  function removeActive(x) {
    for (let i = 0; i < x.length; i++) {
      x[i].classList.remove('autocomplete-active');
    }
  }

  function closeAllLists(elmnt) {
    const x = document.getElementsByClassName('autocomplete-items');
    for (let i = 0; i < x.length; i++) {
      if (elmnt !== x[i] && elmnt !== input) {
        x[i].innerHTML = '';
      }
    }
  }

  document.addEventListener('click', function (e) {
    closeAllLists(e.target);
  });
}

// -------------------------------------------------------------
// DASHBOARD RENDERING
// -------------------------------------------------------------
function renderDashboard() {
  const bills = appData.bills;
  
  // Calculate total leaf weights (big + small)
  let totalBig = 0;
  let totalSmall = 0;
  let totalPayout = 0;
  
  bills.forEach(b => {
    totalBig += parseFloat(b.weightBig) || 0;
    totalSmall += parseFloat(b.weightSmall) || 0;
    totalPayout += parseFloat(b.finalNetPayable) || 0;
  });
  
  // Render metrics
  document.getElementById('stat-total-weight').innerText = `${(totalBig + totalSmall).toFixed(1)} KG`;
  document.getElementById('stat-weight-big').innerText = totalBig.toFixed(1);
  document.getElementById('stat-weight-small').innerText = totalSmall.toFixed(1);
  document.getElementById('stat-total-payout').innerText = `LKR ${formatCurrency(totalPayout)}`;
  document.getElementById('stat-total-bills').innerText = bills.length;
  
  // Month Label
  document.getElementById('stat-month-label').innerText = `Total accumulated payouts`;

  // Render recent 5 bills
  const listElement = document.getElementById('recent-bills-list');
  listElement.innerHTML = '';
  
  if (bills.length === 0) {
    listElement.innerHTML = `<tr><td colspan="6" class="text-center text-muted">No bills found. Create a new bill to begin!</td></tr>`;
    return;
  }
  
  const recentBills = bills.slice(0, 5);
  recentBills.forEach(bill => {
    const tr = document.createElement('tr');
    
    // Formatting date
    const dateStr = new Date(bill.createdAt).toLocaleDateString('en-US', {
      month: 'short', day: '2-digit', year: 'numeric'
    });
    
    // Formatted month
    const [y, m] = bill.monthYear.split('-');
    const monthName = new Date(y, m - 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    
    const totalWt = (parseFloat(bill.weightBig) + parseFloat(bill.weightSmall)).toFixed(1);
    
    tr.innerHTML = `
      <td>${dateStr}</td>
      <td><strong>${bill.customerName}</strong> <span class="badge badge-id">${bill.customerId}</span></td>
      <td>${monthName}</td>
      <td>${totalWt} KG</td>
      <td class="text-highlight font-weight-bold">Rs. ${formatCurrency(bill.finalNetPayable)}</td>
      <td>
        <button class="btn btn-secondary btn-sm" onclick="viewBillById('${bill.id}')">Print / View</button>
      </td>
    `;
    listElement.appendChild(tr);
  });
}

// -------------------------------------------------------------
// HISTORY & SEARCH FILTER RECORDS MODULE
// -------------------------------------------------------------
function setupSearchFilters() {
  const searchInput = document.getElementById('history-search-input');
  const monthInput = document.getElementById('history-filter-month');
  
  searchInput.addEventListener('input', renderHistory);
  monthInput.addEventListener('change', renderHistory);
}

function clearHistoryFilters() {
  document.getElementById('history-search-input').value = '';
  document.getElementById('history-filter-month').value = '';
  renderHistory();
}

function renderHistory() {
  const bills = appData.bills;
  const searchQuery = document.getElementById('history-search-input').value.toLowerCase().trim();
  const filterMonth = document.getElementById('history-filter-month').value; // format: "YYYY-MM"
  
  const tbody = document.getElementById('history-bills-list');
  tbody.innerHTML = '';
  
  // Filter list
  const filteredBills = bills.filter(b => {
    const matchesSearch = b.customerId.toLowerCase().includes(searchQuery) || 
                          b.customerName.toLowerCase().includes(searchQuery);
    const matchesMonth = !filterMonth || b.monthYear === filterMonth;
    return matchesSearch && matchesMonth;
  });
  
  if (filteredBills.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted">No records matching filters found.</td></tr>`;
    return;
  }
  
  filteredBills.forEach(bill => {
    const tr = document.createElement('tr');
    
    const dateStr = new Date(bill.createdAt).toLocaleDateString('en-US', {
      month: 'short', day: '2-digit', year: 'numeric'
    });
    
    const [y, m] = bill.monthYear.split('-');
    const monthName = new Date(y, m - 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    const netWeightTotal = (parseFloat(bill.netBig) + parseFloat(bill.netSmall)).toFixed(1);
    
    tr.innerHTML = `
      <td>${dateStr}</td>
      <td><strong>${bill.customerName}</strong> <span class="badge badge-id">${bill.customerId}</span></td>
      <td>${monthName}</td>
      <td>${bill.netBig.toFixed(1)} KG</td>
      <td>${bill.netSmall.toFixed(1)} KG</td>
      <td class="font-weight-bold">${netWeightTotal} KG</td>
      <td class="text-highlight font-weight-bold">Rs. ${formatCurrency(bill.finalNetPayable)}</td>
      <td>
        <div style="display: flex; gap: 6px;">
          <button class="btn btn-secondary" onclick="viewBillById('${bill.id}')">View</button>
          <button class="btn btn-danger" onclick="deleteBillRecord('${bill.id}')">Delete</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// -------------------------------------------------------------
// SETTINGS MODULE
// -------------------------------------------------------------
function setupSettingsForm() {
  const form = document.getElementById('settings-form');
  
  // Populate settings fields on load
  document.getElementById('settings-big-rate').value = appData.settings.bigLeavesRate;
  document.getElementById('settings-small-rate').value = appData.settings.smallLeavesRate;
  document.getElementById('settings-transport-rate').value = appData.settings.transportRate;
  
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    appData.settings.bigLeavesRate = parseFloat(document.getElementById('settings-big-rate').value);
    appData.settings.smallLeavesRate = parseFloat(document.getElementById('settings-small-rate').value);
    appData.settings.transportRate = parseFloat(document.getElementById('settings-transport-rate').value);
    
    saveToLocalStorage();
    alert('Rates updated successfully! Default calculation rates have been updated.');
    updateCalculationPreview();
  });
}

// Export database records to a file download
function exportDatabase() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(appData, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `tea_supply_database_backup_${Date.now()}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

// Import database file upload and restore
function importDatabase(event) {
  const file = event.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const importedData = JSON.parse(e.target.result);
      if (!importedData.settings || !Array.isArray(importedData.bills) || !Array.isArray(importedData.customers)) {
        throw new Error("Invalid structure in backup file.");
      }
      
      const confirmRestore = confirm("Are you sure you want to restore? This will overwrite all current bills, customer autocompletes, and rates!");
      if (!confirmRestore) return;
      
      appData = importedData;
      saveToLocalStorage();
      
      alert('Database restored successfully!');
      location.reload();
    } catch (err) {
      alert('Failed to restore database. ' + err.message);
    }
  };
  reader.readAsText(file);
}

// -------------------------------------------------------------
// PRINT INVOICE DIALOG & MODAL ACTIONS
// -------------------------------------------------------------
function viewBillById(billId) {
  const bill = appData.bills.find(b => b.id === billId);
  if (bill) {
    openInvoiceModal(bill);
  } else {
    alert('Bill not found!');
  }
}

function openInvoiceModal(bill) {
  // Map billing details to modal fields
  document.getElementById('inv-customer-name').innerText = bill.customerName;
  document.getElementById('inv-customer-id').innerText = bill.customerId;
  
  const [y, m] = bill.monthYear.split('-');
  const monthName = new Date(y, m - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  document.getElementById('inv-bill-month').innerText = monthName;
  
  document.getElementById('inv-bill-id').innerText = bill.id;
  document.getElementById('inv-issued-date').innerText = new Date(bill.createdAt).toLocaleDateString('en-US', {
    month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
  
  // Weights (Step 1)
  const totalWeightRaw = parseFloat(bill.weightBig) + parseFloat(bill.weightSmall);
  document.getElementById('inv-wt-big').innerText = `${bill.weightBig.toFixed(1)} KG`;
  document.getElementById('inv-wt-small').innerText = `${bill.weightSmall.toFixed(1)} KG`;
  document.getElementById('inv-wt-total').innerText = `${totalWeightRaw.toFixed(1)} KG`;
  
  // Deductions (Step 2)
  const totalDeductions = parseFloat(bill.deductBig) + parseFloat(bill.deductSmall);
  document.getElementById('inv-ded-big').innerText = `-${bill.deductBig.toFixed(1)} KG`;
  document.getElementById('inv-ded-small').innerText = `-${bill.deductSmall.toFixed(1)} KG`;
  document.getElementById('inv-ded-total').innerText = `-${totalDeductions.toFixed(1)} KG`;
  
  // Net Weights (Step 3)
  const totalNetWeight = parseFloat(bill.netBig) + parseFloat(bill.netSmall);
  document.getElementById('inv-net-big').innerText = `${bill.netBig.toFixed(1)} KG`;
  document.getElementById('inv-net-small').innerText = `${bill.netSmall.toFixed(1)} KG`;
  document.getElementById('inv-net-total').innerText = `${totalNetWeight.toFixed(1)} KG`;
  
  // Rates
  document.getElementById('inv-rate-big').innerText = `Rs. ${bill.rateBig}`;
  document.getElementById('inv-rate-small').innerText = `Rs. ${bill.rateSmall}`;
  
  // Earnings
  const earnBig = bill.netBig * bill.rateBig;
  const earnSmall = bill.netSmall * bill.rateSmall;
  document.getElementById('inv-earn-big').innerText = `Rs. ${formatCurrency(earnBig)}`;
  document.getElementById('inv-earn-small').innerText = `Rs. ${formatCurrency(earnSmall)}`;
  document.getElementById('inv-gross-earnings').innerText = `Rs. ${formatCurrency(bill.grossEarnings)}`;
  
  // Transport, advances, fertilizer
  document.getElementById('inv-transport').innerText = `-Rs. ${formatCurrency(bill.transportCost)}`;
  document.getElementById('inv-advances').innerText = `-Rs. ${formatCurrency(bill.advanceTotal)}`;
  document.getElementById('inv-fertilizer').innerText = `-Rs. ${formatCurrency(bill.fertilizerTotal)}`;
  
  // Net Payable
  document.getElementById('inv-net-payable').innerText = `Rs. ${formatCurrency(bill.finalNetPayable)}`;
  
  // Show Modal Overlay
  document.getElementById('invoice-modal').classList.add('active');
}

function closeInvoiceModal() {
  document.getElementById('invoice-modal').classList.remove('active');
}

function printInvoice() {
  window.print();
}

function deleteBillRecord(billId) {
  const confirmDelete = confirm('Are you sure you want to delete this bill record? This action cannot be undone.');
  if (!confirmDelete) return;
  
  appData.bills = appData.bills.filter(b => b.id !== billId);
  saveToLocalStorage();
  renderHistory();
  alert('Bill deleted successfully.');
}

// -------------------------------------------------------------
// UTILITY HELPERS
// -------------------------------------------------------------
function formatCurrency(val) {
  return val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
