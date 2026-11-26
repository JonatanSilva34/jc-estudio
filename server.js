var express = require("express");
var path = require("path");
var pagarHandler = require("./api/pagar");

var app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/pagar", pagarHandler);

var PORT = process.env.PORT || 3000;
app.listen(PORT, function () {
  console.log("JC Estúdio rodando na porta " + PORT);
});
