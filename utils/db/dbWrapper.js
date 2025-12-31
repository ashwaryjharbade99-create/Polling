const dbHandlers = require("./dbHandler");
const inMemoryDB = require("./inMemoryDB");

const save = (collectionName, data) => {
  return dbHandlers.createRecord(inMemoryDB, collectionName, data);
};

const find = (collectionName, query) => {
  return dbHandlers.findRecord(inMemoryDB, collectionName, query);
};

const findAll = (collectionName, query) => {
  return dbHandlers.findAllRecord(inMemoryDB, collectionName, query);
};

const update = (collectionName, query, data) => {
  return dbHandlers.updateRecordByQuery(inMemoryDB, collectionName, query, data);
};

const remove = (collectionName, query) => {
  return dbHandlers.deleteRecord(inMemoryDB, collectionName, query);
};

module.exports = {
  save,
  find,
  findAll,
  update,
  remove,
};
