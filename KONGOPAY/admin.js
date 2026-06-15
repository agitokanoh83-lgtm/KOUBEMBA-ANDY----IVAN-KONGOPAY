// admin.js - KongoPay
// Tableau de bord de conformité - Brigade Financière

//                          CONFIGURATION
const API_BASE = 'https://votre-backend.onrender.com/api'; // À modifier

//                          ÉLÉMENTS DOM 
const adminLoginCard = document.getElementById('adminLoginCard');
const adminDashboard = document.getElementById('adminDashboard');
const adminSecretInput = document.getElementById('adminSecret');
const btnAdminLogin = document.getElementById('btnAdminLogin');
const refreshBtn = document.getElementById('refreshBtn');
const suspiciousTableBody = document.getElementById('suspiciousTableBody');
const logoutAdminBtn = document.getElementById('logoutAdminBtn');

//                             ÉTATS 
let adminToken = localStorage.getItem('kongopay_admin_token') || null;

//                         FONCTIONS UTILITAIRES 
async function apiCall(endpoint, method, body = null, token = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const response = await fetch(`${API_BASE}${endpoint}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
    });
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Erreur HTTP ${response.status}`);
    }
    return response.json();
}

function showToast(msg, isError = false) {
    const toast = document.createElement('div');
    toast.className = `fixed top-4 left-1/2 transform -translate-x-1/2 px-4 py-2 rounded-lg shadow-xl z-50 text-white font-semibold ${isError ? 'bg-red-600' : 'bg-green-600'}`;
    toast.innerText = msg;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 500);
    }, 3000);
}

//                                      CHARGEMENT DES TRANSACTIONS SUSPECTES 
async function loadSuspiciousTransactions() {
    if (!adminToken) return;
    try {
        const data = await apiCall('/compliance/suspicious', 'GET', null, adminToken);
        suspiciousTableBody.innerHTML = '';
        if (data.length === 0) {
            suspiciousTableBody.innerHTML = '<tr><td colspan="7" class="text-center py-8 text-gray-400"> Aucune transaction suspecte pour le moment</td></tr>';
            return;
        }
        data.forEach(tx => {
            const row = suspiciousTableBody.insertRow();
            row.className = 'transaction-row border-b border-white/10';
            row.insertCell(0).innerHTML = `<span class="font-mono text-sm">${tx.id}</span>`;
            row.insertCell(1).innerHTML = tx.sender_phone || tx.sender_wallet_id || 'N/A';
            row.insertCell(2).innerHTML = tx.receiver_phone || tx.receiver_wallet_id || 'N/A';
            row.insertCell(3).innerHTML = `<span class="font-bold text-amber-300">${tx.amount.toLocaleString()}</span>`;
            row.insertCell(4).innerHTML = `<span class="px-2 py-1 rounded-full text-xs ${tx.status === 'pending' ? 'bg-yellow-600' : 'bg-red-600'}">${tx.status}</span>`;
            row.insertCell(5).innerHTML = new Date(tx.created_at).toLocaleString();
            const blockBtn = document.createElement('button');
            blockBtn.innerText = ' Bloquer';
            blockBtn.className = 'bg-red-600 hover:bg-red-500 text-white px-3 py-1 rounded text-sm transition';
            blockBtn.onclick = () => blockTransaction(tx.id);
            row.insertCell(6).appendChild(blockBtn);
        });
    } catch (error) {
        console.error(error);
        showToast('Erreur chargement transactions : ' + error.message, true);
        if (error.message.includes('401')) logoutAdmin();
    }
}

//                            BLOCAGE D'UNE TRANSACTION
async function blockTransaction(txId) {
    if (!confirm(' Bloquer cette transaction ? Cette action est irréversible et sera enregistrée dans les logs d’audit.')) return;
    try {
        await apiCall('/compliance/block', 'POST', { transactionId: txId }, adminToken);
        showToast(`Transaction ${txId} bloquée avec succès`, false);
        await loadSuspiciousTransactions(); // Rafraîchir la liste
    } catch (error) {
        showToast('Erreur blocage : ' + error.message, true);
    }
}

//                        AUTHENTIFICATION ADMIN 
async function adminLogin() {
    const secret = adminSecretInput.value.trim();
    if (!secret) {
        showToast('Veuillez saisir le jeton administrateur', true);
        return;
    }
    btnAdminLogin.disabled = true;
    btnAdminLogin.textContent = 'Connexion...';
    try {
        const data = await apiCall('/auth/admin/login', 'POST', { secret });
        if (data.token) {
            adminToken = data.token;
            localStorage.setItem('kongopay_admin_token', adminToken);
            showToast('Connexion supervisée réussie', false);
            // Afficher le tableau de bord
            adminLoginCard.classList.add('hidden');
            adminDashboard.classList.remove('hidden');
            await loadSuspiciousTransactions();
        } else {
            throw new Error('Jeton invalide');
        }
    } catch (error) {
        showToast('Échec connexion : ' + error.message, true);
    } finally {
        btnAdminLogin.disabled = false;
        btnAdminLogin.textContent = 'Accéder au tableau de bord';
    }
}

//                            DÉCONNEXION ADMIN 
function logoutAdmin() {
    localStorage.removeItem('kongopay_admin_token');
    adminToken = null;
    adminDashboard.classList.add('hidden');
    adminLoginCard.classList.remove('hidden');
    adminSecretInput.value = '';
    showToast('Déconnexion du superviseur', false);
}

//                          INITIALISATION 
function initAdmin() {
    btnAdminLogin.addEventListener('click', adminLogin);
    if (refreshBtn) refreshBtn.addEventListener('click', loadSuspiciousTransactions);
    if (logoutAdminBtn) logoutAdminBtn.addEventListener('click', logoutAdmin);
    
    // Vérifier si un token admin est déjà stocké
    if (adminToken) {
        adminLoginCard.classList.add('hidden');
        adminDashboard.classList.remove('hidden');
        loadSuspiciousTransactions().catch(() => logoutAdmin());
    } else {
        adminLoginCard.classList.remove('hidden');
        adminDashboard.classList.add('hidden');
    }
}

document.addEventListener('DOMContentLoaded', initAdmin);