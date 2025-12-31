const express = require("express");
const bodyParser = require("body-parser");
const envConstants = require("../config/index");


const server = () => {
  const app = express();

  // Add body-parser middleware
  app.use(bodyParser.json());
  app.use(bodyParser.urlencoded({ extended: true }));

  const PORT = envConstants.PORT || 4000;
  app.listen(PORT, () => {
    console.log(`Server started at ${PORT}`);
  });
  return app;
};

module.exports = server;
