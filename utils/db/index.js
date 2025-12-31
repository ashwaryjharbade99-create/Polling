const { dbInit } = require("./connection");
const handlers = require("./dbWrapper");

module.exports = {
  dbInit,
  handlers,
};
