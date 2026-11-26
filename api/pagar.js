module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  var body = req.body || {};
  var token = body.token;
  var paymentMethodId = body.payment_method_id;
  var transactionAmount = Number(body.transaction_amount);

  if (!token || !paymentMethodId || !transactionAmount) {
    res.status(400).json({ error: "missing_fields" });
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
        installments: body.installments || 1,
        transaction_amount: transactionAmount,
        description: body.description || "Compra JC Estúdio",
        payer: {
          email: body.payer && body.payer.email,
          identification: body.payer && body.payer.identification
        }
      })
    });

    var data = await mpResponse.json();

    if (!mpResponse.ok) {
      res.status(mpResponse.status).json({ error: "mp_error", detail: data });
      return;
    }

    res.status(200).json({
      status: data.status,
      status_detail: data.status_detail,
      id: data.id
    });
  } catch (err) {
    res.status(500).json({ error: "server_error" });
  }
};
