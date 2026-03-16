// Exemplo de lógica para pagamento.html
window.onload = function() {
    const urlParams = new URLSearchParams(window.location.search);
    const qrCodeBase64 = urlParams.get('qrcode');
    const copiaECola = urlParams.get('copyPaste');

    if (qrCodeBase64) {
        document.getElementById('imgQrCode').src = qrCodeBase64;
        document.getElementById('inputCopiaCola').value = copiaECola;
        
        // Inicia a verificação automática de status a cada 5 segundos
        setInterval(verificarStatusPagamento, 5000);
    }
};

async function verificarStatusPagamento() {
    const transactionId = localStorage.getItem('currentTransactionId');
    if (!transactionId) return;

    try {
        const res = await fetch(`/api/check-transaction-status?id=${transactionId}`);
        const statusData = await res.json();

        // Baseado na análise do index-SbekvIi0.js, o status "paid" ou "completed" indica sucesso
        if (statusData.status === 'paid' || statusData.status === 'completed') {
            localStorage.removeItem('nikeCloneCart');
            window.location.href = 'sucesso.html';
        }
    } catch (err) {
        console.log("Aguardando pagamento...");
    }
}