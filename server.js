var express = require("express");
var path = require("path");
var helmet = require("helmet");
var rateLimit = require("express-rate-limit");
var pagarHandler = require("./api/pagar");

var app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

var pagarLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "too_many_requests" }
});

app.post("/api/pagar", pagarLimiter, pagarHandler);

var PORT = process.env.PORT || 3000;
app.listen(PORT, function () {
  console.log("JC Estúdio rodando na porta " + PORT);
});
