(function() {
  'use strict';

  function formatBRL(value) {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function readCart() {
    try {
      var raw = localStorage.getItem('nikeCloneCart');
      if (!raw) return { items: [] };
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.items)) return { items: [] };
      return parsed;
    } catch (e) {
      return { items: [] };
    }
  }

  function saveCart(cart) {
    localStorage.setItem('nikeCloneCart', JSON.stringify(cart));
  }

  var cart = readCart();

  var cartEmpty = document.getElementById('cartEmpty');
  var cartItems = document.getElementById('cartItems');

  function renderEmptyState() {
    cartEmpty.classList.remove('hidden');
    cartItems.innerHTML = '';
    var cont = document.getElementById('cartContinue');
    if (cont) cont.style.display = 'none';
    document.getElementById('summarySubtotal').textContent = formatBRL(0);
    document.getElementById('summaryTotal').textContent = formatBRL(0);
    document.getElementById('summaryPix').textContent = formatBRL(0);
    var btn = document.getElementById('finalizarCompra');
    if (btn) btn.disabled = true;
  }

  function getSubtotal() {
    return (cart.items || []).reduce(function(s, it) {
      return s + (it.price || 0) * (it.quantity || 1);
    }, 0);
  }

  function renderItems() {
    cartEmpty.classList.add('hidden');
    cartItems.innerHTML = '';

    (cart.items || []).forEach(function(item, idx) {
      var lineTotal = (item.price || 0) * (item.quantity || 1);
      var article = document.createElement('article');
      article.className = 'cart-item';
      article.setAttribute('data-index', idx);
      var personalizacaoHtml = '';
      if (item.personalizacao && (item.personalizacaoNome || item.personalizacaoNumero)) {
        var texto = [];
        if (item.personalizacaoNome) texto.push(item.personalizacaoNome);
        if (item.personalizacaoNumero) texto.push('Nº ' + item.personalizacaoNumero);
        personalizacaoHtml = '<p class="cart-item__meta cart-item__personalizacao">Personalização: <span>' + texto.join(' ') + '</span> (+R$ 49,99)</p>';
      }
      article.innerHTML = '<img class="cart-item__image" src="' + (item.image || 'assets/camiseta-amarela-modelo.png') + '" alt="Produto no carrinho">' +
        '<div class="cart-item__content">' +
          '<h2 class="cart-item__title">' + (item.title || 'Camisa Brasil') + '</h2>' +
          '<p class="cart-item__meta">Cor: <span>' + (item.color || '-') + '</span></p>' +
          '<p class="cart-item__meta">Tamanho: <span>' + (item.size || '-') + '</span></p>' +
          personalizacaoHtml +
          '<p class="cart-item__meta">Estilo: FJ4284-706</p>' +
          '<div class="cart-item__actions">' +
            '<button type="button" class="qty-btn" data-action="minus" data-index="' + idx + '" aria-label="Remover uma unidade">-</button>' +
            '<span class="qty-value">' + (item.quantity || 1) + '</span>' +
            '<button type="button" class="qty-btn" data-action="plus" data-index="' + idx + '" aria-label="Adicionar uma unidade">+</button>' +
            '<button type="button" class="remove-btn" data-action="remove" data-index="' + idx + '">Remover este item do carrinho</button>' +
          '</div>' +
        '</div>' +
        '<strong class="cart-item__price">' + formatBRL(lineTotal) + '</strong>';
      cartItems.appendChild(article);
    });

    var subtotal = getSubtotal();
    var totalPix = subtotal * 0.9;
    document.getElementById('summarySubtotal').textContent = formatBRL(subtotal);
    document.getElementById('summaryTotal').textContent = formatBRL(subtotal);
    document.getElementById('summaryPix').textContent = formatBRL(totalPix);
    var cont = document.getElementById('cartContinue');
    if (cont) cont.style.display = 'inline-block';
    var btn = document.getElementById('finalizarCompra');
    if (btn) btn.disabled = false;
  }

  function render() {
    cart = readCart();
    if (!cart.items || cart.items.length === 0) {
      renderEmptyState();
      return;
    }
    renderItems();
  }

  cartItems.addEventListener('click', function(e) {
    var btn = e.target.closest('[data-action][data-index]');
    if (!btn) return;
    var idx = parseInt(btn.getAttribute('data-index'), 10);
    var action = btn.getAttribute('data-action');
    var item = cart.items[idx];
    if (!item) return;

    if (action === 'minus') {
      item.quantity = Math.max(1, item.quantity - 1);
      saveCart(cart);
      render();
    } else if (action === 'plus') {
      item.quantity = Math.min(10, item.quantity + 1);
      saveCart(cart);
      render();
    } else if (action === 'remove') {
      cart.items.splice(idx, 1);
      saveCart(cart);
      render();
    }
  });
  document.getElementById('finalizarCompra').addEventListener('click', function() {
    // Redireciona para a página de identificação
    window.location.href = 'identificacao.html';
});

  render();
})();
// Adicione esta função ao final do seu carrinho.js
async function iniciarCheckoutPix() {
    const cart = JSON.parse(localStorage.getItem('nikeCloneCart')) || { items: [] };
    const dadosUsuario = JSON.parse(localStorage.getItem('dadosUsuario')); // Salvo na tela de Identificação

    if (!dadosUsuario) {
        alert("Por favor, preencha seus dados de identificação.");
        window.location.href = 'identificacao.html';
        return;
    }

    const subtotal = cart.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    const valorComDescontoPix = subtotal * 0.90; // 10% OFF

    const payload = {
        amount: valorComDescontoPix.toFixed(2),
        customer: {
            name: dadosUsuario.nome,
            email: dadosUsuario.email,
            document: {
                type: "CPF",
                number: dadosUsuario.cpf.replace(/\D/g, '')
            }
        },
        items: cart.items.map(item => ({
            title: item.name,
            unitPrice: item.price,
            quantity: item.quantity
        }))
    };

    try {
        const response = await fetch('/api/create-pix-transaction', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (result.data && result.data.qrCode) {
            // Salva o ID da transação para consultar o status depois
            localStorage.setItem('currentTransactionId', result.data.id);
            // Redireciona para a página de pagamento com o QR Code
            window.location.href = `pagamento.html?qrcode=${encodeURIComponent(result.data.qrCode)}&copyPaste=${encodeURIComponent(result.data.pix.copyPaste)}`;
        } else {
            alert("Erro ao gerar PIX: " + result.error);
        }
    } catch (error) {
        console.error("Erro na integração:", error);
    }
}

// Altere o evento do botão de finalizar (se estiver na página de carrinho ou pagamento)
const btnFinalizar = document.getElementById('finalizarCompra');
if (btnFinalizar) {
    btnFinalizar.onclick = iniciarCheckoutPix;
}
