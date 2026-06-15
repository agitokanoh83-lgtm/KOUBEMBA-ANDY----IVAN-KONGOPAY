// KongoPay - script.js
// Auteur : MOE (Maîtrise d'Œuvre) - Projet KongoPay

//                       CONFIGURATION 
const API_BASE = 'https://votre-backend.onrender.com/api'; // À remplacer par l'URL de votre backend
// Pour les tests en local : 'http://localhost:3000/api'

//                           ÉLÉMENTS DOM 
// Onglets et panneaux
const loginTab = document.getElementById('loginTab');
const registerTab = document.getElementById('registerTab');
const loginPanel = document.getElementById('loginPanel');
const registerPanel = document.getElementById('registerPanel');

// Formulaires
const doLoginBtn = document.getElementById('doLogin');
const doRegisterBtn = document.getElementById('doRegister');

// Dashboard
const userDashboard = document.getElementById('userDashboard');
const userNameSpan = document.getElementById('userName');
const userBalanceSpan = document.getElementById('userBalance');
const txHistoryDiv = document.getElementById('txHistory');

// Boutons d'action
const showTransferBtn = document.getElementById('showTransfer');
const showQRPayBtn = document.getElementById('showQRPay');
const showMyQRBtn = document.getElementById('showMyQR');
const logoutBtn = document.getElementById('logoutBtn');

//                          ÉTATS GLOBAUX 
let currentToken = localStorage.getItem('kongopay_token') || null;
let isProcessing = false; // Anti-double-dépense

//                           FONCTIONS UTILITAIRES
/**
 * Appel générique à l'API REST
 * @param {string} endpoint - Chemin de l'API (ex: '/auth/login')
 * @param {string} method - HTTP method (GET, POST, etc.)
 * @param {object|null} body - Corps de la requête (optionnel)
 * @param {string|null} token - JWT optionnel
 * @returns {Promise<object>} - Réponse JSON
 */
async function apiCall(endpoint, method, body = null, token = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    
    const config = { method, headers };
    if (body) config.body = JSON.stringify(body);
    
    const response = await fetch(`${API_BASE}${endpoint}`, config);
    const data = await response.json().catch(() => ({}));
    
    if (!response.ok) {
        throw new Error(data.message || `Erreur HTTP ${response.status}`);
    }
    return data;
}

/**
 * Affiche une notification temporaire (toast)
 * @param {string} msg - Message à afficher
 * @param {boolean} isError - true = rouge (erreur), false = vert (succès)
 */
function showToast(msg, isError = false) {
    const toast = document.createElement('div');
    toast.className = `fixed top-4 left-1/2 transform -translate-x-1/2 px-4 py-2 rounded-lg shadow-xl z-50 text-white font-semibold transition-all duration-300 ${
        isError ? 'bg-red-600' : 'bg-green-600'
    }`;
    toast.innerText = msg;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 500);
    }, 3000);
}

/**
 * Crée une modale de saisie
 * @param {string} title - Titre de la modale
 * @param {string} contentHtml - HTML à insérer dans le corps
 * @param {Function} onConfirm - Callback appelée avec l'élément modal après validation
 */
function createModal(title, contentHtml, onConfirm) {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4';
    modal.innerHTML = `
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-fade-in-up">
            <div class="p-6">
                <h3 class="text-xl font-bold text-gray-800 mb-4">${title}</h3>
                <div class="space-y-3">${contentHtml}</div>
                <div class="flex justify-end gap-3 mt-6">
                    <button class="cancel-btn bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded-lg transition">Annuler</button>
                    <button class="confirm-btn bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg transition">Valider</button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    
    const cancelBtn = modal.querySelector('.cancel-btn');
    const confirmBtn = modal.querySelector('.confirm-btn');
    
    cancelBtn.addEventListener('click', () => modal.remove());
    confirmBtn.addEventListener('click', () => {
        if (onConfirm) onConfirm(modal);
        modal.remove();
    });
    
    return modal;
}

//                           TABLEAU DE BORD UTILISATEUR 
/**
 * Charge et affiche le tableau de bord (solde, historique, nom)
 */
async function loadDashboard() {
    if (!currentToken) return;
    
    try {
        const data = await apiCall('/wallet/me', 'GET', null, currentToken);
        
        // Affichage des informations utilisateur
        userNameSpan.innerText = data.fullname || data.phone || 'Utilisateur';
        userBalanceSpan.innerText = data.balance.toLocaleString();
        
        // Historique des transactions
        txHistoryDiv.innerHTML = '';
        if (data.transactions && data.transactions.length > 0) {
            data.transactions.slice(0, 20).forEach(tx => {
                const txDiv = document.createElement('div');
                let statusClass = '';
                let statusIcon = '';
                let statusText = '';
                
                switch (tx.status) {
                    case 'completed':
                        statusClass = 'border-l-4 border-green-500 bg-white/10';
                        statusIcon = '';
                        statusText = 'Validée';
                        break;
                    case 'pending':
                        statusClass = 'border-l-4 border-blue-500 bg-white/10';
                        statusIcon = '';
                        statusText = 'En cours';
                        break;
                    case 'failed':
                        statusClass = 'border-l-4 border-red-500 bg-white/10';
                        statusIcon = '';
                        statusText = 'Échouée';
                        break;
                    default:
                        statusClass = 'border-l-4 border-gray-500 bg-white/10';
                        statusIcon = '';
                        statusText = tx.status;
                }
                
                txDiv.className = `${statusClass} p-3 rounded-lg transition`;
                txDiv.innerHTML = `
                    <div class="flex justify-between items-center flex-wrap gap-2">
                        <div class="flex items-center gap-2">
                            <span class="text-lg">${statusIcon}</span>
                            <span><strong>${tx.amount.toLocaleString()} FCFA</strong></span>
                            <span class="text-sm opacity-80">(${tx.type === 'p2p' ? 'P2P' : 'QR Code'})</span>
                        </div>
                        <span class="text-sm font-medium">${statusText}</span>
                    </div>
                    <div class="text-xs text-gray-300 mt-1">${new Date(tx.created_at).toLocaleString()}</div>
                `;
                txHistoryDiv.appendChild(txDiv);
            });
        } else {
            txHistoryDiv.innerHTML = '<div class="text-center text-gray-400 py-6">Aucune transaction pour le moment</div>';
        }
        
        // Afficher le dashboard et masquer les formulaires
        userDashboard.classList.remove('hidden');
        loginPanel.classList.add('hidden');
        registerPanel.classList.add('hidden');
        
    } catch (error) {
        console.error('Erreur chargement dashboard :', error);
        showToast('Erreur de chargement : ' + error.message, true);
        if (error.message.includes('non autorisé') || error.message.includes('401')) {
            logout();
        }
    }
}

//                          AUTHENTIFICATION 
/**
 * Inscription d'un nouvel utilisateur
 */
async function register() {
    const fullname = document.getElementById('regFullname').value.trim();
    const phone = document.getElementById('regPhone').value.trim();
    const identity = document.getElementById('regIdentity').value.trim();
    const pin = document.getElementById('regPin').value.trim();
    
    if (!fullname || !phone || !identity || !pin) {
        showToast('Tous les champs sont obligatoires', true);
        return;
    }
    if (pin.length < 4 || !/^\d+$/.test(pin)) {
        showToast('Le PIN doit contenir au moins 4 chiffres', true);
        return;
    }
    
    doRegisterBtn.disabled = true;
    doRegisterBtn.textContent = 'Création...';
    
    try {
        const data = await apiCall('/auth/register', 'POST', {
            fullname,
            phone,
            identityNumber: identity,
            pin
        });
        
        if (data.token) {
            currentToken = data.token;
            localStorage.setItem('kongopay_token', currentToken);
            showToast('Inscription réussie ! Bienvenue sur KongoPay', false);
            await loadDashboard();
        } else {
            throw new Error(data.message || 'Échec de l\'inscription');
        }
    } catch (error) {
        showToast(error.message, true);
    } finally {
        doRegisterBtn.disabled = false;
        doRegisterBtn.textContent = 'Créer mon compte KongoPay';
    }
}

/**
 * Connexion d'un utilisateur existant
 */
async function login() {
    const phone = document.getElementById('loginPhone').value.trim();
    const pin = document.getElementById('loginPin').value.trim();
    
    if (!phone || !pin) {
        showToast('Téléphone et PIN requis', true);
        return;
    }
    
    doLoginBtn.disabled = true;
    doLoginBtn.textContent = 'Connexion...';
    
    try {
        const data = await apiCall('/auth/login', 'POST', { phone, pin });
        
        if (data.token) {
            currentToken = data.token;
            localStorage.setItem('kongopay_token', currentToken);
            showToast('Connexion réussie', false);
            await loadDashboard();
        } else {
            throw new Error('Identifiants incorrects');
        }
    } catch (error) {
        showToast(error.message, true);
    } finally {
        doLoginBtn.disabled = false;
        doLoginBtn.textContent = 'Accéder à mon portefeuille';
    }
}

//                           OPÉRATIONS FINANCIÈRES
/**
 * Transférer de l'argent vers un autre utilisateur (P2P)
 */
async function transferP2P(receiverPhone, amount) {
    if (isProcessing) throw new Error('Opération en cours, veuillez patienter');
    isProcessing = true;
    
    try {
        await apiCall('/transaction/transfer', 'POST', { receiverPhone, amount }, currentToken);
        showToast(`Transfert de ${amount.toLocaleString()} FCFA réussi`, false);
        await loadDashboard();
    } finally {
        isProcessing = false;
    }
}

/**
 * Payer un commerçant via QR code (simulation)
 */
async function payMerchant(merchantId, amount) {
    if (isProcessing) throw new Error('Opération en cours');
    isProcessing = true;
    
    try {
        await apiCall('/transaction/qr-pay', 'POST', { merchantId, amount }, currentToken);
        showToast(`Paiement de ${amount.toLocaleString()} FCFA effectué`, false);
        await loadDashboard();
    } finally {
        isProcessing = false;
    }
}

/**
 * Affiche la modale de transfert P2P
 */
function showTransferModal() {
    if (!currentToken) return;
    createModal(
        'Transfert P2P',
        `
            <input type="tel" id="modalReceiver" placeholder="Téléphone du destinataire" class="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-400">
            <input type="number" id="modalAmount" placeholder="Montant en FCFA" class="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-400">
        `,
        async (modal) => {
            const receiver = modal.querySelector('#modalReceiver').value.trim();
            const amount = parseInt(modal.querySelector('#modalAmount').value);
            if (!receiver || isNaN(amount) || amount <= 0) {
                showToast('Destinataire et montant valide requis', true);
                return;
            }
            await transferP2P(receiver, amount);
        }
    );
}

/**
 * Affiche la modale de paiement par QR code (chez un commerçant)
 */
function showQRPayModal() {
    if (!currentToken) return;
    createModal(
        'Paiement par QR Code',
        `
            <input type="text" id="modalMerchantId" placeholder="ID du commerçant (ex: M001)" class="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-400">
            <input type="number" id="modalQRAmount" placeholder="Montant en FCFA" class="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-400">
        `,
        async (modal) => {
            const merchantId = modal.querySelector('#modalMerchantId').value.trim();
            const amount = parseInt(modal.querySelector('#modalQRAmount').value);
            if (!merchantId || isNaN(amount) || amount <= 0) {
                showToast('ID commerçant et montant valide requis', true);
                return;
            }
            await payMerchant(merchantId, amount);
        }
    );
}

/**
 * Génère et affiche le QR code marchand de l'utilisateur connecté
 */
async function showMyQRCode() {
    if (!currentToken) return;
    
    try {
        const data = await apiCall('/wallet/me', 'GET', null, currentToken);
        const merchantId = data.merchantId || data.id || `M-${data.phone.replace(/\D/g, '')}`;
        const qrPayload = JSON.stringify({
            type: 'kongopay_payment',
            merchantId: merchantId,
            amount: 'variable'
        });
        
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4';
        modal.innerHTML = `
            <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md text-center p-6">
                <h3 class="text-xl font-bold text-gray-800 mb-2">Votre QR Code marchand</h3>
                <p class="text-gray-600 mb-4">Identifiant : <span class="font-mono bg-gray-100 px-2 py-1 rounded">${merchantId}</span></p>
                <div id="qrCodeContainer" class="flex justify-center mb-4"></div>
                <p class="text-sm text-gray-500">Présentez ce code à votre client pour recevoir un paiement.</p>
                <button class="mt-4 bg-gray-200 hover:bg-gray-300 px-5 py-2 rounded-lg transition">Fermer</button>
            </div>
        `;
        document.body.appendChild(modal);
        
        // Génération du QR code avec la bibliothèque QRCode.js
        new QRCode(modal.querySelector('#qrCodeContainer'), {
            text: qrPayload,
            width: 220,
            height: 220,
            colorDark: '#000000',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.M
        });
        
        modal.querySelector('button').addEventListener('click', () => modal.remove());
    } catch (error) {
        showToast('Impossible de générer le QR code', true);
    }
}

//                            DÉCONNEXION 
function logout() {
    localStorage.removeItem('kongopay_token');
    currentToken = null;
    userDashboard.classList.add('hidden');
    loginPanel.classList.remove('hidden');
    registerPanel.classList.add('hidden');
    // Réinitialisation des champs de connexion
    document.getElementById('loginPhone').value = '';
    document.getElementById('loginPin').value = '';
    showToast('Déconnecté avec succès', false);
    // Remettre l'onglet connexe en avant
    switchToLogin();
}

//                     GESTION DES ONGLETS 
function switchToLogin() {
    loginPanel.classList.remove('hidden');
    registerPanel.classList.add('hidden');
    loginTab.classList.add('bg-emerald-600');
    loginTab.classList.remove('text-white/70');
    registerTab.classList.remove('bg-emerald-600');
    registerTab.classList.add('text-white/70');
}

function switchToRegister() {
    loginPanel.classList.add('hidden');
    registerPanel.classList.remove('hidden');
    registerTab.classList.add('bg-emerald-600');
    registerTab.classList.remove('text-white/70');
    loginTab.classList.remove('bg-emerald-600');
    loginTab.classList.add('text-white/70');
}

//                          INITIALISATION 
function init() {
    // Écouteurs d'événements
    loginTab.addEventListener('click', switchToLogin);
    registerTab.addEventListener('click', switchToRegister);
    doLoginBtn.addEventListener('click', login);
    doRegisterBtn.addEventListener('click', register);
    if (showTransferBtn) showTransferBtn.addEventListener('click', showTransferModal);
    if (showQRPayBtn) showQRPayBtn.addEventListener('click', showQRPayModal);
    if (showMyQRBtn) showMyQRBtn.addEventListener('click', showMyQRCode);
    if (logoutBtn) logoutBtn.addEventListener('click', logout);
    
    // Vérifier si un token existe déjà
    if (currentToken) {
        loadDashboard().catch(() => logout());
    } else {
        switchToLogin();
    }
}

// Lancer l'application une fois le DOM chargé
document.addEventListener('DOMContentLoaded', init);