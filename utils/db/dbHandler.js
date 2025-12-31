const createRecord = async (inMemoryDB, collectionName, payload) => {
  inMemoryDB.create(collectionName, payload);
  return payload;
};

const findRecord = async (inMemoryDB, collectionName, query) => {
  return inMemoryDB.findOne(collectionName, query);
};

const findAllRecord = async (inMemoryDB, collectionName, query = {}) => {
  return inMemoryDB.find(collectionName, query);
};

const updateRecordByQuery = async (inMemoryDB, collectionName, query, payload) => {
  const record = await findRecord(inMemoryDB, collectionName, query);
  if (record) {
    Object.assign(record, payload);
    return record;
  }
  return null;
};

const deleteRecord = async (inMemoryDB, collectionName, query) => {
  const index = inMemoryDB.find(collectionName, query).findIndex((item) => Object.keys(query).every((key) => item[key] === query[key]));
  if (index !== -1) {
    inMemoryDB.delete(collectionName, query);
    return true;
  }
  return false;
};

const clearRecord = (inMemoryDB, collectionName) => {
  inMemoryDB.data[collectionName] = [];
};

module.exports = {
  createRecord,
  findRecord,
  findAllRecord,
  updateRecordByQuery,
  deleteRecord,
  clearRecord
};
