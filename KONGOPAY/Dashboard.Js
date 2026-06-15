//                            CONFIGURATION 
const API_BASE_URL = 'http://localhost:3000/api';; //  À MODIFIER

//                             UTILITAIRES 
function getAuthToken() {
  const user = JSON.parse(localStorage.getItem('kongopay_user'));
  return user ? user.token : null;
}

function getCurrentUser() {
  return JSON.parse(localStorage.getItem('kongopay_user'));
}

function showToast(message, isError = false) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.style.backgroundColor = isError ? '#dc2626' : '#10b981';
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3000);
}

function setButtonLoading(btn, isLoading) {
  if (isLoading) {
    btn.classList.add('btn-loading');
    btn.disabled = true;
    btn.dataset.originalText = btn.innerText;
    btn.innerText = 'Chargement...';
  } else {
    btn.classList.remove('btn-loading');
    btn.disabled = false;
    btn.innerText = btn.dataset.originalText;
  }
}

async function apiCall(endpoint, options = {}) {
  const token = getAuthToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = token;

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Erreur serveur');
  return data;
}

//                             CHARGEMENT AVEC ANIMATION 
async function loadWalletAndHistory() {
  // Afficher un loader sur l'historique
  const historyLoader = document.getElementById('historyLoader');
  const historyList = document.getElementById('historyList');
  historyLoader.classList.remove('hidden');
  historyList.innerHTML = '';

  try {
    const wallet = await apiCall('/wallet');
    document.getElementById('balance').innerText = wallet.balance + ' FCFA';

    const qrContainer = document.getElementById('qrcodeContainer');
    qrContainer.innerHTML = '';
    new QRCode(qrContainer, {
      text: wallet.id,
      width: 128,
      height: 128,
      colorDark: '#000000',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.H
    });
  } catch (err) {
    console.error(err);
    document.getElementById('balance').innerText = 'Erreur';
    showToast('Impossible de charger le portefeuille', true);
  }

  try {
    const transactions = await apiCall('/transactions');
    historyLoader.classList.add('hidden');
    if (!transactions.length) {
      historyList.innerHTML = '<li class="py-2 text-gray-500 text-center">Aucune transaction</li>';
    } else {
      historyList.innerHTML = transactions.map(tx => `
        <li class="py-3 border-b flex justify-between items-center hover:bg-gray-50 transition">
          <div>
            <span class="font-medium">${tx.amount} FCFA</span>
            <span class="text-sm text-gray-500 ml-2">${tx.status === 'completed' ? '' : ''}</span>
          </div>
          <span class="text-sm text-gray-500">${new Date(tx.created_at).toLocaleString()}</span>
        </li>
      `).join('');
    }
  } catch (err) {
    historyLoader.classList.add('hidden');
    historyList.innerHTML = '<li class="py-2 text-red-500 text-center">Erreur de chargement</li>';
    showToast('Erreur historique', true);
  }
}

//                        TRANSFERT P2P 
async function sendTransfer(receiverPhone, amount, btn) {
  if (!receiverPhone || amount <= 0) {
    showToast('Numéro et montant valides requis', true);
    return;
  }
  setButtonLoading(btn, true);
  try {
    await apiCall('/transfer', { method: 'POST', body: { receiverPhone, amount } });
    showToast('Transfert réussi !');
    await loadWalletAndHistory();
    document.getElementById('p2pReceiver').value = '';
    document.getElementById('p2pAmount').value = '';
  } catch (err) {
    showToast('Échec : ' + err.message, true);
  } finally {
    setButtonLoading(btn, false);
  }
}

// ======================= PAIEMENT QR =======================
async function payByQR(merchantPhone, amount, btn) {
  if (!merchantPhone || amount <= 0) {
    showToast('ID commerçant et montant valides requis', true);
    return;
  }
  setButtonLoading(btn, true);
  try {
    await apiCall('/transfer', { method: 'POST', body: { receiverPhone: merchantPhone, amount } });
    showToast('Paiement effectué !');
    await loadWalletAndHistory();
    document.getElementById('qrData').value = '';
    document.getElementById('qrAmount').value = '';
  } catch (err) {
    showToast('Erreur paiement : ' + err.message, true);
  } finally {
    setButtonLoading(btn, false);
  }
}

//                           AUTH 
function checkAuth() {
  const user = getCurrentUser();
  if (!user || !user.token) {
    showToast('Veuillez vous connecter', true);
    setTimeout(() => window.location.href = 'index.html', 1000);
    return false;
  }
  if (user.role === 'supervisor') {
    window.location.href = 'admin.html';
    return false;
  }
  return true;
}

//                              INIT 
document.addEventListener('DOMContentLoaded', async () => {
  if (!checkAuth()) return;

  await loadWalletAndHistory();

  const sendBtn = document.getElementById('sendP2P');
  const payBtn = document.getElementById('payByQR');
  const logoutBtn = document.getElementById('logoutBtn');

  sendBtn.addEventListener('click', () => {
    const receiver = document.getElementById('p2pReceiver').value.trim();
    const amount = parseFloat(document.getElementById('p2pAmount').value);
    sendTransfer(receiver, amount, sendBtn);
  });

  payBtn.addEventListener('click', () => {
    const merchant = document.getElementById('qrData').value.trim();
    const amount = parseFloat(document.getElementById('qrAmount').value);
    payByQR(merchant, amount, payBtn);
  });

  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('kongopay_user');
    showToast('Déconnecté');
    setTimeout(() => window.location.href = 'index.html', 500);
  });
});
<script src="dashboard.js"></script>