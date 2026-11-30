var catalogo = require("./catalogo");

var EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function encontrarProduto(nome) {
  for (var i = 0; i < catalogo.length; i++) {
    if (catalogo[i].nome === nome) return catalogo[i];
  }
  return null;
}

function calcularValor(produto, nomeVariante, quantidade) {
  var preco;
  if (produto.variantes) {
    var variante = null;
    for (var i = 0; i < produto.variantes.length; i++) {
      if (produto.variantes[i].nome === nomeVariante) {
        variante = produto.variantes[i];
        break;
      }
    }
    if (!variante) return null;
    preco = variante.preco;
  } else {
    preco = produto.preco;
  }
  return Math.round(preco * quantidade * 100) / 100;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  var body = req.body || {};
  var token = body.token;
  var paymentMethodId = body.payment_method_id;
  var produtoNome = body.produto;
  var varianteNome = body.variante || null;
  var quantidade = parseInt(body.quantidade, 10);
  var installments = parseInt(body.installments, 10) || 1;
  var payerEmail = body.payer && body.payer.email;

  if (typeof token !== "string" || !token) {
    res.status(400).json({ error: "missing_fields" });
    return;
  }
  if (typeof paymentMethodId !== "string" || !paymentMethodId) {
    res.status(400).json({ error: "missing_fields" });
    return;
  }
  if (typeof produtoNome !== "string" || !produtoNome) {
    res.status(400).json({ error: "missing_fields" });
    return;
  }
  if (!quantidade || quantidade < 1 || quantidade > 20) {
    res.status(400).json({ error: "invalid_quantidade" });
    return;
  }
  if (installments < 1 || installments > 24) {
    res.status(400).json({ error: "invalid_installments" });
    return;
  }
  if (!payerEmail || typeof payerEmail !== "string" || !EMAIL_REGEX.test(payerEmail)) {
    res.status(400).json({ error: "invalid_email" });
    return;
  }

  var produto = encontrarProduto(produtoNome);
  if (!produto || !produto.disponivel) {
    res.status(400).json({ error: "produto_indisponivel" });
    return;
  }

  var transactionAmount = calcularValor(produto, varianteNome, quantidade);
  if (transactionAmount === null || transactionAmount <= 0) {
    res.status(400).json({ error: "produto_invalido" });
    return;
  }

  var accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken) {
    res.status(500).json({ error: "server_misconfigured" });
    return;
  }

  try {
    var mpResponse = await fetch("https://api.mercadopago.com/v1/payments", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + accessToken,
        "X-Idempotency-Key": Date.now() + "-" + Math.random().toString(36).slice(2)
      },
      body: JSON.stringify({
        token: token,
        issuer_id: body.issuer_id,
        payment_method_id: paymentMethodId,
        installments: installments,
        transaction_amount: transactionAmount,
        description: "Compra JC Estúdio - " + produtoNome + (varianteNome ? " (" + varianteNome + ")" : ""),
        payer: {
          email: payerEmail,
          identification: body.payer && body.payer.identification
        }
      })
    });

    var data = await mpResponse.json();

    if (!mpResponse.ok) {
      console.error("Erro Mercado Pago:", data);
      res.status(mpResponse.status).json({ error: "mp_error", status_detail: data && data.status_detail });
      return;
    }

    res.status(200).json({
      status: data.status,
      status_detail: data.status_detail,
      id: data.id
    });
  } catch (err) {
    console.error("Erro ao processar pagamento:", err);
    res.status(500).json({ error: "server_error" });
  }
};
